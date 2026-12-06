const $=id=>document.getElementById(id);
const json=async url=>{const res=await fetch(url);if(!res.ok)throw Error(res.status);return res.json()};
let map,canvasMap,ready=false,routes=[],stops={},current=-1,line=[],popup,version=0;
const buckets=new Map();
let focusedStopId=null;
function say(text){$('notice').textContent=text}
function button(parent,text,action){const b=document.createElement('button');b.textContent=text;b.onclick=action;parent.append(b)}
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
  $('share-status').textContent='Link copied.';
 } catch {
  const field=$('manual-link');
  field.value=url;field.hidden=false;field.focus();field.select();
  $('share-status').textContent='Select and copy this link.';
 }
};
function showStop(id) {
 if(focusedStopId!==id) resetShareFeedback();
 $('selected-stop').textContent='Stop · '+stops[id][0];
 focusedStopId=id;
 if (!ready) return;
 if (canvasMap) {canvasMap.showStop(stops[id]);return}
 const [name,x,y]=stops[id], center=[x,y];
 popup?.remove();
 popup=new maplibregl.Popup().setLngLat(center).setText(name).addTo(map);
 const distance=map.project(center).dist(map.project(map.getCenter()));
 map.easeTo({center,zoom:Math.max(15,map.getZoom()),duration:motionDuration(distance)});
}
function browseStop(id) {
 const box=$('results');
 box.replaceChildren();
 ++version;
 current=-1;
 line=[];
 setStopOnly(true);
 $('copy-link').disabled=false;
 $('summary').textContent='Stop details';
 $('stops').replaceChildren();
 $('direction').replaceChildren();
 routes.forEach(([name,head,ids],index)=>{
  if(ids.includes(id)) button(box,name+' · '+head,()=>{
   box.replaceChildren();
   $('search').value='';
   selectRoute(index,id);
  });
 });
 if(!box.childElementCount) box.textContent='No timetable routes serve this stop.';
 showStop(id);
 draw();
}
function setStopOnly(active) {
 $('details').classList.toggle('stop-only',active);
 $('demo').disabled=active;
 if(active && $('demo').checked){
  $('demo').checked=false;
  toggleFleet();
 }
}
function pickMapStop(id) {
 if(current>=0 && routes[current][2].includes(id)) showStop(id);
 else browseStop(id);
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
   'icon-image': 'bus', 'icon-size': 0.72,
   'text-field': ['step', ['zoom'], '', 16, ['get', 'name']],
   'text-font': ['Noto Sans Regular'], 'text-size': 11,
   'text-anchor': 'left', 'text-offset': [0.9, 0], 'text-optional': true
  },
  paint: {'text-color': '#476674', 'text-halo-color': '#ffffff', 'text-halo-width': 1.3}
 }, 'route-line');
 map.on('click', 'nearby-stops', event => pickMapStop(event.features[0].properties.id));
}
function draw(){
 if(!ready)return;
 const ids=current>=0?routes[current][2]:[];
 if(canvasMap){canvasMap.draw(line,ids,stops,!focusedStopId);if(focusedStopId)showStop(focusedStopId);demo();return}
 map.getSource('path').setData({type:'FeatureCollection',features:line.length>1?[{type:'Feature',geometry:{type:'LineString',coordinates:line},properties:{}}]:[]});
 map.getSource('stations').setData({type:'FeatureCollection',features:ids.map(id=>({type:'Feature',geometry:{type:'Point',coordinates:stops[id].slice(1)},properties:{id}}))});
 if(focusedStopId)showStop(focusedStopId);
 else if(line.length){const bounds=new maplibregl.LngLatBounds();line.forEach(p=>bounds.extend(p));const distance=map.project(bounds.getCenter()).dist(map.project(map.getCenter()));map.fitBounds(bounds,{padding:48,maxZoom:15,duration:motionDuration(distance)})}
 demo();
}
let fleet = null, timer, requestId = 0, outage = false, markers = [];
function demo() {
 for (const marker of markers) marker.remove();
 markers = [];
 if (!$('demo').checked || current < 0) return;
 if (!fleet) { $('fleet-status').textContent = 'Loading demo positions…'; return; }
 if (fleet.status !== 'available') {
  $('fleet-status').textContent = 'Bus positions unavailable. Retrying automatically.';
  return;
 }
 const all = $('fleet-scope').value === 'all';
 const visible = fleet.vehicles.filter(v => all || v.route === routes[current][0]);
 $('fleet-status').textContent = visible.length + ' demo ' + (visible.length === 1 ? 'bus' : 'buses') +
   (all ? ' across the test fleet.' : ' on route ' + routes[current][0] + ' (both directions).');
 if (!ready) return;
 for (const vehicle of visible) {
  const age = vehicle.ageSeconds;
  const lastSeen = age === null || age < 0 ? 'Fix time unknown' :
    'Last seen ' + (age < 60 ? age + ' sec' : Math.floor(age / 60) + ' min') + ' ago';
  const route = vehicle.route || 'Route unknown';
  const detail = 'Demo · ' + route + ' · ' + (vehicle.direction ? 'Toward ' + vehicle.direction : 'Direction unknown') + ' · ' + lastSeen;
  const el = document.createElement('button');
  el.className = 'marker'; el.dataset.state = vehicle.freshness;
  el.dataset.route = vehicle.route || 'unknown'; el.title = detail; el.setAttribute('aria-label', detail);
  const arrow = document.createElement('i');
  arrow.textContent = vehicle.bearing === null ? '●' : '▲';
  arrow.style.transform = 'rotate(' + (vehicle.bearing || 0) + 'deg)';
  const label = document.createElement('b'), time = document.createElement('span');
  label.textContent = route + ' · Demo'; time.textContent = lastSeen; label.append(time); el.append(arrow,label);
  const point = [vehicle.longitude, vehicle.latitude];
  el.onclick = () => { $('fleet-status').textContent = detail; };
  markers.push(canvasMap ? canvasMap.addVehicle(el,point) : new maplibregl.Marker({element:el}).setLngLat(point).addTo(map));
 }
}
async function refreshFleet(simulate = false) {
 clearTimeout(timer);
 const id = ++requestId;
 try {
  const res = await fetch('/api/bengaluru/vehicles' + (simulate ? '?simulate=outage' : ''), {signal: AbortSignal.timeout(10000)});
  if (!res.ok) throw Error(res.status);
  const data = await res.json();
  if (data.mode !== 'test' || data.status !== 'available' || !Array.isArray(data.vehicles)) throw Error();
  if (id === requestId) fleet = data;
 } catch {
  if (id === requestId) fleet = {status:'unavailable'};
 }
 if (id !== requestId) return;
 outage = false; $('fleet-outage').disabled = false;
 demo(); timer = setTimeout(refreshFleet, simulate ? 5000 : 15000);
}
$('fleet-scope').onchange = demo;
$('fleet-outage').onclick = () => {
 if (outage) return;
 outage = true; $('fleet-outage').disabled = true; refreshFleet(true);
};
function toggleFleet() {
 const enabled = $('demo').checked;
 $('fleet-controls').hidden = !enabled;
 clearTimeout(timer); ++requestId; fleet = null; outage = false; $('fleet-outage').disabled = false;
 demo(); if (enabled) refreshFleet();
}
async function selectRoute(index,stopId=null){
 setStopOnly(false);
 resetShareFeedback();
 $('selected-stop').textContent='';
 $('copy-link').disabled=false;
 focusedStopId=null;
 const request=++version;current=index;const [name,head,ids,,shape]=routes[index];
 popup?.remove();demo();$('summary').replaceChildren();const h=document.createElement('h2');h.textContent='Route '+name;$('summary').append(h);
 const dir=$('direction');dir.replaceChildren();routes.forEach((r,i)=>{if(r[0]===name){const option=new Option(r[1]+' · '+r[2].length+' stops',i);dir.add(option)}});dir.value=index;
 $('stops').replaceChildren();ids.forEach(id=>button($('stops'),stops[id][0],()=>showStop(id)));
 if(stopId!==null)showStop(stopId);
 const bucket=Array.from(new TextEncoder().encode(shape)).reduce((a,b)=>a+b,0)%128;
 let points;try{if(!buckets.has(bucket))buckets.set(bucket,await json('data/shapes-'+bucket+'.json'));points=buckets.get(bucket)[shape]}catch{}
 if(request!==version)return;line=points?.length?points:ids.map(id=>stops[id].slice(1));draw()
}
function search(){
 const term=$('search').value.trim().toLowerCase(),box=$('results');box.replaceChildren();if(!term)return;
 const found=routes.map((r,i)=>[r,i]).filter(([r])=>r[0].toLowerCase().includes(term)).sort(([a],[b])=>(b[0].toLowerCase()===term)-(a[0].toLowerCase()===term));
 function choose(i){box.replaceChildren();$('search').value='';selectRoute(i)}
 found.slice(0,8).forEach(([r,i])=>button(box,r[0]+' · '+r[1],()=>choose(i)));
 const matches=Object.keys(stops).filter(id=>stops[id][0].toLowerCase().includes(term)).slice(0,8);
 matches.forEach(id=>button(box,'Stop · '+stops[id][0],()=>browseStop(id)));
 if(!found.length&&!matches.length)box.textContent='No matching routes or stops.'
}
$('search').oninput=search;$('direction').onchange=e=>selectRoute(Number(e.target.value));$('demo').onchange=toggleFleet;
async function initializeWebGL() {
 const style = await json('liberty.json');
 // MapLibre requires absolute sprite URLs, including the Site's own highway shields.
 for (const sprite of style.sprite) sprite.url = new URL(sprite.url, document.baseURI).href;
 map=new maplibregl.Map({container:'map',style,center:[77.5946,12.9716],zoom:11,pitch:0,maxPitch:0,dragRotate:false,pitchWithRotate:false,touchPitch:false});map.touchZoomRotate.disableRotation();map.addControl(new maplibregl.NavigationControl({showCompass:false}));
 map.on('zoomend',()=>{if(map.getZoom()<14)popup?.remove()});
 map.on('error',()=>say('Some map tiles could not load. Route and stop search is available.'));
 map.on('load',()=>{for(const id of ['path','stations'])map.addSource(id,{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 map.addLayer({id:'route-line',type:'line',source:'path',minzoom:8,paint:{'line-color':'#116c59','line-width':['interpolate',['linear'],['zoom'],8,1.5,11,2.5,14,4]}});
 map.addLayer({id:'stop-points',type:'circle',source:'stations',minzoom:11.5,paint:{'circle-color':'white','circle-stroke-color':'#126951','circle-stroke-width':2,'circle-radius':4}});
 for(const layer of ['stop-points','nearby-stops']){
  map.on('mouseenter',layer,()=>{map.getCanvas().style.cursor='pointer'});
  map.on('mouseleave',layer,()=>{map.getCanvas().style.cursor=''});
 }
 map.on('click','stop-points',e=>pickMapStop(e.features[0].properties.id));ready=true;addNetworkStops();draw()})
}
initializeWebGL().catch(() => {
 map?.remove();
 map=null;
 $('map').replaceChildren();
 const stylesheet=document.createElement('link');
 stylesheet.rel='stylesheet';stylesheet.href='vendor/canvas-map.css';document.head.append(stylesheet);
 import('./canvas-map.mjs').then(module=>module.createCanvasMap($('map'),pickMapStop,motionDuration)).then(renderer=>{
  canvasMap=renderer;ready=true;addNetworkStops();draw()
 }).catch(()=>say('Map unavailable. Browse routes and stops below.'))
});
function openInitialSelection() {
 const params=new URLSearchParams(location.search);
 const fallback=Math.max(0,routes.findIndex(r=>r[0]==='500-D'));
 if(!['route','id','shape','toward','stop'].some(key=>params.has(key))) {
  selectRoute(fallback);search();return;
 }
 const index=routes.findIndex(([name,head,,id,shape])=>
  name===params.get('route') && id===params.get('id') &&
  head===params.get('toward') && shape===params.get('shape'));
 const stop=params.get('stop');
 const stopOnly=['route','id','shape','toward'].every(key=>!params.has(key));
 if(Object.hasOwn(stops,stop) && (stopOnly || (index>=0 && !routes[index][2].includes(stop)))){
  browseStop(stop);return;
 }
 if(index>=0 && (stop===null || Object.hasOwn(stops,stop))) {
  selectRoute(index,stop);return;
 }
 selectRoute(index>=0?index:fallback);
 $('search').value=params.get('route') || '';
 search();
 $('share-status').textContent='This link is out of date. Search for a route or stop above.';
}
Promise.all([json('data/routes.json'),json('data/stops.json')]).then(([r,s])=>{
 routes=r;stops=s;addNetworkStops();openInitialSelection();
}).catch(()=>{$('summary').textContent='Route data could not load. Please refresh.'})
