// Render only the viewport, grouping nearby observations at overview scales.
function initializeRadar(camera) {
 const get = id => document.getElementById(id);
 const map = get('map'), count = get('radar-count'), time = get('radar-time');
 const refresh = get('radar-refresh'), card = get('radar-card');
 let active=false, generation=0;
 let snapshot, markers = [], timer, selected, selectedMarker;
 function ageText(seconds) {
  if (seconds === null || seconds < 0) return 'time unknown';
  if (seconds < 60) return seconds + ' sec ago';
  if (seconds < 3600) return Math.floor(seconds/60) + ' min ago';
  return Math.floor(seconds/3600) + ' hr ago';
 }
 function age(fix) {return fix ? Math.floor(Date.now()/1000)-fix : null}
 function details(vehicle, marker) {
  if(marker){
   selectedMarker?.setAttribute('aria-pressed','false');
   selectedMarker=marker;
   marker.setAttribute('aria-pressed','true');
  }
  selected=vehicle.id;
  card.hidden=false;
  get('radar-name').textContent=vehicle.route || 'Route unknown';
  const secs=age(vehicle.fixAt);
  get('radar-detail').textContent=(vehicle.direction ? 'Toward '+vehicle.direction : 'Direction unknown')+
   ' · Last fix: '+ageText(secs)+(secs>90 ? ' · Stale' : '');
 }
 get('radar-close').onclick=()=>{selectedMarker?.setAttribute('aria-pressed','false');selectedMarker=null;selected=null;card.hidden=true};
 function render() {
  markers.forEach(m=>m.remove());markers=[];selectedMarker=null;
  if (!active || !snapshot) return;
  const groups = new Map(), zoom=camera.zoom();
  let visible=0;
  for (const v of snapshot.vehicles) {
   const point=[v.longitude,v.latitude], pixel=camera.project(point);
   if(!pixel) continue;
   const [x,y]=pixel;
   if(x<0 || y<0 || x>=map.clientWidth || y>=map.clientHeight) continue;
   visible++;
   const key=zoom<14 ? Math.floor(x/46)+','+Math.floor(y/46) : v.id;
   const group=groups.get(key);
   if(group){group.count++;continue}
   groups.set(key,{vehicle:v,point,count:1});
  }
  count.textContent=snapshot.vehicles.length.toLocaleString('en-IN')+' reported · '+visible+' in view';
  time.textContent='Feed: '+ageText(age(snapshot.feedAt));
  for (const {vehicle:v,point,count:n} of groups.values()) {
   const el=document.createElement('button');el.type='button';el.className='radar-marker';
   if(n>1) {
    el.textContent=n;el.classList.add('cluster');el.title='Zoom to '+n+' reported buses';
    el.onclick=()=>camera.go(point,Math.min(17,zoom+2));
   } else {
    const secs=age(v.fixAt);
    el.classList.toggle('old',secs===null || secs<0 || secs>90);
    const arrow=document.createElement('i');arrow.textContent=v.bearing===null?'●':'▲';
    arrow.style.transform='rotate('+(v.bearing||0)+'deg)';
    const label=document.createElement('b');label.textContent=v.route || 'Bus';
    el.append(arrow,label);
    el.title=(v.route || 'Route unknown')+' · '+ageText(secs);el.onclick=()=>details(v,el);
    el.setAttribute('aria-pressed',String(v.id===selected));
    if(v.id===selected) selectedMarker=el;
   }
   el.setAttribute('aria-label',el.title);
   markers.push(camera.addVehicle(el,point));
  }
  if(selected){
   const v=snapshot.vehicles.find(v=>v.id===selected);
   if(v) details(v);else get('radar-close').click();
  }
 }
 async function update() {
  if(!active)return;
  const id=++generation;
  clearTimeout(timer); refresh.disabled=true;
  try {
   const res=await fetch('/api/bengaluru/live-vehicles',{signal:AbortSignal.timeout(15000)});
   if(!res.ok) throw Error();
   const data=await res.json();
   if(data.mode!=='live'||data.status!=='available'||!Array.isArray(data.vehicles)) throw Error();
   if(id===generation){snapshot=data;render()}
  } catch {
   if(id!==generation)return;
   snapshot=null;render();get('radar-close').click();
   count.textContent='Bus positions unavailable';time.textContent='Retrying in 30 sec';
  } finally {if(id===generation){refresh.disabled=false;timer=setTimeout(update,30000)}}
 }
 get('near-me').onclick=()=>{
  const notice=document.getElementById('notice');
  if(!navigator.geolocation){notice.textContent='Location unavailable.';return}
  navigator.geolocation.getCurrentPosition(p=>{
   camera.go([p.coords.longitude,p.coords.latitude],15);notice.textContent='';
  },()=>{notice.textContent='Location unavailable. Pan the map to your area.'},{timeout:10000});
 };
 refresh.onclick=update;camera.onMove(render);
 return {
  start(){active=true;update()},
  stop(){active=false;generation++;clearTimeout(timer);snapshot=null;render();get('radar-close').click()}
 };
}
