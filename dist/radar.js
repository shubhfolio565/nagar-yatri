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
 let snapshot, markers = [], timer, selected, selectedMarker;
 function ageText(seconds) {
  if (seconds === null || seconds < 0) return 'time unknown';
  if (seconds < 60) return seconds + ' sec ago';
  if (seconds < 3600) return Math.floor(seconds/60) + ' min ago';
  return Math.floor(seconds/3600) + ' hr ago';
 }
 function age(fix) {return fix ? Math.floor(Date.now()/1000)-fix : null}
 let selectionKey, transition, focusedRoute;
 const assignedOnly=get('assigned-only');
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function animateCard(open){
  transition?.cancel();
  if(reduceMotion.matches || !card.animate)return null;
  const frames=[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}];
  transition=card.animate(open?frames:frames.reverse(),{duration:open?160:110,easing:'ease-out'});
  return transition;
 }
 function details(vehicle, marker, activated=Boolean(marker)) {
  const fix=vehicle.assignment==='trip' && !vehicle.reportedStop ? vehicle.fixAt : null;
  const key=JSON.stringify([fix,vehicle.id,vehicle.routeId,vehicle.shapeId,vehicle.direction,vehicle.assignment,vehicle.route,vehicle.reportedStop]);
  if(marker){
   selectedMarker?.setAttribute('aria-pressed','false');
   selectedMarker=marker;
   marker.setAttribute('aria-pressed','true');
  }
  if(key!==selectionKey){
   const opening=!selected;
   selectionKey=key;selected=vehicle.id;focusedRoute=vehicle.route || null;
   card.hidden=false;
   get('radar-name').textContent=vehicle.route ? 'Route '+vehicle.route : 'Route unconfirmed';
   get('radar-destination').textContent=vehicle.direction ? 'Toward '+vehicle.direction :
    vehicle.route ? 'Direction unconfirmed' : vehicle.assignment==='conflict'
     ? 'The route and trip in this report disagree.' : 'This position has no matching route in the feed.';
   card.style.setProperty('--badge-fill',RouteBadges.forRoute(vehicle.route).color);
   get('radar-name').classList.toggle('route-badge',Boolean(vehicle.route));
   showPath(vehicle,activated);
   if(opening)animateCard(true);
  }
  const secs=age(vehicle.fixAt);
  get('radar-detail').textContent=busServiceLabel(vehicle.service)+' · Last fix · '+ageText(secs)+(secs>90 ? ' · Stale' : '');
  if(activated){render();get('radar-all').focus({preventScroll:true})}
 }
 function dismiss(restoreFocus=false,immediate=false){
  if(!selected && !immediate)return;
  const key='bus:'+selected;
  selectedMarker?.setAttribute('aria-pressed','false');
  selectedMarker=null;selected=null;selectionKey=null;focusedRoute=null;
  showPath(null);
  transition?.cancel();
  const exit=immediate?null:animateCard(false);
  if(exit)exit.onfinish=()=>{if(!selected)card.hidden=true};
  else card.hidden=true;
  render();
  if(restoreFocus){
   const marker=Array.from(map.querySelectorAll('.radar-marker')).find(el=>el.dataset.radarKey===key);
   (marker || get('search')).focus({preventScroll:true});
  }
 }
 get('radar-close').onclick=get('radar-all').onclick=()=>dismiss(true);
 document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && selected){event.preventDefault();dismiss(true)}
 });
 function tick(){
  if(!active)return;
  if(!snapshot){
   if(retryAt)time.textContent='Retry in '+Math.max(0,Math.ceil((retryAt-Date.now())/1000))+'s';
   return;
  }
  const feedAge=age(snapshot.feedAt);
  const healthy=feedAge!==null && feedAge>=0 && feedAge<=90;
  const elapsed=Math.max(0,Math.floor((Date.now()-lastCheck)/1000));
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
 function render() {
  const focusKey=document.activeElement?.dataset.radarKey;
  markers.forEach(m=>m.remove());markers=[];selectedMarker=null;
  if (!active || !snapshot) return;
  const currentBus=selected && snapshot.vehicles.find(v=>v.id===selected);
  if(selected && (!currentBus || (assignedOnly.checked && !currentBus.route) || (recentOnly.checked && !isRecent(currentBus)))){
   dismiss();return;
  }
  if(currentBus)details(currentBus);
  const groups = new Map(), zoom=camera.zoom();
  let visible=0, eligible=0;
  for (const v of snapshot.vehicles) {
   if(focusedRoute && v.route!==focusedRoute)continue;
   if((assignedOnly.checked && !v.route) || (recentOnly.checked && !isRecent(v)))continue;
   eligible++;
   const point=[v.longitude,v.latitude], pixel=camera.project(point);
   if(!pixel) continue;
   const [x,y]=pixel;
   if(x<0 || y<0 || x>=map.clientWidth || y>=map.clientHeight) continue;
   visible++;
   const key=!focusedRoute && zoom<14 && v.id!==selected ? Math.floor(x/46)+','+Math.floor(y/46) : v.id;
   const group=groups.get(key), badge=RouteBadges.forRoute(v.route);
   if(group){
    group.count++;
    if(group.badge!==badge)group.badge=null;
    continue;
   }
   groups.set(key,{vehicle:v,point,count:1,badge});
  }
  const fleetTotal=document.createElement('span'), viewTotal=document.createElement('span'), divider=document.createElement('span');
  fleetTotal.textContent=(focusedRoute?focusedRoute+' · ':'')+eligible.toLocaleString('en-IN')+(recentOnly.checked?' recent':assignedOnly.checked?' assigned':' reported');
  viewTotal.className='view-total';viewTotal.textContent=visible.toLocaleString('en-IN')+' in view';
  divider.className='count-divider';divider.textContent=' · ';
  count.replaceChildren(fleetTotal,divider,viewTotal);
  tick();
  for (const [groupKey,{vehicle:v,point,count:n,badge}] of groups) {
   const el=document.createElement('button');el.type='button';el.className='radar-marker';
   el.style.setProperty('--badge-fill',(badge ?? RouteBadges.palette.standard).color);
   if(n>1) {
    el.textContent=n;el.classList.add('cluster');el.title='Zoom to '+n+' reported buses · '+(badge?.label ?? 'Multiple route families');
    el.onclick=event=>{event.stopPropagation();camera.go(point,Math.min(17,zoom+2),reduceMotion.matches?0:240)};
   } else {
    const secs=age(v.fixAt);
    el.classList.toggle('old',secs===null || secs<0 || secs>90);
    const arrow=document.createElement('i');arrow.textContent=v.bearing===null?'●':'▲';
    arrow.style.transform='rotate('+(v.bearing||0)+'deg)';
    const label=document.createElement('b');label.textContent=v.route || 'Bus';
    el.append(arrow,label);
    el.title=(v.route || 'Route unknown')+' · '+busServiceLabel(v.service)+' · '+ageText(secs);el.onclick=event=>{event.stopPropagation();details(v,el)};
    el.setAttribute('aria-pressed',String(v.id===selected));
    if(v.id===selected) selectedMarker=el;
   }
   el.dataset.radarKey=n>1?'group:'+groupKey:'bus:'+v.id;
   el.setAttribute('aria-label',el.title);
   markers.push(camera.addVehicle(el,point));
   if(el.dataset.radarKey===focusKey)el.focus({preventScroll:true});
  }

 }
 async function update() {
  if(!active || fetching || document.hidden)return;
  fetching=true;retryAt=null;
  const id=++generation;
  clearTimeout(timer); refresh.disabled=true;
  try {
   const res=await fetch('/api/bengaluru/live-vehicles',{signal:AbortSignal.timeout(15000)});
   if(!res.ok) throw Error();
   const data=await res.json();
   if(data.mode!=='live'||data.status!=='available'||!Array.isArray(data.vehicles)) throw Error();
   if(id===generation){snapshot=data;lastCheck=Date.now();updateBreakdown();render()}
  } catch {
   if(id!==generation)return;
   snapshot=null;render();dismiss(false,true);
   bar.dataset.state='offline';retryAt=Date.now()+30000;count.textContent='Positions unavailable';
   time.title='';get('fleet-breakdown').textContent='Fleet counts are unavailable.';tick();
  } finally {if(id===generation){fetching=false;refresh.disabled=false;if(!document.hidden)timer=setTimeout(update,30000)}}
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
  locate.disabled=true;locate.setAttribute('aria-busy','true');
  locationNotice('Finding your location…');
  function finished(){locate.disabled=false;locate.removeAttribute('aria-busy')}
  navigator.geolocation.getCurrentPosition(({coords})=>{
   finished();
   const point=[coords.longitude,coords.latitude], dot=document.createElement('span');
   dot.className='user-location';dot.setAttribute('role','img');dot.setAttribute('aria-label','Your location');
   locationMarker?.remove();locationMarker=camera.addVehicle(dot,point);
   camera.go(point,15,reduceMotion.matches?0:300);
   const accuracy=Number.isFinite(coords.accuracy)?' · within about '+Math.ceil(coords.accuracy)+' m':'';
   locationNotice('Blue dot: your location'+accuracy,5500);
  },error=>{
   finished();locationNotice(error.code===1?'Location access is off. Allow location in your browser to show the blue dot.':
    error.code===3?'Location timed out. Tap My location to retry.':'Your device could not determine its location. Try again.',8000);
  },{timeout:10000,maximumAge:15000,enableHighAccuracy:true});
 };
 for(const [id,delta] of [['zoom-in',1],['zoom-out',-1]]){
  const button=get(id);button.disabled=false;
  button.onclick=()=>camera.zoomBy(delta,reduceMotion.matches?0:180);
 }
 assignedOnly.onchange=recentOnly.onchange=render;
 document.addEventListener('visibilitychange',()=>{
  clearTimeout(timer);
  if(active && !document.hidden){tick();update()}
 });
 refresh.onclick=update;camera.onMove(render);
 return {
  dismiss,
  select(vehicle){details(vehicle,null,true)},
  start(){active=true;bar.dataset.state='loading';retryAt=null;
   count.textContent='Loading positions…';time.textContent='';refresh.disabled=true;
   clockTimer=setInterval(tick,1000);update()},
  stop(){active=false;generation++;fetching=false;clearInterval(clockTimer);clearTimeout(timer);snapshot=null;render();dismiss(false,true)}
 };
}
