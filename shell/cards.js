/**
 * What the shell knows of the things it shows, for a minute: a card per ref
 * (`{ title, state, module, url }`) and what each ref is linked with, filled by the host's
 * GET /api/links?ref= when something is picked up and by every link made here. The drag's words
 * ("Already linked", shell.links.already, the title it would link with) and ctx.open of a ref read it; nothing waits
 * for it, and nothing in it outlives `ttl`.
 *
 * Plain data, no page: test/shell.test.js reads it from node.
 */
const TTL_MS = 60 * 1000;

/**
 * @param {object} [options]
 * @param {Function} [options.now]  the clock, for tests
 * @param {number} [options.ttl]
 */
export function createCards({ now = () => Date.now(), ttl = TTL_MS } = {}) {
  /** ref → { card, at } */
  const cards = new Map();
  /** ref → { refs: Set, at } */
  const links = new Map();
  const fresh = (entry) => entry && now() - entry.at < ttl;

  /** A card the host sent (a link's `item`), kept under its ref. */
  function remember(card) {
    if (!card?.ref) return;
    const module = String(card.ref).split(':')[0];
    cards.set(card.ref, { card: { title: card.title ?? '', state: card.state ?? 'open', module, url: card.url ?? null }, at: now() });
  }

  return {
    remember,
    /** The card of `ref`, while it is fresh. */
    get(ref) {
      const entry = cards.get(ref);
      if (fresh(entry)) return entry.card;
      cards.delete(ref);
      return null;
    },
    /** GET /api/links?ref= for `ref`: its links' other sides, and their cards. */
    fill(ref, answer) {
      const refs = new Set();
      for (const link of answer?.links || []) {
        if (!link?.item?.ref) continue;
        refs.add(link.item.ref);
        remember(link.item);
      }
      links.set(ref, { refs, at: now() });
      return refs;
    },
    /** What `ref` is linked with, while known; null when it has to be asked. */
    linked(ref) {
      const entry = links.get(ref);
      if (fresh(entry)) return entry.refs;
      links.delete(ref);
      return null;
    },
    /** Whether it has to be asked again (unknown or stale). */
    stale: (ref) => !fresh(links.get(ref)),
    /** A link made or undone here: both sides know at once. */
    link(a, b, on = true) {
      for (const [x, y] of [[a, b], [b, a]]) {
        const entry = links.get(x);
        if (!fresh(entry)) continue;
        if (on) entry.refs.add(y);
        else entry.refs.delete(y);
      }
    },
    clear() { cards.clear(); links.clear(); },
  };
}
