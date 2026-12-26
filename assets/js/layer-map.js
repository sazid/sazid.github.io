import { boxFor, hashFor, move, viewFromHash } from './layer-map-state.js';

// Shows one view of the layer map at a time. All text is already in the page.
// The address decides the view: a click only changes the part after "#".
const root = document.getElementById('layer-map');
const views = new Map([...root.querySelectorAll('[data-view]')].map(el => [el.dataset.view, el]));
const parents = new Map([...views].filter(([id]) => id).map(([id, el]) => [id, el.dataset.parent ?? '']));
const boxes = new Map([...root.querySelectorAll('[data-zoom]')].map(el => [el.dataset.zoom, el]));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let current = '';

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

// A ring is drawn by the element around its link. A topic grows into its card.
const shapeOf = id => root.querySelector(`[data-shape="${id}"]`) ?? boxes.get(id);
const sheetOf = id => views.get(id).querySelector('.sheet-card') ?? views.get(id);

// After a zoom out, focus returns to the box that was opened.
function focus(id, box) {
  (boxes.get(box) ?? views.get(id).querySelector('h2')).focus({ preventScroll: true });
  const { top } = root.getBoundingClientRect();
  if (top < 0 || top > innerHeight * 0.6) root.scrollIntoView({ block: 'start' });
}

async function zoom(from, to, kind) {
  const box = boxFor(from, to, parents);
  const outer = kind === 'in' ? from : to;
  const inner = kind === 'in' ? to : from;
  const named = [];
  const name = (el, value) => { el.style.viewTransitionName = value; named.push(el); };
  const clear = () => { for (const el of named.splice(0)) el.style.viewTransitionName = ''; };
  const page = document.documentElement.style;
  const paper = el => getComputedStyle(el).backgroundColor;
  const mark = side => {
    if (side === 'outer') {
      name(views.get(outer), 'map-scene');
      name(shapeOf(box), 'map-focus');
      const a = views.get(outer).getBoundingClientRect();
      const b = shapeOf(box).getBoundingClientRect();
      page.setProperty('--zoom-x', `${b.left + b.width / 2 - a.left}px`);
      page.setProperty('--zoom-y', `${b.top + b.height / 2 - a.top}px`);
      page.setProperty('--zoom-by', Math.min(a.width / b.width, 2.5).toFixed(2));
    } else {
      name(sheetOf(inner), 'map-focus');
      if (sheetOf(inner) !== views.get(inner)) name(views.get(inner), 'map-scene');
    }
  };

  const colours = [paper(box ? shapeOf(box) : root), paper(box ? sheetOf(inner) : root)];
  if (kind === 'out') colours.reverse();
  page.setProperty('--zoom-from', colours[0]);
  page.setProperty('--zoom-to', colours[1]);
  document.documentElement.dataset.zoom = kind;
  if (box) mark(kind === 'in' ? 'outer' : 'inner');
  else name(root, 'map-focus');
  const change = document.startViewTransition(() => {
    clear();
    show(to);
    if (box) mark(kind === 'in' ? 'inner' : 'outer');
    else name(root, 'map-focus');
    focus(to, kind === 'out' ? box : null);
  });
  // A second click during a zoom ends the first one, which rejects `ready`.
  change.ready.catch(() => {});
  await change.finished.catch(() => {});
  clear();
}

function follow() {
  const to = viewFromHash(location.hash, parents);
  const kind = move(current, to, parents);
  if (!kind) return;
  const from = current;
  const back = kind === 'out' ? boxFor(from, to, parents) : null;
  if (document.startViewTransition && !calm.matches) zoom(from, to, kind);
  else { show(to); focus(to, back); }
  current = to;
}

addEventListener('hashchange', follow);
addEventListener('keydown', event => {
  if (event.key === 'Escape' && current && !event.defaultPrevented) location.hash = hashFor(parents.get(current));
});

// A link such as /#memory opens that view at once, with no zoom.
current = viewFromHash(location.hash, parents);
show(current);
if (current) focus(current);
