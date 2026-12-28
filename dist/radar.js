const serviceLabels = {
 ordinary:'Ordinary', vajra:'Vajra / Vajra Vistara', airport:'Vayu Vajra · Airport',
 feeder:'Metro feeder (MF)', express:'Express', darshana:'Divya Darshana',
 mixed:'Mixed timetable service', unknown:'Service unconfirmed'
};
function busServiceLabel(code){
 return Object.hasOwn(serviceLabels,code) ? serviceLabels[code] : serviceLabels.unknown;
}
const serviceKey=document.getElementById('service-key');
for(const {label,color} of Object.values(RouteBadges.palette)){
 const row=document.createElement('li');
 row.style.setProperty('--service-color',color);
 row.textContent=label;
 serviceKey.append(row);
}

// Render only the viewport, grouping nearby observations at overview scales.
function initializeRadar(camera,showPath) {
 const get = id => document.getElementById(id);
 const map = get('map'), count = get('radar-count'), time = get('radar-time');
 const refresh = get('radar-refresh'), card = get('radar-card');
 let active=false, generation=0, clockTimer, lastCheck, retryAt, fetching=false;
 const recentOnly=get('recent-only'), bar=get('radar-bar');
 const isRecent=v=>{const seconds=age(v.fixAt);return seconds!==null && seconds>=0 && seconds<=90};
 function compatible(previous,next){
  return previous && previous.id===next.id && next.fixAt>previous.fixAt && isRecent(previous) && isRecent(next) &&
   Boolean(next.route) && previous.route===next.route && previous.routeId===next.routeId &&
   previous.shapeId===next.shapeId && previous.direction===next.direction;
 }
 function shortStep(before,after){
  const turn=Math.abs(((after.bearing-before.bearing+540)%360)-180);
  return (!Number.isFinite(turn) || turn<=45) && Trip.meters(displayPoint(before),displayPoint(after))<=50;
 }
 let lastPositions=new Map();
 let snapshot, markers = [], timer, selected, selectedMarker;
 function ageText(seconds) {
  if (seconds === null || seconds < 0) return 'time unknown';
  if (seconds < 60) return seconds + ' sec ago';
  if (seconds < 3600) return Math.floor(seconds/60) + ' min ago';
  return Math.floor(seconds/3600) + ' hr ago';
 }
 function age(fix) {return fix ? Math.floor(Date.now()/1000)-fix : null}
 let selectionKey,transition,lastVehicle,focusedRoute,chooserSignature='',focusAfterZoom;
 let choiceIds=new Set(),inView=[],following=false;
 const track=get('follow-bus');
 // Defer until the sheet and gesture have settled. A second camera move
 // inside a feed render can otherwise create duplicate markers.
 function centerFollow(duration,start=false,previous=null){
  if(!following || !lastVehicle || (!start && camera.moving()))return;
  const point=displayPoint(lastVehicle), pixel=camera.project(point);
  // An offscreen fix may have no road tiles yet. Commit the chosen GPS or
  // road anchor before moving so the same report never recentres twice.
  alignedPoints.set(lastVehicle,point);
  const {top,left,bottom,right}=selectionPadding();
  const x=(map.clientWidth+left-right)/2, y=(map.clientHeight+top-bottom)/2;
  const distance=pixel?Math.hypot(pixel[0]-x,pixel[1]-y):Infinity;
  const zoom=camera.zoom();
  if(!start && distance<1)return;
  const glide=!reduceMotion.matches && (start || distance<Math.min(map.clientWidth,map.clientHeight)*.6);
  const pin=previous && selectedMarker && duration && glide && shortStep(previous,lastVehicle)
   ? {el:selectedMarker,x,y} : null;
  camera.focus(point,start?Math.max(16.5,zoom):zoom,glide?duration:0,pin);
 }
 function follow(active){
  following=active;
  if(!active)camera.pinch?.(null);
  track.setAttribute('aria-pressed',String(active));
  track.textContent=active?'Stop following':'Follow bus';
  if(active && lastVehicle){
   cameraIntent++;
   resizeSelectionMap();
   centerFollow(380,true);
  }
 }
 track.onclick=()=>follow(!following);
 // One-finger pan releases follow. A second finger turns a touch into a
 // pinch or rotation, so don't release follow on the initial contact.
 let drag;
 map.addEventListener('touchstart',e=>{
  if(e.touches.length!==2 || !following || !lastVehicle)return;
  drag=null;
  camera.pinch?.(displayPoint(lastVehicle));
 },{passive:true});
 // A two-finger tap may finish without a moveend. Keep the pivot for
 // real pinches through the last frame of their inertial motion.
 for(const event of ['touchend','touchcancel'])map.addEventListener(event,e=>{
  if(!e.touches.length && !camera.moving())camera.pinch?.(null);
 },{passive:true});
 map.addEventListener('pointerdown',e=>{
  drag=following && e.isPrimary && e.button===0 && !e.ctrlKey?e:null;
 },{passive:true});
 map.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag?.pointerId || Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)<8)return;
  drag=null;
  if(following)follow(false);
 },{passive:true});
 for(const event of ['pointerup','pointercancel'])map.addEventListener(event,()=>{drag=null});
 map.addEventListener('keydown',e=>{if(following && !e.shiftKey && e.key.startsWith('Arrow'))follow(false)});
 for(const id of ['near-me','reset-city'])get(id).addEventListener('click',()=>follow(false));
 const dialog=get('directory'),lookup=get('bus-lookup');
 let local=true,shown=25;
 function listReports(){
  const text=routeKey(lookup.value.trim()),box=get('bus-rows');
  const focused=box.contains(document.activeElement)?document.activeElement:null;
  const focusedId=focused?.dataset.report;
  const source=local?inView:snapshot?.vehicles||[];
  const items=source.filter(v=>!text||routeKey(vehicleName(v)).includes(text)||routeKey(reportName(v)).includes(text));
  items.sort((a,b)=>Number(routeKey(vehicleName(b))===text)-Number(routeKey(vehicleName(a))===text) || (b.fixAt||0)-(a.fixAt||0));
  get('fleet-info').textContent=snapshot?items.length.toLocaleString('en-IN')+(items.length===1?' report · ':' reports · ')+items.filter(isRecent).length.toLocaleString('en-IN')+' within 90 seconds'+(local?' · Map filters apply':' · All reports'):'Live positions are unavailable. You can still search routes and plan a trip.';
  box.replaceChildren();
  const keep=focusedId?items.findIndex(v=>v.id===focusedId)+1:0;
  let offset=0,restore;
  function append(){
   const end=Math.max(shown,Math.ceil(keep/25)*25);
   for(const item of items.slice(offset,end)){
    const row=button(box,'',()=>{
     const v=snapshot?.vehicles.find(candidate=>candidate.id===item.id);
     if(!v){listReports();return}
     if(!local){if(!v.route)assignedOnly.checked=false;if(!isRecent(v))recentOnly.checked=false}
     dialog.close();choiceIds.clear();details(v,null,true);render();
     if(!v.routeId)follow(true);
    });
    row.dataset.report=item.id;
    if(item.id===focusedId)restore=row;
    const badge=document.createElement('strong');
    badge.textContent=RiderNames.sourceText(item.route,'Bus');badge.className='route-number';
    RouteBadges.apply(badge,RouteBadges.forRoute(item.route));
    const label=document.createElement('span');label.textContent=RiderNames.sourceText(item.direction,'Direction unknown');
    const info=document.createElement('small');info.textContent=reportName(item)+' · '+ageText(age(item.fixAt))+(isRecent(item)?'':' · Older or untimed');
    label.append(info);row.append(badge,label);
   }
   offset=end;
   if(offset<items.length){
    const more=button(box,'Show more buses',()=>{
     const first=offset;
     shown=first+25;
     more.remove();append();box.children[first]?.focus();
    });
    more.className='more';
   }
  }
  append();
  if(focused)(restore || lookup).focus();
  if(!items.length && snapshot)box.textContent=local?'Try Citywide or adjust your map filters.':'Try another route or bus number.';
 }
 function scope(here){
  local=here;shown=25;
  get('here').setAttribute('aria-pressed',String(here));
  get('everywhere').setAttribute('aria-pressed',String(!here));
  listReports();
 }
 get('fleet-open').disabled=false;
 get('fleet-open').onclick=()=>{lookup.value='';scope(true);dialog.showModal();dialog.scrollTop=0};
 get('here').onclick=()=>scope(true);get('everywhere').onclick=()=>scope(false);
 lookup.oninput=()=>{shown=25;listReports()};get('close-directory').onclick=()=>dialog.close();
 const chooser=get('radar-chooser'), members=get('radar-members'), reportState=get('radar-report-state');
 const vehicleName=v=>RiderNames.sourceText(v.route,'Route unconfirmed');
 const reportName=v=>RiderNames.sourceText(v.id,'ID unavailable');
 function showChoice(group=[]) {
  chooser.hidden=group.length<2;
  const choices=group.map(v=>[v.id,vehicleName(v)+' · Bus '+reportName(v)]);
  const signature=JSON.stringify(choices);
  if(signature!==chooserSignature){
   members.replaceChildren(...choices.map(([id,label])=>new Option(label,id)));
   chooserSignature=signature;
  }
  if(selected)members.value=selected;
 }
 members.onchange=()=>{
  const vehicle=snapshot?.vehicles.find(v=>v.id===members.value);
  if(vehicle){details(vehicle,null,true);render()}
 };
 function reportStatus(text){
  reportState.hidden=!text;
  if(reportState.textContent!==text)reportState.textContent=text;
 }

 const assignedOnly=get('assigned-only');
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function animateCard(open){
  transition?.cancel();
  if(reduceMotion.matches || !card.animate)return null;
  const frames=[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}];
  transition=card.animate(open?frames:frames.reverse(),{duration:open?160:110,easing:'ease-out'});
  return transition;
 }
 function details(vehicle, marker,activated=Boolean(marker)) {
  if(activated)cameraIntent++;
  const fix=vehicle.assignment==='trip' && !vehicle.reportedStop ? vehicle.fixAt : null;
  const key=JSON.stringify([fix,vehicle.id,vehicle.route,vehicle.routeId,vehicle.shapeId,vehicle.direction,vehicle.assignment,vehicle.reportedStop]);
  const previous=lastVehicle;
  const moved=following && previous?.id===vehicle.id && vehicle.fixAt>previous.fixAt;
  if(following && previous && previous!==vehicle && previous.id===vehicle.id &&
     previous.fixAt===vehicle.fixAt && previous.longitude===vehicle.longitude && previous.latitude===vehicle.latitude &&
     previous.bearing===vehicle.bearing && previous.assignment===vehicle.assignment && alignedPoints.has(previous)){
   alignedPoints.set(vehicle,alignedPoints.get(previous));
  }
  if(lastVehicle?.id!==vehicle.id){
   follow(false);
   get('radar-detail').open=false;
  }
  track.disabled=false;
  lastVehicle=vehicle;reportStatus('');
  // Give a short GPS correction the same time as initial focus. A
  // gesture settles faster, and a stale or reassigned fix never glides.
  if(moved && isRecent(vehicle))queueMicrotask(()=>centerFollow(compatible(previous,vehicle)?380:0,false,previous));
  if(marker){
   selectedMarker?.setAttribute('aria-pressed','false');
   selectedMarker=marker;
   marker.setAttribute('aria-pressed','true');
  }
  if(key!==selectionKey){
   const opening=!selected;
   selectionKey=key;selected=vehicle.id;focusedRoute=vehicle.route || null;
   if(opening){
    setExpanded(card.querySelector('.sheet-size'),false);
   }
   card.hidden=false;
   if(activated || opening)card.querySelector('.panel-body').scrollTop=0;
   get('radar-name').textContent=vehicle.route ? 'Route '+vehicleName(vehicle) : 'Route unconfirmed';
   get('radar-destination').textContent=vehicle.direction ? 'Toward '+RiderNames.sourceText(vehicle.direction,'unconfirmed destination') :
    vehicle.route ? 'Direction unconfirmed' : vehicle.assignment==='conflict'
     ? 'The route and trip in this report disagree.' : 'This position has no matching route in the feed.';
   RouteBadges.apply(card,RouteBadges.forRoute(vehicle.route));
   get('radar-name').classList.toggle('route-badge',Boolean(vehicle.route));
   showPath(vehicle,activated);
   if(opening)animateCard(true);
  }
  describe(vehicle);
  if(activated)track.focus({preventScroll:true});
 }
 function describe(vehicle){
  const secs=age(vehicle.fixAt);
  const headings=['N','NE','E','SE','S','SW','W','NW'];
  const heading=Number.isFinite(vehicle.bearing)?'Heading '+headings[Math.round(vehicle.bearing/45)%8]:'Heading unknown';
  get('gps-age').textContent='Last fix '+ageText(secs)+(secs>90 ? ' · Stale' : '');
  get('gps-age').classList.toggle('late',!isRecent(vehicle));
  const adjusted=alignedPoints.get(vehicle);
  const aligned=adjusted && (adjusted[0]!==vehicle.longitude || adjusted[1]!==vehicle.latitude);
  get('vehicle-facts').textContent='Bus '+reportName(vehicle)+' · '+busServiceLabel(vehicle.service)+' · '+heading+
   (aligned?' · Approximate position aligned to road':' · Reported GPS position');
 }
 function dismiss(restoreFocus=false,immediate=false){
  if(!selected && !immediate)return;
  follow(false);
  const previousId=selected;
  showChoice();choiceIds.clear();reportStatus('');lastVehicle=null;focusedRoute=null;
  selectedMarker?.setAttribute('aria-pressed','false');
  selectedMarker=null;selected=null;selectionKey=null;
  showPath(null);
  transition?.cancel();
  const exit=immediate?null:animateCard(false);
  if(exit)exit.onfinish=()=>{if(!selected)card.hidden=true};
  else card.hidden=true;
  if(snapshot && active){
   if(restoreFocus)focusAfterZoom=previousId;
   render();
  }
  if(restoreFocus && (!document.activeElement?.dataset.radarKey))get('search').focus({preventScroll:true});
  focusAfterZoom=null;
 }
 get('radar-close').onclick=()=>dismiss(true);
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && !document.querySelector('dialog[open]') && selected && !event.defaultPrevented && !get('search').value && !document.querySelector('.map-key[open]')){event.preventDefault();dismiss(true)}
 });
 function tick(){
  if(!active)return;
  if(lastVehicle)describe(lastVehicle);
  if(!snapshot){
   if(retryAt)time.textContent='Retry in '+Math.max(0,Math.ceil((retryAt-Date.now())/1000))+'s';
   return;
  }
  const feedAge=age(snapshot.feedAt);
  const healthy=feedAge!==null && feedAge>=0 && feedAge<=90;
  const elapsed=Math.max(0,Math.floor((Date.now()-lastCheck)/1000));
  get('feed-state').textContent=healthy?'Buses':'Feed delayed';
  bar.dataset.state=healthy?'current':'delayed';
  time.textContent=healthy ? (elapsed<2?'Checked just now':'Checked '+elapsed+'s ago') :
   feedAge===null || feedAge<0?'Feed time unknown':'Feed '+ageText(feedAge);
  time.title='Provider feed: '+ageText(feedAge)+'. Automatically checked every 30 seconds.';
 }
 function updateBreakdown(){
  const vehicles=snapshot.vehicles;
  const recent=vehicles.filter(isRecent).length;
  const assigned=vehicles.filter(v=>v.route).length;
  get('fleet-breakdown').textContent=vehicles.length.toLocaleString('en-IN')+' reported citywide. '+
   recent.toLocaleString('en-IN')+' had a fix within 90 seconds at the last check; '+
   assigned.toLocaleString('en-IN')+' had a route assignment.';
 }
 function clearMarkers(){
  if(markers.length)City.redraw();
  markers.forEach(marker=>marker.remove());
  markers=[];selectedMarker=null;
 }
 function render() {
  const focused=document.activeElement?.dataset.radarMember;
  const previousSingle=inView.length===1 && inView[0];
  inView=[];
  if(!active || !snapshot){clearMarkers();lastPositions.clear();if(dialog.open)listReports();return}
  const positions=new Map();
  const currentBus=selected && snapshot.vehicles.find(item=>item.id===selected);
  if(currentBus)details(currentBus);
  const zoom=camera.zoom(),width=map.clientWidth,height=map.clientHeight;
  // At city scale reserve room for both a route badge and the button below.
  // Keep the finer grouping when inspecting a single route.
  const overview=zoom<14 && !focusedRoute;
  const radius=overview?Math.min(104,Math.max(80,104-24*(zoom-12))):zoom<14?39:City.spacing(54);
  const grid=new Map(),groups=[];
  // Reject distant reports before doing a perspective projection. Keep
  // enough extra space for a nearby road to move a GPS anchor into view.
  const bounds=camera.bounds?.();
  const west=bounds?.getWest()-.001,east=bounds?.getEast()+.001;
  const south=bounds?.getSouth()-.001,north=bounds?.getNorth()+.001;
  const localBounds=west>0 && west<east && east<180;
  let visible=0, eligible=0, selectedGroup;
  for(const vehicle of snapshot.vehicles){
   if(focusedRoute && vehicle.route!==focusedRoute)continue;
   if((assignedOnly.checked && !vehicle.route) || (recentOnly.checked && !isRecent(vehicle)))continue;
   eligible++;
   if(localBounds && (vehicle.longitude<west || vehicle.longitude>east ||
      vehicle.latitude<south || vehicle.latitude>north))continue;
   const pixel=camera.project([vehicle.longitude,vehicle.latitude]);
   if(!pixel)continue;
   if(pixel[0]<-32 || pixel[1]<-32 || pixel[0]>=width+32 || pixel[1]>=height+32)continue;
   const point=displayPoint(vehicle);
   const [x,y]=point[0]===vehicle.longitude && point[1]===vehicle.latitude?pixel:camera.project(point)||pixel;
   if(x<0 || y<0 || x>=width || y>=height)continue;
   visible++;inView.push(vehicle);
   const col=Math.floor(x/radius), row=Math.floor(y/radius);
   let group;
   // Check adjoining cells too: coincident touch targets can straddle a grid line.
   for(let dx=-1;dx<=1 && !group;dx++){
    for(let dy=-1;dy<=1 && !group;dy++){
     group=grid.get((col+dx)+','+(row+dy))?.find(g=>Math.hypot(x-g.x,y-g.y)<radius);
    }
   }
   if(!group){
    group={x,y,vehicles:[]};groups.push(group);
    const key=col+','+row;
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push(group);
   }
   group.vehicles.push(vehicle);
   if(vehicle.id===selected)selectedGroup=group;
  }
  const fleetTotal=document.createElement('span'),viewTotal=document.createElement('span'),divider=document.createElement('span');
  const filter=recentOnly.checked && assignedOnly.checked?' recent, assigned':recentOnly.checked?' recent':assignedOnly.checked?' assigned':' reported';
  fleetTotal.textContent=(focusedRoute?vehicleName(lastVehicle)+' · ':'')+eligible.toLocaleString('en-IN')+filter;
  viewTotal.className='view-total';viewTotal.textContent=visible.toLocaleString('en-IN')+' in view';
  divider.className='count-divider';divider.textContent=' · ';
  count.replaceChildren(fleetTotal,divider,viewTotal);
  tick();
  const targets=groups.flatMap(group=>{
   const vehicles=group.vehicles;
   // Nearby reports remain available in the keyboard-accessible vehicle picker.
   const representatives=focusedRoute && eligible<=2?vehicles:[vehicles.find(v=>v.id===selected) || vehicles[0]];
   return representatives.map(vehicle=>({vehicle,list:vehicles}));
  });
  // MapLibre already moved the button and the renderer already resized
  // its model. Replacing that same bus at moveend can briefly expose the
  // fallback canvas and force another WebGL frame. A new fix, group or
  // renderer still takes the normal rebuild path.
  const keep=following && currentBus && currentBus===previousSingle &&
   inView.length===1 && currentBus===inView[0] && markers.length===1 &&
   zoom>=14.3 && selectedMarker?.classList.contains('mesh') &&
   selectedMarker.cityBus.point===displayPoint(currentBus) && isRecent(currentBus);
  if(!keep)clearMarkers();
  for(const {vehicle:v,list} of targets){
   if(keep){
    selectedMarker.title=vehicleName(v)+' · Bus '+reportName(v)+' · '+ageText(age(v.fixAt));
    selectedMarker.setAttribute('aria-label',selectedMarker.title);
    positions.set(v.id,v);
    continue;
   }
   const isSelected=v.id===selected;
   const point=displayPoint(v), el=document.createElement('button');
   el.type='button';el.className='radar-marker';
   if(overview)el.classList.add('overview');
   if(!focusedRoute && groups.length>12)el.classList.add('quiet');
   const clustered=(!focusedRoute || eligible>2) && list.length>1;
   if(focusedRoute && !isSelected)el.classList.add('peer');
   const badge=RouteBadges.forRoute(v.route);
   const uniform=list.every(item=>RouteBadges.forRoute(item.route)===badge);
   RouteBadges.apply(el,isSelected || uniform ? badge : RouteBadges.palette.standard);
   el.dataset.radarKey=(clustered && !isSelected?'group:':'bus:')+v.id;
   el.dataset.radarMember=v.id;
   el.setAttribute('aria-pressed',String(isSelected));
   if(clustered && !isSelected){
    el.classList.add('cluster');el.textContent=list.length;
    City.model(el,v,true,point);
    el.title=(zoom<14 && !focusedRoute?'Zoom to ':'Choose from ')+list.length+' reported buses';
   } else {
    const secs=age(v.fixAt);
    el.classList.toggle('old',secs===null || secs<0 || secs>90);
    const arrow=document.createElement('i');arrow.textContent=Number.isFinite(v.bearing)?'▲':'●';
    if(Number.isFinite(v.bearing))arrow.style.transform='rotate('+v.bearing+'deg)';
    const label=document.createElement('b');label.textContent=v.route?vehicleName(v):'Bus';
    el.append(arrow,label);
    City.model(el,v,false,point);
    el.title=vehicleName(v)+' · Bus '+reportName(v)+' · '+ageText(secs);
   }
   el.setAttribute('aria-label',el.title);
   el.onclick=event=>{
    event.stopPropagation();
    if(clustered && zoom<14 && !focusedRoute && !isSelected){
     focusAfterZoom=v.id;
     camera.go(point,Math.min(17,zoom+2),reduceMotion.matches?0:240);
     return;
    }
    choiceIds=new Set(list.map(item=>item.id));
    details(v,el);render();
   };
   markers.push(camera.addVehicle(el,point));
   // Animate only a small, plausible displacement between two fresh observations.
   // Coordinate interpolation is visual easing, never extrapolation past a GPS fix.
   if(!clustered && isRecent(v)){
    const old=lastPositions.get(v.id);
    positions.set(v.id,v);
    if(compatible(old,v) && !reduceMotion.matches){
     const before=camera.project(displayPoint(old)),after=camera.project(point);
     if(before && after){
      const dx=before[0]-after[0],dy=before[1]-after[1],distance=Math.hypot(dx,dy);
      // Long straight tweens cut across buildings on turns. Only ease
      // short, consistent fixes and let follow mode move the camera.
      if(distance>1 && distance<120 && !(following && isSelected) && shortStep(old,v)){
       City.glide(el,dx,dy,old.bearing);
      }
     }
    }
   }
   if(isSelected)selectedMarker=el;
   if((clustered?list:[v]).some(item=>item.id===(focusAfterZoom || focused))){
    el.focus({preventScroll:true});focusAfterZoom=null;
   }
  }
  lastPositions=positions;
  if(selected){
   const v=currentBus;
   if(v){
    if((assignedOnly.checked && !v.route)||(recentOnly.checked && !isRecent(v)))reportStatus('This report is outside your filters.');
   } else retainReport('Absent from the latest feed.');
   const nearby=new Set(choiceIds);
   for(const item of selectedGroup?.vehicles ?? [])nearby.add(item.id);
   showChoice(snapshot.vehicles.filter(item=>nearby.has(item.id) && (!assignedOnly.checked || item.route) && (!recentOnly.checked || isRecent(item))));

  }
 }
 function retainReport(message){
  follow(false);track.disabled=true;
  if(!selected)return;
  // Keep the rider's card and focus, but retire any geometry sourced from this report.
  if(selectionKey!==null){showPath(null);selectionKey=null}
  showChoice();
  reportStatus(message+' Last known fix shown above.');
 }
 async function update() {
  if(!active || fetching || document.hidden)return;
  fetching=true;retryAt=null;
  const id=++generation;
  clearTimeout(timer);refresh.disabled=false;refresh.setAttribute('aria-busy','true');
  let delay=30000, failure;
  try {
   const signal=AbortSignal.timeout(15000);
   const read=()=>fetch('/api/bengaluru/live-vehicles',{signal});
   let res=await read();
   if(id!==generation)return;
   // A transient hosting error should not discard Follow. Try once with
   // jitter inside the original timeout. Respect explicit provider backoff.
   if([500,502,504].includes(res.status) && !res.headers.has('Retry-After')){
    await new Promise(resolve=>setTimeout(resolve,2000+Math.random()*1000));
    if(id!==generation || document.hidden)return;
    res=await read();
    if(id!==generation)return;
   }
   if(res.status===503){
    const retry=Number(res.headers.get('Retry-After'));
    if(retry>0 && retry<=30)delay=retry*1000;
   }
   const data=await res.json();
   if(id!==generation)return;
   if(!res.ok || data.mode!=='live' || data.status!=='available' || !Array.isArray(data.vehicles)){
    failure=data.reason;
    throw Error('Positions unavailable');
   }
   snapshot=data;
   lastCheck=data.checkedAt ? data.checkedAt*1000 : Date.now();
   updateBreakdown();
   // Keep the marker and zoom pivot together while a gesture is active.
   // moveend renders the newest snapshot and applies its correction once.
   if(!following || !camera.moving())render();
   if(dialog.open)listReports();
  } catch {
   if(id!==generation)return;
   snapshot=null;
   render();
   retainReport('Positions unavailable.');
   const pending=failure==='refreshing';
   bar.dataset.state=pending?'loading':'offline';
   get('feed-state').textContent=pending?'Checking buses':'Feed offline';
   retryAt=Date.now()+delay;
   count.textContent=pending?'Checking positions…':'Positions unavailable';
   time.title='';
   let message='Live positions are unavailable.';
   if(failure==='feed_expired')message='The latest feed is over five minutes old.';
   if(typeof failure==='string' && failure.startsWith('upstream_'))message='Reclaim is not responding with bus positions.';
   get('fleet-breakdown').textContent=message+' Route search and trip planning still work.';
   tick();
  } finally {
   if(id===generation){
    fetching=false;
    refresh.disabled=false;
    refresh.removeAttribute('aria-busy');
    if(!document.hidden)timer=setTimeout(update,delay);
   }
  }
 }
 let locationMarker, noticeTimer;
 const locate=get('near-me'), notice=get('notice');
 function locationNotice(message, clearAfter=0){
  clearTimeout(noticeTimer);notice.textContent=message;
  if(clearAfter)noticeTimer=setTimeout(()=>{if(notice.textContent===message)notice.textContent=''},clearAfter);
 }
 locate.disabled=false;
 locate.onclick=()=>{
  if(!navigator.geolocation){locationNotice('Location is unavailable in this browser.',6000);return}
  const intent=cameraIntent,selection=version;
  locate.disabled=true;locate.setAttribute('aria-busy','true');
  locationNotice('Finding your location…');
  function finished(){locate.disabled=false;locate.removeAttribute('aria-busy')}
  navigator.geolocation.getCurrentPosition(({coords})=>{
   finished();
   const point=[coords.longitude,coords.latitude], dot=document.createElement('span');
   dot.className='user-location';dot.setAttribute('role','img');dot.setAttribute('aria-label','Your location');
   locationMarker?.remove();locationMarker=camera.addVehicle(dot,point);
   // Permission can resolve after the rider pans, follows a bus or selects a route.
   if(intent===cameraIntent && selection===version)camera.go(point,15,reduceMotion.matches?0:300);
   const accuracy=Number.isFinite(coords.accuracy)?' · within about '+Math.ceil(coords.accuracy)+' m':'';
   locationNotice('Your location'+accuracy,5500);
  },error=>{
   finished();locationNotice(error.code===1?'Location access is off. Allow location access to find yourself on the map.':
    error.code===3?'Location timed out. Tap My location to retry.':'Your device could not determine its location. Try again.',8000);
  },{timeout:10000,maximumAge:15000,enableHighAccuracy:true});
 };
 // Orbit a followed bus directly instead of moving it off centre and
 // needing a second camera animation to bring it back.
 if(camera.turn)get('turn-city').onclick=()=>{
  camera.turn(following && lastVehicle?displayPoint(lastVehicle):undefined,reduceMotion.matches?0:340);
 };
 for(const [id,delta] of [['zoom-in',1],['zoom-out',-1]]){
  const button=get(id);button.disabled=false;
  button.onclick=()=>{
   // Zoom buttons keep a visible selection in the exposed map area. Once
   // a rider pans away, zoom around their new view instead.
   const center=selectedMarker?.isConnected && lastVehicle ? displayPoint(lastVehicle) : null;
   camera.zoomBy(delta,reduceMotion.matches?0:180,center,following);
  };
 }
 assignedOnly.onchange=recentOnly.onchange=()=>{
  render();
  if(selected && lastVehicle && ((assignedOnly.checked && !lastVehicle.route)||(recentOnly.checked && !isRecent(lastVehicle))))dismiss();
 };
 document.addEventListener('visibilitychange',()=>{
  clearTimeout(timer);
  if(active && !document.hidden){tick();update()}
 });
 refresh.onclick=update;
 camera.onMove(()=>{
  camera.pinch?.(null);
  render();
  if(following)requestAnimationFrame(()=>centerFollow(220));
 });
 return {
  dismiss,
  reports(){return snapshot?.vehicles},
  select(vehicle,group=[]){
   choiceIds=new Set(group.map(x=>x.id));showChoice(group);
   details(vehicle,null,true);render();
  },
  start(){active=true;bar.dataset.state='loading';get('feed-state').textContent='Buses';retryAt=null;
   count.textContent='Loading positions…';time.textContent='';refresh.disabled=true;
   clockTimer=setInterval(tick,1000);update()},
  stop(){active=false;generation++;fetching=false;clearInterval(clockTimer);clearTimeout(timer);snapshot=null;render();dismiss(false,true)}
 };
}
