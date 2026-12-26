// Which view of the layer map is open. Pure: no page, clock or network, so
// tests/layer-map.test.mjs can check every state and every move.
//
// A view is a string: "" is the drawing, "memory" is a layer and "memory-notes"
// is a topic. The web address after "#" is the only place the current view is
// stored, so links, Back, reload and scripts all work the same way.

/** `parents` maps each view to the view around it. The drawing has none. */
export function viewFromHash(hash, parents) {
  const id = hash.replace(/^#/, '');
  return parents.has(id) ? id : '';
}

export const hashFor = view => '#' + (view || 'map');

export function depth(view, parents) {
  let steps = 0;
  for (let v = view; v !== ''; v = parents.get(v)) steps++;
  return steps;
}

/** "in" and "out" for a zoom, "next" and "previous" for a slide, null for no change. */
export function move(from, to, parents) {
  if (from === to) return null;
  const change = depth(to, parents) - depth(from, parents);
  if (change !== 0) return change > 0 ? 'in' : 'out';
  const order = [...parents.keys()];
  return order.indexOf(to) > order.indexOf(from) ? 'next' : 'previous';
}

/** The box that a zoom starts from or ends on: the inner view, seen from the outer one. */
export function boxFor(from, to, parents) {
  const kind = move(from, to, parents);
  if (kind !== 'in' && kind !== 'out') return null;
  const [outer, inner] = kind === 'in' ? [from, to] : [to, from];
  let box = inner;
  while (box !== '' && parents.get(box) !== outer) box = parents.get(box);
  return box || null;
}
