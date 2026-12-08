/**
 * What the shell measures of itself, to compare on a real phone: `cw:switch` (a module chosen to its window painted, two frames later, and the
 * requests it made), `cw:mount:<module>`, `cw:link`, the frames of every gesture (moving a window,
 * resizing, carrying a row), the long tasks and the heap. Everything is in `window.__cw`; with
 * `?perf` a summary shows in a corner of the page. It costs nothing while nobody gestures: the
 * frame loop runs only during one.
 */
const data = { measures: [], frames: [], longTasks: [], heap: [] };
window.__cw = data;

let gestures = 0;
let lastFrame = 0;
function tick(now) {
  if (!gestures) return;
  if (lastFrame) data.frames.push(now - lastFrame);
  lastFrame = now;
  requestAnimationFrame(tick);
}

try {
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) data.longTasks.push({ at: Math.round(entry.startTime), ms: Math.round(entry.duration) });
  }).observe({ type: 'longtask', buffered: true });
} catch { /* not this browser */ }

const heap = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : '–');

export const shown = () => new URLSearchParams(window.location.search).has('perf');
let panel = null;
function paint() {
  if (!panel) return;
  const f = data.frames;
  const fps = f.length ? Math.round(1000 / (f.reduce((a, b) => a + b, 0) / f.length)) : '–';
  const worst = f.length ? Math.round(Math.max(...f)) : '–';
  panel.textContent = [
    ...data.measures.slice(-6).map((m) => `${m.name} ${m.ms} ms${m.requests != null ? ` · ${m.requests} req` : ''}`),
    `frames ${f.length} · ${fps} fps · worst ${worst} ms · long tasks ${data.longTasks.length}`,
    `heap ${heap()} MB`,
  ].join('\n');
}

export const perf = {
  mark: (name) => { try { performance.mark(name); } catch { /* not this browser */ } },
  /** From the mark of the same name to now; `extra` is kept with it (the requests, the module). */
  measure(name, extra = {}) {
    try {
      const m = performance.measure(name, name);
      data.measures.push({ name, ms: Math.round(m.duration * 10) / 10, ...extra });
      paint();
    } catch { /* no mark: nothing to measure */ }
  },
  /** A module chosen: measured when its window has painted, with the requests it took. */
  switched(module) {
    const before = performance.getEntriesByType('resource').length;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const asked = performance.getEntriesByType('resource').slice(before).map((e) => new URL(e.name).pathname);
      perf.measure('cw:switch', { requests: asked.length, code: asked.filter((p) => !p.includes('/api/')).length, module });
    }));
  },
  gesture(on) {
    gestures = on ? gestures + 1 : Math.max(0, gestures - 1);
    if (on && gestures === 1) { lastFrame = 0; requestAnimationFrame(tick); }
    if (!on) paint();
  },
  ready() {
    data.heap.push({ at: Math.round(performance.now()), mb: heap() });
    if (!shown() || panel) return;
    panel = document.createElement('pre');
    panel.className = 'cw-perf';
    panel.setAttribute('aria-hidden', 'true');
    document.body.append(panel);
    setInterval(paint, 1000);
  },
};
