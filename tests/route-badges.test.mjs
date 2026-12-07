import test from 'node:test';
import assert from 'node:assert/strict';
import badges from '../dist/route-badges.js';

test('reference route numbers keep their badge colors across route families', () => {
 const examples = new Map([
  ['#2563EB', ['201-G', '314-D', '333-E', 'SBS-1K', '319-J KMT-D41G', '5000', null, '']],
  ['#059669', ['V-335E', 'V-500D']],
  ['#0284C7', ['KIA-7A', ' kia-8a ']],
  ['#7C3AED', ['MF-5', '500-D', '500', '500CA']],
  ['#EA580C', ['KBS-1I', 'KBS-12HK', 'G-9']]
 ]);
 assert.deepEqual(Object.values(badges.palette).map(entry => entry.color), [...examples.keys()]);
 for (const [color, routes] of examples) {
  for (const route of routes) assert.equal(badges.forRoute(route).color, color, String(route));
 }
});
