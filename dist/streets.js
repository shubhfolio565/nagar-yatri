// Original miniature models, batched by material. Share MapLibre's WebGL
// context. HTML markers remain the accessible selection and fallback layer.
import * as T from './vendor/three.module.min.js';
import {plant,lampSites} from './groves.js?v=20261228-scenes';
import {architecture} from './architecture.js?v=20261228-follow';

const PI=Math.PI, markerLimit=360;
function litScene(){
 const group=new T.Scene();
 const sun=new T.DirectionalLight(0xfffbef,1.95);
 sun.position.set(-4,4,8);
 const sky=new T.HemisphereLight(0xf2f9ff,0xdbe9ee,1.88);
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
 const ink='#122c45',glass='#244862',white='#f9fcff';
 // +X is the front. A continuous glass band and a single roof chevron
 // keep heading legible even on a phone, without tiny window details.
 function shell(part,length,width,bottom,depth,radius,color){
  const x=length/2,y=width/2,r=radius;
  const outline=new T.Shape();
  outline.moveTo(-x+r,-y);
  outline.lineTo(x-r,-y);outline.quadraticCurveTo(x,-y,x,-y+r);
  outline.lineTo(x,y-r);outline.quadraticCurveTo(x,y,x-r,y);
  outline.lineTo(-x+r,y);outline.quadraticCurveTo(-x,y,-x,y-r);
  outline.lineTo(-x,-y+r);outline.quadraticCurveTo(-x,-y,-x+r,-y);
  part.solid(new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:3}),[0,0,bottom],[1,1,1],color);
 }
 shell(paint,40,12.4,2,5,2.3,'white');
 shell(p,40,12.4,7,5.3,2.3,glass);
 shell(p,39.9,12.35,12.3,1.2,2.3,white);
 for(const side of [-1,1]){
  p.box([0,side*6.21,6.7],[35,.16,.65],white);
  p.box([14,side*6.21,9.6],[.9,.15,5.3],ink);
  for(const x of [-12.75,12.75]){
   p.wheel([x,side*6.03,2.5],[2.5,.85,2.5],ink);
   p.wheel([x,side*6.5,2.5],[1.06,.18,1.06],'#cbdfec');
  }
  p.box([20,side*3.55,5.15],[.24,2.4,1.1],'#d9ffff');
  p.box([-20,side*3.9,4.9],[.24,1.4,2.4],'#ff5449');
  heading.box([8,side*2,13.65],[7.2,2.35,.35],'white',[0,0,-side*.68]);
 }
 shadow.wheel([.7,-.8,.08],[21.5,.1,7.5],ink,[PI/2,0,0]);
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
 // The same two overlapping crowns in motion and at rest. Changing
 // silhouettes on gesture start makes a whole park appear to flicker.
 leaves.crown([.8,0,7.3],[5.1,4.9,4.6],'#c3ceb6',[.1,.15,.3]);
 leaves.crown([-1.65,.3,9.5],[4,3.95,3.7],'#fffac8',[.25,.14,.6]);
 for(let i=0;i<7;i++){
  const a=i*PI*2/7;
  palm.crown([Math.cos(a)*2.4,Math.sin(a)*2.4,7.75],[3.03,.88,.53],i%2?'#8da353':'#608445',[0,.35,a]);
 }
 for(const [x,y,z,r,c] of [[2,-.6,11,2,'#e5683c'],[-1,2,12,1.8,'#fc9053'],
    [-3,0,9,2.33,'#df562f']]){
  flower.crown([x,y,z],[r,r*.85,r*.77],c);
 }
 // Tree shadows share a world-space sun direction even when the
 // individual trees are rotated. Keep shadow vertices close to grade.
 shade.solid(new T.CircleGeometry(1,10),[2.5,-2.5,.07],[6.6,5.9,1],'#343a20');
 return {leaves:leaves.batch(scene,limit),trunk:trunk.batch(scene,limit),
  shade:shade.batch(scene,limit,.13),flowers:flower.batch(scene,limit),palm:palm.batch(scene,limit)};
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
// Upload only the active prefix. The rest of each fleet buffer reserves
// space for citywide views and is usually empty while following one bus.
function upload(attribute,count){
 if(!attribute || !count)return;
 attribute.clearUpdateRanges();
 attribute.addUpdateRange(0,count*attribute.itemSize);
 attribute.needsUpdate=true;
}
function flush(parts){
 for(const mesh of Object.values(parts)){
  upload(mesh.instanceMatrix,mesh.count);
  upload(mesh.instanceColor,mesh.count);
 }
}
function add(mesh,matrix,color){
 if(color)mesh.setColorAt(mesh.count,color);
 mesh.setMatrixAt(mesh.count++,matrix);
}
// Three.js culls an instanced mesh as a whole. During a zoom the old
// neighbourhood stays loaded, so submit just the instances whose full
// geometry could be in view. Preserve order and the original transforms.
function visibleInstances(mesh){
 const count=mesh.count,matrices=mesh.instanceMatrix.array.slice(0,count*16);
 const colors=mesh.instanceColor?.array.slice(0,count*3);
 if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
 const matrix=new T.Matrix4();
 const spheres=Array.from({length:count},(_,i)=>
  mesh.geometry.boundingSphere.clone().applyMatrix4(matrix.fromArray(matrices,i*16)));
 const slots=Uint16Array.from(spheres,(_,i)=>i);
 const tint=new T.Color();
 return frustum=>{
  let changed=false,n=0;
  for(let i=0;i<count;i++){
   if(!frustum.intersectsSphere(spheres[i]))continue;
   if(slots[n]!==i){
    slots[n]=i;
    mesh.setMatrixAt(n,matrix.fromArray(matrices,i*16));
    if(colors)mesh.setColorAt(n,tint.fromArray(colors,i*3));
    changed=true;
   }
   n++;
  }
  mesh.count=n;
  if(changed){
   mesh.instanceMatrix.needsUpdate=true;
   if(colors)mesh.instanceColor.needsUpdate=true;
  }
 };
}
const greens=['#68b849','#27965e','#92ce56','#45b878','#138263','#57b054'];
export function mount(map){
 if(!map.getCanvas()?.isConnected)return;
 const forest=litScene(),traffic=litScene(),root=map.getContainer();
 const buildings=architecture(forest);
 const camera=new T.Camera(),screen=new T.OrthographicCamera();
 const maxTrees=matchMedia('(max-width:700px)').matches?380:960;
 const maxLamps=Math.floor(maxTrees*.5);
 const grove={...greenery(forest,maxTrees),...roofs(forest,360),lamps:lighting(forest,maxLamps)},fleet=busParts(traffic);
 const pose=new T.Object3D(),color=new T.Color(),matrix=new T.Matrix4();
 const merc=maplibregl.MercatorCoordinate;
 const frustum=new T.Frustum();
 let cull=[];
 let renderer,origin,units,disabled=false,dirty=true,timeout,view;
 function evening(){
  if(Daylight.current.night>0 && grove.lamps.count===0){dirty=true;cancel();queue()}
 }
 function* populate(){
  if(disabled||map.getZoom()<15||!map.isSourceLoaded('openmaptiles')||map.isMoving())return;
  // Share the decoded footprints between the planting mask and facades.
  const footprints=map.querySourceFeatures('openmaptiles',{sourceLayer:'building'});
  yield;
  let lamps=[];
  const trees=yield* plant(map,maxTrees,footprints,function* (roads,box){
   if(Daylight.current.night>0)lamps=yield* lampSites(roads,box,maxLamps);
  });
  const center=merc.fromLngLat(map.getCenter()),meters=center.meterInMercatorCoordinateUnits();
  const fixtures=yield* buildings.rebuild(map,center,meters,maxTrees,footprints);
  // Commit the new origin, buildings and plants together. No yields below.
  dirty=false;
  origin=center;units=meters;
  view={zoom:map.getZoom(),bearing:map.getBearing(),pitch:map.getPitch(),
   width:root.clientWidth,height:root.clientHeight};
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
  for(const {x,y,orientation,height,solar,scale} of fixtures){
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
  // Lamp halos extend beyond their mesh in the vertex shader.
  cull=Object.values(grove).filter(m=>m!==grove.lamps && m.count).map(visibleInstances);
  map.triggerRepaint();
 }
 // Keep the last complete scene on screen while preparing the next one.
 // Return control to input and rendering between small batches. A change
 // of view or source cancels the unfinished work, including pending swaps.
 let job;
 function cancel(){
  clearTimeout(timeout);
  job=null;
 }
 function step(){
  if(!job || disabled || map.isMoving()){cancel();return}
  try{
   const deadline=performance.now()+6;
   do{
    if(job.next().done){job=null;return}
   }while(performance.now()<deadline);
   timeout=setTimeout(step,0);
  }catch(err){job=null;dirty=false;console.warn('Street details unavailable',err)}
 }
 function queue(){
  if(!dirty||disabled||job||map.isMoving()||map.getZoom()<15)return;
  job=populate();
  timeout=setTimeout(step,90);
 }
 function moved(){
  // The extra margin in plant() and rebuild() covers small follow pans.
  // Measure from the last build so successive updates cannot drift outside it.
  if(!dirty && view && view.zoom===map.getZoom() && view.bearing===map.getBearing() &&
     view.pitch===map.getPitch() && view.width===root.clientWidth && view.height===root.clientHeight){
   const {x,y}=map.project(origin.toLngLat());
   if(Math.hypot(x-view.width/2,y-view.height/2)<Math.min(48,view.width*.1,view.height*.1))return;
  }
  dirty=true;
  cancel();
  // Wait for the new viewport, including any tiles served directly from
  // MapLibre's cache. A moveend can still expose the previous source set.
  map.off('render',queue);
  if(!map.isMoving())map.once('render',queue);
 }
 // A jump can finish before MapLibre has even started loading the new
 // viewport. Refresh after content arrives as well as on camera changes.
 function refreshed(event){
  if(event.sourceId!=='openmaptiles'||(!event.tile&&event.sourceDataType!=='content'))return;
  dirty=true;
  cancel();queue();
 }
 function unload(){
  document.removeEventListener('citylight',evening);
  cancel();map.off('movestart',cancel);map.off('moveend',moved);map.off('idle',queue);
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
    map.on('movestart',cancel);map.on('moveend',moved);map.on('idle',queue);map.on('sourcedata',refreshed);queue();
   }catch(err){fallback(err)}
  },
  onRemove:unload,
  render(gl,args){
   if(disabled||!origin||map.getZoom()<15)return;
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
    frustum.setFromProjectionMatrix(camera.projectionMatrix);
    buildings.update(frustum);
    for(const update of cull)update(frustum);
    prepare(gl);renderer.render(forest,camera);
   }catch(err){fallback(err)}
  }
 };
 // Render against the projected GPS anchors in a second pass. This keeps
 // hand-sized tap targets even when a building obscures the street beneath.
 const busLayer={
  id:'street-buses',type:'custom',renderingMode:'2d',
  render(gl){
   // Existing meshes stay visible until moveend replaces them with dots.
   if(disabled)return;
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
    if(!fleet.body.count)return;
    flush(fleet);
    prepare(gl);renderer.clearDepth();renderer.render(traffic,screen);
   }catch(err){fallback(err)}
  }
 };
 map.addLayer(treesLayer,'road_one_way_arrow');
 if(!disabled)map.addLayer(busLayer);
 map.triggerRepaint();
}
