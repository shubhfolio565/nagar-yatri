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

test('every family supplies readable small marker text on its actual fill',()=>{
 function luminance(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(c=>{
   const s=parseInt(c,16)/255;
   return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4;
  });
  return 0.2126*r+0.7152*g+0.0722*b;
 }
 for(const badge of Object.values(badges.palette)){
  const a=luminance(badge.color), b=luminance(badge.ink);
  assert.ok((Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)>=4.5,badge.label);
 }
});
