import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import sun from '../dist/daylight.js';
import {lampSites} from '../dist/groves.js';

const ist=(hour,day='12-15')=>Date.parse('2026-'+day+'T'+hour+':00+05:30');

test('Bengaluru uses the same instant on a device outside India',()=>{
 assert.deepEqual(sun.sample(ist('12:30')),{night:0,gold:0,dark:false});
 assert.deepEqual(sun.sample(ist('21:30')),{night:1,gold:0,dark:true});
 assert.deepEqual(sun.sample(ist('18:10')),sun.sample(Date.parse('2026-12-15T04:40:00-08:00')));
 assert.ok(sun.sample(ist('18:10')).dark);
 assert.equal(sun.sample(ist('18:10','06-21')).night,0);
 assert.ok(sun.sample(ist('19:30','06-21')).dark);
});

test('twilight is gradual in both directions without crossing local midnight',()=>{
 for(const day of ['03-21','06-21','12-15']){
  for(const morning of [true,false]){
   const start=ist(morning?'04:00':'16:00',day);
   let previous=morning?1:0,twilight=0;
   for(let i=0;i<240;i++){
    const {night,gold,dark}=sun.sample(start+i*60000);
    assert.ok(morning?night<=previous:night>=previous);
    assert.ok(Math.abs(previous-night)<.025);
    assert.ok(gold>=0&&night>=0&&gold+night<=1);
    assert.equal(dark,night>.5);
    if(night>0&&night<1)twilight++;
    previous=night;
   }
   assert.ok(twilight>45&&twilight<65);
   assert.equal(previous,morning?0:1);
  }
 }
});

test('resume after sunset updates the page once, with no animation timer over a sleeping tab',()=>{
 let now=ist('12:30'),minute,dark,changes=0;
 const handlers={},meta={};
 class Clock extends Date {static now(){return now}}
 const document={
  documentElement:{style:{setProperty(){}},toggleAttribute(key,value){if(key==='data-night')dark=value}},
  querySelector:()=>meta,addEventListener:(name,fn)=>handlers[name]=fn,
  dispatchEvent:event=>{assert.equal(event.type,'citylight');changes++}
 };
 runInNewContext(readFileSync('dist/daylight.js','utf8'),{Date:Clock,Event,document,window:document,
  setInterval(fn,delay){assert.equal(delay,60000);minute=fn}});
 assert.equal(dark,false);
 document.hidden=true;
 now=ist('20:00');minute();
 assert.equal(changes,0);
 document.hidden=false;handlers.visibilitychange();
 assert.equal(dark,true);
 assert.equal(meta.content,'#152039');
 minute();handlers.pageshow();
 assert.equal(changes,1);
 now=ist('10:00')+86400000;minute();
 assert.equal(dark,false);
 assert.equal(changes,2);
});

test('lamp spacing follows mapped roads, survives tile splits and excludes paths',()=>{
 const road=(a,b,kind='primary')=>({properties:{class:kind},
  geometry:{type:'LineString',coordinates:[[a,12.97],[b,12.97]]}});
 const lamps=(roads,limit=50)=>{
  const job=lampSites(roads,{x:0,y:0,span:650},limit);
  let step=job.next();
  while(!step.done)step=job.next();
  return step.value.map(s=>s.point.map(n=>n.toFixed(7)).join(',')).sort();
 };
 const whole=road(77.588,77.592);
 const expected=lamps([whole]);
 assert.ok(expected.length>=10);
 // Cross several pauses and still deduplicate the same physical road.
 assert.deepEqual(lamps(Array(130).fill(whole)),expected);
 assert.deepEqual(lamps([road(77.592,77.588)]),expected);
 assert.deepEqual(lamps([road(77.588,77.59),road(77.59,77.592),whole]),expected);
 assert.deepEqual(lamps([road(77.588,77.592,'path'),road(77.60,77.61)]),[]);
 assert.equal(lamps([whole],3).length,3);
});
