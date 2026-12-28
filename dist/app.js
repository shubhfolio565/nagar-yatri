const $=id=>document.getElementById(id);
const json=async url=>{const res=await fetch(url);if(!res.ok)throw Error(res.status);return res.json()};
let map,canvasMap,ready=false,routes=[],stops={},current=-1,line=[],popup,version=0;
let sourceRoutes=[];
const routesByStop=new Map();
let routeSearchKeys=[];
let timetableFailed=false;
function routeKey(text){return text.toLowerCase().replace(/[\s-]+/g,'')}
const buckets=new Map();
let focusedStopId=null;
let cameraIntent=0;
let historyDepth=history.state?.nagarDepth || 0;
const params = new URLSearchParams(location.search);
// Keep simulated data out of the rider interface. The explicit fixture view
// is available to the outage and recovery tests without changing shared links.
const testFleet=params.get('testFleet')==='1';
if(testFleet)document.querySelectorAll('#demo-only,.demo-guide').forEach(el=>el.hidden=false);
let radarMode = !['explore','route','id','shape','toward','stop'].some(key=>params.has(key));
document.body.classList.toggle('radar-mode',radarMode);
const mapElement=$('map');
let radar;
let pathRequest=0;
let focusedPattern=null,paintedPattern=null;
let busPatternChoice=null;
function paintRadarPath(points=[],ids=[],color=RouteBadges.palette.standard.color,index=-1){
 if(!ready || !radarMode)return;
 const stopStyles=ids.map((id,i)=>({
  color:i===index?'#ad4838':i===0?'#247054':i===ids.length-1?'#a34928':i<index?'#879697':color,
  terminal:i===0 || i===ids.length-1 || i===index
 }));
 if(canvasMap){canvasMap.draw(points,ids,stops,false,[],{color,stopStyles});return}
 const features=ids.map((id,i)=>({type:'Feature',properties:{id,...stopStyles[i]},geometry:{type:'Point',coordinates:stops[id].slice(1)}}));
 if(points.length>1)features.unshift({type:'Feature',properties:{color},geometry:{type:'LineString',coordinates:points}});
 map.getSource('bus-focus').setData({type:'FeatureCollection',features});
}
// Use only tiles already present on the rider's device. Keep a single
// display anchor per observation across zooms, rotation and card changes.
const alignedPoints=new WeakMap();
function displayPoint(vehicle){
 const raw=[vehicle.longitude,vehicle.latitude];
 if(alignedPoints.has(vehicle))return alignedPoints.get(vehicle);
 const age=Date.now()/1000-vehicle.fixAt;
 if(!vehicle.fixAt || age<0 || age>=91 || vehicle.assignment!=='trip' || !Number.isFinite(vehicle.bearing))return raw;
 if((canvasMap?canvasMap.zoom():map.getZoom())<14.3)return raw;
 const roads=canvasMap?canvasMap.roadsNear(raw):streetsNear(raw);
 if(!roads.length)return raw;
 const point=roadPosition(vehicle,roads) || raw;
 alignedPoints.set(vehicle,point);
 return point;
}
function streetsNear(point){
 const layers=['road_motorway','road_trunk_primary','road_secondary_tertiary','road_minor','road_service_track'];
 const {x,y}=map.project(point);
 const radius=Math.min(512,Math.max(16,16*2**(map.getZoom()-16)));
 const roads=[];
 for(const f of map.queryRenderedFeatures([[x-radius,y-radius],[x+radius,y+radius]],{layers})){
  const g=f.geometry;
  if(g.type==='LineString')roads.push({kind:f.properties.class,line:g.coordinates});
  if(g.type==='MultiLineString')for(const line of g.coordinates)roads.push({kind:f.properties.class,line});
 }
 return roads;
}
function fitBusPath(points,vehicle){
 const coordinates=[...points,displayPoint(vehicle)];
 resizeSelectionMap();
 const padding=selectionPadding();
 if(canvasMap){canvasMap.fitBus(coordinates,padding);return}
 const bounds=new maplibregl.LngLatBounds();
 coordinates.forEach(p=>bounds.extend(p));
 map.fitBounds(bounds,{padding,maxZoom:15,duration:motionDuration(450),retainPadding:false});
}
async function shapePoints(shape){
 const bucket=Array.from(new TextEncoder().encode(shape)).reduce((sum,b)=>sum+b,0)%128;
 if(!buckets.has(bucket))buckets.set(bucket,json('data/shapes-'+bucket+'.json').catch(err=>{buckets.delete(bucket);throw err}));
 return (await buckets.get(bucket))[shape];
}
async function showBusPath(vehicle,fit=false){
 const intent=cameraIntent;
 focusedPattern=null;
 const ticket=++pathRequest;
 // A GPS refresh of the same service may change just one highlighted stop.
 // Keep the complete line in place while resolving the updated report.
 const key=vehicle?.routeId && JSON.stringify([vehicle.id,vehicle.routeId,vehicle.route,vehicle.shapeId,vehicle.direction]);
 const reuse=!fit && key && paintedPattern?.key===key;
 if(!reuse){paintedPattern=null;paintRadarPath([])}
 if(!vehicle?.routeId || fit)$('bus-schedule').replaceChildren();
 const status=$('radar-pattern'), explore=$('radar-explore');
 explore.hidden=true;explore.onclick=null;
 const variants=$('radar-variants'), select=$('radar-variant');
 const restoreVariantFocus=document.activeElement===select;
 variants.hidden=true;select.replaceChildren();select.onchange=null;
 status.textContent='';
 if(!vehicle?.routeId)return;
 if(busPatternChoice && (vehicle.id!==busPatternChoice.vehicleId || vehicle.routeId!==busPatternChoice.routeId)){
  busPatternChoice=null;
 }
 status.textContent='Finding timetable route…';
 await timetableReady;
 if(ticket!==pathRequest)return;
 const matches=sourceRoutes.map((row,i)=>({row,i})).filter(({row})=>row[3]===vehicle.routeId &&
  (!vehicle.shapeId || row[4]===vehicle.shapeId) && (!vehicle.direction || row[1]===vehicle.direction));
 if(!matches.length){$('bus-schedule').replaceChildren();status.textContent='Timetable path unavailable for this report.';return}
 let match=matches[0];
 if(matches.length>1){
  select.add(new Option('Choose a timetable pattern',''));
  for(const {row,i} of matches){
   select.add(new Option(stops[row[2][0]][0]+' → '+routes[i][1]+' · '+row[2].length+' stops',i));
  }
  match=matches.find(entry=>entry.i===busPatternChoice?.index);
  variants.hidden=false;select.value=match ? String(match.i) : '';
  if(restoreVariantFocus && document.activeElement===document.body)select.focus({preventScroll:true});
  select.onchange=()=>{
   busPatternChoice=select.value==='' ? null : {vehicleId:vehicle.id,routeId:vehicle.routeId,index:Number(select.value)};
   showBusPath(vehicle,true);
  };
  if(!match){$('bus-schedule').replaceChildren();status.textContent='Bus direction unconfirmed. Choose a timetable pattern to see its stops.';return}
 }
 const {row,i}=match, ids=row[2];
 focusedPattern=i;
 Timetable.display($('bus-schedule'),i,0,true);
 const color=RouteBadges.forRoute(vehicle.route).color;
 const first=stops[ids[0]][0],last=stops[ids.at(-1)][0];
 $('radar-destination').textContent=RiderNames.sourceText(vehicle.direction) ? first+' → '+RiderNames.sourceText(vehicle.direction) : first+' → '+last+' (timetable)';
 explore.hidden=false;explore.onclick=()=>navigate(()=>selectRoute(i));
 const position=matches.length===1 ? busStopPosition(vehicle,ids,stops,Math.floor(Date.now()/1000)) : null;
 if(!reuse)paintRadarPath([],ids,color,position?.index);
 try {
  const points=await shapePoints(row[4]);
  if(ticket!==pathRequest)return;
  if(!points || points.length<2)throw Error('Missing route shape');
  if(!reuse || paintedPattern.index!==position?.index)paintRadarPath(points,ids,color,position?.index);
  paintedPattern={key,index:position?.index};
  status.textContent=ids.length+' timetable stops'+(matches.length>1?' · Chosen pattern':'');
  if(position)status.textContent+=(position.reported?' · Reported stop: ':' · Near at last fix: ')+stops[ids[position.index]][0];
  if(fit && cameraIntent===intent)fitBusPath(points,vehicle);
 } catch {
  if(ticket===pathRequest)status.textContent='Route line unavailable. The stop list is available.';
 }
}
function revealMap(){
 const intro=$('welcome');
 if(!intro)return;
 intro.dispatchEvent(new Event('mapready'));
 if(!intro.inert)intro.remove();
}
function startRadar(){
 revealMap();
 const camera = canvasMap || {
  project:point=>{const {x,y}=map.project(point);return [x,y]},
  bounds:()=>map.getBounds(),
  zoom:()=>map.getZoom(),
  moving:()=>map.isMoving(),
  focus(point,zoom,duration,pin){
   if(pin && duration){
    // Keep the model, badge and hit target together while the ground
    // moves under a followed bus. Never change the reported coordinate.
    const {el,x,y}=pin;
    function place(){
     const p=map.project(point),dx=x-p.x,dy=y-p.y;
     el.style.translate=dx+'px '+dy+'px';
     if(el.cityBus){el.cityBus.dx=dx;el.cityBus.dy=dy}
    }
    place();
    map.on('move',place);
    map.once('moveend',()=>{
     map.off('move',place);
     el.style.translate='';
     if(el.cityBus){el.cityBus.dx=0;el.cityBus.dy=0}
    });
   }
   map.easeTo({center:point,zoom,padding:selectionPadding(),retainPadding:false,duration});
  },
  go:(point,zoom,duration)=>map.easeTo({center:point,zoom,duration}),
  pinch(point){
   if(!point){map.transformCameraUpdate=null;return}
   // MapLibre supplies a scratch transform before applying each touch or
   // inertia step. Move the ground under the bus in that same frame.
   const anchor=maplibregl.LngLat.convert(point),pixel=map.project(point);
   map.transformCameraUpdate=next=>{
    next.setLocationAtPoint?.(anchor,pixel);
    return {center:next.center};
   };
  },
  turn:(around,duration)=>map.rotateTo(map.getBearing()+45,{around,duration}),
  zoomBy:(delta,duration,center,following)=>map.easeTo({
   zoom:map.getZoom()+delta,duration:duration?340:0,easing:t=>1-(1-t)**3,
   ...(center && (following?{around:center}:{center,padding:selectionPadding(),retainPadding:false}))
  }),
  onMove:fn=>map.on('moveend',fn),
  addVehicle:(element,point)=>new maplibregl.Marker({element,subpixelPositioning:true}).setLngLat(point).addTo(map)
 };
 City.controls(camera);
 radar=initializeRadar(camera,showBusPath);
 camera.onMove(()=>{if(activeRide)requestAnimationFrame(placeRideLabels)});
 if(activeRide)drawRide();
 if(canvasMap)camera.onMove(()=>{if(!radarMode)demo()});
 if(radarMode){if(canvasMap)camera.go(City.home,City.zoom,0);radar.start()}
}
function setRadarMode(active){
 if(active===radarMode)return;
 setExpanded($('details').querySelector('.sheet-size'),false);
 if(radarMode)paintRadarPath();
 radarMode=active;
 document.body.classList.toggle('radar-mode',active);
 if(active)radar?.start();else radar?.stop();
}
for(const event of ['pointerdown','wheel','keydown']){
 mapElement.addEventListener(event,()=>{cameraIntent++},{passive:true});
}
// Map controls sit outside the map element. A late shape must respect those gestures too.
for(const id of ['zoom-in','zoom-out','near-me','reset-city','turn-city']){
 $(id).addEventListener('click',()=>{cameraIntent++});
}
// Keep browser history and the explicit Back control on the same selection stack.
function navigate(action) {
 $('link-status').textContent='';
 const before=shareUrl();
 const fromSearch=document.querySelector('.intro').contains(document.activeElement);
 action();
 const after=shareUrl();
 if(after!==before){
  historyDepth++;
  history.pushState({nagarDepth:historyDepth},'',after);
 }
 $('selection-back').hidden=historyDepth===0;
 // The activated result or list row may have disappeared during navigation.
 // Keep the next useful action in view and give keyboard users a stable focus.
 const target=current<0 ? $('serving-routes').querySelector('button') : $('summary');
 if(fromSearch || document.activeElement===document.body){
  target?.focus({preventScroll:true});
  if(matchMedia('(max-width:700px)').matches)target?.scrollIntoView({block:'nearest'});
 }
}
$('selection-back').onclick=()=>history.back();
$('selection-back').hidden=historyDepth===0;
window.addEventListener('popstate',()=>{
 historyDepth=history.state?.nagarDepth || 0;
 $('selection-back').hidden=historyDepth===0;
 $('search').value='';
 $('results').replaceChildren();
 if(lastTrip && history.state?.trip===lastTrip.id){lastTrip.open();return}
 if(!location.search)returnToLive();
 else if(routes.length)openInitialSelection();
 if(lastTrip && history.state?.options===lastTrip.id){
  history.replaceState({nagarDepth:historyDepth},'');lastTrip.back();return;
 }
 if(history.state?.query){
  $('search').value=history.state.query;
  $('search').focus({preventScroll:true});search();
 }
});
let activeRide=null,ridePins=[],lastTrip=null;
function clearRide(){
 if(!activeRide)return;
 activeRide=null;
 ridePins.forEach(pin=>pin.remove());ridePins=[];
 document.body.classList.remove('in-trip');
 $('itinerary').replaceChildren();
 if(map && ready)map.getSource('bus-focus').setData({type:'FeatureCollection',features:[]});
}
function showItinerary(legs,render,back){
 const id=Date.now();
 lastTrip={id,back,open(){
  returnToLive();
  setRadarMode(false);
  setStopOnly(false);
  setExpanded($('details').querySelector('.sheet-size'),false);
  activeRide=legs;document.body.classList.add('in-trip');
  render();
  $('summary').focus({preventScroll:true});
  if(ready)drawRide();
 }};
 history.replaceState({...history.state,options:id},'');
 history.pushState({trip:id,nagarDepth:++historyDepth},'',location.pathname);
 lastTrip.open();
}
// Keep a dot on the precise platform even if a label must move to the
// opposite side of the dot to clear another label or a map control.
function placeRideLabels(){
 if(!activeRide)return;
 const mapBox=mapElement.getBoundingClientRect();
 const pins=[...document.querySelectorAll('.ride-anchor')];
 const blocked=[...document.querySelectorAll('.intro,#details,.zoom-group,#near-me,.map-key'),...pins]
  .map(el=>({el,box:el.getBoundingClientRect()}));
 const choices=pins.map(pin=>{
  const label=pin.firstElementChild,{left,top,width,height}=pin.getBoundingClientRect();
  const x=left+width/2,y=top+height/2,w=label.offsetWidth,h=label.offsetHeight;
  const options=[];
  for(const [dx,dy] of [[-w/2,-h-3],[-w/2,3],[4,-h/2],[-w-4,-h/2],[3,-h-3],[-w-3,-h-3],[3,3],[-w-3,3]]){
   const l=x+dx,t=y+dy,r=l+w,b=t+h;
   if(l<2||r>mapBox.right-2||t<2||b>mapBox.bottom-2)continue;
   const overlaps=box=>l<box.right+2&&r>box.left-2&&t<box.bottom+2&&b>box.top-2;
   if(!blocked.some(({el,box})=>el!==pin&&overlaps(box))){
    options.push({dx,dy,label,overlaps,left:l,top:t,right:r,bottom:b});
   }
  }
  return options;
 });
 // At most three waypoints. Prefer a complete fit over a greedy placement.
 function place(used){
  if(used.length===choices.length)return used;
  for(const choice of choices[used.length]){
   if(!used.some(choice.overlaps)){
    const fit=place([...used,choice]);
    if(fit)return fit;
   }
  }
 }
 for(const {label,dx,dy} of place([])||choices.flatMap(options=>options.slice(0,1))){
  label.style.left=dx+'px';label.style.top=dy+'px';
 }
}
function drawRide(){
 const legs=activeRide;
 const segments=legs.filter(l=>l.path).map(l=>({points:l.path.points,color:l.color}));
 const points=segments.flatMap(segment=>segment.points);
 if(canvasMap)canvasMap.journey(segments);
 else map.getSource('bus-focus').setData({type:'FeatureCollection',features:segments.map(({points,color})=>({
  type:'Feature',properties:{color},geometry:{type:'LineString',coordinates:points}
 }))});
 function pin(id,label,color){
  const element=document.createElement('span'),point=stops[id].slice(1);
  element.className='ride-anchor';
  const caption=document.createElement('span');caption.className='ride-pin';caption.textContent=label;element.append(caption);
  element.setAttribute('aria-label',label+' · '+stops[id][0]);
  element.style.setProperty('--leg',color);
  points.push(point);
  ridePins.push(canvasMap?canvasMap.addPin(element,point):
   new maplibregl.Marker({element,anchor:'bottom'}).setLngLat(point).addTo(map));
 }
 legs.forEach((l,i)=>pin(l.board,i?'Change':'Board',l.color));
 pin(legs.at(-1).exit,'Get off',legs.at(-1).color);
 resizeSelectionMap();
 const pad=selectionPadding(),h=mapElement.clientHeight,w=mapElement.clientWidth;
 const stacked=$('details').getBoundingClientRect().width>w*.65;
 pad.left=Math.max(pad.left,48);
 // Reserve the full control column plus half of the widest endpoint.
 pad.right=108;
 if(w<=700 && h<290){pad.right=52;pad.bottom=102}
 pad.top=Math.max(pad.top,stacked?Math.min(112,h*.45):54);
 pad.bottom=Math.max(pad.bottom,50,Math.min(96,h*.21));
 requestAnimationFrame(()=>requestAnimationFrame(placeRideLabels));
 if(canvasMap){canvasMap.fitBus(points,pad);return}
 const bounds=new maplibregl.LngLatBounds();points.forEach(p=>bounds.extend(p));
 map.fitBounds(bounds,{padding:pad,bearing:0,maxZoom:16,retainPadding:false,duration:motionDuration(450)});
}
function returnToLive(){
 clearRide();
 if(radarMode)radar?.dismiss(false,true);
 document.querySelector('.map-key').open=false;
 $('link-status').textContent='';
 ++version;current=-1;focusedStopId=null;line=[];directionArrows=[];
 $('demo').checked=false;$('live').checked=false;toggleFleet();
 if(ready){setBoardingPin(null);popup?.remove();canvasMap?.clearPopup();draw(false)}
 $('search').value='';$('results').replaceChildren();
 setRadarMode(true);
}
for(const link of document.querySelectorAll('.dismiss-selection,.home-mark')){
 link.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  if(location.search || activeRide){historyDepth=0;history.pushState({nagarDepth:0},'',link.href)}
  $('selection-back').hidden=true;
  returnToLive();
  document.querySelector('.home-mark').focus({preventScroll:true});
 });
}
$('recenter').onclick=()=>{
 if(focusedStopId)showStop(focusedStopId);
 else draw();
};

