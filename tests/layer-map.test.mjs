// Run: node --test tests/*.test.mjs
// Checks every view of the real map and every move between two views.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { boxFor, depth, hashFor, move, viewFromHash } from '../assets/js/layer-map-state.js';

const yaml = readFileSync(new URL('../_data/map.yml', import.meta.url), 'utf8');
const parents = new Map();
let layer;
for (const [, indent, id] of yaml.matchAll(/^( +)- id: (\S+)$/gm)) {
  if (indent.length === 2) { layer = id; add(id, ''); } else add(`${layer}-${id}`, layer);
}
function add(id, parent) {
  assert.ok(!parents.has(id), `${id} is used twice`);
  parents.set(id, parent);
}
const views = ['', ...parents.keys()];

test('every view has its own address and survives a reload', () => {
  for (const view of views) assert.equal(viewFromHash(hashFor(view), parents), view);
  assert.equal(new Set(views.map(hashFor)).size, views.length);
});

test('an unknown address shows the drawing', () => {
  for (const hash of ['', '#', '#map', '#nope', '#memory-nope', '#toString']) assert.equal(viewFromHash(hash, parents), '');
});

test('going to the parent always reaches the drawing within two steps', () => {
  for (const view of views) assert.ok(depth(view, parents) <= 2);
});

test('every move is a zoom, a slide or nothing, and its box is in the outer view', () => {
  const opposite = { in: 'out', out: 'in', next: 'previous', previous: 'next' };
  for (const from of views) for (const to of views) {
    const kind = move(from, to, parents);
    if (from === to) { assert.equal(kind, null); continue; }
    assert.equal(move(to, from, parents), opposite[kind]);
    const box = boxFor(from, to, parents);
    assert.equal(box, boxFor(to, from, parents));
    if (box) assert.equal(parents.get(box), kind === 'in' ? from : to);
  }
});
