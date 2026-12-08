/**
 * Links by dragging, between windows. Anything with `data-ref` in one window
 * can be let go on anything with `data-ref` in another, and that links them (the host's
 * POST /api/links, which checks the person sees both sides); or on another window's head, which
 * creates that module's main kind of thing linked with it ("Create in Notes, linked to …", shell.links.createIn,
 * POST /api/links/new). Both are places of the page's shared registry (suite-core drag.js
 * registerDrop), so every copy of the kit in the page finds them: a note picked up by Notes' own
 * drag finds a step of Next under the pointer.
 *
 * - While something is carried, `body[data-carrying="<module>:<kind>"]` lights the other windows'
 *   rows and heads, with CSS only (shell.css): nothing is drawn again.
 * - What the carried thing is already linked with is asked when it is picked up (cards.js, a
 *   minute), so the drag says "Already linked" before it is let go.
 * - A link made pulses where it landed for 300 ms and says so, with Undo. One that was there
 *   already (the list not asked yet, or the server's word newer) says "Already linked", with no Undo:
 *   that would take away the link of before.
 * - A module whose rows carry `data-ref` but that drags none of them itself (Next's steps) has
 *   them picked up by the agent, with the kit's drag: their only places are the shared ones.
 */
import { api, errorMessage } from '../suite/api.js';
import { makeDraggable, registerDrop } from '../suite/drag.js';
import { linkItems, unlink, createLinked } from '../suite/links.js';
import { toast } from '../suite/ui.js';
import { t } from '../suite/i18n.js';
import { parseRef, creatableOf } from './places.js';
import { createCards } from './cards.js';
import { perf } from './perf.js';

const PULSE_MS = 300;

/** The window a node is in, by its module; a node of none, by its ref. */
const moduleOf = (node) => node?.closest?.('.cw-win__body')?.dataset.module || parseRef(node?.dataset?.ref)?.module || null;
/** What the drag's texts call a thing: its title, short. Never what is created (the server takes its card's). */
const titleOf = (node) => (node?.dataset?.title || node?.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);

/**
 * Links two refs (POST /api/links): { link, existed }, `existed` when the server says that pair was
 * linked already. A suite-core that says it answers `existed: true` (and 200 for 201); one that
 * doesn't, the link it had as if new.
 */
export async function linkOnce(from, to, { fetch: given = (...args) => globalThis.fetch(...args) } = {}) {
  let answered = null;
  const fetch = async (...args) => {
    const res = await given(...args);
    answered = res.clone?.() ?? null;
    return res;
  };
  const made = await linkItems(from, to, { fetch });
  const said = await answered?.json?.().catch(() => null);
  return { link: made.link, existed: made.existed === true || said?.existed === true || answered?.status === 200 };
}

function pulse(node) {
  node.animate?.([
    { boxShadow: '0 0 0 0 var(--cw-carry, var(--kit-accent))' },
    { boxShadow: '0 0 0 6px transparent' },
  ], { duration: PULSE_MS, easing: 'ease-out' });
}

/**
 * @param {object} options
 * @param {Function} options.listing      (module) → its entry of GET /api/modules (name, color, links)
 * @param {Function} options.open         the shell's open(target, { from })
 * @returns {{ cards, adopt(body), stop() }}
 */
