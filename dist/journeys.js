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
   const ids=records[idx][2],a=ids.indexOf(origin);
   const b=ids.findIndex((id,i)=>i>a && ends.has(id));
   if(a>=0 && b>a && (!found.has(idx)||b-a<found.get(idx).b-found.get(idx).a))found.set(idx,{idx,a,b});
  }
  return [...found.values()].sort((l,r)=>(l.b-l.a)-(r.b-r.a));
 }
 function transfers(from,to){
  const mid=new Map(),end=new Set(to),paths=new Map();
  for(const origin of from)for(const idx of routesByStop.get(origin)||[]){
   const ids=routes[idx][2],a=ids.indexOf(origin);
   for(let b=a+1;b<ids.length;b++){
    const old=mid.get(ids[b]);
    if(!old || b-a<old.b-old.a)mid.set(ids[b],{idx,a,b});
   }
  }
  for(const dest of end)for(const idx of routesByStop.get(dest)||[]){
   const ids=routes[idx][2],b=ids.lastIndexOf(dest);
   for(let a=b-1;a>=0;a--){
    const first=mid.get(ids[a]);
    if(!first || first.idx===idx)continue;
    const score=first.b-first.a+b-a,key=routes[first.idx][0]+'|'+routes[idx][0]+'|'+ids[a];
    if(!paths.has(key)||score<paths.get(key).score)paths.set(key,{score,legs:[first,{idx,a,b}]});
   }
  }
  return [...paths.values()].sort((a,b)=>a.score-b.score).slice(0,8).map(x=>x.legs);
 }
 function init(){
  const modal=$('planner'),from=$('origin'),to=$('destination'),matches=$('trip-matches'),list=$('journeys');
  const cityClock=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
  const tick=()=>{$('clock').textContent=cityClock.format(new Date())+' IST'};
  tick();setInterval(tick,15000);
  setInterval(()=>{
   for(const element of document.querySelectorAll('.schedule details'))element.updateSummary?.();
  },60000);
  let names,request=0,counts;
  function indexStops(){
   if(!names && routes.length){
    names=new Map();
    for(const [id,[name]] of Object.entries(stops)){
     if(!routesByStop.has(id)|| name==='Bus stop')continue;
     if(!names.has(name))names.set(name,[]);
     names.get(name).push(id);
    }
   }
  }
  function lookup(text){
   const key=normalize(text);
   return key?[...names.keys()].filter(name=>normalize(name).includes(key)).sort((a,b)=>a.length-b.length):[];
  }
  function suggest(field){
   matches.replaceChildren();indexStops();
   if(!names || !field.value.trim() || names.has(field.value))return;
   for(const name of lookup(field.value).slice(0,7)){
    button(matches,name,()=>{
     field.value=name;matches.replaceChildren();
     if(field===from && !to.value)to.focus();else $('find-trips').focus();
    });
   }
   if(!matches.childNodes.length)matches.textContent='No matching stop. Try a shorter name.';
  }
  async function run(){
   const ticket=++request;
   await timetableReady;
   if(ticket!==request || !modal.open)return;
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
   const a=names.get(from.value),b=names.get(to.value);
   const single=direct(a,b,routes,routesByStop);
   if(single.length>1){
    list.textContent='Finding services…';
    counts??=await json('data/schedule-counts.json').catch(()=>null);
    if(ticket!==request)return;
    if(counts)single.sort((a,b)=>counts[b.idx]-counts[a.idx]);
   }
   const stopCount=n=>n+(n===1?' stop':' stops');
   const choices=single.length?single.map(leg=>[leg]):transfers(a,b);
   if(!choices.length){list.textContent='No direct or single-transfer connection found at these stops.';return}
   list.replaceChildren(node('h3',single.length?single.length+' direct '+(single.length===1?'service':'services'):'Change buses once'),node('p',(single.length>1 && counts?'Frequent services first. ':'')+'Scheduled times in IST. Check your boarding side.','time-note'));
   const day=Math.floor(now()/DAY);
   let offset=0;
   function more(){
    const chunk=choices.slice(offset,offset+8);
    for(const legs of chunk){
     const card=node('div',null,'journey');
     list.append(card);
     let after=Promise.resolve(now());
     for(const leg of legs){
      const {idx,a,b}=leg;
      const [number,destination,ids,rid,shape]=routes[idx];
      const view=routeChoice(card,number,destination,()=>{
       modal.close();
       navigate(()=>selectRoute(idx));
       const note=$('leg-note');
       note.hidden=false;note.textContent=stops[ids[a]][0]+' → '+stops[ids[b]][0]+' · '+stopCount(b-a);
       for(const [i,item] of Array.from($('stops').children).entries()){
        if(i>=a && i<=b)item.classList.add('trip-leg');
        if(i===a || i===b){
         item.dataset.endpoint=i===a?'Board':'Get off';
         item.append(node('span',item.dataset.endpoint,'endpoint'));
        }
       }
       Timetable.display($('schedule'),idx,a);
       if(!$('live').checked){$('demo').checked=false;$('live').checked=true;toggleFleet()}
       $('details').querySelector('.panel-body').scrollTop=0;
      });
      view.setAttribute('title','View route, stops and timetable');
      card.append(node('p',stops[ids[a]][0]+' → '+stops[ids[b]][0]+' · '+stopCount(b-a)));
      const info=node('p','Checking timetable…','journey-time');card.append(info);
      after=after.then(async time=>{
       if(ticket!==request)return null;
       if(!time){info.textContent='Check transfer times before travel.';return null}
       const run=nextTrips(await read(idx),a,time)[0];
       if(!run){info.textContent='No departures in the next seven days.';return null}
       const end=run.start*DAY+run.row[b+3];
       info.textContent=dateTime(run.at,day)+' → '+dateTime(end,day)+' · Scheduled';
       return end+300;
      }).catch(()=>{info.textContent='Schedule unavailable';return null});
      const recent=v=>v.routeId===rid && v.shapeId===shape && v.direction===sourceRoutes[idx][1] && v.freshness==='fresh' && v.fixAt<=Date.now()/1000 && v.fixAt>=Date.now()/1000-90;
      const buses=radar?.reports()?.filter(recent);
      if(buses?.length){
       const live=node('details'),labels=node('summary',buses.length+' recent '+(buses.length===1?'report':'reports')+' on this pattern');
       live.append(labels,node('p','Buses may already have passed your stop.','time-note'));
       for(const bus of buses)button(live,'Bus '+bus.id,()=>{
        const report=radar?.reports()?.find(v=>v.id===bus.id && recent(v));
        if(!report){run();return}
        modal.close();radar.select(report);
       });
       card.append(live);
      }
     }
    }
    offset+=chunk.length;
    if(offset<choices.length){const n=button(list,'Show more routes',()=>{n.remove();more()});n.className='more'}
   }
   more();
   if(!single.length)list.insertBefore(node('p','Suggestions use the same transfer stop and allow five minutes to change. Check for long waits.','time-note'),list.children[2]);
   modal.scrollTop=0;
  }
  $('plan').onclick=()=>{
   document.querySelector('.map-key').open=false;$('results').replaceChildren();
   if(focusedStopId && !from.value)from.value=stops[focusedStopId][0];
   modal.showModal();
   if(from.value && to.value)run();
  };
  modal.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();modal.close()}
  });
  $('close-plan').onclick=()=>modal.close();
  $('swap').onclick=()=>{[from.value,to.value]=[to.value,from.value];matches.replaceChildren();list.replaceChildren();if(from.value&&to.value)run()};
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
    e.preventDefault();(e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling)?.focus();
   }
  };
 }
 return {init,display,services,direct,clock,nextTrips};
})();
if(typeof module!=='undefined')module.exports=Timetable;
