// Shared street hierarchy and colours for both renderers.
const Landscape=(()=>{
 const palette={
  background:'#e7efef',landuse_residential:'#e2edee',park:'#8bdaa2',park_outline:'#45987d',
  landcover_grass:'#a1e1ac',landcover_wood:'#69bf97',landuse_pitch:'#58c392',
  landuse_cemetery:'#99cdbd',landuse_track:'#eb987d',landuse_hospital:'#ffcfcb',
  landuse_school:'#ffe4a8',water:'#63c6ee',waterway_other:'#5fc6ec',waterway_river:'#63c6ee',
  waterway_tunnel:'#7dc9e5',landcover_sand:'#fce7b9',building:'#c7d5df',
  aeroway_fill:'#c3d2d8',aeroway_runway:'#8397ad',aeroway_taxiway:'#a6bbc7'
 };
 function styleMap(style,extra){
  const width=(base,side)=>['interpolate',['exponential',1.65],['zoom'],8,base*.04+side*.22,12,base*.16+side*.66,13,base*.21+side*.7,
   15,base*.59+side*.75,16,base+side,18,base*3.25+side*2,20,base*12+side*5,22,base*47+side*20];
  for(const l of style.layers){
   const threshold={poi_r20:19.1,poi_r7:18.6,poi_r1:17.6,'poi-bus-stops':18,poi_transit:17,
    'address-numbers':20,'road_one_way_arrow':17.6,'road_one_way_arrow_opposite':17.6,
    'minor-road-names-nearby':16.2,'highway-name-path':17,'highway-name-minor':17.5}[l.id];
   if(threshold)l.minzoom=threshold;
   // At city scale reserve contrast for buses and let arterial roads, parks and
   // water orient riders. Local streets return before the first 3D buildings.
   if(/^label_city(_capital)?$/.test(l.id))l.maxzoom=11.4;
   const start=/_(minor|street)(_casing)?$/.test(l.id)?13:
    /service_track|path_pedestrian|rail_hatching/.test(l.id)?14:
    /landuse_(hospital|track|pitch|school)|boundary_3|label_(other|village)|highway-name-major|highway-shield/.test(l.id)?13:0;
   if(start)l.minzoom=Math.max(l.minzoom||0,start);
   if(l.id==='highway-name-major' || l.id==='highway-name-minor'){
    // At the closest zooms the road fills the screen. Move its repeated
    // name off the centreline to leave room for the vehicle and its ring.
    const offset=l.id==='highway-name-major'?16:7;
    l.layout['text-offset']=['interpolate',['exponential',1.7],['zoom'],
     18,['literal',[0,0]],22,['literal',[0,offset]]];
    l.layout['symbol-spacing']=360;
   }
   if(l.id==='neighbourhood-names'){
    Object.assign(l.layout,{'text-transform':'none','text-letter-spacing':.01,
     'text-size':['interpolate',['linear'],['zoom'],10,11,12,12.5,16,14],
     'text-padding':['interpolate',['linear'],['zoom'],10,38,12,30,14,15,16,8]});
    l.paint['text-color']='#455c72';
   }
   let color=palette[l.id];
   if(l.id==='building')l.paint['fill-outline-color']='#97abb4';
   if(l.type==='line' && l.id.includes('rail'))color=l.id.includes('hatching')?'#b5c2cb':['interpolate',['linear'],['zoom'],12,'#bed0db',16,'#728699'];
   if(l.type==='symbol' && l.paint?.['text-halo-color']){
    l.paint['text-halo-color']='#ffffff';
    if(l.id.includes('road')||l.id.includes('highway-name'))l.paint['text-color']='#253c53';
   }
   if(/^(road|bridge|tunnel)_/.test(l.id) && l.type==='line' && !/rail|transit|arrow/.test(l.id)){
    const large=/trunk_primary|motorway|secondary_tertiary/.test(l.id) && !l.id.includes('link');
    const rim=l.id.endsWith('casing'), path=/path|pedestrian/.test(l.id), service=/service|track/.test(l.id);
    const base=large?(/secondary/.test(l.id)?10:13):path?2:service?3.6:6.2;
    const arterial=large && !l.id.includes('secondary');
    const asphalt=large?'#657c94':path?'#fff9eb':service?'#bbc8d0':'#96a9b9';
    color=['interpolate',['linear'],['zoom'],12.5,rim?(arterial?'#819eb6':'#b7cbd7'):'#ffffff',
     14,rim?'#b0c6d4':large?'#f7fbff':'#ffffff',15.7,rim?large?'#546b81':'#8da3b3':asphalt];
    if(!l.id.startsWith('tunnel_'))l.paint['line-width']=width(base,rim?(arterial?1.65:large?1.35:.95):0);
    if(large && !rim && !l.id.startsWith('tunnel_') && extra){
      extra.push({...l,id:'lane-'+l.id,minzoom:14.6,paint:{'line-color':'#f9fcff','line-width':width(.47,0),'line-dasharray':[7,6],'line-opacity':.8}});
      extra.push({...l,id:'lane-edge-'+l.id,minzoom:16.7,paint:{'line-color':'#f2faff','line-width':width(.28,0),'line-gap-width':width(base*.84,0),'line-opacity':.64}});
    }
   }
   if(color)(l.paint??={})[l.type+'-color']=color;
  }
 }
 const size=512;
 function brush(seed){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d');
  // Draw across all relevant edges so marks can straddle a tile boundary.
  function dab(x,y,r,h,angle,colour){
   ctx.fillStyle=colour;
   const span=Math.max(r,h);
   for(let a=x+span>=size?-size:0;a<=(x<span?size:0);a+=size){
    for(let b=y+span>=size?-size:0;b<=(y<span?size:0);b+=size){
     ctx.beginPath();ctx.ellipse(x+a,y+b,r,h,angle,0,2*Math.PI);ctx.fill();
    }
   }
  }
  return {rand,dab,ctx};
 }
 function grain(){
  const {rand,dab,ctx}=brush(2381);
  // Low-frequency washes, then dry strokes and tooth of the paper.
  for(let i=0;i<185;i++){
   const x=rand()*size,y=rand()*size,r=12+rand()*47,theta=.45*(rand()-.5);
   const tint=rand()<.5?'#4b779008':'#ffffff0a';
   for(let k=0;k<6;k++)dab(x,y,r*(1-k*.11),r*(.57-k*.05),theta,tint);
  }
  for(let i=0;i<3400;i++)dab(rand()*size,rand()*size,.3+rand()*1.8,.3+rand()*.65,rand()-.6,rand()<.4?'#547e8e40':'#ffffff48');
  const pixels=ctx.getImageData(0,0,size,size),data=pixels.data;
  for(let i=0;i<data.length;i+=4){
   const n=rand()-.5;
   if(data[i+3]===0){
    data[i]=n>0?255:91;data[i+1]=n>0?255:122;data[i+2]=n>0?255:135;
   }
   data[i+3]+=Math.abs(n)*36;
  }
  return pixels;
 }
 function leaves(){
  const {rand,dab,ctx}=brush(914);
  for(let j=0;j<105;j++){
   const a=rand()*size,b=rand()*size,hue=rand();
   for(let tree=0;tree<6;tree++){
    const x=a+(rand()-.5)*57,y=b+(rand()-.5)*40,r=2+rand()*6;
    dab(x+2,y+3,r*1.2,r,.24,'#235a58aa');
    dab(x,y,r,r,.1,hue<.45?'#328261':'#44a074');
    for(let k=0;k<5;k++){
     const q=k*1.25;
     dab(x+r*.62*Math.cos(q),y+r*.63*Math.sin(q),r*.61,r*.54,.2,
      k<3?'#60aa70':hue>.965?'#df754b':'#91d88a');
    }
   }
  }
  return ctx.getImageData(0,0,size,size);
 }
 function patchwork(map){
  let seed=1968;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const size=1024;
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d',{willReadFrequently:true});
  const wash=['#e2eeef','#f2f4eb','#d8e5ed','#d3e5e4','#edf3f1','#e7efef','#c9dce3','#d6e4e8','#c4d8de','#f3f4ee','#e2eaf0','#ecf0e6'];
  const n=7;
  const grid=Array.from({length:n*n},()=>[.62*rand(),.5*rand()]);
  function node(i,j){
   const [u,v]=grid[(i+n)%n+((j+n)%n)*n];
   return [(i+u)*size/n,(j+v)*size/n];
  }
  function pencil(points,color){
   g.beginPath();g.moveTo(...points[0]);
   for(const p of points.slice(1))g.lineTo(...p);
   g.closePath();g.fillStyle=color;g.fill();g.lineWidth=1.5;g.strokeStyle='#68899a31';g.stroke();
  }
  g.fillStyle='#e2eeef';g.fillRect(0,0,size,size);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const [a,b,d,e]=[node(i,j),node(i+1,j),node(i+1,j+1),node(i,j+1)];
   const split=rand(),tone=()=>wash[Math.floor(wash.length*rand())];
   const color=tone(),alt=tone(),f=.32+.38*rand();
   const between=(p,q)=>[p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])];
   for(const dx of [-size,0])for(const dy of [-size,0]){
    g.setTransform(1,0,0,1,dx,dy);
    if(split<.33){
     const p=between(a,b),q=between(e,d);
     pencil([a,p,q,e],color);pencil([p,b,d,q],alt);
    }else pencil([a,b,d,e],color);
   }
  }
  g.resetTransform();
  for(let i=0;i<280;i++){
   const r=15+rand()*90,x=r+(size-2*r)*rand(),y=r+(size-2*r)*rand();
   const wash=g.createRadialGradient(x,y,0,x,y,r);
   wash.addColorStop(0,i%3?'#ffffff28':'#60919728');wash.addColorStop(1,'#d4e1e500');
   g.fillStyle=wash;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function flecks(k,color){
   for(let i=0;i<k;i++){
    const x=rand()*size,y=rand()*size;
    g.fillStyle=color;
    const s=.6+rand()*1.25;
    g.beginPath();
    for(const dx of [-1,0,1]){
     g.moveTo(x,y);g.lineTo(x+(dx*1.55-.45)*s,y-(1.6+rand())*s);g.lineTo(x+(dx+.55)*s,y-1.1*s);
    }
    g.fill();
    g.fillStyle='#ffffff61';g.fillRect(x-2,y+1,3,1);
   }
  }
  flecks(1640,'#55847c3d');
  map.addImage('city-ground',g.getImageData(0,0,size,size));
  map.addLayer({id:'paint-earth',type:'background',minzoom:11,paint:{
    'background-pattern':'city-ground','background-opacity':['interpolate',['linear'],['zoom'],11,0,14,.13,16,.24,18,.31]}},'park');
 }
 function add(map){
  // Keep road, park and water colours, without the full-screen grain passes.
  if(matchMedia('(pointer:coarse)').matches)return;
  patchwork(map);
  const layers=map.getStyle().layers;
  map.addImage('paper-wash',grain(),{pixelRatio:1});
  map.addLayer({id:'paint-paper',type:'background',minzoom:11,
   paint:{'background-pattern':'paper-wash','background-opacity':['interpolate',['linear'],['zoom'],11,0,15,.08,18,.12]}},'block-shadow');
  map.addImage('copse',leaves(),{pixelRatio:1});
  for(const id of ['park','landcover_wood','landcover_grass']){
   const area=layers.find(l=>l.id===id);
   if(!area)continue;
   const density=id==='landcover_wood'?.72:id==='park'?.46:.15;
   map.addLayer({...area,id:'paint-'+id,minzoom:12,maxzoom:16.5,
    paint:{'fill-pattern':'copse','fill-opacity':['interpolate',['linear'],['zoom'],12,0,14,density,15,density*.7,16.5,0]}},'block-shadow');
  }
 }
 return {styleMap,add};
})();
