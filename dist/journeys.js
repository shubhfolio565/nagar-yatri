// Service days are in Asia/Kolkata (no daylight saving). Keep GTFS 24:xx times
// on the day they originated, then move them to the correct local calendar day.
const Timetable=(()=>{
 const DAY=86400, IST=19800, cache=new Map();
 const now=()=>Math.floor(Date.now()/1000)+IST;
 const pad=n=>String(n).padStart(2,'0');
 const clock=t=>pad(Math.floor(t/3600)%24)+':'+pad(Math.floor(t/60)%60);
 const dayText=d=>new Date(d*86400000).toLocaleDateString('en-IN',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short'});
 function services(rows,day,pos){
  const list=[];
  for(const start of [day-1,day]){
   const date=new Date(start*86400000);
   const ymd=Number(date.toISOString().slice(0,10).replaceAll('-',''));
   const flag=1<<((date.getUTCDay()+6)%7);
   for(const row of rows){
    if(row[0]>ymd || row[1]<ymd || !(row[2]&flag))continue;
    const at=start*DAY+row[pos+3];
    if(at>=day*DAY && at<(day+1)*DAY)list.push({at,row,start});
   }
  }
  return list.sort((a,b)=>a.at-b.at);
 }
 async function read(index){
  const key=index%128;
  if(!cache.has(key)){
   const response=json('data/schedules/'+key+'.json').catch(err=>{cache.delete(key);throw err});
   cache.set(key,response);
   if(cache.size>24)cache.delete(cache.keys().next().value);
  }
  const entry=(await cache.get(key))[index],route=routes[index];
  if(!entry || entry[0]!==route[3] || entry[1]!==route[4] || entry[2].some(r=>r.length!==route[2].length+3))throw Error('Route mismatch');
  return entry[2];
 }
 function node(tag,text,cls){
  const element=document.createElement(tag);
  if(text!=null)element.textContent=text;
  if(cls)element.className=cls;
  return element;
 }
 function nextTrips(rows,pos,time){
  const day=Math.floor(time/DAY);
  for(let i=0;i<=7;i++){
   const runs=services(rows,day+i,pos).filter(t=>t.at>=time);
   if(runs.length)return runs;
  }
  return [];
 }
 const dateTime=(t,day)=> (Math.floor(t/DAY)===day?'':dayText(Math.floor(t/DAY))+' · ')+clock(t);
 function display(box,index,pos,bus=false){
  const route=routes[index],ids=route[2],places=ids.map(id=>stops[id][0]);
  const key=index+'-'+pos;
  if(box.firstElementChild?.dataset.key===key)return;
  const details=node('details');details.dataset.key=key;
  const summary=node('summary','Loading schedule…');details.append(summary);box.replaceChildren(details);
  const point=node('select'),date=node('select'),times=node('div',null,'times'),selected=node('div');
  point.setAttribute('aria-label','Timetable stop');date.setAttribute('aria-label','Service date');
  places.forEach((name,i)=>point.add(new Option((i+1)+'. '+name,i)));
  point.value=String(pos);
  const day=Math.floor(now()/DAY);
  for(let i=0;i<8;i++)date.add(new Option(i?dayText(day+i):'Today · '+dayText(day),day+i));
  read(index).then(rows=>{
   if(!details.isConnected)return;
   // Keep the native selects mounted so changing a stop or date retains focus.
   const start=node('p',null,'schedule-at'),count=node('p');
   details.append(start,point,date,count,times,node('p','Approximate timetable from Reclaim / Vonter. Some stop times are interpolated. Live arrivals are unavailable.','time-note'),selected);
   function render(){
    const indexAt=Number(point.value),dayAt=Number(date.value),ts=now();
    const runs=services(rows,dayAt,indexAt);
    function updateSummary(){
     const time=now(),today=Math.floor(time/DAY);
     const next=dayAt===today?nextTrips(rows,indexAt,time)[0]:runs[0];
     summary.textContent=(bus?'Route timetable':'Schedule')+' · '+(next?dateTime(next.at,today)+' IST':'No scheduled service');
    }
    updateSummary();
    details.updateSummary=updateSummary;
    start.textContent=(indexAt===ids.length-1?'Arrivals at ':'From ')+places[indexAt]+(bus?' · Route timetable only':'');
    count.textContent=runs.length?runs.length+' scheduled · '+clock(runs[0].at)+' – '+clock(runs.at(-1).at)+' IST':'No scheduled service on this date.';
    times.replaceChildren();selected.replaceChildren();
    let focus;
    function choose(run,target){
     focus?.setAttribute('aria-pressed','false');focus=target;focus.setAttribute('aria-pressed','true');
     selected.replaceChildren(node('h3','Scheduled stop times · IST'));
     const list=node('ol',null,'trip-times');
     for(const [i,name] of places.entries()){
      const item=node('li',name);
      if(i===indexAt)item.className='chosen';
      const at=run.start*DAY+run.row[i+3];
      item.append(node('time',dateTime(at,dayAt)));list.append(item);
     }
     selected.append(list);
    }
    const next=runs.find(r=>r.at>=ts) || runs[0];
    for(const run of runs){
     const b=button(times,clock(run.at),()=>choose(run,b));
     b.setAttribute('aria-pressed','false');
     if(run===next)choose(run,b);
    }
    if(details.open && focus)times.scrollTop=focus.offsetTop;
   }
   point.onchange=date.onchange=render;
   details.ontoggle=()=>{if(details.open){
    const active=times.querySelector('[aria-pressed=true]');
    if(active)times.scrollTop=active.offsetTop;
   }};
   render();
  }).catch(()=>{
   details.replaceChildren(node('summary','Schedule unavailable'));
   button(details,'Retry timetable',()=>{box.replaceChildren();display(box,index,pos,bus)});
  });
 }
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 // A stop name may be shared by opposite platforms. Only consider patterns
 // whose actual platform IDs occur in travel order.
 function direct(from,to,records,byStop){
  const ends=new Set(to),found=new Map();
  for(const origin of from)for(const idx of byStop.get(origin)||[]){
   const ids=records[idx][2];
   let a=ids.indexOf(origin);
   const b=ids.findIndex((id,i)=>i>a && ends.has(id));
   if(b>0)a=ids.lastIndexOf(origin,b-1);
   if(a>=0 && b>a && (!found.has(idx)||b-a<found.get(idx).b-found.get(idx).a))found.set(idx,{idx,a,b});
  }
  return [...found.values()].sort((l,r)=>(l.b-l.a)-(r.b-r.a));
 }
 function transfers(from,to){
  const mid=new Map(),end=new Set(to),paths=new Map();
  for(const origin of from)for(const idx of routesByStop.get(origin)||[]){
   const ids=routes[idx][2];let a=ids.indexOf(origin);
   for(let b=a+1;b<ids.length;b++){
    if(ids[b]===origin){a=b;continue}
    const old=mid.get(ids[b]);
    if(!old || b-a<old.b-old.a)mid.set(ids[b],{idx,a,b});
   }
  }
  for(const dest of end)for(const idx of routesByStop.get(dest)||[]){
   const ids=routes[idx][2];let b=ids.lastIndexOf(dest);
   for(let a=b-1;a>=0;a--){
    if(ids[a]===dest){b=a;continue}
    const first=mid.get(ids[a]);
    if(!first || first.idx===idx)continue;
    const score=first.b-first.a+b-a,key=routes[first.idx][0]+'|'+routes[idx][0]+'|'+ids[a];
    if(!paths.has(key)||score<paths.get(key).score)paths.set(key,{score,legs:[first,{idx,a,b}]});
   }
  }
  return [...paths.values()].sort((a,b)=>a.score-b.score).map(x=>x.legs);
 }
 // Try later departures on the first available boarding day too. The
 // earliest bus may arrive long before the connecting route starts running.
 function connection(pattern,rows,start,fixedDay){
  const [first,next]=pattern,day=Math.floor(start/DAY),departures=new Map();
  function ride(leg,run){
   return {...leg,run,at:run.at,end:run.start*DAY+run.row[leg.b+3]};
  }
  for(const run of nextTrips(rows[0],first.a,start)){
   if(fixedDay && run.at>=(day+1)*DAY)return null;
   const board=ride(first,run);
   if(board.end<=board.at)continue;
   if(!next)return [board];
   const earliest=board.end+300,latest=board.end+7200;
   for(let d=Math.floor(earliest/DAY);d<=Math.floor(latest/DAY);d++){
    if(!departures.has(d))departures.set(d,services(rows[1],d,next.a));
    for(const departure of departures.get(d)){
     if(departure.at<earliest)continue;
     if(departure.at>latest)break;
     const change=ride(next,departure);
     if(change.end>change.at)return [board,change];
    }
   }
  }
  return null;
 }
 function init(){
  const modal=$('planner'),from=$('origin'),to=$('destination'),matches=$('trip-matches'),list=$('journeys');
  setInterval(()=>{
   for(const element of document.querySelectorAll('.schedule details'))element.updateSummary?.();
  },60000);
  let names,platformNames,request=0,counts,matchField;
  function indexStops(){
   if(!names && routes.length){
    names=new Map();
    for(const [id,[name]] of Object.entries(stops)){
     if(!routesByStop.has(id)|| name==='Bus stop')continue;
     if(!names.has(name))names.set(name,[]);
     names.get(name).push(id);
    }
    // Opposite platforms can share a name. Separate distant namesakes
    // so a search or a nearby-stop selection cannot silently cross town.
    platformNames=new Map();
    for(const [name,ids] of [...names]){
     const groups=[];
     for(const id of ids){
      const near=groups.find(group=>group.every(other=>Trip.meters(stops[id].slice(1),stops[other].slice(1))<=800));
      if(near)near.push(id);else groups.push([id]);
     }
     if(groups.length>1)names.delete(name);
     for(const group of groups){
      let text=name;
      if(groups.length>1){
       const [number,head]=routes[routesByStop.get(group[0])[0]];
       text+=' · '+number+' toward '+head;
       if(names.has(text))text+=' · '+group[0];
       names.set(text,group);
      }
      for(const id of group)platformNames.set(id,text);
     }
    }
   }
  }
  function lookup(text){
   const key=normalize(text);
   return key?[...names.keys()].filter(name=>normalize(name).includes(key)).sort((a,b)=>a.length-b.length):[];
  }
  const duration=t=>t==null?'Time unavailable':Math.ceil(t/60)+' min';
  const amount=n=>n==null?'Fare unavailable':'Est. ₹'+n;
  const distance=km=>km==null?'Distance unavailable':(km<.05?'<0.1':km.toFixed(1))+' km';
  const today=()=>Math.floor(now()/DAY);
  const date=$('trip-day');
  function days(){
   const value=date.value;
   date.replaceChildren();
   for(let i=0;i<=7;i++)date.add(new Option(i?dayText(today()+i):'Leave now',today()+i));
   if(+value>today())date.value=value;
  }
  function badge(idx){
   const label=node('strong',routes[idx][0],'route-number');
   RouteBadges.apply(label,RouteBadges.forRoute(routes[idx][0]));
   return label;
  }
  function option(field,name,info){
   matchField=field;
   const item=button(matches,name,()=>{
    field.value=name;matches.replaceChildren();
    if(field===from && !to.value)to.focus();else $('find-trips').focus();
   });
   if(info)item.append(node('span',info,'time-note'));
  }
  function suggest(field){
   matches.replaceChildren();indexStops();
   if(!names || !field.value.trim() || names.has(field.value))return;
   const candidates=lookup(field.value);
   for(const name of candidates.slice(0,8)){
    const lines=[...new Set(names.get(name).flatMap(id=>routesByStop.get(id)).map(i=>routes[i][0]))];
    option(field,name,lines.slice(0,3).join(' · ')+(lines.length>3?' +'+(lines.length-3):''));
   }
   if(!matches.childNodes.length)matches.textContent='No matching stop. Try a shorter name.';
  }
  $('near-origin').onclick=async()=>{
   const ticket=++request;
   list.replaceChildren();matches.textContent='Finding nearby stops…';
   await timetableReady;indexStops();
   const active=()=>modal.open && ticket===request;
   const fail=()=>{if(active)matches.textContent='Location unavailable. Enter your starting stop instead.'};
   if(!names || !navigator.geolocation)return fail();
   navigator.geolocation.getCurrentPosition(({coords})=>{
    if(!active())return;
    if(coords.accuracy>1000)return fail();
    const here=[coords.longitude,coords.latitude];
    const near=[...names].map(([name,ids])=>[name,Math.min(...ids.map(id=>Trip.meters(here,stops[id].slice(1))))])
      .filter(([,m])=>m<2000).sort((a,b)=>a[1]-b[1]).slice(0,5);
    matches.textContent=near.length?'Choose a starting stop · straight-line distances':'No stops within 2 km. Enter a stop name.';
    for(const [name,m] of near)option(from,name,Math.round(m)+' m');
   },fail,{timeout:8000,maximumAge:60000});
  };
  async function schedule(pattern,start,day){
   const rows=await Promise.all(pattern.map(l=>read(l.idx)));
   return connection(pattern,rows,start,day!==today());
  }
  async function measure(legs){
   await Promise.all(legs.map(async leg=>{
    const {idx,a,b,at}=leg,ids=routes[idx][2];
    const date=at?new Date(at*1000).toISOString().slice(0,10).replaceAll('-',''):null;
    const [price,points]=await Promise.all([
     date?Fare.estimate(idx,sourceRoutes[idx],a,b,date):null,
     shapePoints(routes[idx][4]).catch(()=>null)
    ]);
    leg.price=price;
    leg.path=Trip.clip(points,ids.map(id=>stops[id].slice(1)),a,b);
    leg.color=RouteBadges.forRoute(routes[idx][0]).color;
    leg.board=ids[a];leg.exit=ids[b];
   }));
   return Trip.totals(legs);
  }
  function detailsFor(legs,total,back){
   const box=$('itinerary'),day=legs[0].at?Math.floor(legs[0].at/DAY):today();
   box.replaceChildren();
   $('summary').replaceChildren(node('h2',duration(total.seconds)+' · '+(legs.length===1?'Direct':'1 change')));
   const head=node('div',null,'cost-line');
   head.append(node('strong',amount(total.fare)+' · '+distance(total.km)));
   button(head,'Back to trips',back);
   box.append(head);
   if(legs[0].at)box.append(node('div',(day===today()?'Today':dayText(day))+' · Scheduled in IST','time-note'));
   else box.append(node('div','Schedule unavailable','time-note'));
   const stamp=t=>t?dateTime(t,day):'';
   const timeline=node('ol',null,'ride-steps');
   box.append(timeline);
   function step(verb,id,at,leg){
    const item=node('li'),title=node('div');
    title.append(node('strong',verb+' · '+stops[id][0]),node('time',stamp(at)));
    item.style.setProperty('--leg',leg.color);item.append(title);timeline.append(item);
    return item;
   }
   for(const [i,leg] of legs.entries()){
    const {idx,at,end,board,exit,a,b,run}=leg;
    const item=step(i?'Change':'Board',board,i?legs[i-1].end:at,leg);
    if(i)item.append(node('small',duration(at-legs[i-1].end)+' wait · board at '+stamp(at)));
    item.append(badge(idx),document.createTextNode(' toward '+routes[idx][1]));
    if(i===legs.length-1)step('Get off',exit,end,leg);
   }
   if(legs.some(l=>!l.path))box.append(node('p','Part of the route line is unavailable. Check the stop list.','time-note'));
   const stopsView=node('details');stopsView.append(node('summary','View stops'));
   for(const leg of legs){
    const {idx,a,b,run}=leg;
    const route=routes[idx],items=node('ol',null,'trip-times');
    stopsView.append(badge(idx),items);
    for(let i=a;i<=b;i++){
     const row=node('li',stops[route[2][i]][0]);
     if(run)row.append(node('time',stamp(run.start*DAY+run.row[i+3])));
     items.append(row);
    }
    button(stopsView,route[0]+' · Full route and timetable',()=>{
     navigate(()=>selectRoute(idx));
     const note=$('leg-note');
     note.hidden=false;note.textContent=stops[leg.board][0]+' → '+stops[leg.exit][0]+' · '+(b-a)+' stops';
     for(const [i,item] of Array.from($('stops').children).entries()){
      if(i>=a && i<=b)item.classList.add('trip-leg');
      if(i===a || i===b){
       item.dataset.endpoint=i===a?'Board':'Get off';
       item.append(node('span',item.dataset.endpoint,'endpoint'));
      }
     }
     display($('schedule'),idx,a);
     if(!$('live').checked){$('demo').checked=false;$('live').checked=true;toggleFleet()}
    });
   }
   const info=node('details');info.append(node('summary','Fares and schedule'));
   for(const leg of legs)info.append(node('p',routes[leg.idx][0]+' · '+amount(leg.price)+' · '+distance(leg.path?leg.path.meters/1000:null)+' · '+duration(leg.run?leg.end-leg.at:null)));
   info.append(node('p','Estimated adult single tickets, one per bus. No concessions or passes. Confirm with the conductor.'),
    node('p','Scheduled times in IST include transfer waits. Some times are interpolated. They are not live predictions.'));
   const source=node('a','Reclaim / Vonter timetable and fare rules · 9 Nov 2026');
   source.href='https://github.com/Vonter/bmtc-gtfs';source.target='_blank';source.rel='noopener';info.append(source);
   box.append(stopsView,info);box.scrollTop=0;
  }
  function cardFor(legs,total){
   const card=node('div',null,'journey'),first=legs[0],last=legs.at(-1);
   const view=button(card,'',()=>{
    if(first.at && first.at<now()){run();return}
    modal.close();
    showItinerary(legs,()=>detailsFor(legs,total,()=>history.back()),()=>{
     modal.showModal();
     if(first.at && first.at<now())run();else view.focus();
    });
   });
   view.className='route-choice';
   const title=node('span',null,'trip-line');
   title.append(badge(first.idx));
   if(legs.length>1)title.append(' → ',badge(last.idx));
   title.append(node('b',duration(total.seconds)));
   view.append(title,node('span','Toward '+routes[first.idx][1]+(legs.length>1?' · Change at '+stops[first.exit][0]:' · Direct')),
    node('span',first.at?dateTime(first.at,today())+' → '+dateTime(last.end,Math.floor(first.at/DAY))+' · Scheduled':'Schedule unavailable','journey-time'));
   const bottom=node('span',null,'trip-line');
   bottom.append(node('strong',amount(total.fare)+' · '+distance(total.km)),node('b','Show route ›'));
   view.append(bottom);
   for(const {idx} of legs){
    const [number,,,rid,shape]=routes[idx];
    const recent=v=>v.routeId===rid && v.shapeId===shape && v.direction===sourceRoutes[idx][1] && v.freshness==='fresh' && v.fixAt<=Date.now()/1000 && v.fixAt>=Date.now()/1000-90;
    const buses=radar?.reports()?.filter(recent);
    if(!buses?.length)continue;
    const live=node('details');
    live.append(node('summary',buses.length+' recent '+number+(buses.length===1?' report':' reports')),node('p','Buses may already have passed your stop.','time-note'));
    for(const bus of buses)button(live,'Bus '+bus.id,()=>{
     const report=radar?.reports()?.find(v=>v.id===bus.id && recent(v));
     if(!report){run();return}
     modal.close();radar.select(report);
    });
    card.append(live);
   }
   return card;
  }
  async function run(){
   const ticket=++request;
   const active=()=>ticket===request && modal.open;
   await timetableReady;
   if(!active())return;
   indexStops();matches.replaceChildren();
   if(!names){list.textContent='Timetable unavailable. Retry from the map search.';return}
   for(const field of [from,to]){
    if(!names.has(field.value)){
     const candidates=lookup(field.value);
     if(candidates.length===1 || (candidates[0] && normalize(candidates[0])===normalize(field.value)))field.value=candidates[0];
     else {list.textContent='Choose a '+(field===from?'starting stop.':'destination stop.');field.focus();suggest(field);return}
    }
   }
   if(from.value===to.value){list.textContent='Choose two different stops.';return}
   list.textContent='Finding buses…';
   counts??=await json('data/schedule-counts.json').catch(()=>null);
   if(!active())return;
   const a=names.get(from.value),b=names.get(to.value);
   const single=direct(a,b,routes,routesByStop);
   if(counts)single.sort((a,b)=>counts[b.idx]-counts[a.idx]);
   let queue=single.map(l=>[l]),changes=false,errors=0,shown=0;
   const seen=new Set(),pending=[],unknown=[];
   const day=Math.max(+date.value,today()),start=Math.max(day*DAY,now());
   const key=legs=>legs.map(l=>routes[l.idx][0]).join('|');
   const status=node('p','Checking scheduled departures…','time-note');
   list.replaceChildren(status);
   async function more(){
    status.textContent='Checking scheduled departures…';
    let checked=0;
    while(pending.length<3 && checked<24){
     if(!queue.length){
      if(shown || pending.length || changes || unknown.length)break;
      queue=transfers(a,b);changes=true;
      if(!queue.length)break;
     }
     const batch=queue.splice(0,8).filter(l=>!seen.has(key(l)));
     checked+=8;
     const available=await Promise.all(batch.map(async legs=>{
      try{return await schedule(legs,start,day)}
      catch{errors++;if(legs.length===1)unknown.push(legs);return null}
     }));
     if(!active())return;
     for(const legs of available.filter(Boolean).sort((x,y)=>x.at(-1).end-y.at(-1).end)){
      if(!seen.has(key(legs))){seen.add(key(legs));pending.push(legs)}
     }
     queue=queue.filter(l=>!seen.has(key(l)));
    }
    if(!shown && !pending.length && !queue.length && unknown.length){
     for(const legs of unknown)if(!seen.has(key(legs))){seen.add(key(legs));pending.push(legs)}
    }
    const chunk=pending.splice(0,3),totals=await Promise.all(chunk.map(measure));
    if(!active())return;
    // Similar arrival times are common for ordinary and express patterns.
    // If they tie, show the lower known ticket estimate first.
    const cards=chunk.map((legs,i)=>({legs,total:totals[i]}))
     .sort((x,y)=>x.legs.at(-1).end-y.legs.at(-1).end || (x.total.fare??Infinity)-(y.total.fare??Infinity))
     .map(({legs,total})=>cardFor(legs,total));
    list.append(...cards);
    if(shown)cards[0]?.firstElementChild.focus();
    shown+=chunk.length;
    status.textContent=shown?(changes && !unknown.length?'One change · 5–120 min between buses · IST':'Times in IST · Check the boarding side'):'No direct or one-change trip found. Try a different stop or day.';
    if(!shown && queue.length)status.textContent='No matching departure in this group. Check more options.';
    if(errors)status.append(' Some timetables are unavailable. Try again.');
    if(queue.length || pending.length){
     const n=button(list,'More options',()=>{n.remove();more()});n.className='more';
    }
   }
   await more();
  }
  date.onchange=()=>{if(from.value&&to.value)run()};
  $('plan').onclick=()=>{
   document.querySelector('.map-key').open=false;$('results').replaceChildren();
   indexStops();
   if(focusedStopId && !from.value)from.value=platformNames?.get(focusedStopId)||stops[focusedStopId][0];
   days();modal.showModal();modal.scrollTop=0;
   if(from.value && to.value)run();
  };
  modal.addEventListener('close',()=>{if(!document.body.classList.contains('in-trip'))request++});
  modal.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();modal.close()}
  });
  $('close-plan').onclick=()=>modal.close();
  $('swap').onclick=()=>{request++;[from.value,to.value]=[to.value,from.value];matches.replaceChildren();list.replaceChildren();if(from.value&&to.value)run()};
  $('find-trips').onclick=run;
  for(const field of [from,to]){
   field.oninput=()=>{request++;list.replaceChildren();suggest(field)};
   field.onfocus=()=>suggest(field);
   field.onkeydown=e=>{
    if(e.key==='ArrowDown'){e.preventDefault();matches.querySelector('button')?.focus()}
    if(e.key==='Enter'){e.preventDefault();if(matches.childElementCount)matches.firstElementChild.click();else if(field===from&&!to.value)to.focus();else run()}
   };
  }
  matches.onkeydown=e=>{
   if(['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault();
    const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling || matchField;
    next?.focus();
   }
  };
 }
 return {init,display,services,direct,clock,nextTrips,connection};
})();
if(typeof module!=='undefined')module.exports=Timetable;
