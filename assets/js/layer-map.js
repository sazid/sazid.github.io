import { boxFor, hashFor, move, viewFromHash } from './layer-map-state.js';

// Shows one view of the layer map at a time. All text is already in the page.
// The address decides the view: a click only changes the part after "#".
const root = document.getElementById('layer-map');
const views = new Map([...root.querySelectorAll('[data-view]')].map(el => [el.dataset.view, el]));
const parents = new Map([...views].filter(([id]) => id).map(([id, el]) => [id, el.dataset.parent ?? '']));
const boxes = new Map([...root.querySelectorAll('[data-zoom]')].map(el => [el.dataset.zoom, el]));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ZOOM_MS = 460;
const SLIDE_MS = 380;
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
let current = '';
let running = null;   // { from, to, animations, end } while something moves

for (const [id, box] of boxes) box.setAttribute('href', hashFor(id));
document.documentElement.classList.add('has-zoom');

// The drawing keeps its place while it is hidden, so the page does not move.
function show(id) {
  for (const [key, el] of views) {
    if (key === '') el.inert = id !== '';
    else el.hidden = key !== id;
  }
  root.classList.toggle('is-open', id !== '');
}

// After a zoom out, focus returns to the box that was opened.
function focus(id, box, behavior) {
  (boxes.get(box) ?? views.get(id).querySelector('h2')).focus({ preventScroll: true });
  const { top } = root.getBoundingClientRect();
  if (top < 0 || top > innerHeight * 0.6) root.scrollIntoView({ block: 'start', behavior });
}

// ── Movement ────────────────────────────────────────────────────────────────
// Only `transform` and `opacity` change, so the browser does no layout and no
// painting between the first and the last frame.

// A ring is drawn by the element around its link. A topic grows into its card.
const shapeOf = id => root.querySelector(`[data-shape="${id}"]`) ?? boxes.get(id);
const sheetOf = id => views.get(id).querySelector('.sheet-card') ?? views.get(id);
const paint = el => getComputedStyle(el).backgroundColor;

function place(el) {
  const outer = root.getBoundingClientRect();
  const { left, top, width, height } = el.getBoundingClientRect();
  return { x: left - outer.left, y: top - outer.top, width, height };
}

const put = (x, y, scaleX, scaleY = scaleX) => `translate(${x}px, ${y}px) scale(${scaleX}, ${scaleY})`;

// Like a camera that moves to the box. The box, the paper and the inner view have
// the same position and width in every frame, so they look like one thing.
function zoom(outerId, innerId, box, kind) {
  const outer = views.get(outerId);
  const inner = views.get(innerId);
  const small = place(shapeOf(box));
  const large = place(sheetOf(innerId));
  const grow = large.width / small.width;
  const shrink = 1 / grow;

  const paper = document.createElement('div');
  paper.className = 'paper';
  paper.style.cssText = `left:0;top:0;width:${large.width}px;height:${large.height}px;background:${paint(sheetOf(innerId))}`;
  if (sheetOf(innerId) !== inner) root.style.setProperty('--moving-under', paint(inner));
  root.append(paper);
  outer.classList.add('is-outer');
  inner.classList.add('is-clear');
  outer.style.transformOrigin = inner.style.transformOrigin = '0 0';

  const tracks = [
    [outer, put(0, 0, 1), put(large.x - small.x * grow, large.y - small.y * grow, grow)],
    [paper, put(small.x, small.y, shrink, small.height / large.height), put(large.x, large.y, 1)],
    [inner, put(small.x - large.x * shrink, small.y - large.y * shrink, shrink), put(0, 0, 1)],
  ];
  // [element, start of the fade, end of the fade, opacity before, opacity after]
  const fades = kind === 'in'
    ? [[outer, 0.05, 0.5, 1, 0], [paper, 0, 0.22, 0, 1], [inner, 0.08, 0.5, 0, 1]]
    : [[outer, 0, 0.35, 0, 1], [paper, 0.2, 0.6, 1, 0], [inner, 0, 0.3, 1, 0]];
  return [
    ...tracks.map(([el, start, end]) => el.animate(
      { transform: kind === 'in' ? [start, end] : [end, start] },
      { duration: ZOOM_MS, easing: EASE, fill: 'both' })),
    ...fades.map(([el, start, end, before, after]) => el.animate(
      { opacity: [before, before, after, after], offset: [0, start, end, 1] },
      { duration: ZOOM_MS, fill: 'both' })),
  ];
}

function slide(from, to, kind) {
  const width = root.getBoundingClientRect().width * (kind === 'next' ? 1 : -1);
  root.style.setProperty('--moving-under', paint(views.get(to)));
  views.get(from).classList.add('is-sliding', 'is-outer');
  views.get(to).classList.add('is-sliding');
  const cards = [[from, 0, -width], [to, width, 0]].map(([id, start, end]) => {
    const card = sheetOf(id);
    if (card !== views.get(id)) card.style.background = paint(boxes.get(id));
    return card.animate({ transform: [`translateX(${start}px)`, `translateX(${end}px)`] },
      { duration: SLIDE_MS, easing: EASE, fill: 'both' });
  });
  return cards;
}

function start(from, to, kind) {
  views.get(from).hidden = views.get(to).hidden = false;
  const box = boxFor(from, to, parents);
  const animations = box
    ? zoom(...(kind === 'in' ? [from, to] : [to, from]), box, kind)
    : slide(from, to, kind);
  root.classList.add('is-moving');
  const run = {
    from, to, animations,
    end() {
      if (running !== run) return;
      running = null;
      show(run.to);
      for (const animation of animations) animation.cancel();
      root.querySelector('.paper')?.remove();
      root.classList.remove('is-moving');
      root.style.removeProperty('--moving-under');
      for (const id of [from, to]) {
        views.get(id).classList.remove('is-outer', 'is-clear', 'is-sliding');
        views.get(id).style.transformOrigin = '';
        sheetOf(id).style.background = '';
      }
    },
  };
  running = run;
  watch(run);
}

function watch(run) {
  Promise.all(run.animations.map(animation => animation.finished)).then(run.end, () => {});
}

function follow() {
  const from = current;
  const to = viewFromHash(location.hash, parents);
  const kind = move(from, to, parents);
  if (!kind) return;
  current = to;
  const back = kind === 'out' ? boxFor(from, to, parents) : null;

  if (calm.matches) {
    running?.end();
    show(to);
    focus(to, back);
    return;
  }
  // Going back in the middle of a zoom turns it around from where it is.
  if (running?.from === to && running.to === from) {
    [running.from, running.to] = [to, from];
    for (const animation of running.animations) animation.reverse();
    watch(running);
  } else {
    running?.end();
    start(from, to, kind);
  }
  views.get('').inert = to !== '';
  focus(to, back, 'smooth');
}

addEventListener('hashchange', follow);
addEventListener('resize', () => running?.end());
addEventListener('keydown', event => {
  if (event.key === 'Escape' && current && !event.defaultPrevented) location.hash = hashFor(parents.get(current));
});

// A link such as /#memory opens that view at once, with no zoom.
current = viewFromHash(location.hash, parents);
show(current);
if (current) focus(current);
