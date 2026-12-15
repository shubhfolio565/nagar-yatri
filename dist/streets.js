// Original miniature models, batched by material. Share MapLibre's WebGL
// context. HTML markers remain the accessible selection and fallback layer.
import * as T from './vendor/three.module.min.js';
import {plant,lampSites} from './groves.js?v=20261215-light';
import {architecture} from './architecture.js?v=20261215-light';

const PI=Math.PI, markerLimit=360;
function litScene(){
 const group=new T.Scene();
 const sun=new T.DirectionalLight(0xfff4db,1.95);
 sun.position.set(-4,4,8);
 const sky=new T.HemisphereLight(0xf2f9ff,0xffe8d4,1.88);
 sky.position.set(0,0,1);
 group.add(sky,sun);
 group.userData={sky,sun};
 return group;
}
// Bake small coloured solids into one vertex buffer per repeatable part.
function parts(){
 const points=[],colors=[];
 function solid(geometry,xyz,size,color,rotation=[0,0,0]){
  const [x,y,z]=xyz;
  geometry.scale(...size);
  const [rx,ry,rz]=rotation;
  geometry.rotateX(rx);geometry.rotateY(ry);geometry.rotateZ(rz);
  geometry.translate(x,y,z);
  const raw=geometry.index?geometry.toNonIndexed():geometry;
  const vertices=raw.getAttribute('position'),rgb=new T.Color(color);
  points.push(...vertices.array);
  for(let i=0;i<vertices.count;i++)colors.push(rgb.r,rgb.g,rgb.b);
  raw.dispose();geometry.dispose();
 }
 const box=(...args)=>solid(new T.BoxGeometry(),...args);
 const crown=(...args)=>solid(new T.IcosahedronGeometry(1),...args);
 const wheel=(...args)=>solid(new T.CylinderGeometry(1,1,1,12),...args);
 function batch(scene,n,alpha=1){
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const material=alpha===1?new T.MeshLambertMaterial({vertexColors:true}):
    new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:alpha,depthWrite:false});
  const mesh=new T.InstancedMesh(geometry,material,n);
  mesh.frustumCulled=false;mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
 }
 return {solid,box,crown,wheel,batch};
}
function busParts(scene){
 const p=parts(),paint=parts(),shadow=parts(),heading=parts();
 const ink='#263e49',rim='#f6bc72',white='#fff2d3',tyre='#23343c';
 // Local +X is the front. The marker's centre sits between the wheel pairs.
 paint.box([0,0,7.8],[41,13,11.4],'white');
 p.box([0,0,1.85],[36,11.5,1.5],ink);
 p.box([0,0,13.8],[40.6,12.7,.94],white);
 for(const y of [-5.7,5.7])paint.box([0,y,14.3],[39,1.15,.29],'white');
 p.box([0,0,10.3],[41.25,13.16,6.1],ink);
 p.box([-.2,0,6.88],[41.3,13.23,.85],white);
 p.box([-.1,0,3.9],[41.2,13.18,.47],rim);
 for(const side of [-1,1]){
  // Window mullions, door frames, mirrors and wheels.
  for(let i=0;i<7;i++){
   const x=-17+i*5.45;
   p.box([x,side*6.61,10.35],[4.95,.22,4.54],i%3===0?'#466774':'#354f5b');
   p.box([x,side*6.77,12.29],[4.85,.12,.37],'#7ba8bc');
  }
  for(const x of [-2,16.7])if(side===1){
   p.box([x,side*6.72,7.52],[4.5,.24,10.1],ink);
   p.box([x,side*6.88,7.5],[.27,.16,9],rim);
  }
  for(const x of [-12.75,12.75]){
   p.wheel([x,side*6.58,2.85],[2.85,1.05,2.85],tyre);
   p.wheel([x,side*7.16,2.85],[1.46,.22,1.46],rim);
   p.wheel([x,side*7.35,2.85],[.72,.16,.72],ink);
  }
  p.box([19,side*7.48,10.6],[1.66,1.5,2.4],ink);
  p.box([20.64,side*4.7,5.16],[.4,2.4,1.06],'#ffefab');
  p.box([-20.66,side*5.4,4.9],[.43,1.25,2.6],'#ff4436');
 }
 p.box([20.72,0,12.1],[.2,8.1,.87],'#ffba4e');
 p.box([20.7,0,9.98],[.22,11.8,.36],'#7597aa');
 p.box([20.71,0,3.51],[.33,4,1.13],'#ffb12a');
 p.box([-9,0,14.9],[12.5,8.7,1.42],'#b0c4d0');
 for(const x of [-13,-11,-9,-7,-5])p.box([x,0,15.69],[.53,6.1,.18],'#667f91');
 for(const side of [-1,1])heading.box([10,side*2.04,14.54],[7.2,2.3,.4],'white',[0,0,-side*.68]);
 shadow.wheel([1.5,-1.4,.08],[23,.1,9],'#142033',[PI/2,0,0]);
 return {body:p.batch(scene,markerLimit),trim:paint.batch(scene,markerLimit),
  arrow:heading.batch(scene,markerLimit),shade:shadow.batch(scene,markerLimit,.32)};
}
function roofs(scene,limit){
 const attic=parts(),panel=parts();
 attic.box([0,0,1],[5.6,3.5,2.05],'#b59d83');
 attic.box([0,0,2.1],[5.9,3.85,.3],'#eee4cb');
 attic.box([0,-1.83,.87],[1.16,.12,1.92],'#758290');
 for(const x of [-1.28,1.28]){
  attic.wheel([x,0,2.34],[.87,.16,.87],'#93a3ae',[PI/2,0,0]);
  attic.wheel([x,0,2.42],[.51,.15,.51],'#82949f',[PI/2,0,0]);
 }
 panel.box([0,0,.4],[8.6,5.2,.91],'#9baeb5');
 for(const x of [-3,-1,1,3])for(const y of [-1.2,1.2]){
  panel.box([x,y,1.2],[1.84,2.16,.18],'#486485',[.22,0,0]);
 }
 return {attic:attic.batch(scene,limit),panel:panel.batch(scene,limit)};
}
function greenery(scene,limit){
 const leaves=parts(),trunk=parts(),flower=parts(),shade=parts(),palm=parts();
 trunk.box([0,0,3.5],[.85,.85,7],'#82583b');
 // Lobes have independent shapes and progressively warmer highlights.
 for(const [x,y,z,r,c] of [
  [0,0,7.6,4.75,'#c4c8ac'],[-2.9,1,7.2,3.16,'#e1e7d2'],[1,2.8,7.2,2.84,'#e7eac2'],
  [2.35,-1.9,6.7,3.36,'#b5c9b8'],[-.4,.2,9.8,3.7,'#fffac8'],[-2.35,-2,8.6,2.37,'#edf0be']
 ]){
  leaves.crown([x,y,z],[r,r*.94,r*.92],c,[.08*y,.16*x,z]);
 }
 for(let i=0;i<9;i++){
  const a=i*PI*2/9;
  palm.crown([Math.cos(a)*2.4,Math.sin(a)*2.4,7.75],[3.03,.88,.53],i%2?'#8da353':'#608445',[0,.35,a]);
 }
 for(const [x,y,z,r,c] of [[2,-.6,11,2,'#e5683c'],[-1,2,12,1.8,'#fc9053'],
    [-3,0,9,2.33,'#df562f'],[0,-2,11.6,1.6,'#ef6730'],[.85,2,10.57,1.23,'#ec7b3d']]){
  flower.crown([x,y,z],[r,r*.85,r*.77],c);
 }
 // Blended footprints share a world-space sun direction even when the
 // individual trees are rotated. Keep shadow vertices close to grade.
 shade.solid(new T.CircleGeometry(1,12),[2.7,-2.7,.07],[7.3,6.52,1],'#343a20');
 shade.solid(new T.CircleGeometry(1,12),[2.3,-2.3,.08],[5.6,4.98,1],'#403d25');
 return {leaves:leaves.batch(scene,limit),trunk:trunk.batch(scene,limit),
  shade:shade.batch(scene,limit,.092),flowers:flower.batch(scene,limit),palm:palm.batch(scene,limit)};
}
// A single instanced draw for all lamps. The lower quads lie on the
// pavement. Posts and raised bulbs face the viewer.
function lighting(scene,limit){
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(
  [-1,-1,0,1,-1,0,1,1,0,-1,1,0, -1,-1,1,1,-1,1,1,1,1,-1,1,1,
    -1,0,2,1,0,2,1,1,2,-1,1,2],3));
 shape.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11]);
 const material=new T.ShaderMaterial({
  uniforms:{power:{value:0},viewport:{value:new T.Vector2()}},
  vertexShader:`
   uniform vec2 viewport;
   varying vec2 offset;
   varying float raised;
   void main(){
    raised=position.z;
    offset=position.xy;
    vec4 center=projectionMatrix*instanceMatrix*vec4(0.,0.,5.6,1.);
    vec4 edge=projectionMatrix*instanceMatrix*vec4(4.6,0.,5.6,1.);
    vec4 ground=projectionMatrix*instanceMatrix*vec4(position.xy*13.,.18,1.);
    vec2 projected=(edge.xy/edge.w-center.xy/center.w)*viewport;
    float radius=clamp(length(projected),11.,28.);
    center.xy+=position.xy*radius*center.w/viewport;
    gl_Position=raised>.5?center:ground;
    if(raised>1.5){
     // One narrow glint along the post, widening slightly at street zoom.
     gl_Position=projectionMatrix*instanceMatrix*vec4(0.,0.,position.y*5.6,1.);
     gl_Position.x+=position.x*gl_Position.w*clamp(length(projected)*.028,.65,2.)/viewport.x;
    }
   }`,
  fragmentShader:`
   uniform float power;
   varying vec2 offset;
   varying float raised;
   void main(){
    float r=length(offset);
    float edge=1.-smoothstep(.65,1.,r);
    float halo=exp(-3.7*r)*edge;
    vec3 color=vec3(1.,.48,.095)*halo*(raised>.5?.76:.69);
    if(raised>1.5)color=vec3(.21,.16,.095)*(.3+.7*offset.y);
    else if(raised>.5)color+=vec3(1.,.91,.61)*(1.-smoothstep(.085,.225,r));
    gl_FragColor=vec4(color,power);
   }`,
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending
 });
 const lamps=new T.InstancedMesh(shape,material,limit);
 lamps.count=0;lamps.frustumCulled=false;lamps.renderOrder=3;
 scene.add(lamps);
 return lamps;
}
function reset(parts){for(const part of Object.values(parts))part.count=0}
function flush(parts){
 for(const mesh of Object.values(parts)){
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
}
function add(mesh,matrix,color){
 if(color)mesh.setColorAt(mesh.count,color);
 mesh.setMatrixAt(mesh.count++,matrix);
}
const greens=['#80b635','#539344','#a2c64e','#639e53','#3c894e','#89b343'];
export function mount(map){
 if(!map.getCanvas()?.isConnected)return;
 const forest=litScene(),traffic=litScene(),root=map.getContainer();
 const buildings=architecture(forest);
 const camera=new T.Camera(),screen=new T.OrthographicCamera();
 const maxTrees=matchMedia('(max-width:700px)').matches?800:1650;
 const maxLamps=Math.floor(maxTrees*.5);
 const grove={...greenery(forest,maxTrees),...roofs(forest,360),lamps:lighting(forest,maxLamps)},fleet=busParts(traffic);
 const pose=new T.Object3D(),color=new T.Color(),matrix=new T.Matrix4();
 const merc=maplibregl.MercatorCoordinate;
 let renderer,origin,units,disabled=false,dirty=true,timeout;
 function evening(){
  if(Daylight.current.night>0 && grove.lamps.count===0){dirty=true;queue()}
 }
 const enabled=()=>document.body.classList.contains('city-mode');
 function populate(){
  if(disabled||!enabled()||map.getZoom()<15||!map.isSourceLoaded('openmaptiles')||map.isMoving())return;
  dirty=false;
  let lamps=[];
  const trees=plant(map,maxTrees,(roads,box)=>{
   if(Daylight.current.night>0)lamps=lampSites(roads,box,maxLamps);
  });
  origin=merc.fromLngLat(map.getCenter());units=origin.meterInMercatorCoordinateUnits();
  reset(grove);
  for(const {point,size,variety,angle} of trees){
   const pos=merc.fromLngLat(point);
   pose.position.set((pos.x-origin.x)/units,(origin.y-pos.y)/units,0);
   pose.rotation.set(0,0,0);pose.scale.setScalar(size);pose.updateMatrix();
   add(grove.shade,pose.matrix);
   pose.rotation.z=angle;
   pose.scale.set(size*1.11,size*(.88+.22*variety),size*(1+.15*Math.sin(angle*5)));
   pose.updateMatrix();
   const m=pose.matrix;
   add(grove.trunk,m);
   if(variety<.059)add(grove.palm,m);
   else{
    add(grove.leaves,m,color.set(greens[Math.floor(variety*greens.length)]));
    if(variety>.932)add(grove.flowers,m);
   }
  }
  for(const {x,y,orientation,height,solar,scale} of buildings.rebuild(map,origin,units,maxTrees)){
   pose.position.set(x,y,height);
   pose.rotation.set(0,0,orientation);pose.scale.setScalar(scale);pose.updateMatrix();
   add(solar?grove.panel:grove.attic,pose.matrix);
  }
  for(const {point,major} of lamps){
   const pos=merc.fromLngLat(point);
   matrix.makeScale(major?1:.78,major?1:.78,major?1:.82);
   matrix.setPosition((pos.x-origin.x)/units,(origin.y-pos.y)/units,0);
   add(grove.lamps,matrix);
  }
  flush(grove);
  root.dataset.lamps=lamps.length;
  root.dataset.roofs=grove.attic.count+grove.panel.count;
  root.dataset.trees=trees.length;
  map.triggerRepaint();
 }
 function queue(){
  if(!dirty||disabled||map.isMoving())return;
  clearTimeout(timeout);
  timeout=setTimeout(()=>{try{populate()}catch(err){dirty=false;console.warn('Street details unavailable',err)}},90);
 }
 function moved(){
  dirty=true;
  clearTimeout(timeout);
  // Wait for the new viewport, including any tiles served directly from
  // MapLibre's cache. A moveend can still expose the previous source set.
  map.once('render',queue);
 }
 // A jump can finish before MapLibre has even started loading the new
 // viewport. Refresh after content arrives as well as on camera changes.
 function refreshed(event){
  if(event.sourceId==='openmaptiles'&&(event.tile||event.sourceDataType==='content'))moved();
 }
 function unload(){
  document.removeEventListener('citylight',evening);
  clearTimeout(timeout);map.off('moveend',moved);map.off('idle',queue);
  map.off('render',queue);map.off('sourcedata',refreshed);
  for(const part of [...Object.values(fleet),...Object.values(grove)]){
   part.geometry.dispose();part.material.dispose();part.dispose();
  }
  buildings.dispose();
  renderer?.dispose();
 }
 function fallback(err){
  disabled=true;
  root.querySelectorAll('.mesh').forEach(el=>el.classList.remove('mesh'));
  console.warn('Using the lightweight street view.',err);
 }
 function prepare(gl){
  renderer.resetState();
  renderer.setViewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
 }
 const treesLayer={
  id:'street-trees',type:'custom',renderingMode:'3d',
  onAdd(_,gl){
   try{
    renderer=new T.WebGLRenderer({canvas:map.getCanvas(),context:gl,antialias:true,alpha:true});
    renderer.autoClear=false;
    document.addEventListener('citylight',evening);
    map.on('moveend',moved);map.on('idle',queue);map.on('sourcedata',refreshed);queue();
   }catch(err){fallback(err)}
  },
  onRemove:unload,
  render(gl,args){
   if(disabled||!enabled()||!origin||map.getZoom()<15)return;
   try{
    const {gold,night}=Daylight.current;
    const uniforms=buildings.mesh.material.uniforms;
    uniforms.night.value=night;
    uniforms.sunset.value=gold;
    forest.userData.sky.intensity=1.85-night*1.55;
    forest.userData.sun.intensity=2.02-night*1.75;
    fleet.body.material.color.setRGB(1+.22*night,1+.13*night,1);
    grove.lamps.visible=night>0;
    grove.lamps.material.uniforms.power.value=Math.min(1,night*1.25)*Math.min(1,map.getZoom()-15);
    grove.lamps.material.uniforms.viewport.value.set(root.clientWidth,root.clientHeight);
    buildings.mesh.visible=map.getZoom()>=15.5;
    grove.attic.visible=grove.panel.visible=map.getZoom()>=16;
    const m=args.defaultProjectionData.mainMatrix;
    matrix.makeScale(units,-units,units).setPosition(origin.x,origin.y,0);
    camera.projectionMatrix.fromArray(m).multiply(matrix);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    prepare(gl);renderer.render(forest,camera);
   }catch(err){fallback(err)}
  }
 };
 // Render against the projected GPS anchors in a second pass. This keeps
 // hand-sized tap targets even when a building obscures the street beneath.
 const busLayer={
  id:'street-buses',type:'custom',renderingMode:'2d',
  render(gl){
   if(disabled||!enabled()||map.getZoom()<14.3)return;
   const targets=root.querySelectorAll('.model');
   if(!targets.length)return;
   try{
    const w=root.clientWidth,h=root.clientHeight;
    const pitch=-map.getPitch()*PI/180,angle=map.getBearing();
    Object.assign(screen,{left:0,right:w,top:h,bottom:0,near:-300,far:300});
    screen.updateProjectionMatrix();
    reset(fleet);
    for(const el of targets){
     const data=el.cityBus;
     if(!data||fleet.body.count>=markerLimit)continue;
     const pos=map.project(data.point);
     const margin=32*data.scale;
     if(pos.x< -margin||pos.y< -margin||pos.x>w+margin||pos.y>h+margin)continue;
     pose.position.set(pos.x+(data.dx||0),h-pos.y-(data.dy||0),0);
     // With no reported heading the model stays broadside to the screen.
     const heading=!data.group&&Number.isFinite(data.bearing);
     pose.rotation.set(pitch,0,heading?PI/2-(data.bearing-angle)*PI/180:0,'XYZ');
     pose.scale.setScalar(data.scale);pose.updateMatrix();
     add(fleet.body,pose.matrix);add(fleet.shade,pose.matrix);
     color.set(data.color);add(fleet.trim,pose.matrix,color);
     if(heading)add(fleet.arrow,pose.matrix,color);
     if(!el.classList.contains('mesh'))el.classList.add('mesh');
    }
    flush(fleet);
    prepare(gl);renderer.clearDepth();renderer.render(traffic,screen);
   }catch(err){fallback(err)}
  }
 };
 map.addLayer(treesLayer,'road_one_way_arrow');
 if(!disabled)map.addLayer(busLayer);
 map.triggerRepaint();
}
