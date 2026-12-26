import test from 'node:test';
import assert from 'node:assert/strict';
import roadPosition from '../dist/road-position.js';

const fix = Object.freeze({longitude:77.59, latitude:12.97, bearing:0});
const north = 111195, east = north*Math.cos(fix.latitude*Math.PI/180);
const point = (x,y) => [fix.longitude+x/east, fix.latitude+y/north];
const lane = (x,kind='primary') => ({kind,line:[point(x,-40),point(x,40)]});

test('a close street may guide the marker without changing the source GPS', () => {
  const p = roadPosition(fix,[lane(7)]);
  assert.ok(Math.abs(p[0]-point(7,0)[0])<1e-10);
  assert.equal(p[1],fix.latitude);
  assert.deepEqual(roadPosition({...fix,bearing:180},[lane(7),lane(7)]),p);
  assert.equal(roadPosition(fix,[lane(10.01)]),null);
  assert.ok(roadPosition(fix,[lane(9.99)]));
});
test('missing headings, unsuitable paths and ambiguous parallel streets retain the fix', () => {
  assert.equal(roadPosition({...fix,bearing:null},[lane(5)]),null);
  assert.equal(roadPosition({...fix,bearing:90},[lane(6)]),null);
  assert.equal(roadPosition(fix,[lane(3,'path'),lane(4,'rail')]),null);
  assert.equal(roadPosition(fix,[lane(4),lane(-6)]),null);
  assert.equal(roadPosition(fix,[]),null);
  assert.equal(roadPosition(fix,[{kind:'minor',line:[point(0,0),point(0,0),point(10,0)]}]),null);
});
test('heading selects the right street at a crossing and never extends past a road end', () => {
  const crossing={kind:'secondary',line:[point(-20,2),point(20,2)]};
  assert.deepEqual(roadPosition(fix,[crossing,lane(-6)]),point(-6,0));
  assert.deepEqual(roadPosition({...fix,bearing:90},[crossing,lane(-6)]),point(0,2));
  assert.equal(roadPosition(fix,[{kind:'minor',line:[point(2,3),point(2,10)]}]),null);
});
