/**
 * The first start's tour (home.js), once the modules are chosen and before the AI agent: the
 * steps that follow choosing them, a card each. A card is a picture, a title and a line:
 * - connect: Work and an assistant joined, one assistant after another, and what goes between
 *   them going both ways (the two of them read what Work holds, and write it);
 * - empty: the things in someone's head going into the modules they chose, each where it belongs,
 *   and Croc, where his module is, as the one whose head it is;
 * - ask: something to ask the assistant for each module, and the assistant about to answer.
 * The pictures are examples, hidden from screen readers and never pressed: the title and the line
 * say what matters.
 *
 * Skip is always there, the button goes on (after the last card to the AI agent's page, where
 * connecting is done), and the arrow keys and a swipe go both ways. The cards are no pages of the
 * history: going back leaves the first start, as it does from the page that chooses the modules,
 * and the AI agent's pages (home.js connect) keep the history to themselves. `/?tour` shows it
 * again.
 */
import { el, clear } from '../suite/dom.js';
import { t } from '../suite/i18n.js';
import { icon } from '../suite/icons.js';
import { signature } from '../suite/ui.js';
import { AGENTS, agentMark } from '../suite/agents.js';
import { cards, swipe, STEPS } from './tour-layout.js';

/** How long an assistant stays joined to Work before the next one takes its place. */
const AGENT_MS = 1800;

/**
 * Where someone is among the first start's steps (tour-layout.js STEPS): those done ticked, this
 * one filled, the rest to come. The page that chooses the modules shows it too, at the first.
 */
export function trail(n) {
  return el('div', { class: 'work-tour__trail', role: 'img', 'aria-label': t('home.tour.step', { n, total: STEPS.length }) },
    STEPS.map((_, i) => el('span', { 'data-state': i + 1 < n ? 'done' : i + 1 === n ? 'now' : 'todo' },
      i + 1 < n ? icon('check') : String(i + 1))));
}

/* ------------------------------- the pictures ------------------------------- */

const moduleIcon = (module, size) => el('img', { src: module.icon, alt: '', width: size, height: size });

/**
 * Each card's picture, from its words (tour-layout.js cards) → `{ nodes }`, with `placed` to call
 * once they are on the page (what can only be measured there) and `every: [ms, fn]` for what it
 * keeps doing while it is shown.
 */
const PICTURES = {
  // Work, with the modules chosen, and an assistant: every one Work connects to, in turn.
  connect(card, { byMount, brand }) {
    const mark = el('span', { class: 'work-tour__mark' });
    const name = el('span', { class: 'work-tour__name' });
    const agent = el('div', { class: 'work-tour__peer' }, mark, name);
    let turn = 0;
    const wear = () => {
      const now = AGENTS[turn % AGENTS.length];
      clear(mark).append(agentMark(now.id));
      name.textContent = now.name;
    };
    wear();
    return {
      nodes: [el('div', { class: 'work-tour__link' },
        el('div', { class: 'work-tour__peer' },
          el('img', { class: 'work-tour__app', src: brand.icon, alt: '', width: 52, height: 52 }),
          el('span', { class: 'work-tour__name', text: brand.name }),
          el('span', { class: 'work-tour__mods' }, card.modules.map((mount) => moduleIcon(byMount.get(mount), 18)))),
        el('div', { class: 'work-tour__wire' },
          el('span', { class: 'work-tour__pulse' }), el('span', { class: 'work-tour__pulse work-tour__pulse--back' }),
          el('span', { class: 'work-tour__both' }, icon('eye'), icon('pen'))),
        agent)],
      every: [AGENT_MS, () => {
        turn += 1;
        wear();
        agent.classList.remove('work-tour__peer--in');
        void agent.offsetWidth;
        agent.classList.add('work-tour__peer--in');
      }],
    };
  },

  // A place for each module, saying what goes there, and over them the thoughts that fly in.
  empty(card, { byMount }) {
    const places = card.places.map((place, i) => {
      const module = byMount.get(place.mount);
      return el('li', { class: 'work-tour__place', style: { '--i': String(i) } },
        moduleIcon(module, 26),
        el('span', { class: 'work-tour__goes' }, el('strong', { text: module.name }), el('span', { text: t(place.goes) })));
    });
    const thoughts = card.places.map((place, i) => el('span', { class: 'work-tour__thought', style: { '--i': String(i) }, text: t(place.thought) }));
    const scene = el('div', { class: 'work-tour__empty' },
      el('ul', { class: 'work-tour__places' }, places), el('div', { class: 'work-tour__thoughts' }, thoughts));
    // How far each thought flies, from where it floats to its module's icon: the middle of each, measured
    // from the picture as they are laid out (what moves them, and a thought's tilt, don't count).
    const middle = (node) => {
      let x = node.offsetWidth / 2;
      let y = node.offsetHeight / 2;
      // Up to the picture, through whatever a browser takes for the box a node is placed in.
      for (let box = node; box && box !== scene; box = box.offsetParent) {
        x += box.offsetLeft;
        y += box.offsetTop;
      }
      return [x, y];
    };
    // Nothing in the picture moves until this is measured (the sheet waits for `data-ready`): a browser that
    // had already started a thought goes on painting the flight it knew then, to nowhere, whatever it is told
    // after. Measured again, it all starts again.
    const placed = () => {
      scene.removeAttribute('data-ready');
      thoughts.forEach((thought, i) => {
        const [fromX, fromY] = middle(thought);
        const [toX, toY] = middle(places[i].firstElementChild);
        thought.style.setProperty('--dx', `${Math.round(toX - fromX)}px`);
        thought.style.setProperty('--dy', `${Math.round(toY - fromY)}px`);
      });
      scene.setAttribute('data-ready', '');
    };
    if (card.faces) {
      // Croc, whose head it is. A Croc from before he had these faces: the card without him, as where he isn't.
      const croc = el('div', { class: 'work-tour__croc' });
      const gone = () => {
        if (!croc.isConnected) return;
        croc.remove();
        scene.removeAttribute('data-croc');
        placed();
      };
      croc.append(
        el('img', { class: 'work-tour__face work-tour__face--before', src: card.faces.before, alt: '', onError: gone }),
        el('img', { class: 'work-tour__face work-tour__face--after', src: card.faces.after, alt: '', onError: gone }));
      scene.prepend(croc);
      scene.setAttribute('data-croc', '');
    }
    return { nodes: [scene], placed };
  },

  // What to say to the assistant, a thing for each module beside its icon, and the assistant answering.
  ask(card, { byMount }) {
    return {
      nodes: [el('div', { class: 'work-tour__asks' },
        card.asks.map((ask, i) => el('div', { class: 'work-tour__ask', style: { '--i': String(i) } },
          moduleIcon(byMount.get(ask.mount), 18), el('p', { class: 'work-tour__say', text: t(ask.say) }))),
        el('div', { class: 'work-tour__reply', style: { '--i': String(card.asks.length) } },
          el('span', { class: 'work-tour__ai' }, icon('spark'), el('span', { text: t('kit.ai.title') })),
          el('span', { class: 'work-tour__typing' }, el('i'), el('i'), el('i'))))],
    };
  },
};

