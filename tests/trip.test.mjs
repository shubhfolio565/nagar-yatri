import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import trip from '../dist/trip.js';
import time from '../dist/journeys.js';
import fare from '../dist/fare.js';

const read=name=>JSON.parse(fs.readFileSync(new URL('../dist/data/'+name+'.json',import.meta.url)));
test('only the distance between the boarding and exit projections counts',()=>{
 const line=[[0,0],[.01,0],[.01,.01],[.02,.01]];
 const stops=[[.005,.0001],[.0101,.005]];
 const path=trip.clip(line,stops,0,1);
 assert.ok(Math.abs(path.meters-1111.95)<.1);
 assert.deepEqual(path.points,[[.005,0],[.01,0],[.01,.005]]);
 assert.equal(trip.clip(undefined,stops,0,1),null);
 assert.equal(trip.clip(line,stops,1,0),null);
 assert.equal(trip.clip(line,stops.reverse(),0,1),null);
 assert.equal(trip.clip(line,[[0,0],[.01,.1]],0,1),null);
});
test('ordered projections preserve a loop and repeated boarding stop',()=>{
 const line=[[0,0],[.01,0],[.01,.01],[0,0],[0,.01]];
 assert.deepEqual(trip.clip(line,line,3,4).points,line.slice(3));
 assert.deepEqual(trip.clip(line,line,0,4).points,line);
 const index=new Map([['A',[0]]]);
 assert.deepEqual(time.direct(['A'],['D'],[['1','D',['A','B','C','A','D']]],index),[{idx:0,a:3,b:4}]);
});
test('cross-midnight time includes the connection but no pre-boarding wait',()=>{
 const legs=[{at:85800,end:86500,path:{meters:1000},price:20},{at:86900,end:88200,path:{meters:1350},price:30}];
 assert.deepEqual(trip.totals(legs),{seconds:2400,km:2.35,fare:50});
 legs[1].path=null;legs[0].price=null;
 assert.deepEqual(trip.totals(legs),{seconds:2400,km:null,fare:null});
 legs[1].at=86600;
 assert.equal(trip.totals(legs).seconds,null);
 assert.equal(trip.totals([{}]).seconds,null);
});
test('published stop times, zones and shapes for Hebbala and Corporation',()=>{
 const routes=read('routes'),stops=read('stops'),day=Date.UTC(2026,11,16)/1000;
 function leg(idx,a,b,start){
  const route=routes[idx],ids=route[2],shape=route[4];
  const bucket=[...Buffer.from(shape)].reduce((s,b)=>s+b,0)%128;
  const path=trip.clip(read('shapes-'+bucket)[shape],ids.map(id=>stops[id].slice(1)),a,b);
  const run=time.nextTrips(read('schedules/'+idx%128)[idx][2],a,start)[0];
  return {at:run.at,end:run.start*86400+run.row[b+3],path,price:fare.lookup(read('fares/'+idx%32),idx,route,a,b,20261216)};
 }
 const direct=leg(1216,0,35,day);
 assert.equal(direct.price,40);assert.equal(Math.round(direct.path.meters),32958);
 const first=leg(1823,3,24,day),second=leg(8860,2,13,first.end+300);
 assert.equal(routes[1823][2][24],routes[8860][2][2]);
 assert.equal(time.clock(first.at),'07:04');assert.equal(time.clock(second.end),'09:25');
 assert.equal(second.at-first.end,949);
 const total=trip.totals([first,second]);
 assert.equal(total.fare,107);assert.equal(total.km.toFixed(1),'48.1');assert.equal(total.seconds,8439);
});
test('a later boarding can make a same-platform connection across midnight',()=>{
 const day=Date.UTC(2026,11,15)/1000;
 const legs=[{idx:1,a:0,b:1},{idx:2,a:0,b:1}];
 const rows=[[[20261215,20261215,2,50000,51000],[20261215,20261215,2,85000,86300]],
             [[20261216,20261216,4,30,200],[20261216,20261216,4,300,900]]];
 const choice=time.connection(legs,rows,day,true);
 assert.equal(choice[0].at,day+85000);
 assert.equal(choice[1].at,day+86700);
 assert.equal(trip.totals(choice).seconds,2300);
 assert.equal(time.connection(legs,rows,day+85100,true),null);
 assert.equal(time.connection(legs,[rows[0],[]],day,true),null);
 assert.equal(time.connection(legs,rows,day-86400,true),null);
});
