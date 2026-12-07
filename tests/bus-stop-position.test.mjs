import test from 'node:test';
import assert from 'node:assert/strict';
import position from '../dist/bus-stop-position.js';
const stops={a:['First',77,13],b:['Second',77.01,13],c:['Third',77.02,13]};
const fix={assignment:'trip',fixAt:980,longitude:77.0101,latitude:13};
const ids=['a','b','c'];
test('prefers a unique provider stop and suppresses ambiguous references',()=>{
 assert.deepEqual(position({...fix,reportedStop:'a'},ids,stops,1000),{index:0,reported:true});
 assert.equal(position({...fix,reportedStop:'b'},['b','a','b'],stops,1000),null);
});
test('labels proximity only for an unambiguous fresh fix on a matched trip',()=>{
 assert.deepEqual(position(fix,ids,stops,1000),{index:1,reported:false});
 for(const patch of [{longitude:77.4},{fixAt:900},{assignment:'route_only'}])
  assert.equal(position({...fix,...patch},ids,stops,1000),null);
 assert.equal(position(fix,['b','a','b'],stops,1000),null);
});
