import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import tt from '../dist/journeys.js';

const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name+'.json',import.meta.url)));
test('only platforms along a forward journey match, including loop routes',()=>{
 const routes=[['1','b',['A','B']],['2','a',['B','A']],['3','a',['A','C','A','B']]];
 const index=new Map([['A',[0,1,2]],['B',[0,1,2]]]);
 assert.deepEqual(tt.direct(['A'],['B'],routes,index).map(x=>x.idx),[0,2]);
 assert.equal(tt.direct(['B'],['A'],routes,index)[0].idx,1);
});
test('calendar windows and Monday night 25:00 are resolved on Tuesday',()=>{
 const tuesday=Date.UTC(2026,11,15)/86400000;
 const rows=[[20261214,20261214,1,86390,90000],[20261214,20261216,4,100,300]];
 assert.equal(tt.services(rows,tuesday,0).length,0);
 assert.deepEqual(tt.services(rows,tuesday,1).map(x=>tt.clock(x.at)),['01:00']);
 assert.equal(tt.nextTrips(rows,1,tuesday*86400+3601)[0].at,(tuesday+1)*86400+300);
 assert.deepEqual(tt.nextTrips(rows,1,(tuesday+2)*86400),[]);
});
test('each schedule matches the displayed pattern and a time for every stop in order',()=>{
 const routes=read('routes'),counts=read('schedule-counts');
 let total=0,patterns=0;
 for(let i=0;i<128;i++){
  for(const [index,[id,shape,trips]] of Object.entries(read('schedules/'+i))){
   const route=routes[index];
   assert.equal(id,route[3]);assert.equal(shape,route[4]);assert.equal(+index%128,i);
   assert.equal(trips.length,counts[index]);assert.ok(trips.length);
   for(const trip of trips){
    assert.equal(trip.length,route[2].length+3);
    assert.ok(trip.slice(3).every((time,i)=>!i||time>=trip[i+2]));
   }
   patterns++;total+=trips.length;
  }
 }
 assert.equal(patterns,routes.length);
 assert.equal(total,counts.reduce((a,b)=>a+b,0));
});