/* --------------------------------- the tour --------------------------------- */

/**
 * Shows the cards in place of the page, then `onward`; with no card to show, `onward` at once.
 * `brand` is Work as the home names it (`{ name, icon }`), `brandRow` its line at the top, and
 * `more` whether the AI agent's page follows (then the last button says so, not that Work starts).
 */
export function tour({ modules, brand, brandRow, more = false, onward }) {
  const deck = cards({ modules });
  if (!deck.length) {
    onward();
    return;
  }
  const byMount = new Map(modules.map((m) => [m.mount, m]));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let at = 0;
  let timer = 0;
  let path = trail(deck[0].n);
  // Croc's faces, asked for now: the card that shows them has them by then.
  for (const card of deck) for (const src of Object.values(card.faces || {})) new Image().src = src;

  const picture = el('div', { class: 'work-tour__pic', 'aria-hidden': 'true' });
  const title = el('h1');
  const text = el('p');
  const stage = el('div', { class: 'work-tour__stage' },
    picture, el('div', { class: 'work-home__intro', 'aria-live': 'polite' }, title, text));
  const back = el('button', { type: 'button', class: 'kit-icon-btn work-tour__back', 'aria-label': t('kit.back'), onClick: () => show(at - 1) }, icon('back'));
  const next = el('button', {
    type: 'button', class: 'kit-btn kit-btn--primary kit-btn--block work-home__go',
    onClick: () => (at < deck.length - 1 ? show(at + 1) : leave()),
  });
  const skip = el('button', { type: 'button', class: 'kit-btn kit-btn--quiet kit-btn--small work-tour__skip', text: t('home.tour.skip'), onClick: () => leave() });

  const keys = (ev) => {
    if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'ArrowRight') show(at + 1);
    else if (ev.key === 'ArrowLeft') show(at - 1);
  };
  /** What the picture on show kept doing stops with it. */
  const rest = () => {
    clearInterval(timer);
    timer = 0;
  };
  function leave() {
    rest();
    document.removeEventListener('keydown', keys);
    onward();
  }

  function show(i) {
    if (i < 0 || i >= deck.length) return;
    const from = at;
    at = i;
    const card = deck[i];
    const last = i === deck.length - 1;
    rest();
    const drawn = PICTURES[card.id](card, { byMount, brand });
    picture.dataset.card = card.id;
    clear(picture).append(...drawn.nodes);
    drawn.placed?.();
    // With reduced motion a picture stays as it starts: nothing takes turns in it.
    if (drawn.every && !still.matches) timer = setInterval(drawn.every[1], drawn.every[0]);
    title.textContent = t(card.title);
    text.textContent = t(card.text);
    const here = trail(card.n);
    path.replaceWith(here);
    path = here;
    back.disabled = i === 0;
    // The last card's button already leaves: Skip would say the same twice.
    skip.hidden = last;
    next.textContent = !last ? t('home.tour.next') : more ? t('home.tour.toConnect') : t('home.ai.done', { app: brand.name });
    // A card asked for comes in from the side it was asked from; the first is there with the page.
    if (i === from) return;
    stage.dataset.from = i < from ? 'back' : 'next';
    stage.classList.remove('work-tour__stage--in');
    void stage.offsetWidth;
    stage.classList.add('work-tour__stage--in');
  }

  const main = el('main', { class: 'work-home work-home--tour' },
    el('div', { class: 'work-tour__top' }, brandRow(), skip),
    stage,
    el('div', { class: 'work-home__end' }, el('div', { class: 'work-tour__steps' }, back, path), next),
    signature());

  // A finger's swipe, never a mouse's drag (that selects the words).
  let down = null;
  main.addEventListener('pointerdown', (ev) => { down = ev.isPrimary && ev.pointerType !== 'mouse' ? { x: ev.clientX, y: ev.clientY } : null; });
  main.addEventListener('pointercancel', () => { down = null; });
  main.addEventListener('pointerup', (ev) => {
    if (!down) return;
    const to = swipe(ev.clientX - down.x, ev.clientY - down.y);
    down = null;
    if (to) show(at + to);
  });
  document.addEventListener('keydown', keys);

  clear(document.body).append(main);
  window.scrollTo?.(0, 0);
  show(0);
  next.focus({ preventScroll: true });
}