function announce(id,text){
 const region=$(id);
 if(region.textContent!==text)region.textContent=text;
}
function say(text){announce('notice',text)}
function button(parent,text,action){const b=document.createElement('button');b.textContent=text;b.onclick=action;parent.append(b);return b}
function routeChoice(parent,number,destination,action){
 const choice=button(parent,'',action);
 choice.setAttribute('aria-label','Route '+number+' toward '+destination);
 const badge=document.createElement('strong');
 badge.className='route-number';
 badge.textContent=number;
 RouteBadges.apply(badge,RouteBadges.forRoute(number));
 const label=document.createElement('span');
 label.textContent='toward '+destination;
 choice.append(badge,' ',label);
 choice.className='route-choice';
 return choice;
}
function motionDuration(pixels) {
 if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
 return Math.round(Math.min(600, 180 + pixels * 0.35));
}
function resetShareFeedback() {
 $('share-status').textContent='';
 $('manual-link').hidden=true;
}
function shareUrl() {
 const url=new URL(location.pathname,location.origin);
 if(current>=0){
  const [name,head,,routeId,shape]=routes[current];
  url.search=new URLSearchParams({route:name,id:routeId,toward:head,shape});
 }
 if(focusedStopId!==null) url.searchParams.set('stop',focusedStopId);
 return url.href;
}
$('copy-link').onclick=async()=>{
 const url=shareUrl();
 resetShareFeedback();
 try {
  await navigator.clipboard.writeText(url);
  if(url===shareUrl())$('share-status').textContent='Link copied.';
 } catch {
  if(url!==shareUrl())return;
  const field=$('manual-link');
  field.value=url;field.hidden=false;field.focus();field.select();
  $('share-status').textContent='Select and copy this link.';
 }
};
function showStop(id) {
 if(focusedStopId!==id) resetShareFeedback();
 $('selected-stop').textContent=(current<0?'':'Stop · ')+stops[id][0];
 focusedStopId=id;
 $('recenter').disabled=false;
 $('recenter').textContent='Show stop';
 const detail=$('boarding-detail');
 const row=routes[current];
 let heading=stops[id][0];
 const position=row?.[2].indexOf(id) ?? -1;
 if(position>=0)Timetable.display($('schedule'),current,position);
 const repeated=position>=0 && row[2].lastIndexOf(id)!==position;
 if(position>=0){
  heading+=' · '+row[0]+' toward '+row[1];
  const next=row[2][position+1];
  let sequence='Final stop. This trip ends here.';
  if(repeated)sequence='This trip calls here more than once. Check the stop order below.';
  else if(next)sequence=(position===0?'Starts here. ':'')+'Next stop: '+stops[next][0]+'.';
  detail.textContent='Toward '+row[1]+'. '+sequence+' Check the boarding side and crossing locally.';
 } else {
  detail.textContent='Timetable stop location. Choose a serving direction and check the boarding side locally.';
 }
 detail.hidden=false;
 for(const item of $('stops').children){
  if(item.dataset.stop===id && !repeated)item.setAttribute('aria-current','location');
  else item.removeAttribute('aria-current');
 }
 if (!ready) return;
 resizeSelectionMap();
 const [,x,y]=stops[id], center=[x,y];
 setBoardingPin(stops[id]);
 const padding=selectionPadding();
 if (canvasMap) {canvasMap.showStop([heading,x,y],padding);return}
 popup?.remove();
 popup=new maplibregl.Popup({offset:[0,-27],focusAfterOpen:false}).setLngLat(center).setText(heading).addTo(map);
 const distance=map.project(center).dist(map.project(map.getCenter()));
 map.easeTo({center,zoom:Math.max(15,map.getZoom()),padding,retainPadding:false,duration:motionDuration(distance)});
}
function browseStop(id) {
 clearRide();
 $('shape-status').replaceChildren();
 $('details').querySelector('.panel-body').scrollTop=0;
 setRadarMode(false);
 $('search').value='';
 $('results').replaceChildren();
 const box=$('serving-routes');
 const previousRoute=routes[current]?.[0];
 box.replaceChildren();
 ++version;
 current=-1;
 line=[];
 setStopOnly(true);
 $('copy-link').disabled=false;
 const heading=document.createElement('h2');
 heading.textContent='Stop details';
 $('summary').replaceChildren(heading);
 $('stops').replaceChildren();
 $('direction').replaceChildren();
 const serving=(routesByStop.get(id) || []).map(index=>({row:routes[index],index}));
 serving.sort((a,b)=>Number(b.row[0]===previousRoute)-Number(a.row[0]===previousRoute));
 serving.forEach(({row:[name,head],index})=>{
  routeChoice(box,name,head,()=>{
   box.replaceChildren();
   $('search').value='';
   navigate(()=>selectRoute(index,id));
  });
 });
 if(!box.childElementCount) box.textContent='No timetable routes serve this stop.';
 showStop(id);
 draw(false);
}
function setStopOnly(active) {
 $('details').classList.toggle('stop-only',active);
 $('leg-note').hidden=true;
 if(active)$('schedule').replaceChildren();
 $('live').disabled=active;
 $('demo').disabled=active || !testFleet;
 if(active && ($('demo').checked || $('live').checked)){
  $('live').checked=false;
  $('demo').checked=false;
  toggleFleet();
 }
}
function pickMapStop(id) {
 navigate(()=>{
  if(radarMode && focusedPattern!==null && routes[focusedPattern][2].includes(id))selectRoute(focusedPattern,id);
  else if(current>=0 && routes[current][2].includes(id)) showStop(id);
  else browseStop(id);
 });
}
// Both renderers anchor the pin tip at the timetable coordinate.
let boardingPin, directionArrows = [];
function setBoardingPin(stop) {
 boardingPin?.remove();
 boardingPin = null;
 if (!stop || !ready) return;
 const element = document.createElement('img');
 element.className = 'boarding-pin';
 element.src = 'vendor/boarding-stop.svg';
 element.alt = '';
 const point = stop.slice(1);
 boardingPin = canvasMap ? canvasMap.addPin(element, point) :
  new maplibregl.Marker({element, anchor:'bottom'}).setLngLat(point).addTo(map);
}
function addNetworkStops() {
 if (canvasMap) {canvasMap.setNetwork(stops);return}
 if (!ready || !Object.keys(stops).length || map.getSource('network-stops')) return;
 const features = Object.entries(stops).map(([id, [name, lon, lat]]) => ({
  type: 'Feature', geometry: {type: 'Point', coordinates: [lon, lat]}, properties: {id, name}
 }));
 map.addSource('network-stops', {type: 'geojson', data: {type: 'FeatureCollection', features}});
 map.addLayer({
  id: 'nearby-stops', type: 'symbol', source: 'network-stops', minzoom: 14,
  layout: {
   'icon-image': map.hasImage('timetable-stop') ? 'timetable-stop' : 'bus', 'icon-size': 1,
   'text-field': ['step', ['zoom'], '', 16.7, ['get', 'name']],
   'text-font': ['Noto Sans Regular'], 'text-size': 12, 'text-padding': 8,
   'text-anchor': 'left', 'text-offset': [0.9, 0], 'text-optional': true
  },
  paint: {...Daylight.stopPaint(), 'text-halo-width': 1.3}
 }, 'route-casing');
 function relight(){
  for(const [key,value] of Object.entries(Daylight.stopPaint()))map.setPaintProperty('nearby-stops',key,value);
 }
 document.addEventListener('citylight',relight);
 map.once('remove',()=>document.removeEventListener('citylight',relight));
}
// Both engines fit into the exposed map. The phone sheet already reduces
// the map element. The floating desktop detail card still covers its left side.
function selectionPadding() {
 const mapBox=mapElement.getBoundingClientRect();
 const gap=Math.min(36,Math.floor(Math.min(mapBox.width,mapBox.height)/9));
 const card=$(radarMode?'radar-card':'details').getBoundingClientRect();
 const searchBox=document.querySelector('.search-pill').getBoundingClientRect();
 const statusBox=$('radar-bar').getBoundingClientRect();
 const protectedTop=Math.max(searchBox.bottom,statusBox.bottom);
 const cardCoversLeft=card.width>0 && card.width<mapBox.width*.65 && card.top<mapBox.bottom;
 const left=cardCoversLeft ? Math.ceil(card.right-mapBox.left)+gap : gap;
 const top=cardCoversLeft ? gap : Math.min(Math.ceil(protectedTop-mapBox.top)+gap,mapBox.height*.36);
 return {top:Math.floor(top),right:gap,bottom:gap,left};
}
function resizeSelectionMap() {
 if(canvasMap)canvasMap.resize();
 else map?.resize();
}
new ResizeObserver(()=>{if(ready)resizeSelectionMap()}).observe(mapElement);
function draw(moveCamera=true){
 if(!ready)return;
 if(moveCamera)resizeSelectionMap();
 const ids=current>=0?routes[current][2]:[];
 const color=RouteBadges.forRoute(routes[current]?.[0]).color;
 if(canvasMap){canvasMap.draw(line,ids,stops,moveCamera && !focusedStopId,ids.length ? directionArrows : [],null,selectionPadding(),color);if(moveCamera && focusedStopId)showStop(focusedStopId);demo();return}
 map.getSource('direction-arrows').setData({type:'FeatureCollection',features:(ids.length ? directionArrows : []).map(a=>({
  type:'Feature', geometry:{type:'Point',coordinates:a.point}, properties:{bearing:a.bearing,minZoom:a.minZoom}
 }))});
 map.getSource('path').setData({type:'FeatureCollection',features:line.length>1?[{type:'Feature',geometry:{type:'LineString',coordinates:line},properties:{color}}]:[]});
 if (map.getLayer('nearby-stops')) {
  const iconOpacity = ids.length ? ['case',['in',['get','id'],['literal',ids]],0,1] : 1;
  map.setPaintProperty('nearby-stops','icon-opacity',iconOpacity);
 }
 map.getSource('stations').setData({type:'FeatureCollection',features:ids.map(id=>({type:'Feature',geometry:{type:'Point',coordinates:stops[id].slice(1)},properties:{id,color}}))});
 if(moveCamera && focusedStopId)showStop(focusedStopId);
 else if(moveCamera && ids.length){
  const extent=line.length ? line : ids.map(id=>stops[id].slice(1));
  const bounds=new maplibregl.LngLatBounds();
  extent.forEach(point=>bounds.extend(point));
  const distance=map.project(bounds.getCenter()).dist(map.project(map.getCenter()));
  map.fitBounds(bounds,{padding:selectionPadding(),retainPadding:false,maxZoom:15,duration:motionDuration(distance)});
 }
 demo();
}
let fleet = null, timer, requestId = 0, outage = false, markers = [];
let selectedRouteBus=null;
function routeGroups(vehicles){
 const groups=[];
 const zoom=canvasMap?canvasMap.zoom():map.getZoom();
 const radius=zoom<14?44:City.spacing(56);
 for(const v of vehicles){
  const at=displayPoint(v);
  const point=canvasMap?canvasMap.project(at):map.project(at);
  if(!point)continue;
  const [x,y]=canvasMap?point:[point.x,point.y];
  if(x<0||y<0||x>=mapElement.clientWidth||y>=mapElement.clientHeight)continue;
  const group=groups.find(g=>Math.hypot(g.x-x,g.y-y)<radius);
  if(group)group.list.push(v);
  else groups.push({x,y,list:[v]});
 }
 return groups.map(g=>g.list);
}
function demo() {
 const focusedId=document.activeElement?.dataset.vehicleId;
 const report=$('route-report');
 report.hidden=!selectedRouteBus;
 for (const marker of markers) marker.remove();
 markers = [];
 const live = $('live').checked;
 if ((!live && !$('demo').checked) || current < 0) return;
 if (!fleet) { announce('fleet-status',live ? 'Loading reported positions…' : 'Loading demo positions…'); return; }
 if (fleet.status !== 'available') {
  if(selectedRouteBus)report.textContent='Selected bus · position unavailable.';
  announce('fleet-status','Bus positions unavailable. Retrying automatically.');
  return;
 }
 const all = !live && $('fleet-scope').value === 'all';
 const visible = fleet.vehicles.filter(v => live ? v.routeId === sourceRoutes[current][3] : all || v.route === sourceRoutes[current][0]);
 announce('fleet-status',visible.length + (live ? ' reported ' : ' demo ') + (visible.length === 1 ? 'bus' : 'buses') +
   (all ? ' across the test fleet.' : ' on route ' + routes[current][0] + ' (both directions).'));
 if(selectedRouteBus && !visible.some(v=>v.id===selectedRouteBus))report.textContent='Selected bus absent from the current reports.';
 if (!ready) return;
 for (const group of (live?routeGroups(visible):visible.map(v=>[v]))) {
  const vehicle=group[0];
  const age = vehicle.ageSeconds;
  const lastSeen = age === null || age < 0 ? 'Fix time unknown' :
    'Last seen ' + (age < 60 ? age + ' sec' : Math.floor(age / 60) + ' min') + ' ago';
  const route = RiderNames.sourceText(vehicle.route, 'Route unknown');
  const ageState = vehicle.freshness === 'stale' ? 'Stale · ' : '';
  const serviceLabel=busServiceLabel(vehicle.service);
  const detail = (live ? 'Reclaim · ' : 'Demo · ') + ageState + route + ' · '+serviceLabel+' · ' + (RiderNames.sourceText(vehicle.direction) ? 'Toward ' + RiderNames.sourceText(vehicle.direction) : 'Direction unknown') + ' · ' + lastSeen;
  const el = document.createElement('button');
  RouteBadges.apply(el,RouteBadges.forRoute(vehicle.route));
  el.dataset.vehicleId=vehicle.id;
  el.setAttribute('aria-pressed',String(selectedRouteBus===vehicle.id));
  el.className = 'marker'; el.dataset.state = vehicle.freshness;
  el.dataset.route = vehicle.route || 'unknown'; el.title = detail; el.setAttribute('aria-label', detail);
  const arrow = document.createElement('i');
  arrow.textContent = Number.isFinite(vehicle.bearing) ? '▲' : '●';
  if(Number.isFinite(vehicle.bearing))arrow.style.transform = 'rotate(' + vehicle.bearing + 'deg)';
  const label = document.createElement('b'), time = document.createElement('span');
  label.textContent = route + (live ? '' : ' · Demo'); time.textContent = ageState + lastSeen; label.append(time); el.append(arrow,label);
  if(live){
   el.classList.add('route-report-marker');
   if(group.length>1){
    el.classList.add('cluster');el.textContent=group.length;
    el.title='Choose from '+group.length+' reports · '+route;
    el.setAttribute('aria-label',el.title);
   }
   el.classList.toggle('old',vehicle.freshness!=='fresh');
  }
  const point = live ? displayPoint(vehicle) : [vehicle.longitude,vehicle.latitude];
  City.model(el,vehicle,group.length>1,point);
  if(selectedRouteBus===vehicle.id)report.textContent=detail;
  el.onclick=()=>{
   if(live && radar){
    historyDepth=0;
    history.pushState({nagarDepth:0},'',location.pathname);
    $('selection-back').hidden=true;
    returnToLive();
    radar.select(vehicle,group);
    return;
   }
   selectedRouteBus=selectedRouteBus===vehicle.id?null:vehicle.id;
   for(const marker of document.querySelectorAll('.marker[data-vehicle-id]')){
    marker.setAttribute('aria-pressed',String(marker.dataset.vehicleId===selectedRouteBus));
   }
   report.hidden=!selectedRouteBus;
   report.textContent=selectedRouteBus?detail:'';
  };
  markers.push(canvasMap ? canvasMap.addVehicle(el,point) : new maplibregl.Marker({element:el}).setLngLat(point).addTo(map));
  if(focusedId===vehicle.id)el.focus({preventScroll:true});
 }
}
async function refreshFleet(simulate = false) {
 clearTimeout(timer);
 const id = ++requestId;
 const live = $('live').checked;
 if(current<0 || (!live && !$('demo').checked))return;
 let delay=live ? 30000 : simulate ? 5000 : 15000;
 try {
  const res = await fetch(live ? '/api/bengaluru/live-vehicles?route=' + encodeURIComponent(sourceRoutes[current][3]) : '/api/bengaluru/vehicles' + (simulate ? '?simulate=outage' : ''), {signal: AbortSignal.timeout(10000)});
  if (live && res.status===503) {
   const retry=Number(res.headers.get('Retry-After'));
   if(retry>0 && retry<=30)delay=retry*1000;
  }
  if (!res.ok) throw Error(res.status);
  const data = await res.json();
  if (data.mode !== (live ? 'live' : 'test') || data.status !== 'available' || !Array.isArray(data.vehicles)) throw Error();
  if (id === requestId) fleet = data;
 } catch {
  if (id === requestId) fleet = {status:'unavailable'};
 }
 if (id !== requestId) return;
 outage = false; $('fleet-outage').disabled = false;
 demo(); timer = setTimeout(refreshFleet, delay);
}
$('fleet-scope').onchange = demo;
$('fleet-outage').onclick = () => {
 if (outage) return;
 outage = true; $('fleet-outage').disabled = true; refreshFleet(true);
};
function toggleFleet() {
 selectedRouteBus=null;
 const live = $('live').checked;
 const enabled = live || $('demo').checked;
 for (const el of [$('fleet-scope'),document.querySelector('label[for=fleet-scope]'),$('fleet-outage')]) el.hidden=live;
 $('fleet-controls').hidden = !enabled;
 clearTimeout(timer); ++requestId; fleet = null; outage = false; $('fleet-outage').disabled = false;
 demo(); if (enabled) refreshFleet();
}
async function selectRoute(index,stopId=null){
 clearRide();
 if(current!==index)selectedRouteBus=null;
 $('details').querySelector('.panel-body').scrollTop=0;
 $('schedule').replaceChildren();
 $('shape-status').replaceChildren();
 setRadarMode(false);
 const initialIntent=cameraIntent;
 setStopOnly(false);
 $('boarding-detail').hidden=true;
 $('recenter').disabled=false;
 $('recenter').textContent='Show route';
 if(ready)setBoardingPin(null);
 canvasMap?.clearPopup();
 line=[];directionArrows=[];

 resetShareFeedback();
 $('selected-stop').textContent='';
 $('copy-link').disabled=false;
 focusedStopId=null;
 const request=++version;current=index;if($('live').checked){fleet=null;refreshFleet()}
 const [name,head,ids,,shape]=routes[index];
 popup?.remove();demo();$('summary').replaceChildren();const h=document.createElement('h2');h.textContent='Route '+name;$('summary').append(h);
 const dir=$('direction');dir.replaceChildren();routes.forEach((r,i)=>{if(sourceRoutes[i][0]===sourceRoutes[index][0]){const option=new Option(r[1]+' · '+r[2].length+' stops',i);dir.add(option)}});dir.value=index;
 $('direction-text').textContent=dir.selectedOptions[0].text;
 $('stops').replaceChildren();
 Timetable.display($('schedule'),index,0);
 for(const id of ids){
  button($('stops'),stops[id][0],()=>navigate(()=>showStop(id)));
  $('stops').lastElementChild.dataset.stop=id;
 }
 draw(false);
 if(stopId!==null)showStop(stopId);
 async function loadShape(allowFit){
  let points,failed=false;
  try {points=await shapePoints(shape)} catch {failed=true}
  if(request!==version)return;
  const status=$('shape-status');
  status.replaceChildren();
  line=points?.length>1 ? points : [];
  directionArrows=routeArrows(line,stops[ids[0]],stops[ids.at(-1)]);
  if(!line.length){
   status.textContent=failed?'Route line could not load. Timetable stops are shown. ':'No route line for this pattern. Timetable stops are shown.';
   if(failed)button(status,'Retry route line',()=>{
    status.textContent='Loading route line…';
    loadShape(false);
   });
  }
  draw(allowFit && !focusedStopId && cameraIntent===initialIntent);
 }
 await loadShape(true);
}
function search(){
 if(timetableFailed){
  const box=$('results');
  box.textContent='Route data could not load. ';
  button(box,'Retry timetable',()=>{
   timetableFailed=false;
   box.textContent='Loading routes and stops…';
   $('search').focus();
   timetableReady=loadTimetable();
  });
  return;
 }
 if (!routes.length && $('search').value.trim()) { $('results').textContent='Loading routes and stops…';return }
 const term=$('search').value.trim().toLowerCase(),box=$('results');box.replaceChildren();if(!term)return;
 const key=routeKey(term), exact=[], partial=[];
 if(key) routeSearchKeys.forEach((name,i)=>{
  if(name===key)exact.push(i);
  else if(partial.length<8 && name.includes(key))partial.push(i);
 });
 const found=exact.concat(partial).filter((idx,i,all)=>all.findIndex(j=>routes[j][0]===routes[idx][0] && routes[j][1]===routes[idx][1])===i).slice(0,8);
 function saveQuery(){history.replaceState({...history.state,query:$('search').value},'')}
 function choose(i){saveQuery();box.replaceChildren();$('search').value='';navigate(()=>selectRoute(i))}
 found.forEach(i=>routeChoice(box,routes[i][0],routes[i][1],()=>choose(i)));
 const matches=Object.keys(stops).filter(id=>stops[id][0].toLowerCase().includes(term)).slice(0,8);
 for(const id of matches){
  const name=stops[id][0];
  const result=button(box,'Stop · '+name,()=>{saveQuery();navigate(()=>browseStop(id))});
  result.dataset.kind='stop';
  if(matches.some(other=>other!==id && stops[other][0]===name)){
   const options=(routesByStop.get(id) || []).map(i=>routes[i]);
   const sample=options.find(row=>row[0]===routes[current]?.[0]) || options[0];
   if(sample){
    const hint=document.createElement('span');
    hint.className='result-direction';
    hint.textContent=sample[0]+' toward '+sample[1];
    result.append(hint);
   }
  }
 }
 if(box.children.length>4){
  const extra=Array.from(box.children).slice(4);
  for(const child of extra)child.remove();
  const more=button(box,'More matches',()=>{more.remove();box.append(...extra);extra[0].focus()});
 }
 if(!found.length&&!matches.length)box.textContent='No matches. Try a shorter stop name or a route number.'
}
$('search').oninput=()=>{$('link-status').textContent='';search()};$('direction').onchange=e=>{
 const index=Number(e.target.value);
 const stop=routes[index][2].includes(focusedStopId)?focusedStopId:null;
 navigate(()=>selectRoute(index,stop));
};
for(const [id,other] of [['live','demo'],['demo','live']]) $(id).onchange=()=>{if($(id).checked) $(other).checked=false;toggleFleet()};
function watchBasemapRequests(renderer) {
 const tileWarning='Some map tiles could not load. Route and stop search is available.';
 const sourceWarning='A basemap source could not load. Route and stop search is available.';
 const failedTiles=new Map();
 const failedSources=new Set();
 function updateNotice(){
  if(failedSources.size || failedTiles.size)revealMap();
  const message=failedSources.size ? sourceWarning : failedTiles.size ? tileWarning : '';
  const current=$('notice').textContent;
  if(message || current===tileWarning || current===sourceWarning)say(message);
 }
 function clearTile(tile){
  if(!failedTiles.has(tile))return;
  clearTimeout(failedTiles.get(tile));
  failedTiles.delete(tile);
  updateNotice();
 }
 renderer.on('error',event=>{
  console.error(event.error);
  if(!['vector','raster'].includes(event.source?.type))return;
  if(event.tile){
   if(failedTiles.has(event.tile))return;
   // Retry only this tile once. A second failure leaves its notice visible.
   const timer=setTimeout(()=>renderer.refreshTiles(event.sourceId,[event.tile.tileID.canonical]),1500);
   failedTiles.set(event.tile,timer);
  }else{
   failedSources.add(event.sourceId);
  }
  updateNotice();
 });
 renderer.on('sourcedata',event=>{
  if(event.sourceDataType==='metadata' && failedSources.delete(event.sourceId))updateNotice();
  clearTile(event.tile);
 });
 renderer.on('sourcedataabort',event=>clearTile(event.tile));
 renderer.on('remove',()=>{for(const timer of failedTiles.values())clearTimeout(timer)});
}
async function initializeWebGL() {
 const style = City.setup(EnglishMapStyle(await json('liberty.json')));
 // MapLibre requires absolute sprite URLs, including the Site's own highway shields.
 for (const sprite of style.sprite) sprite.url = new URL(sprite.url, document.baseURI).href;
 // Resolve Site-hosted tile URLs before passing them to a Web Worker.
 // Bound the 3D drawing buffer once, without resizing mid-gesture. Controls,
 // route labels on buses and the touch coordinate system stay in CSS pixels.
 const touch=matchMedia('(pointer:coarse)').matches;
 const pixelRatio=Math.min(devicePixelRatio,touch?1.125:1.5);
 // OpenMapTiles stops at 14. Split once in MapLibre's worker so a close
 // mobile view doesn't keep drawing the entire neighbourhood. Keep the
 // seven remaining overzoom levels and full detail through zoom 22.
 const maxZoom=22,experimentalZoomLevelsToOverscale=touch?maxZoom-15:undefined;
 map=new maplibregl.Map({pixelRatio,maxZoom,experimentalZoomLevelsToOverscale,fadeDuration:100,container:'map',style,transformRequest:url=>({url:new URL(url,document.baseURI).href}),center:City.home,zoom:City.zoom,pitch:City.tilt,bearing:City.angle,minPitch:25,maxPitch:64,canvasContextAttributes:{antialias:devicePixelRatio<=1.25}});
 map.on('moveend',()=>{if(!radarMode)demo()});
 map.on('zoomend',()=>{if(map.getZoom()<14)popup?.remove()});
 if($('welcome-stage'))$('welcome-stage').textContent='Drawing the streets…';
 watchBasemapRequests(map);
 // Fetch the street renderer alongside the first tiles. Mount only once
 // the WebGL style is ready, before the rider starts exploring.
 Promise.all([import('./streets.js?v=20261228-tiles'),map.once('load')])
  .then(([module])=>module.mount(map))
  .catch(error=>console.warn('Detailed streets unavailable. Keeping simple markers.',error));
 map.on('load',async ()=>{
 if($('welcome-stage'))$('welcome-stage').textContent='Adding bus stops…';
 City.attach(map);
 // Respect manual expansion. Start compact when switching to a phone viewport.
 const narrow=matchMedia('(max-width:640px)');
 function compactCredits(){
  if(narrow.matches)requestAnimationFrame(()=>
   mapElement.querySelector('.maplibregl-compact-show .maplibregl-ctrl-attrib-button')?.click());
 }
 narrow.addEventListener('change',compactCredits);
 compactCredits();
 try {
  const icon = await map.loadImage('vendor/timetable-stop.png');
  map.addImage('timetable-stop', icon.data, {pixelRatio:2});
 } catch { /* The basemap bus sprite remains available. */ }
 try {
  const arrow = await map.loadImage('vendor/route-chevron.png');
  map.addImage('direction-chevron',arrow.data,{pixelRatio:2});
 } catch { /* Direction remains available in the timetable. */ }
 for(const id of ['path','stations','direction-arrows'])map.addSource(id,{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 const lineLayout = {'line-cap':'round','line-join':'round'};
 map.addLayer({id:'route-casing',type:'line',source:'path',minzoom:8,layout:lineLayout,paint:{
  'line-color':'#ffffff','line-width':['interpolate',['linear'],['zoom'],8,3.5,11,4.5,14,6]}});
 map.addLayer({id:'route-line',type:'line',source:'path',minzoom:8,layout:lineLayout,paint:{
  'line-color':['get','color'],'line-width':['interpolate',['linear'],['zoom'],8,1.5,11,2.5,14,4]}});
 if(map.hasImage('direction-chevron')) map.addLayer({
  id:'route-direction',type:'symbol',source:'direction-arrows',minzoom:13,
  filter:['>=',['zoom'],['get','minZoom']],
  layout:{'icon-image':'direction-chevron','icon-rotation-alignment':'map','icon-rotate':['get','bearing'],'icon-allow-overlap':true,'icon-ignore-placement':true}
 });
 map.addLayer({id:'stop-points',type:'circle',source:'stations',minzoom:11.5,paint:{
  'circle-color':'#ffffff','circle-stroke-color':['get','color'],'circle-stroke-width':['interpolate',['linear'],['zoom'],11.5,1,14,2],'circle-radius':['interpolate',['linear'],['zoom'],11.5,1.75,14,4]}});
 map.addSource('bus-focus',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 const focusLine={type:'line',source:'bus-focus',filter:['==',['geometry-type'],'LineString'],layout:lineLayout};
 map.addLayer({...focusLine,id:'bus-focus-casing',paint:{'line-color':'#ffffff','line-width':7}});
 map.addLayer({...focusLine,id:'bus-focus-line',paint:{'line-color':['get','color'],'line-width':4}});
 map.addLayer({id:'bus-focus-stops',type:'circle',source:'bus-focus',filter:['==',['geometry-type'],'Point'],
  paint:{'circle-color':'#fff','circle-stroke-color':['get','color'],'circle-stroke-width':2.5,
   'circle-radius':['interpolate',['linear'],['zoom'],
    9,['case',['get','terminal'],6,2],
    12,['case',['get','terminal'],6,3.5],
    15,['case',['get','terminal'],6,5]]}});
 for(const layer of ['bus-focus-stops','stop-points','nearby-stops']){
  map.on('mouseenter',layer,()=>{map.getCanvas().style.cursor='pointer'});
  map.on('mouseleave',layer,()=>{map.getCanvas().style.cursor=''});
 }
 map.on('click',event=>{
  const {x,y} = event.point, radius = 12;
  const layers = ['bus-focus-stops','stop-points','nearby-stops'].filter(id=>map.getLayer(id));
  const candidates = map.queryRenderedFeatures([[x-radius,y-radius],[x+radius,y+radius]],{layers});
  const distance = f=>map.project(f.geometry.coordinates).dist(event.point);
  const nearest = candidates.sort((a,b)=>distance(a)-distance(b))[0];
  if (nearest && distance(nearest)<=radius) pickMapStop(nearest.properties.id);
  else radar?.dismiss();
 });ready=true;addNetworkStops();draw();startRadar()})
}
initializeWebGL().catch(() => {
 if($('welcome-stage'))$('welcome-stage').textContent='Opening the lightweight map…';
 $('view-help').textContent='Lightweight city view. This browser uses a fixed camera and simplified buildings and buses.';
 map?.remove();
 map=null;
 $('map').replaceChildren();
 const stylesheet=document.createElement('link');
 stylesheet.rel='stylesheet';stylesheet.href='vendor/canvas-map.css';document.head.append(stylesheet);
 import('./canvas-map.mjs?v=20261227-touch').then(module=>module.createCanvasMap($('map'),pickMapStop,motionDuration,()=>radar?.dismiss())).then(renderer=>{
  canvasMap=renderer;ready=true;addNetworkStops();draw();startRadar()
 }).catch(()=>{
  revealMap();
  $('radar-bar').dataset.state='offline';
  $('radar-count').textContent='Map unavailable';
  $('fleet-breakdown').textContent='Map positions could not be displayed.';
  say('Map unavailable. Search for a route or stop to use the timetable.');
 })
});
function openInitialSelection() {
 const params=new URLSearchParams(location.search);
 const fallback=Math.max(0,routes.findIndex(r=>r[0]==='500-D'));
 if(!['route','id','shape','toward','stop'].some(key=>params.has(key))) {
  selectRoute(fallback);search();if(params.has('explore')) $('search').focus();return;
 }
 const index=routes.findIndex(([name,head,,id,shape], i)=>
  (name===params.get('route') || sourceRoutes[i][0]===params.get('route')) && id===params.get('id') &&
  (head===params.get('toward') || sourceRoutes[i][1]===params.get('toward')) && shape===params.get('shape'));
 const stop=params.get('stop');
 const stopOnly=['route','id','shape','toward'].every(key=>!params.has(key));
 if(Object.hasOwn(stops,stop) && (stopOnly || (index>=0 && !routes[index][2].includes(stop)))){
  browseStop(stop);return;
 }
 if(index>=0 && (stop===null || Object.hasOwn(stops,stop))) {
  selectRoute(index,stop);return;
 }
 if(index>=0)selectRoute(index);
 else returnToLive();
 $('search').value=RiderNames.sourceText(params.get('route'));
 search();
 const message=index>=0?$('share-status'):$('link-status');
 message.textContent='This link is out of date. Search for a route or stop.';
 $('search').focus({preventScroll:true});
}
async function loadTimetable(){
 let r,s;
 try {
  [r,s]=await Promise.all([json('data/routes.json'),json('data/stops.json')]);
 } catch {
  timetableFailed=true;search();return;
 }
 sourceRoutes=r;
 ({routes,stops}=RiderNames.timetable(r,s));
 routeSearchKeys=routes.map(row=>routeKey(row[0]));
 routesByStop.clear();
 routes.forEach((row,index)=>{
  for(const id of new Set(row[2])){
   if(!routesByStop.has(id))routesByStop.set(id,[]);
   routesByStop.get(id).push(index);
  }
 });
 addNetworkStops();if(!radarMode)openInitialSelection();else search();
}
let timetableReady=loadTimetable();

function chooseSearchResult(){
 const first=$('results').querySelector('button');
 if($('search').value.trim() && first)first.click();
 else $('search').focus();
}
$('find').onclick=chooseSearchResult;
$('search').addEventListener('keydown',e=>{
 if(e.key==='Enter'){e.preventDefault();chooseSearchResult()}
 if(e.key==='ArrowDown'){e.preventDefault();$('results').querySelector('button')?.focus()}
});
// Each phone sheet owns its size and scroll position. A new selection starts compact.
function setExpanded(control,expanded){
 control.setAttribute('aria-expanded',String(expanded));
 control.setAttribute('aria-label',expanded?'Collapse details':'Expand details');
}
for(const control of document.querySelectorAll('.sheet-size')){
 control.onclick=()=>setExpanded(control,control.getAttribute('aria-expanded')!=='true');
}
const mapKey=document.querySelector('.map-key');
mapKey.addEventListener('toggle',()=>{if(mapKey.open)mapKey.scrollTop=0});
const searchRegion=document.querySelector('.intro');
function dismissSuggestions(event){
 if(!searchRegion.contains(event.target) && $('search').value && $('results').childNodes.length){
  $('results').replaceChildren();
 }
}
document.addEventListener('pointerdown',event=>{
 dismissSuggestions(event);
 if(mapKey.open && !mapKey.contains(event.target))mapKey.open=false;
});
document.addEventListener('focusin',dismissSuggestions);
function reopenSuggestions(){
 mapKey.open=false;
 if($('search').value && !$('results').childNodes.length)search();
}
$('search').addEventListener('focus',reopenSuggestions);
$('search').addEventListener('click',reopenSuggestions);
$('results').addEventListener('keydown',event=>{
 const result=event.target.closest('button');
 if(!result)return;
 const rows=Array.from($('results').querySelectorAll('button'));
 const index=rows.indexOf(result);
 if(event.key==='ArrowDown' || event.key==='ArrowUp'){
  event.preventDefault();
  const next=event.key==='ArrowDown' ? rows[Math.min(index+1,rows.length-1)] : rows[index-1] || $('search');
  next.focus();
 }
});
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape' || event.defaultPrevented || document.querySelector('dialog[open]'))return;
 if(mapKey.open){
  mapKey.open=false;
  mapKey.querySelector('summary').focus();
 } else if($('results').childNodes.length || $('search').value){
  $('search').value='';$('results').replaceChildren();$('search').focus();
 } else if(!radarMode){
  document.querySelector('.dismiss-selection').click();
  $('search').focus({preventScroll:true});
 } else return;
 event.preventDefault();
 event.stopImmediatePropagation();
},true);

Timetable.init();
