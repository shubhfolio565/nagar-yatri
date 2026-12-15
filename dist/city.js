// Miniature city styling uses the same OpenMapTiles features as the flat map.
const City = (()=>{
 const home=[77.5886,12.9744], angle=-23, tilt=47, zoom=16.25;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let scene, tilted=false, labels=true;
 const layer='city-blocks';
 const paint=[], ranges=new Map();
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
  const defaults=new Map(paint.map(([id,key,value])=>[id+'/'+key,value]));
  for(const l of layers){
   const p=l.paint||{},id=l.id;
   function track(key,night,gold){
    if(p[key]==null)return;
    const flat=defaults.get(id+'/'+key)??p[key];
    tones.push({id,key,day:p[key],flat,night,gold});
    p[key]=tone(tones.at(-1),true);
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
 function tone(rule,city){
  const {night,gold,dark}=Daylight.current;
  const base=city?rule.day:rule.flat;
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
  for(const rule of tones)scene.setPaintProperty(rule.id,rule.key,tone(rule,tilted));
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
  const features={source:building.source,'source-layer':'building',minzoom:13.7};
  const extra=[];
  const change=(l,prop,next)=>{
   paint.push([l.id,prop,l.paint[prop]??null,next]);
   l.paint[prop]=next;
  };
  const width=(base,side)=>['interpolate',['exponential',1.65],['zoom'],13,base*.16+side*.38,
   15,base*.59+side*.75,16,base+side,18,base*3.25+side*2,20,base*12+side*5,22,base*47+side*20];
  for(const l of style.layers){
   const threshold={poi_r20:19.1,poi_r7:18.6,poi_r1:17.6,'poi-bus-stops':18,poi_transit:17,
    'address-numbers':20,'road_one_way_arrow':17.6,'road_one_way_arrow_opposite':17.6,
    'minor-road-names-nearby':16.2,'highway-name-path':17,'highway-name-minor':17.5}[l.id];
   if(threshold){ranges.set(l.id,[l.minzoom||0,threshold,l.maxzoom||24]);l.minzoom=threshold}
   let color=Landscape.palette[l.id];
   if(l.id==='building')change(l,'fill-outline-color','#a8927e');
   if(l.type==='line' && l.id.includes('rail'))color=l.id.includes('hatching')?'#b8a898':'#897d78';
   if(l.type==='symbol' && l.paint?.['text-halo-color']){
    change(l,'text-halo-color','#fff7e9');
    if(l.id.includes('road')||l.id.includes('highway-name'))change(l,'text-color','#47545b');
   }
   if(/^(road|bridge|tunnel)_/.test(l.id) && l.type==='line' && !/rail|transit|arrow/.test(l.id)){
    const large=/trunk_primary|motorway|secondary_tertiary/.test(l.id) && !l.id.includes('link');
    const rim=l.id.endsWith('casing'), path=/path|pedestrian/.test(l.id), service=/service|track/.test(l.id);
    const base=large?(/secondary/.test(l.id)?10:13):path?2:service?3.6:6.2;
    const asphalt=large?'#737f97':path?'#f8dc99':service?'#aba091':'#88919d';
    color=['interpolate',['linear'],['zoom'],11,rim?'#aba39c':large?'#797e8c':'#b7ab99',14,rim?large?'#636d79':'#827e7b':asphalt];
    if(!l.id.startsWith('tunnel_')){
     const road=width(base,rim?(large?1.35:.95):0);
     change(l,'line-width',road);
     if(large && !rim){
      extra.push({...l,id:'lane-'+l.id,minzoom:14.6,paint:{'line-color':'#fffaee','line-width':width(.47,0),'line-dasharray':[7,6],'line-opacity':.8}});
      extra.push({...l,id:'lane-edge-'+l.id,minzoom:16.7,paint:{'line-color':'#fff8eb','line-width':width(.28,0),'line-gap-width':width(base*.84,0),'line-opacity':.64}});
     }
    }
   }
   if(color)change(l,l.type+'-color',color);
  }
  style.light={anchor:'viewport',color:'#fffaf4',intensity:.47,position:[1.4,205,40]};
  // Spread the ground shadow across two offset washes, below carriageways.
  function shadow(id,opacity,offset){
   const shift=(x,y)=>['literal',[x*offset,y*offset]];
   return {...features,id,type:'fill',paint:{'fill-color':'#494450','fill-opacity':opacity,
    'fill-translate':['interpolate',['exponential',1.8],['zoom'],13,shift(1,1),16,shift(5,7),18,shift(17,22),20,shift(62,78)],
    'fill-translate-anchor':'viewport'}};
  }
  style.layers.splice(style.layers.indexOf(building),0,shadow('block-shadow',.11,1.1),shadow('block-shadow-inner',.17,.82));
  const pos=style.layers.findIndex(l=>l.type==='symbol' && l.id.includes('road_one_way'));
  style.layers.splice(pos<0?style.layers.indexOf(building)+1:pos,0,...extra,
   {...features,id:layer,type:'fill-extrusion',paint:{
     'fill-extrusion-color':['case',['>',top,28],'#ccd6cf',
      ['match',['%',['to-number',['id'],0],9],0,'#d1d4c9',1,'#ead5b6',2,'#deb599',3,'#e1b496',4,'#e9d1b7',5,'#ced2c7',6,'#e7cdb2','#f1dfc6']],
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
 function mode(next){
  tilted=next;
  document.body.classList.toggle('city-mode',next);
  for(const [id,prop,flat,city] of paint)scene.setPaintProperty(id,prop,next?city:flat);
  for(const [id,[flat,city,max]] of ranges)scene.setLayerZoomRange(id,next?city:flat,max);
  for(const l of scene.getStyle().layers)if(l.id===layer||/^(paint-|lane-|block-shadow)/.test(l.id)){
   scene.setLayoutProperty(l.id,'visibility',next?'visible':'none');
  }
  illuminate();
  scene.easeTo({pitch:next?tilt:0,bearing:next?angle:0,duration:reduced.matches?0:480});
 }
 function attach(map){
  scene=map; tilted=true;
  document.body.classList.add('city-mode');
  try{Landscape.add(scene)}catch(error){console.warn('Ground texture unavailable.',error)}
  const textures=scene.getStyle().layers.filter(l=>l.id.startsWith('paint-'));
  prepareLight(textures);
  illuminate();
  document.addEventListener('citylight',illuminate);
  scene.once('remove',()=>document.removeEventListener('citylight',illuminate));
  import('./streets.js?v=20261215-light').then(module=>module.mount(scene)).catch(error=>{
   console.warn('Detailed streets unavailable. Keeping simple markers.',error);
  });
  $('turn-city').hidden=false;
  $('turn-city').onclick=()=>scene.rotateTo(scene.getBearing()+45,{duration:reduced.matches?0:340});
  function updateNorth(){
   document.body.style.setProperty('--north',-scene.getBearing()+'deg');
  }
  updateNorth();
  scene.on('rotate',updateNorth);
  scene.on('zoom',updateSky);
  scene.on('resize',sizeViewport);
  scene.on('move',sizeBuses);
  sizeViewport();
  updateSky();
  scene.on('pitchend',()=>{
   if(tilted && scene.getPitch()<4)mode(false);
   else if(!tilted && scene.getPitch()>5)mode(true);
  });
 }
 function updateSky(){
  document.body.style.setProperty('--cloudiness',Math.min(1,Math.max(0,(17.85-scene.getZoom())/1.85)));
 }
 function controls(camera){
  const compact=matchMedia('(max-width:450px)');
  const hint=()=>{$('search').placeholder=compact.matches?'Route or stop':'Search routes or stops'};
  compact.addEventListener('change',hint);hint();
  $('reset-city').onclick=()=>{
   document.querySelector('.home-mark').click();
   if(scene){
    if(!tilted)mode(true);
    scene.easeTo({center:home,zoom,bearing:angle,pitch:tilt,duration:reduced.matches?0:520});
   }
   else camera.go(home,15,reduced.matches?0:320);
  };
  $('bus-labels').onclick=()=>{
   labels=!labels;
   document.body.classList.toggle('no-badges',!labels);
   $('bus-labels').setAttribute('aria-pressed',String(labels));
  };
  $('city-tools').hidden=false;
 }
 // Keep the original neighbourhood scale. At street level let an individual bus
 // grow more slowly than a road. Limit its length on the short side of the screen.
 let scale=1, pitchSin=0, pitchCos=1, lastAngle, limit, clearance;
 function sizeViewport(){
  const root=scene.getContainer(),h=root.clientHeight;
  limit=Math.min(2.7,Math.max(2.05,Math.min(root.clientWidth,h)/180));
  // Very short maps have a search bar above the centre and a sheet below.
  clearance=Math.max(1.25,(h/2-68)/30);
  root.classList.toggle('compact-badges',h<350);
  sizeBuses();
 }
 function sizeBuses(){
  const root=scene.getContainer(),z=scene.getZoom(),p=scene.getPitch()*Math.PI/180;
  const t=Math.max(0,Math.min(1,(z-18)/4));
  const base=Math.max(.78,1+(Math.min(z,22)-zoom)*.143);
  const growth=limit-(1+(22-zoom)*.143);
  const k=Math.min(clearance,base+growth*t*t*(3-2*t));
  // Panning alone only changes the anchor. Avoid reflowing every marker.
  if(scale===k && pitchSin===Math.sin(p) && lastAngle===scene.getBearing())return;
  scale=k;pitchSin=Math.sin(p);pitchCos=Math.cos(p);lastAngle=scene.getBearing();
  for(const el of root.querySelectorAll('.model'))sizeBus(el);
 }
 // The GPS point stays between the axles. Centre the hit area on the body,
 // and raise the badge by the projected length, width and height of the roof.
 function sizeBus(el){
  const bus=el.cityBus;
  const k=bus.group?Math.min(1,scale):scale;
  const a=Number.isFinite(bus.bearing)?(bus.bearing-scene.getBearing())*Math.PI/180:Math.PI/2;
  const roof=(21*Math.abs(Math.cos(a))+7.5*Math.abs(Math.sin(a)))*pitchCos+16*pitchSin;
  bus.scale=k;
  el.style.setProperty('--bus-scale',k);
  el.style.setProperty('--bus-lift',7.5*k*pitchSin+'px');
  el.style.setProperty('--bus-radius',Math.max(22,k*23)+'px');
  el.style.setProperty('--bus-roof',roof*k+'px');
 }
 function spacing(minimum){
  return tilted?Math.max(minimum,46*scale):minimum;
 }
 // Orthographic bus model in local coordinates. Rotate in the ground plane, then
 // project visible faces onto a tiny transparent canvas at each marker's GPS anchor.
 function model(el,v,group=false){
  if(!scene || !tilted || scene.getZoom()<14.3)return;
  const density=scale<=1.3?2:Math.min(5,Math.ceil(scale*Math.max(1.5,devicePixelRatio)));
  const c=document.createElement('canvas');c.className='tiny-bus';c.width=64*density;c.height=56*density;
  c.setAttribute('aria-hidden','true');const g=c.getContext('2d');g.scale(density,density);
  const rad=Math.PI/180,p=scene.getPitch()*rad,a=!group&&Number.isFinite(v.bearing)?(v.bearing-scene.getBearing())*rad:Math.PI/2;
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
  g.save();g.translate(1,3);g.shadowColor='#202d49bb';g.shadowBlur=6;top(-20,-7,40,14,0,'#29364899');g.restore();
  side(-20,2,40,13,body);end(-7,2,14,13,body);
  side(-20,2,40,2,'#283b43');end(-7,2,14,2,'#283b43');
  side(-20,6,40,1.5,'#ffedc9');
  for(let x=-18;x<17;x+=6)side(x,8,5.25,5.9,'#334e59');
  for(let x of [-13,13]){
   const wheel=r=>Array.from({length:16},(_,i)=>[x+Math.cos(i*Math.PI/8)*r,7.1*ySign,2.6+Math.sin(i*Math.PI/8)*r]);
   face(wheel(2.8),'#10243b');face(wheel(1.15),'#a9c2d3');
  }
  end(-6,7,12,7,'#334e59');end(-4,12,8,1.25,xSign>0?'#ffd369':'#6286a2');
  for(let y of [-5.5,3.5])end(y,4,2,2,xSign>0?'#fff4bf':'#f65c44');
  top(-20,-7,40,14,15,body,'#283b43');top(-18,-6,35,12,15.1,'#fcf0cf');
  top(-11,-4.2,12,8.4,15.2,'#cbdae4','#8a9dab');
  for(let x=-9;x<1;x+=2)top(x,-3,1,6,15.3,'#9ab2c6');
  if(!group && Number.isFinite(v.bearing))face([[6,-4,15.2],[15,0,15.2],[6,4,15.2]],body);
  el.classList.add('model');el.append(c);
  el.cityBus={point:[v.longitude,v.latitude],bearing:v.bearing,color:body,group};
  sizeBus(el);
  scene.triggerRepaint();
  if(group){
   const counter=document.createElement('span');counter.className='group-count';
   counter.textContent=el.firstChild.textContent;el.firstChild.remove();el.append(counter);
  }
 }
 function redraw(){scene?.triggerRepaint()}
 function glide(el,dx,dy,previous){
  const model=el.cityBus;
  if(!model||!window.gsap){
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
