/**
 * How Cronum Work's shell starts with a weak signal: who is signed in,
 * and which modules they use, without a blank page for longer than a few seconds when this device
 * kept a start to draw from (places.js startRecord, work.js keepStart).
 *
 * The shell asked /api/auth/me and then /api/modules with no limit, and drew nothing until both had
 * answered. The start kept for no signal only came in when a request failed at once (no network at
 * all); a weak signal, or a Wi-Fi with no way out, doesn't fail: it hangs for tens of seconds or
 * more, and the page stayed blank with everything it needed on the device. Now:
 * - With a start kept, the two questions have START_PATIENCE_MS between them; past that the shell
 *   draws what it kept, and the questions go on, each up to CHECK_PATIENCE_MS (`startWith`).
 * - The server's word comes later (`checkLater`): the same person, and the shell carries on with
 *   them; nobody (the session ended) or someone else, and work.js starts the page again, as a start
 *   with nothing kept. No answer yet: asked again, sooner when the signal is back.
 * - With nothing kept (a first start on this device, or after signing out) there is nothing to
 *   draw: it waits for the server as before.
 *
 * No page here: the requests, the sign-in and the timers come in, so test/shell.test.js drives it
 * from node.
 */

/**
 * How long a start with something kept waits for the server, both questions together, before it
 * draws what it kept. Three seconds:
 * - the page itself may have waited for the network already, up to 4 s, before the worker gave
 *   its copy (suite-core sw-core.js SUITE_WAIT_MS), and everything a kept start needs is on the
 *   device: each second more is a second of a blank page;
 * - giving up early costs little: the answer still comes and confirms the start, or starts the
 *   page again, so the person loses nothing but those seconds;
 * - a request that is only slow (a phone on 3G on a new connection) answers in a second or two,
 *   so an ordinary start still draws from the server's answer;
 * - and it is well under the modules' own 8 s (their PATIENCE_MS): the shell doesn't keep the
 *   page blank longer than the windows it opens would wait.
 */
export const START_PATIENCE_MS = 3000;
/** How long each question waits for its answer once it goes on behind the windows: the modules' own patience. */
export const CHECK_PATIENCE_MS = 8000;
/** No answer to the check: the first try again after this, then twice as long each time, up to RETRY_MAX_MS. */
export const RETRY_FIRST_MS = 5000;
export const RETRY_MAX_MS = 60000;

/**
 * `asking`'s answer if it comes within `ms` (null: however long it takes): `{ value }`, or null once
 * the time is up; a failure within it is thrown. The question isn't called off: it goes on, and its
 * answer may still be heard (`asking` itself).
 */
export function inTime(asking, ms, timers = globalThis) {
  const answered = Promise.resolve(asking).then((value) => ({ value }));
  if (ms == null) return answered;
  let timer = null;
  const late = new Promise((resolve) => { timer = timers.setTimeout(() => resolve(null), ms); });
  return Promise.race([answered, late]).finally(() => timers.clearTimeout(timer));
}

/**
 * Who the shell starts for, and with which modules.
 * @param {object} options
 * @param {Function} options.me        (options) → GET /api/auth/me's answer, `{ user }` (api.get)
 * @param {Function} options.modules   (patience: ms|null) → GET /api/modules', `{ status, answer }` (base.js hostModules)
 * @param {Function} options.signIn    () → whoever signs in (the kit's sign-in screen)
 * @param {object|null} [options.kept] the start this device kept (places.js readStartRecord)
 * @param {Function} [options.forget]  forgets it: nobody is signed in (a session that ended)
 * @param {Function} options.isOffline (err) → whether it is no answer (api.js Offline, or the server in trouble)
 * @param {Function} options.isExpired (err) → whether it is a 401 (api.js SessionExpired)
 * @param {object} [options.timers]    setTimeout/clearTimeout
 * @param {Function} [options.now]
 * @returns {Promise<{ user: object, answer: object|null, fromKept: boolean, checked: boolean,
 *   later: { me: Promise|null, modules: Promise|null } }>} `fromKept`: the modules are the ones kept,
 *   not the server's (no signal, or too slow); `checked`: the server said who is signed in, else the
 *   user is the kept one; `later`: the questions that ran out of time, still on their way.
 */
