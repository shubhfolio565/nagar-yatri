// Both city renderers use the same OpenMapTiles features.
const City = (()=>{
 const home=[77.5886,12.9744], angle=-23, tilt=47, zoom=16.25;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let scene, cameraZoom, labels=true;
 const layer='city-blocks';
 // Keep facade geometry, courtyards and raised building parts on the same scale.
 function height(v){
  if(!Number.isFinite(v) || v<0)return 7;
  return Math.min(v,24+.53*Math.max(0,v-24),82);
 }
 function compressed(v){
  return ['interpolate',['linear'],['zoom'],13.7,0,15.5,
   ['min',v,['+',24,['*',.53,['max',0,['-',v,24]]]],82]];
 }
 // Keep the original paint expressions so the sun can set or rise while
 // a trip is open. Only paint changes, never sources, camera or selections.
 const tones=[];
 function blend(hex,to,t){
  if(t===0)return hex;
  if(!/^#[0-9a-f]{6}$/i.test(hex))return t>.5?to:hex;
  return '#'+[1,3,5].map(i=>{
   const a=parseInt(hex.slice(i,i+2),16),b=parseInt(to.slice(i,i+2),16);
   return Math.round(a+(b-a)*t).toString(16).padStart(2,'0');
  }).join('');
 }
 const midnight={
  background:'#19223b',landuse_residential:'#242d48',park:'#193e3f',park_outline:'#457061',
  landcover_wood:'#133534',landcover_grass:'#224641',landuse_pitch:'#276056',
  landuse_school:'#413749',landuse_cemetery:'#2e504b',landuse_track:'#725037',
  landuse_hospital:'#4d3546',landcover_wetland:'#205163',landcover_ice:'#496580',
  landcover_sand:'#494054',building:'#404661',aeroway_fill:'#383f56'
 };
 function roadTone(id){
  if(id.includes('casing'))return '#161e33';
  if(id.includes('rail'))return id.includes('hatching')?'#959bb0':'#605571';
  if(id.startsWith('lane-'))return '#eac78b';
  if(id.startsWith('boundary'))return '#807c9d';
  if(id.includes('path'))return '#615764';
  if(/motorway|primary|trunk/.test(id))return '#987450';
  if(/secondary|tertiary|regional-road/.test(id))return '#796458';
  return id.includes('service')?'#42465c':'#525772';
 }
 function prepareLight(layers){
  for(const l of layers){
   const p=l.paint||{},id=l.id;
   function track(key,night,gold){
    if(p[key]==null)return;
    tones.push({id,key,day:p[key],night,gold});
    p[key]=tone(tones.at(-1));
   }
   if(l.type==='symbol'){
    // Shield text is paired with a fixed sprite, including white backgrounds.
    if(id.includes('shield'))continue;
    track('text-color',id.includes('water')?'#9ddbe6':id.includes('park')?'#a8dfb7':'#e7e9f0');
    track('text-halo-color','#131b31');
   }else if(l.type==='raster')track('raster-opacity',.22);
   else if(id==='paint-earth'||id==='paint-paper')track('background-opacity',id==='paint-earth'?.035:.46);
   else if(id.startsWith('paint-'))track('fill-opacity',.19);
   else if(id.startsWith('block-shadow'))track('fill-color','#090e20');
   else if(id==='lamp-corridors')track('line-opacity',1);
   else if(id==='road_area_pattern')track('fill-opacity',.1);
   else{
    const water=id.startsWith('water');
    const color=water?'#0e3653':midnight[id]||(l.type==='line'?roadTone(id):'#38425e');
    const gold=water?'#f4a275':l.type==='line'?'#ba7371':'#ff964e';
    track(l.type+'-color',color,gold);
    track('fill-outline-color',id==='building'?'#2a304b':color);
   }
  }
 }
 function tone(rule){
  const {night,gold,dark}=Daylight.current;
  const base=rule.day;
  // Flip glyph and halo together, retaining contrast through twilight.
  if(rule.key.startsWith('text-'))return dark?rule.night:base;
  if(rule.id==='lamp-corridors')return night*.46;
  if(!night&&!gold)return base;
  function recolor(value){
   if(typeof value==='number')return value*(1-night*(1-rule.night));
   if(typeof value==='string'){
    const c=rule.gold?blend(value,rule.gold,gold*.34):value;
    return blend(c,rule.night,night);
   }
   if(!Array.isArray(value))return value;
   // Preserve zoom stops and match keys (including numeric feature IDs).
   if(value[0]==='interpolate')return value.map((part,i)=>i>=4&&i%2===0?recolor(part):part);
   if(value[0]==='match')return value.map((part,i)=>i===value.length-1||i>=3&&i%2===1?recolor(part):part);
   if(value[0]==='case')return value.map((part,i)=>i===value.length-1||i>=2&&i%2===0?recolor(part):part);
   return value;
  }
  return recolor(base);
 }
 function illuminate(){
  for(const rule of tones)scene.setPaintProperty(rule.id,rule.key,tone(rule));
 }
 function setup(style){
  // Render heights are metres. Give unmapped heights a restrained illustrative default.
  const measured=['to-number',['coalesce',['get','render_height'],0],0];
  const nominal=['case',['>',measured,0],measured,7];
  const minimum=['max',0,['to-number',['coalesce',['get','render_min_height'],0],0]];
  // A UB City footprint reports a 120 m base and a 5 m roof. Interpret
  // inverted heights as a single solid, never an inside-out extrusion.
  const top=['max',nominal,minimum];
  const baseHeight=['case',['>=',minimum,nominal],0,minimum];
  const building=style.layers.find(l=>l.id==='building');
  building.maxzoom=13.7;
  const features={source:building.source,'source-layer':'building',minzoom:13.7};
  const extra=[];
  Landscape.styleMap(style,extra);
  style.light={anchor:'viewport',color:'#ffffff',intensity:.47,position:[1.4,205,40]};
  // Use a single shadow below carriageways and avoid drawing the footprint twice.
  const shift=(x,y)=>['literal',[x,y]];
  style.layers.splice(style.layers.indexOf(building),0,
   {...features,id:'block-shadow',type:'fill',paint:{'fill-color':'#385a77','fill-opacity':.18,
    'fill-translate':['interpolate',['exponential',1.8],['zoom'],13,shift(1,1),16,shift(5,7),18,shift(16,21),20,shift(60,75)],
    'fill-translate-anchor':'viewport'}});
  const pos=style.layers.findIndex(l=>l.type==='symbol' && l.id.includes('road_one_way'));
  style.layers.splice(pos<0?style.layers.indexOf(building)+1:pos,0,...extra,
   {...features,id:layer,type:'fill-extrusion',paint:{
     'fill-extrusion-color':['case',['>',top,28],'#cbdde9',
      ['match',['%',['to-number',['id'],0],9],0,'#d0e0e8',1,'#f6f2e8',2,'#e0e9ed',3,'#eed5bf',4,'#f5f8f7',5,'#bfdad8',6,'#dee6f4','#edf0ec']],
     'fill-extrusion-height':compressed(top),
     'fill-extrusion-base':compressed(baseHeight),
     'fill-extrusion-opacity':1,'fill-extrusion-vertical-gradient':true}});
  // A broad pool on main roads at neighbourhood scale, under names and routes.
  const streets=style.layers.findIndex(l=>l.id==='road_motorway_link_casing');
  style.layers.splice(streets,0,{id:'lamp-corridors',type:'line',source:'openmaptiles','source-layer':'transportation',
   minzoom:9,filter:['all',['in',['get','class'],['literal',['primary','trunk','motorway','secondary','tertiary']]],['!=',['get','brunnel'],'tunnel']],
   paint:{'line-opacity':0,'line-color':'#ff9c43',
    'line-width':['interpolate',['exponential',1.65],['zoom'],9,2,13,6,16,30,18,95,22,1200],
    'line-blur':['interpolate',['exponential',1.65],['zoom'],9,3,13,7,16,19,18,55,22,740]}});
  style.layers.find(l=>l.id==='road_area_pattern').paint['fill-opacity']=1;
  prepareLight(style.layers);
  return style;
 }
 function attach(map){
  scene=map;
  document.body.classList.add('city-mode');
  try{Landscape.add(scene)}catch(error){console.warn('Ground texture unavailable.',error)}
  const textures=scene.getStyle().layers.filter(l=>l.id.startsWith('paint-'));
  prepareLight(textures);
  illuminate();
  document.addEventListener('citylight',illuminate);
  scene.once('remove',()=>document.removeEventListener('citylight',illuminate));
  import('./streets.js?v=20261228-motion').then(module=>module.mount(scene)).catch(error=>{
   console.warn('Detailed streets unavailable. Keeping simple markers.',error);
  });
  $('turn-city').hidden=false;
  function updateNorth(){
   const north=-scene.getBearing()+'deg';
   $('turn-city').style.setProperty('--north',north);
   $('map').style.setProperty('--north',north);
  }
  updateNorth();
  scene.on('rotate',updateNorth);
  scene.on('zoom',updateSky);
  scene.on('resize',sizeViewport);
  scene.on('move',sizeBuses);
  sizeViewport();
  updateSky();
 }
 function updateSky(){
  const sky=document.querySelector('.weather-edge') || document.body;
  sky.style.setProperty('--cloudiness',Math.min(1,Math.max(0,(17.85-scene.getZoom())/1.85)));
 }
 function controls(camera){
  cameraZoom=camera.zoom;
  if(!scene){
   sizeViewport();
   camera.onMove(sizeViewport);
  }
  const compact=matchMedia('(max-width:450px)');
  const hint=()=>{$('search').placeholder=compact.matches?'Route or stop':'Search routes or stops'};
  compact.addEventListener('change',hint);hint();
  $('reset-city').onclick=()=>{
   document.querySelector('.home-mark').click();
   if(scene){
    scene.easeTo({center:home,zoom,bearing:angle,pitch:tilt,duration:reduced.matches?0:520});
   }
   else camera.go(home,zoom,reduced.matches?0:320);
  };
  $('bus-labels').onclick=()=>{
   labels=!labels;
   document.body.classList.toggle('no-badges',!labels);
   document.body.classList.toggle('all-badges',labels);
   $('bus-labels').setAttribute('aria-pressed',String(labels));
  };
  $('city-tools').hidden=false;
 }
 // Keep the original neighbourhood scale. At street level let an individual bus
 // grow more slowly than a road. Limit its length on the short side of the screen.
 let scale=1, pitchSin=Math.sin(tilt*Math.PI/180), pitchCos=Math.cos(tilt*Math.PI/180), lastAngle=0, limit, clearance;
 function sizeViewport(){
  const root=$('map'),h=root.clientHeight;
  limit=Math.min(3.2,Math.max(2.1,Math.min(root.clientWidth,h)/160));
  // Very short maps have a search bar above the centre and a sheet below.
  // Allow 64px for the bar, 6px for the ring and 4px of breathing room.
  // Fractional anchors must clear the bar even on short landscape maps.
  clearance=Math.max(1,(h/2-74)/30);
  root.classList.toggle('compact-badges',h<350);
  sizeBuses();
 }
 function sizeBuses(){
  const root=$('map'),z=scene?.getZoom()??cameraZoom(),p=(scene?.getPitch()??tilt)*Math.PI/180;
  const angle=scene?.getBearing()??0;
  const t=Math.max(0,Math.min(1,(z-18)/4));
  const base=Math.max(.68,1+(Math.min(z,22)-zoom)*.143);
  const growth=limit-(1+(22-zoom)*.143);
  const k=Math.min(clearance,base+growth*t*t*(3-2*t));
  // Panning alone only changes the anchor. Avoid reflowing every marker.
  if(scale===k && pitchSin===Math.sin(p) && lastAngle===angle)return;
  scale=k;pitchSin=Math.sin(p);pitchCos=Math.cos(p);lastAngle=angle;
  for(const el of root.querySelectorAll('.model'))sizeBus(el);
 }
 // The GPS point stays between the axles. Centre the hit area on the body,
 // and raise the badge by the projected length, width and height of the roof.
 function sizeBus(el){
  const bus=el.cityBus;
  const k=bus.group?Math.min(1,scale):scale;
  const a=Number.isFinite(bus.bearing)?(bus.bearing-lastAngle)*Math.PI/180:Math.PI/2;
  const roof=(21*Math.abs(Math.cos(a))+7.5*Math.abs(Math.sin(a)))*pitchCos+16*pitchSin;
  bus.scale=k;
  el.style.setProperty('--bus-scale',k);
  el.style.setProperty('--bus-lift',7.5*k*pitchSin+'px');
  el.style.setProperty('--bus-radius',Math.max(22,k*23)+'px');
  el.style.setProperty('--bus-roof',roof*k+'px');
 }
 function spacing(minimum){
  return Math.max(minimum,46*scale);
 }
 // Orthographic bus model in local coordinates. Rotate in the ground plane, then
 // project visible faces onto a tiny transparent canvas at each marker's GPS anchor.
 function model(el,v,group,point){
  if(!cameraZoom || cameraZoom()<14.3)return;
  const density=scale<=1.3?2:Math.min(5,Math.ceil(scale*Math.max(1.5,devicePixelRatio)));
  const c=document.createElement('canvas');c.className='tiny-bus';c.width=64*density;c.height=56*density;
  c.setAttribute('aria-hidden','true');const g=c.getContext('2d');g.scale(density,density);
  const rad=Math.PI/180,p=(scene?.getPitch()??tilt)*rad,a=!group&&Number.isFinite(v.bearing)?(v.bearing-lastAngle)*rad:Math.PI/2;
  const si=Math.sin(a),co=Math.cos(a),ySign=si>=0?1:-1,xSign=co>=0?-1:1;
  const project=([x,y,z])=>[32+x*si+y*co,34+(-x*co+y*si)*Math.cos(p)-z*Math.sin(p)];
  function face(points,fill,stroke='',weight=.55){
   g.beginPath();for(const [i,pt] of points.entries())g[i?'lineTo':'moveTo'](...project(pt));
   g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=weight;g.strokeStyle=stroke;g.stroke()}
  }
  const top=(x,y,w,h,z,fill,edge)=>face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],fill,edge);
  const side=(x,z,w,h,fill)=>face([[x,7*ySign,z],[x+w,7*ySign,z],[x+w,7*ySign,z+h],[x,7*ySign,z+h]],fill);
  const end=(y,z,w,h,fill)=>face([[20*xSign,y,z],[20*xSign,y+w,z],[20*xSign,y+w,z+h],[20*xSign,y,z+h]],fill);
  const family=el.style.getPropertyValue('--badge-fill') || RouteBadges.forRoute(v.route).color;
  const body=el.classList.contains('old')?'#73868c':family;
  g.save();g.translate(1,2);g.shadowColor='#16354d80';g.shadowBlur=4;
  top(-20,-6,40,12,0,'#17344b55');g.restore();
  side(-20,2,40,11.5,body);end(-7,2,14,11.5,body);
  side(-20,7,40,5.3,'#244862');end(-7,7,14,5.3,'#244862');
  side(-18,6.4,36,.65,'#f9fcff');side(14,7,.9,5.3,'#122c45');
  for(const x of [-12.75,12.75]){
   const wheel=r=>Array.from({length:16},(_,i)=>[x+Math.cos(i*Math.PI/8)*r,7.1*ySign,2.5+Math.sin(i*Math.PI/8)*r]);
   face(wheel(2.5),'#122c45');face(wheel(1.06),'#cbdfec');
  }
  for(const y of [-5,3])end(y,4.6,2,1.3,xSign>0?'#d9ffff':'#ff5449');
  top(-20,-7,40,14,13.5,'#f9fcff','#526985');
  if(!group && Number.isFinite(v.bearing))face([[5,-5,14],[8,-5,14],[13,0,14],[8,5,14],[5,5,14],[10,0,14]],body);
  el.classList.add('model');el.append(c);
  el.cityBus={point,bearing:v.bearing,color:body,group};
  sizeBus(el);
  redraw();
  if(group){
   const counter=document.createElement('span');counter.className='group-count';
   counter.textContent=el.firstChild.textContent;el.firstChild.remove();el.append(counter);
  }
 }
 function redraw(){scene?.triggerRepaint()}
 function glide(el,dx,dy,previous){
  const model=el.cityBus;
  if(!scene||!model||!window.gsap){
   el.animate([{translate:dx+'px '+dy+'px'},{translate:'0 0'}],{duration:720,easing:'ease-in-out'});
   return;
  }
  const end=model.bearing;
  const delta=Number.isFinite(previous)&&Number.isFinite(end)?((end-previous+540)%360-180):0;
  const progress={fraction:1};
  function frame(){
   if(!el.isConnected || scene.isMoving())progress.fraction=0;
   const t=progress.fraction;
   model.dx=dx*t;model.dy=dy*t;
   if(delta){model.bearing=end-delta*t;sizeBus(el)}
   el.style.translate=t?model.dx+'px '+model.dy+'px ':'';
   redraw();
   if(!t)gsap.killTweensOf(progress);
  }
  frame();
  gsap.to(progress,{fraction:0,duration:.84,ease:'power1.inOut',onUpdate:frame});
 }
 return {height,setup,attach,controls,model,spacing,redraw,glide,home,angle,tilt,zoom};
})();
