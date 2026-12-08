/**
 * The first start's tour (home-tour.js), as plain data: the steps it shows for the modules someone
 * chose, with the words of each one's picture, and what a swipe means. No DOM here: `npm test`
 * reads it.
 */

/** A swipe shorter than this goes nowhere: a tap that slid is not a swipe. */
export const SWIPE_PX = 48;

/**
 * The first start, as steps to follow. The first is done on the page that chooses the modules
 * (home.js `choose`); the others are the tour's cards: connecting the assistant, emptying one's
 * head into Work, and asking the assistant for it back.
 */
export const STEPS = Object.freeze(['modules', 'connect', 'empty', 'ask']);

/**
 * The modules the cards have words for: where things go, and what to ask of each. A module that
 * isn't one of them (the games, a module of another install) has none.
 */
export const PLACES = Object.freeze(['tasks', 'notes', 'projects', 'next']);

/**
 * Croc's two faces in the card that empties a head: his full of things, and at ease once they are
 * out. They are his module's pictures, asked for by name; a copy of Work without Croc has none,
 * and that card shows the same without him.
 */
export const CROC = 'croc';
export const FACES = Object.freeze({ before: '/croc/tour/worried.svg', after: '/croc/tour/happy.svg' });

/**
 * The cards for the modules someone uses, in the steps' order; none when they use no module the
 * cards have words for. Each is `{ id, n, title, text }` (`n` its place among STEPS, the texts as
 * i18n keys) with what its picture shows: the modules' mounts (`connect`), where each kind of
 * thing goes and a thought that goes there (`empty`, with Croc's `faces` where he is), and
 * something to ask for each module (`ask`).
 * @param {{ modules: Array<{ mount: string, active: boolean }> }} input  as GET /api/modules gives them
 */
export function cards({ modules }) {
  const used = modules.filter((m) => m.active && PLACES.includes(m.mount)).map((m) => m.mount);
  if (!used.length) return [];
  const card = (id, more) => ({ id, n: STEPS.indexOf(id) + 1, title: `home.tour.${id}.title`, text: `home.tour.${id}.text`, ...more });
  return [
    card('connect', { modules: used }),
    card('empty', {
      places: used.map((mount) => ({ mount, goes: `home.tour.empty.${mount}.goes`, thought: `home.tour.empty.${mount}.thought` })),
      faces: modules.some((m) => m.mount === CROC) ? FACES : null,
    }),
    card('ask', { asks: used.map((mount) => ({ mount, say: `home.tour.ask.${mount}` })) }),
  ];
}

/**
 * Where a finger's move takes the tour: 1 for the next card (to the left), -1 for the one before,
 * 0 when it was short or more up and down than sideways (the page scrolling).
 */
export function swipe(dx, dy) {
  if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < 2 * Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}