export async function startWith({
  me, modules, signIn, kept = null, forget = () => {}, isOffline, isExpired, timers = globalThis, now = Date.now,
}) {
  const began = now();
  // Both questions share the few seconds: the page is drawn within them, whichever is slow.
  const left = () => Math.max(0, START_PATIENCE_MS - (now() - began));
  const later = { me: null, modules: null };
  let user = null;
  let checked = true;
  try {
    const asking = me(kept ? { patience: CHECK_PATIENCE_MS } : undefined);
    const first = await inTime(asking, kept ? left() : null, timers);
    if (first) user = first.value?.user ?? null;
    else {
      checked = false;
      later.me = asking;
    }
  } catch (err) {
    if (isOffline(err) && kept) checked = false;
    else if (!isExpired(err)) throw err;
  }
  if (!checked) user = kept.user;
  if (!user) {
    // Nobody signed in: a 401, or `user: null`, which is how the server answers a session that
    // ended. What was kept goes with them (it is forgotten on signing out too), then the sign-in.
    forget();
    kept = null;
    user = await signIn();
  }

  let fromKept = !checked;
  let answer = fromKept ? kept.modules : null;
  if (!fromKept) {
    // Kept for this very person: what is left of the few seconds; for anyone else, as long as it takes.
    const ours = kept != null && kept.user.id === user.id;
    try {
      const asking = modules(ours ? CHECK_PATIENCE_MS : null);
      const first = await inTime(asking, ours ? left() : null, timers);
      // The server in trouble (a deploy's 5xx) is no answer either: the modules of last time.
      if (first && ours && first.value?.status >= 500) {
        fromKept = true;
        answer = kept.modules;
      } else if (first) answer = first.value?.answer ?? null;
      else {
        fromKept = true;
        answer = kept.modules;
        later.modules = asking;
      }
    } catch (err) {
      // The signal went between the two questions: the modules of last time, if they were this person's.
      if (!ours) throw err;
      fromKept = true;
      answer = kept.modules;
    }
  }
  return { user, answer, fromKept, checked, later };
}

/**
 * Who is signed in, after a start from what was kept, asked until the server says: `onAnswer(user)`
 * once, with null when nobody is (a 401, or `user: null`). `asking` is the start's own question, still
 * on its way: its answer is the first heard. No answer (no signal, too slow, the server in trouble):
 * asked again after RETRY_FIRST_MS, twice as long each time up to RETRY_MAX_MS, or at once on `now()`
 * (the signal back, the page back in sight); one question at a time.
 * @param {object} options
 * @param {Promise} [options.asking]
 * @param {Function} options.ask        () → GET /api/auth/me's answer, `{ user }`
 * @param {Function} options.onAnswer   (user|null)
 * @param {Function} options.isExpired  (err) → whether it is a 401
 * @param {object} [options.timers]
 * @returns {{ now: Function, stop: Function, readonly done: boolean }}
 */
export function checkLater({ asking = null, ask, onAnswer, isExpired, timers = globalThis }) {
  let done = false;
  let running = false;
  let timer = null;
  let wait = 0;

  async function check(pending = null) {
    if (done || running) return;
    if (timer) timers.clearTimeout(timer);
    timer = null;
    running = true;
    let user;
    try {
      user = (await (pending ?? ask()))?.user ?? null;
    } catch (err) {
      if (!isExpired(err)) {
        running = false;
        if (done) return;
        wait = wait ? Math.min(wait * 2, RETRY_MAX_MS) : RETRY_FIRST_MS;
        timer = timers.setTimeout(() => check(), wait);
        return;
      }
      user = null;
    }
    running = false;
    if (done) return;
    done = true;
    onAnswer(user);
  }

  check(asking);
  return {
    now: () => { check(); },
    stop: () => {
      done = true;
      if (timer) timers.clearTimeout(timer);
      timer = null;
    },
    get done() { return done; },
  };
}

/**
 * The account changed while the page runs (the live channel's `account`, said by this device or
 * another): who is signed in asked again (`ask`, `{ user }`), and for the person the shell has
 * (`same`) their own choices applied as the start applies them (`follow`: the theme, the
 * language). Someone else, nobody or no answer changes nothing here: the start's check and the
 * session's own end handle those, and the next notice asks again. → the person followed, or null
 */
export async function followAccount({ ask, same, follow }) {
  let person = null;
  try { person = (await ask())?.user ?? null; } catch { return null; }
  if (!person || !same(person)) return null;
  await follow(person);
  return person;
}

/**
 * What comes before the windows are there (a notice tapped while the start still waits for the
 * server), held and then done in order once they are: `take(item)` now or later, `ready(fn)` once.
 */
export function holdUntilReady() {
  const held = [];
  let run = null;
  return {
    take(item) {
      if (run) run(item);
      else held.push(item);
    },
    ready(fn) {
      run = fn;
      for (const item of held.splice(0)) fn(item);
    },
  };
}

/** How long the shell lets the windows settle before putting anything of its own over them. */
export const CALM_AFTER_MS = 2000;
/** While something else is on the screen, how often it looks again, and how many times before it gives up. */
export const CALM_EVERY_MS = 2000;
export const CALM_TRIES = 15;

/**
 * For something the shell puts over the page as it starts: true once `busy()` says the page is
 * free, after a first pause for the windows to open whatever they open; false if it never is, and
 * that start goes without it.
 */
export async function whenCalm(busy, { timers = globalThis, pause = CALM_AFTER_MS, every = CALM_EVERY_MS, tries = CALM_TRIES } = {}) {
  const wait = (ms) => new Promise((done) => { timers.setTimeout(done, ms); });
  await wait(pause);
  for (let i = 0; i < tries; i += 1) {
    if (!busy()) return true;
    await wait(every);
  }
  return false;
}