export function startLinkAgent({ listing, open }) {
  const cards = createCards();
  const offs = [];
  const nameOf = (module) => listing(module)?.name || module;

  /** What the carried ref is linked with, asked once a minute at most. */
  function ask(ref) {
    if (!cards.stale(ref)) return;
    cards.fill(ref, { links: [] });   // asked: a second pick-up meanwhile doesn't ask again
    api.root.get(`/api/links?ref=${encodeURIComponent(ref)}`)
      .then((answer) => cards.fill(ref, answer))
      .catch(() => { /* the server says it again when it is let go */ });
  }

  // A row of another window: link them.
  offs.push(registerDrop({
    selector: '.cw-win__body [data-ref]',
    accepts(item, place) {
      const from = item?.dataset?.ref;
      const to = place.dataset.ref;
      if (!from || !to || from === to || !parseRef(from) || !parseRef(to)) return null;
      // Inside one module its own drag decides (moving, reordering).
      if (moduleOf(item) === moduleOf(place)) return null;
      if (cards.linked(from)?.has(to)) return { ok: false, text: t('shell.links.already') };
      return { ok: true, text: t('shell.links.link', { title: titleOf(place) }) };
    },
    async onDrop(item, place) {
      const from = item.dataset.ref;
      const to = place.dataset.ref;
      const title = titleOf(place);
      perf.mark('cw:link');
      pulse(place);
      try {
        const { link, existed } = await linkOnce(from, to);
        perf.measure('cw:link');
        cards.link(from, to);
        if (link?.item) cards.remember(link.item);
        if (existed) {
          toast(t('shell.links.already'));
          return;
        }
        toast(t('shell.links.linked', { title }), {
          action: {
            label: t('kit.links.undo'),
            onClick: async () => {
              try {
                await unlink(link.id);
                cards.link(from, to, false);
                toast(t('kit.links.removed'));
              } catch (err) {
                toast(errorMessage(err), { error: true });
              }
            },
          },
        });
      } catch (err) {
        toast(errorMessage(err), { error: true });
      }
    },
  }));

  // Another window's head: create that module's main kind of thing, linked with what was carried.
  offs.push(registerDrop({
    selector: '.cw-win__head',
    accepts(item, head) {
      const from = item?.dataset?.ref;
      const module = head.closest('.cw-win')?.dataset.win;
      if (!from || !parseRef(from) || !module || module === moduleOf(item)) return null;
      if (!creatableOf(listing(module))) return null;
      return { ok: true, text: t('shell.links.createIn', { app: nameOf(module), title: titleOf(item) }) };
    },
    async onDrop(item, head) {
      const from = item.dataset.ref;
      const module = head.closest('.cw-win').dataset.win;
      const type = creatableOf(listing(module));
      pulse(head);
      try {
        // Its title is the card's of what was carried, whole (the server's), not the drag's short one.
        const { link } = await createLinked(from, { module, type });
        if (link?.item?.ref) {
          cards.remember(link.item);
          cards.link(from, link.item.ref);
        }
        const url = link?.item?.url;
        toast(t('kit.links.created', { app: nameOf(module) }), url ? {
          action: { label: t('shell.links.open'), onClick: () => open(url, { from: moduleOf(item) }) },
        } : {});
      } catch (err) {
        toast(errorMessage(err), { error: true });
      }
    },
  }));

  // What is carried lights the other windows, and what it is linked with is asked.
  const listening = new AbortController();
  const { signal } = listening;
  document.addEventListener('kit-dragstart', (ev) => {
    const item = ev.detail?.item;
    const ref = parseRef(item?.dataset?.ref);
    if (!ref) return;
    document.body.dataset.carrying = `${ref.module}:${ref.kind}`;
    const color = listing(ref.module)?.color;
    if (color) document.body.style.setProperty('--cw-carry', color);
    ask(item.dataset.ref);
    perf.gesture(true);
  }, { signal });
  document.addEventListener('kit-dragend', () => {
    if (!('carrying' in document.body.dataset)) return;
    delete document.body.dataset.carrying;
    document.body.style.removeProperty('--cw-carry');
    perf.gesture(false);
  }, { signal });

  /**
   * A module's window whose rows carry `data-ref` and none of which its own drag picks up: the
   * agent picks them up, with nowhere to go but the shared places. Looked at again as the module
   * draws, until there are rows (Next draws its steps once its project is loaded).
   */
  const adopted = new WeakSet();
  function adopt(body) {
    if (adopted.has(body)) return;
    const look = () => {
      if (adopted.has(body) || !body.isConnected) return true;
      if (!body.querySelector('[data-ref]')) return false;
      if (body.querySelector('.kit-draggable [data-ref]')) return true;   // its own drag has them
      adopted.add(body);
      makeDraggable(body, {
        items: '[data-ref]',
        // A row inside a list the module drags itself (drawn later, or after a remount) is its
        // own drag's: picked up here too, both would carry it at once.
        canDrag: (item) => item.parentElement?.closest('.kit-draggable') === body,
        targets: '[data-cw-no-place]',
        label: titleOf,
        check: () => null,
        onDrop: () => {},
      });
      return true;
    };
    if (look()) return;
    let frame = 0;
    const watcher = new MutationObserver(() => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        if (look()) watcher.disconnect();
      });
    });
    watcher.observe(body, { childList: true, subtree: true });
    signal.addEventListener('abort', () => watcher.disconnect(), { once: true });
  }

  return {
    cards,
    adopt,
    stop() {
      for (const off of offs) off();
      listening.abort();
      cards.clear();
    },
  };
}
