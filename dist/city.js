// Miniature city styling uses the same OpenMapTiles features as the flat map.
const City = (()=>{
 const home=[77.5886,12.9744], angle=-23, tilt=51, zoom=16.25;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let scene, tilted=false, labels=true;
 const layer='city-blocks';
 const paint=[], ranges=new Map();
 const shades={
  background:'#e4ddc9',landuse_residential:'#e7dfcd',landcover_grass:'#b8da8a',
  landcover_wood:'#96c67d',park:'#aed897',landuse_pitch:'#93c885',
  landuse_school:'#f2e6c8',landuse_hospital:'#f8e2d8',water:'#72c8db'
 };
 function setup(style){
  // Render heights are metres. Give unmapped heights a restrained illustrative default.
  const measured=['to-number',['coalesce',['get','render_height'],0],0];
  const height=['case',['>',measured,0],['min',140,measured],7];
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
   // Tiles may contain roads without a signed route reference.
   if(['highway-shield-non-us','highway-shield-us-interstate','road_shield_us'].includes(l.id)){
    l.filter=['all',['==',['typeof',['get','ref_length']],'number'],l.filter];
   }
   const threshold={poi_r20:18,poi_r7:17.4,poi_r1:16.7,'poi-bus-stops':18,poi_transit:16.8,
    'minor-road-names-nearby':16.2,'highway-name-path':17,'highway-name-minor':17.5}[l.id];
   if(threshold){ranges.set(l.id,[l.minzoom||0,threshold,l.maxzoom||24]);l.minzoom=threshold}
   let color=shades[l.id];
   if(/^(road|bridge|tunnel)_/.test(l.id) && l.type==='line' && !/rail|transit|arrow/.test(l.id)){
    const large=/trunk_primary|motorway|secondary_tertiary/.test(l.id) && !l.id.includes('link');
    const rim=l.id.endsWith('casing'), path=/path|pedestrian/.test(l.id), service=/service|track/.test(l.id);
    const base=large?(/secondary/.test(l.id)?10:13):path?2:service?3.6:6.2;
    const asphalt=large?'#505967':path?'#ead4af':service?'#a5a4a1':'#858992';
    color=['interpolate',['linear'],['zoom'],11,rim?'#edece5':large?'#99a3ac':'#c1bebb',14,rim?'#fbf2dc':asphalt];
    if(!l.id.startsWith('tunnel_')){
     const road=width(base,rim?(large?3:1.8):0);
     change(l,'line-width',road);
     if(large && !rim){
      extra.push({...l,id:'lane-'+l.id,minzoom:14.6,paint:{'line-color':'#fff8d5','line-width':width(.58,0),'line-dasharray':[6,5],'line-opacity':.87}});
      extra.push({...l,id:'lane-edge-'+l.id,minzoom:16.7,paint:{'line-color':'#fff8eb','line-width':width(.35,0),'line-gap-width':width(base*.84,0),'line-opacity':.76}});
     }
    }
   }
   if(color)change(l,l.type+'-color',color);
  }
  style.light={anchor:'viewport',color:'#fffaf4',intensity:.47,position:[1.4,205,40]};
  style.layers.splice(style.layers.indexOf(building),0,
    {...features,id:'block-shadow',type:'fill',paint:{'fill-color':'#555e71','fill-opacity':.31,'fill-translate':['interpolate',['linear'],['zoom'],13,['literal',[1,1]],16,['literal',[5,7]],18,['literal',[14,18]],20,['literal',[45,60]]],'fill-translate-anchor':'viewport'}});
  const pos=style.layers.findIndex(l=>l.type==='symbol' && l.id.includes('road_one_way'));
  style.layers.splice(pos<0?style.layers.indexOf(building)+1:pos,0,...extra,
   {...features,id:layer,type:'fill-extrusion',paint:{
     'fill-extrusion-color':['case',['>',measured,28],'#e2edf3',['>',measured,12],'#f4e6ce',['>',measured,7],'#fff6e3','#f8f5ec'],
     'fill-extrusion-height':['interpolate',['linear'],['zoom'],13.7,0,15.5,height,17,height],
     'fill-extrusion-base':['max',0,['to-number',['coalesce',['get','render_min_height'],0],0]],
     'fill-extrusion-opacity':.96,'fill-extrusion-vertical-gradient':true}});
  return style;
 }
 // A repeatable canopy texture, clipped to mapped woods and parks.
 function canopies(){
  const c=document.createElement('canvas');c.width=c.height=256;
  const g=c.getContext('2d');let seed=914;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const trees=Array.from({length:146},()=>[rand()*256,rand()*256,4+rand()*7,rand()]).sort((a,b)=>a[1]-b[1]);
  for(const [x,y,r,h] of trees){
   const color=h>.64?'#74ad70':h>.34?'#6caa7b':'#8bbc73';
   for(const a of [-256,0,256])for(const b of [-256,0,256]){
    for(const [dx,dy,size,fill] of [[.35,.5,1.07,'#224e3f3b'],[0,0,1,color],[-.2,-.27,.68,'#dcf29c59']]){
     g.fillStyle=fill;g.beginPath();g.arc(x+a+dx*r,y+b+dy*r,r*size,0,Math.PI*2);g.fill();
    }
   }
  }
  scene.addImage('canopy',g.getImageData(0,0,256,256),{pixelRatio:1.25});
  for(const name of ['park','landcover_wood','landcover_grass']){
   const base=scene.getStyle().layers.find(l=>l.id===name);
   if(!base)continue;
   scene.addLayer({...base,id:'trees-'+name,minzoom:14,paint:{'fill-pattern':'canopy','fill-opacity':['interpolate',['linear'],['zoom'],14,name==='landcover_grass'?.18:.60,16,.09,17,0]}},'block-shadow');
  }
 }
 function mode(next){
  tilted=next;
  document.body.classList.toggle('city-mode',next);
  for(const [id,prop,flat,city] of paint)scene.setPaintProperty(id,prop,next?city:flat);
  for(const [id,[flat,city,max]] of ranges)scene.setLayerZoomRange(id,next?city:flat,max);
  for(const l of scene.getStyle().layers)if(l.id===layer||/^(trees-|lane-|block-shadow)/.test(l.id)){
   scene.setLayoutProperty(l.id,'visibility',next?'visible':'none');
  }
  const toggle=$('dimension');
  toggle.textContent=next?'2D':'3D';toggle.setAttribute('aria-label',next?'Switch to flat map':'Switch to 3D map');
  scene.easeTo({pitch:next?tilt:0,bearing:next?angle:0,duration:reduced.matches?0:480});
 }
 function attach(map){
  scene=map; tilted=true;
  document.body.classList.add('city-mode');
  canopies();
  import('./streets.js').then(module=>module.mount(scene)).catch(error=>{
   console.warn('Detailed streets unavailable. Keeping simple markers.',error);
  });
  $('dimension').hidden=false;$('turn-city').hidden=false;
  $('dimension').onclick=()=>mode(!tilted);
  $('turn-city').onclick=()=>scene.rotateTo(scene.getBearing()+45,{duration:reduced.matches?0:340});
  function updateNorth(){
   document.body.style.setProperty('--north',-scene.getBearing()+'deg');
  }
  updateNorth();
  scene.on('rotate',updateNorth);
  scene.on('zoom',updateSky);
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
   if(scene)scene.easeTo({center:home,zoom,bearing:tilted?angle:0,pitch:tilted?tilt:0,duration:reduced.matches?0:520});
   else camera.go(home,15,reduced.matches?0:320);
  };
  $('bus-labels').onclick=()=>{
   labels=!labels;
   document.body.classList.toggle('no-badges',!labels);
   $('bus-labels').setAttribute('aria-pressed',String(labels));
  };
  $('city-tools').hidden=false;
 }
 // Orthographic bus model in local coordinates. Rotate in the ground plane, then
 // project visible faces onto a tiny transparent canvas at each marker's GPS anchor.
 function model(el,v,group=false){
  if(!scene || !tilted || scene.getZoom()<14.3)return;
  const c=document.createElement('canvas');c.className='tiny-bus';c.width=128;c.height=112;
  c.setAttribute('aria-hidden','true');const g=c.getContext('2d');g.scale(2,2);
  const rad=Math.PI/180,p=scene.getPitch()*rad,a=((v.bearing??65)-scene.getBearing())*rad;
  const si=Math.sin(a),co=Math.cos(a),ySign=si>=0?1:-1,xSign=co>=0?-1:1;
  const project=([x,y,z])=>[32+x*si+y*co,34+(-x*co+y*si)*Math.cos(p)-z*Math.sin(p)];
  function face(points,fill,stroke='',weight=.55){
   g.beginPath();for(const [i,pt] of points.entries())g[i?'lineTo':'moveTo'](...project(pt));
   g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=weight;g.strokeStyle=stroke;g.stroke()}
  }
  const top=(x,y,w,h,z,fill,edge)=>face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],fill,edge);
  const side=(x,z,w,h,fill)=>face([[x,7*ySign,z],[x+w,7*ySign,z],[x+w,7*ySign,z+h],[x,7*ySign,z+h]],fill);
  const end=(y,z,w,h,fill)=>face([[20*xSign,y,z],[20*xSign,y+w,z],[20*xSign,y+w,z+h],[20*xSign,y,z+h]],fill);
  const family=RouteBadges.forRoute(v.route).color;
  const body=group?'#1760de':el.classList.contains('old')?'#6584a9':family;
  g.save();g.translate(1,3);g.shadowColor='#202d49bb';g.shadowBlur=6;top(-20,-7,40,14,0,'#29364899');g.restore();
  side(-20,2,40,13,body);end(-7,2,14,13,body);
  side(-20,2,40,2,'#123159');end(-7,2,14,2,'#123159');
  side(-20,6,40,1.5,'#e6f4ff');
  for(let x=-18;x<17;x+=6)side(x,8,5.25,5.9,'#10293e');
  for(let x of [-13,13]){
   const wheel=r=>Array.from({length:16},(_,i)=>[x+Math.cos(i*Math.PI/8)*r,7.1*ySign,2.6+Math.sin(i*Math.PI/8)*r]);
   face(wheel(2.8),'#10243b');face(wheel(1.15),'#a9c2d3');
  }
  end(-6,7,12,7,'#10293e');end(-4,12,8,1.25,xSign>0?'#ffd369':'#6286a2');
  for(let y of [-5.5,3.5])end(y,4,2,2,xSign>0?'#fff4bf':'#f65c44');
  top(-20,-7,40,14,15,body,'#163861');top(-18,-6,35,12,15.1,'#fcfdff');
  top(-11,-4.2,12,8.4,15.2,'#cbdae4','#8a9dab');
  for(let x=-9;x<1;x+=2)top(x,-3,1,6,15.3,'#9ab2c6');
  if(!group && Number.isFinite(v.bearing))face([[6,-4,15.2],[15,0,15.2],[6,4,15.2]],body);
  el.classList.add('model');el.append(c);
  el.cityBus={point:[v.longitude,v.latitude],bearing:v.bearing,color:body,group};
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
   if(delta)model.bearing=end-delta*t;
   el.style.translate=t?model.dx+'px '+model.dy+'px ':'';
   redraw();
   if(!t)gsap.killTweensOf(progress);
  }
  frame();
  gsap.to(progress,{fraction:0,duration:.84,ease:'power1.inOut',onUpdate:frame});
 }
 return {setup,attach,controls,model,redraw,glide,home,angle,tilt,zoom};
})();
