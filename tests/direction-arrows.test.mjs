import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../dist/direction-arrows.js',import.meta.url),'utf8');
const arrows = vm.runInNewContext(source+';routeArrows');
const a = ['West',77,13], b = ['East',77.02,13];
const shape = [[77,13],[77.01,13],[77.02,13]];

test('chevrons follow the stop order for forward and reverse shape storage',()=>{
 const east = arrows(shape,a,b), west = arrows(shape,b,a);
 assert.ok(east.length > 16);
 assert.equal(east[0].bearing,90);
 assert.equal(west[0].bearing,270);
 assert.equal(east[0].minZoom,13);
 assert.equal(east[1].minZoom,17);
 assert.equal(east[16].minZoom,13);
 assert.ok(west[0].point[0] > east[0].point[0]);
});

test('unmatched endpoints, loops and missing shapes omit arrows',()=>{
 assert.equal(arrows(null,a,b).length,0);
 assert.equal(arrows(shape,a,['Other',79,13]).length,0);
 assert.equal(arrows([...shape,shape[0]],a,a).length,0);
 assert.equal(arrows([[77,13],[77.0001,13]],a,a).length,0);
});
