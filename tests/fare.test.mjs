import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Fare from '../dist/fare.js';

const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name+'.json',import.meta.url)));
const route=['500-D','D',['A','B','C','D'],'r','s'];
const sample={
 start:20261109,end:20271109,prices:[null,6,15,40,70,325],
 patterns:{7:['r','s',route[2],Buffer.from([1,2,3,0,4,5]).toString('base64')]}
};
const price=(a,b,date=20261215,r=route,d=sample)=>Fare.lookup(d,7,r,a,b,date);

test('upper triangle returns the directional ticket, including missing and high prices',()=>{
 assert.deepEqual([price(0,1),price(0,2),price(0,3),price(1,2),price(1,3),price(2,3)],
                  [6,15,40,null,70,325]);
 for(const [a,b] of [[0,0],[1,0],[-1,2],[0,4],[1.5,2]])assert.equal(price(a,b),null);
});

test('unknown dates, mismatched routes, shapes, stop sequences and invalid payloads fail closed',()=>{
 assert.equal(price(0,3,'20261109'),40);
 assert.equal(price(0,3,20271109),40);
 for(const day of [20261108,20271110,20270230,undefined,null,'','2026-12-15']){
  assert.equal(Fare.lookup(sample,7,route,0,3,day),null);
 }
 for(const [index,value] of [[2,['A','C','B','D']],[3,'other'],[4,'reverse']]){
  const altered=route.slice();altered[index]=value;
  assert.equal(price(0,3,20261215,altered),null);
 }
 for(const blob of ['?','AA==','////////']){
  assert.equal(price(0,3,20261215,route,{...sample,patterns:{7:['r','s',route[2],blob]}}),null);
 }
 assert.equal(Fare.lookup(null,7,route,0,3,20261215),null);
});

test('failed fare requests can be retried and concurrent lookups share their shard',async()=>{
 let calls=0;
 globalThis.json=async path=>{
  assert.equal(path,'data/fares/7.json');
  if(++calls===1)throw Error('Interrupted');
  return sample;
 };
 try{
  const trip=()=>Fare.estimate(7,route,0,3,20261215);
  assert.equal(await trip(),null);
  assert.deepEqual(await Promise.all([trip(),trip()]),[40,40]);
  assert.equal(calls,2);
 }finally{delete globalThis.json}
});

test('every published fare matrix matches the route, shape, stop order and valid price indices',()=>{
 const routes=read('routes');
 for(let key=0;key<32;key++){
  const {prices,patterns}=read('fares/'+key);
  assert.equal(prices[0],null);
  for(const [idx,[rid,sid,ids,encoded]] of Object.entries(patterns)){
   const r=routes[idx];
   assert.equal(Number(idx)%32,key);
   assert.equal(rid,r[3]);assert.equal(sid,r[4]);assert.deepEqual(ids,r[2]);
   const bytes=Buffer.from(encoded,'base64');
   assert.equal(bytes.length,ids.length*(ids.length-1)/2);
   assert.ok(bytes.every(n=>n<prices.length));
  }
 }
});

test('paired GTFS quotes match 500-D and the two separate tickets via Corporation',()=>{
 const routes=read('routes');
 function quote(rid,shape,from,to){
  const i=routes.findIndex(row=>row[3]===rid&&row[4]===shape);
  assert.ok(i>=0);
  const r=routes[i];
  return Fare.lookup(read('fares/'+i%32),i,r,r[2].indexOf(from),r[2].indexOf(to),20261215);
 }
 assert.equal(quote('BMTC:547f8d325735','O8oSF0Jc','Ao1qentb','qg3wD8Qt'),40);
 assert.equal(quote('BMTC:1a7772ef6711','drssXZ5l','3Dm2tVIw','Tbsoljx0'),38);
 assert.equal(quote('BMTC:2ef674f25c41','MUSmPjEZ','Tbsoljx0','fSWVv82W'),69);
 assert.equal(quote('BMTC:fe988dd790a9','oYX1FPo6','Tbsoljx0','fSWVv82W'),null);
});
