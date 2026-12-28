// One indexed mesh for the visible blocks. The base extrusion stays in place
// while panning, and for clipped footprints, missing Three.js and distant views.
import * as T from './vendor/three.module.min.js';

const roofs=['#f6f5ed','#eaf2f3','#dee7f3','#d0e2e8','#b9d7df','#f2e6db','#f5ecd6','#c5e1db','#f2f4f0','#cddae6','#f8f5ed','#d3dedb','#e5eff2','#c1d1e2','#ce8968'];
const walls=['#e7edf0','#f4ede2','#dae5ee','#c8dce0','#faf3e8','#d2e1ef'];

// Coordinates are measured in bays and storeys. Filtering at the pixel scale
// keeps fine window bars from shimmering in the distance. Ink, glass and light
// are authored in sRGB, so this pass is independent of the vehicle lighting.
const vertexShader=`
 attribute vec3 tint;
 attribute vec3 face;
 varying vec2 cell;
 varying vec3 paint;
 varying vec3 style;
 void main(){
  cell=uv;
  paint=tint;
  style=face;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader=`
 uniform float night;
 uniform float sunset;
 varying vec2 cell;
 varying vec3 paint;
 varying vec3 style;
 float inside(float x,float start,float end,float aa){
  return smoothstep(start-aa,start+aa,x)*(1.-smoothstep(end-aa,end+aa,x));
 }
 void main(){
  vec3 sun=paint;
  sun=mix(vec3(dot(sun,vec3(.3,.59,.11))),sun,1.08);
  sun*=mix(vec3(1.),vec3(1.08,.82,.70),sunset);
  vec3 cool=paint*vec3(.245,.31,.49)+vec3(.012,.035,.085);
  if(style.x<0.)cool*=vec3(1.2,1.18,1.15);
  vec3 col=mix(sun,cool,night);
  vec2 aa=max(fwidth(cell)*.55,vec2(.002));
  if(style.x>0.){
   float floors=style.x;
   float variation=style.y;
   float bays=style.z;
   float level=floor(cell.y);
   vec2 q=fract(cell);
   float tone=fract(variation*17.+floor(cell.x)*.376+level*.724);
   float legibility=1.-smoothstep(.10,.38,max(aa.x,aa.y));
   float row=1.-smoothstep(.07,.33,aa.y);
   float tower=step(4.5,floors);
   float sill=mix(.29,.18,tower);
   float pier=mix(.21,.115,tower);
   float arch=inside(q.x,pier,1.-pier,aa.x)*inside(q.y,sill,.825,aa.y);
   vec3 pane=mix(vec3(.22,.36,.48),vec3(.50,.65,.74),tone);
   pane+=vec3(.13,.125,.11)*inside(q.y,sill+.06,.54,aa.y);
   pane*=1.-.23*inside(q.y,.715,.83,aa.y);
   // A few panes catch warm light. Keep the effect tied to the window,
   // independent of the camera, so that it never sparkles during rotation.
   float reflected=smoothstep(.915,.97,tone)*smoothstep(.3,.75,variation);
   pane=mix(pane,vec3(.98,.81,.56),reflected*.82);
   pane+=vec3(.22,.19,.14)*inside(q.x,.475,.515,aa.x);
   // Occupancy and bulb warmth are deterministic per bay and storey.
   // No screen-coordinate noise or animation when the camera moves.
   vec2 id=vec2(floor(cell.x),level);
   // Neighbours can share a room. Vary occupancy between floors as well.
   float seed=variation*31.+level*13.37;
   vec2 key=fract((id+seed)*vec2(.1031,.11369));
   key+=dot(key,key.yx+19.19);
   float room=fract((key.x+key.y)*key.x);
   float lit=smoothstep(.53,.61,room+.28*(fract(seed)-.5));
   vec3 bulb=mix(vec3(1.,.55,.16),vec3(1.,.86,.59),tone);
   float power=smoothstep(.08,.88,night);
   pane=mix(pane,mix(vec3(.07,.125,.208),bulb,lit),power);
   float detail=max(legibility,night*(1.-smoothstep(.16,.54,max(aa.x,aa.y))))*step(.5,bays);
   col=mix(col,pane,detail*arch*.94);
   col+=vec3(.085)*detail*inside(q.x,pier-.05,1.05-pier,aa.x)*inside(q.y,sill-.075,sill,aa.y);
   float ledge=step(.52,variation)*tower;
   col*=1.-(.08+.13*ledge)*row*inside(q.y,.89,1.,aa.y);
   col+=vec3(.11,.10,.095)*row*inside(q.y,0.,.06+.06*ledge,aa.y);
   float border=min(cell.x,bays-cell.x);
   col*=1.-.19*(1.-smoothstep(0.,max(aa.x*1.65,.056),border));
   col*=.83+.17*smoothstep(0.,.42,cell.y);
   col*=1.-.16*inside(floors-cell.y,.05,.19,aa.y);
   col+=vec3(.17,.15,.12)*inside(floors-cell.y,0.,.06,aa.y);
   float bloom=1.-smoothstep(.11,.64,length(q-vec2(.5,.55)));
   col+=power*lit*bulb*(.17*bloom*detail+.025*row);
  }else if(style.x<0.){
   // Sparse terrace joints and weathered clay ridges at close range.
   float joint=1.-smoothstep(0.,max(aa.y,.015),abs(fract(cell.y)-.5));
   col*=1.-joint*.085*(1.-smoothstep(.12,.38,aa.y));
   col+=vec3(.008)*sin(cell.x*2.+cell.y*.7);
  }
  gl_FragColor=vec4(col,1.);
 }`;

function tint(hex,light=1){
 return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255*light);
}
// The neighbourhood remains buffered while zooming. Keep one draw call
// and the original triangle order, skipping only whole buildings outside
// the camera. Bounds include roof trim and balconies as well as walls.
function visibleBlocks(geometry,blocks){
 const index=geometry.index.setUsage(T.DynamicDrawUsage);
 const all=index.array.slice();
 return frustum=>{
  let changed=false;
  for(const block of blocks){
   const visible=frustum.intersectsBox(block.bounds);
   if(visible!==block.visible){block.visible=visible;changed=true}
  }
  if(!changed)return;
  let count=0;
  for(const {start,end,visible} of blocks){
   if(!visible)continue;
   index.array.set(all.subarray(start,end),count);
   count+=end-start;
  }
  geometry.setDrawRange(0,count);
  if(count){
   index.clearUpdateRanges();
   index.addUpdateRange(0,count);
   index.needsUpdate=true;
  }
 };
}
function meshData(){
 const positions=[],colors=[],uv=[],styles=[],indices=[];
 const blocks=[],vertex=new T.Vector3();
 let cursor=0;
 function finishBlock(){
  const bounds=new T.Box3();
  for(;cursor<positions.length;cursor+=3)bounds.expandByPoint(vertex.fromArray(positions,cursor));
  blocks.push({bounds,start:blocks.at(-1)?.end??0,end:indices.length,visible:true});
 }
 function point(p,z,rgb,u,v,style){
  positions.push(p.x,p.y,z);
  colors.push(...rgb);
  uv.push(u,v);
  styles.push(...style);
 }
 function quad(a,b,c,d,z1,z2,color,style=[0,0,0]){
  const i=positions.length/3;
  const [rows,,cols]=style;
  point(a,z1,color,0,0,style);point(b,z1,color,cols,0,style);
  point(c,z2,color,cols,rows,style);point(d,z2,color,0,rows,style);
  indices.push(i,i+1,i+2,i,i+2,i+3);
 }
 function roof(rings,z,shade,spacing){
  const faces=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
  const offset=positions.length/3;
  const outline=rings[0],anchor=outline[0],axis=new T.Vector2();
  let length=0;
  for(let i=0;i<outline.length;i++){
   const a=outline[i],b=outline[(i+1)%outline.length],d=b.distanceToSquared(a);
   if(d>length){length=d;axis.subVectors(b,a)}
  }
  axis.normalize().divideScalar(spacing);
  for(const ring of rings)for(const p of ring){
   const u=p.x-anchor.x,v=p.y-anchor.y;
   point(p,z,shade,u*axis.x+v*axis.y,u*axis.y-v*axis.x,[-1,0,0]);
  }
  for(const [a,b,c] of faces)indices.push(offset+a,offset+b,offset+c);
 }
 function geometry(){
  const g=new T.BufferGeometry();
  g.setIndex(indices);
  for(const [name,values,n] of [['position',positions,3],['uv',uv,2],['tint',colors,3],['face',styles,3]]){
   g.setAttribute(name,new T.Float32BufferAttribute(values,n));
  }
  return g;
 }
 return {geometry,quad,roof,blocks,finishBlock};
}

// Keep every rooftop accessory on a generous interior patch of its own roof.
function equipment(rings,top,seed){
 const outline=rings[0];
 const center=new T.Vector2();
 for(const p of outline)center.add(p);
 center.divideScalar(outline.length);
 let inside=false,clearance=Infinity,angle=0,longest=0;
 const d=new T.Vector2(),toCenter=new T.Vector2();
 for(const ring of rings){
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   if((a.y>center.y)!==(b.y>center.y)&&center.x<(b.x-a.x)*(center.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
   d.subVectors(b,a);toCenter.subVectors(center,a);
   const square=d.lengthSq();
   if(!square)continue;
   if(square>longest){longest=square;angle=Math.atan2(d.y,d.x)}
   const t=Math.min(1,Math.max(0,toCenter.dot(d)/square));
   clearance=Math.min(clearance,toCenter.addScaledVector(d,-t).lengthSq());
  }
 }
 if(!inside||clearance<22||longest<185)return null;
 return {x:center.x,y:center.y,height:top,orientation:angle,solar:clearance>45&&seed*19%1>.74};
}

function block(data,rings,base,top,seed,close){
 const floors=Math.max(1,Math.round((top-base)/3.45));
 const roofColor=roofs[Math.floor(seed*roofs.length)];
 const wallColor=walls[Math.floor((seed*13%1)*walls.length)];
 data.roof(rings,top,tint(roofColor),roofColor==='#ce8968'?.55:4.5);
 for(const ring of rings){
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
   if(length<.05)continue;
   // East and north are positive. Tile outer rings wind clockwise here.
   const nx=-dy/length,ny=dx/length;
   const light=.83+.125*(ny-nx)*.707;
   const bays=Math.max(1,Math.round(length/(floors>4?3.3:3.95)));
   const style=length<2.5||top-base<2.3?[0,0,0]:[floors,seed,bays];
   data.quad(a,b,b,a,base,top,tint(wallColor,light),style);
   const offset=distance=>[
    {x:a.x+distance*nx,y:a.y+distance*ny},{x:b.x+distance*nx,y:b.y+distance*ny}
   ];
   // Slim coping catches sunlight above a narrow ink edge.
   const [c,d]=offset(.14),[innerA,innerB]=offset(-.25);
   data.quad(innerA,innerB,d,c,top+.08,top+.08,tint('#6f899c'));
   if(!close)continue;
   data.quad(a,b,d,c,top+.14,top+.14,tint('#fbfcfa'));
   data.quad(c,d,d,c,top-.13,top+.14,tint('#738498'));
   if(floors>=6 && length>=5 && seed>.5){
    const [e,f]=offset(.47);
    for(let k=2;k<floors;k+=3){
     const z=base+(top-base)*k/floors;
     data.quad(a,b,f,e,z,z,tint('#f5f8fa'));
     data.quad(e,f,f,e,z-.21,z,tint('#9caebb'));
    }
   }
  }
 }
}

export function architecture(scene){
 const material=new T.ShaderMaterial({uniforms:{night:{value:0},sunset:{value:0}},vertexShader,fragmentShader,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const mesh=new T.Mesh(new T.BufferGeometry(),material);
 mesh.frustumCulled=false;
 scene.add(mesh);
 let cull;
 function* rebuild(map,origin,units,limit,buildings){
  const data=meshData(),props=[],seen=new Set();
  const {clientWidth:w,clientHeight:h}=map.getContainer();
  const zoom=map.getZoom();
  const nativeZoom=map.getSource('openmaptiles').maxzoom;
  // Leave room for long facades whose first vertex can be off screen.
  const pad=Math.max(1,Math.min(6,2**(zoom-17)));
  let count=0;
  if(zoom>=15.5){
   let batch=0;
   for(const feature of buildings){
    if(batch++%32===0)yield;
    // Mirror the style's guard for inverted heights in the source, e.g.
    // a 120 m base and 5 m roof would otherwise leave an inside-out shell.
    const roof=Number(feature.properties.render_height);
    const z=roof>0?roof:7;
    const lower=Math.max(0,Number(feature.properties.render_min_height)||0);
    const top=City.height(Math.max(z,lower));
    const base=lower>=z?0:City.height(lower);
    if(top<=base)continue;
    const g=feature.geometry;
    const tile=feature.tile,scale=tile&&2**tile.z;
    // At a virtual seam the worker keeps 128 units of overlap. Accept
    // complete footprints in that strip, but never trim a clipped wall.
    // The original outer tile edges remain strict.
    const margin=tile?.z===nativeZoom+1 ? 128/4096 : 0;
    const west=tile?.x%2 ? -margin : 0,east=tile?.x%2 ? 1 : 1+margin;
    const south=tile?.y%2 ? 1 : 1+margin,north=tile?.y%2 ? -margin : 0;
    const polygons=g.type==='MultiPolygon'?g.coordinates:[g.coordinates];
    for(const polygon of polygons){
     if(batch++%32===0)yield;
     if(count>=limit)break;
     if(polygon[0].length<4||polygon[0].length>260)continue;
     const at=map.project(polygon[0][0]);
     if(at.x< -130*pad||at.x>w+130*pad||at.y< -90*pad||at.y>h+260*pad)continue;
     // Leave clipped or buffered fragments to the seamless base layer.
     // Drawing trim at a tile cut would put a false edge along the seam.
     let clipped=false;
     const rings=polygon.map(ring=>ring.slice(0,-1).map(point=>{
      const m=maplibregl.MercatorCoordinate.fromLngLat(point);
      if(tile){
       const x=m.x*scale-tile.x,y=m.y*scale-tile.y;
       if(x<=west+1e-7||x>=east-1e-7||y<=north+1e-7||y>=south-1e-7)clipped=true;
      }
      return new T.Vector2((m.x-origin.x)/units,(origin.y-m.y)/units);
     }));
     if(clipped)continue;
     const key=polygon[0][0].join('/')+'/'+polygon[0].length+'/'+top;
     if(seen.has(key)||Math.abs(T.ShapeUtils.area(rings[0]))<14)continue;
     seen.add(key);
     // A single tile feature can contain hundreds of unrelated buildings.
     // Use individual footprints so neighbouring houses get different finishes.
     const [lng,lat]=polygon[0][0];
     const hash=Math.imul(Math.round(lng*1e6),374761393)+Math.imul(Math.round(lat*1e6),668265263);
     const seed=(Math.imul(hash^(hash>>>13),1274126177)>>>0)/4294967296;
     block(data,rings,base,top,seed,zoom>=16.65);
     data.finishBlock();
     if(zoom>=16&&props.length<360&&seed*37%1>(top>18?.39:.75)){
      const fixture=equipment(rings,top,seed);
      if(fixture)props.push({...fixture,scale:.72+.28*(seed*11%1)});
     }
     count++;
    }
    if(count>=limit)break;
   }
  }
  mesh.geometry.dispose();
  mesh.geometry=data.geometry();
  cull=visibleBlocks(mesh.geometry,data.blocks);
  map.getContainer().dataset.facades=count;
  return props;
 }
 return {rebuild,mesh,update(frustum){if(mesh.visible)cull(frustum)},dispose(){mesh.geometry.dispose();material.dispose()}};
}
