// Illustrative planting from the same vector tiles as the street map. The grid
// is fixed to Bengaluru in metres so that a pan cannot randomise the landscape.
const lng0=77.59, lat0=12.97, east=108480, north=111320;
const coordinate=([x,y])=>[(x-lng0)*east,(y-lat0)*north];
const location=(x,y)=>[x/east+lng0,y/north+lat0];
function noise(i,j,seed){
 let k=Math.imul(i,374761393)+Math.imul(j,668265263)+seed;
 k=Math.imul(k^(k>>>13),1274126177);
 return ((k^(k>>>16))>>>0)/4294967296;
}
function maskFeatures(map,box){
 const side=896;
 const c=document.createElement('canvas');
 c.width=c.height=side;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 const {x,y,span}=box,k=side/span;
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.setTransform(k,0,0,k,side/2-x*k,side/2-y*k);
 const features=(sourceLayer,filter)=>map.querySourceFeatures('openmaptiles',{sourceLayer,filter});
 function draw(f,color,stroke=0){
  const g=f.geometry;
  if(!g || g.type.includes('Point'))return;
  const multi=g.type==='MultiPolygon'?g.coordinates:g.type==='LineString'?[[g.coordinates]]:[g.coordinates];
  for(const shape of multi){
   ctx.beginPath();
   for(const ring of shape){
    if(!ring.length)continue;
    ctx.moveTo(...coordinate(ring[0]));
    for(let i=1;i<ring.length;i++)ctx.lineTo(...coordinate(ring[i]));
   }
   if(!g.type.includes('Line')){ctx.fillStyle=color;ctx.fill('evenodd')}
   if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=color;ctx.stroke()}
  }
 }
 // Different densities for open lawns, wooded areas and street verges.
 const roads=features('transportation',['!=',['get','brunnel'],'tunnel']);
 function roadWidth(f){
  const c=f.properties.class;
  return /motorway|primary|trunk/.test(c)?23:/secondary|tertiary/.test(c)?17:/path|foot|cycle/.test(c)?5:11;
 }
 for(const f of roads)if(roadWidth(f)>=17)draw(f,'#0000ff',roadWidth(f)+13);
 for(const f of features('park'))draw(f,'#00ff00');
 for(const f of features('landcover',['in',['get','class'],['literal',['wood','grass']]])){
  draw(f,f.properties.class==='wood'?'#ff0000':'#00ff00');
 }
 for(const f of roads)draw(f,'#000',roadWidth(f));
 for(const f of features('water'))draw(f,'#000',6);
 for(const f of features('building'))draw(f,'#000',7);
 for(const f of features('landuse',['in',['get','class'],['literal',['pitch','track','stadium','playground','railway']]]))draw(f,'#000',5);
 const data=ctx.getImageData(0,0,side,side).data;
 return (a,b)=>{
  const p=Math.floor((a-x)*k+side/2),q=Math.floor((b-y)*k+side/2);
  if(p<0||q<0||p>=side||q>=side)return 0;
  const t=4*(p+q*side);
  return data[t]>220?3:data[t+1]>220?2:data[t+2]>205?1:0;
 };
}
export function plant(map,limit){
 const [x,y]=coordinate(map.getCenter().toArray());
 const bounds=map.getBounds(),a=coordinate(bounds.getSouthWest().toArray()),b=coordinate(bounds.getNorthEast().toArray());
 const span=Math.min(4500,Math.max(650,b[0]-a[0],b[1]-a[1])*1.12);
 const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;
 const mask=maskFeatures(map,{x:cx,y:cy,span});
 const half=span/2, gap=13, trees=[];
 const lowZoom=Math.min(1,2**((map.getZoom()-16)*1.7));
 for(let i=Math.floor((cx-half)/gap);i<(cx+half)/gap;i++){
  for(let j=Math.floor((cy-half)/gap);j<(cy+half)/gap;j++){
   const u=(i+noise(i,j,17)*.89)*gap,v=(j+noise(i,j,305)*.89)*gap;
   const kind=mask(u,v);
   if(!kind)continue;
   const chance=kind===3?.91:kind===2?.28:.36;
   if(noise(i,j,532)>chance*lowZoom)continue;
   const point=location(u,v),pixel=map.project(point);
   const w=map.getContainer().clientWidth,h=map.getContainer().clientHeight;
   if(pixel.x<-.16*w || pixel.x>w*1.16 || pixel.y<-.2*h || pixel.y>h*1.22)continue;
   trees.push({point,size:(kind===1?.76:1)*(.7+noise(i,j,115)*.64),
    variety:noise(i,j,1400),angle:noise(i,j,820)*6.28,distance:(u-x)**2+(v-y)**2});
  }
 }
 if(trees.length>limit)trees.sort((a,b)=>a.distance-b.distance).length=limit;
 return trees;
}

// Place small architectural details only on broad, level, interior roof areas.
// Ignore tile fragments and courtyards too small for the model.
export function terraces(map,limit){
 const seen=new Set(),result=[];
 const {clientWidth:w,clientHeight:h}=map.getContainer();
 for(const feature of map.querySourceFeatures('openmaptiles',{sourceLayer:'building'})){
  const g=feature.geometry;
  if(g.type!=='Polygon'||g.coordinates.length>1)continue;
  const ring=g.coordinates[0].map(coordinate);
  if(ring.length<4)continue;
  let x=0,y=0,max=0,orientation=0;
  for(let i=1;i<ring.length;i++){
   const dx=ring[i][0]-ring[i-1][0],dy=ring[i][1]-ring[i-1][1];
   const d=dx*dx+dy*dy;
   if(d>max){max=d;orientation=Math.atan2(dy,dx)}
   x+=ring[i][0];y+=ring[i][1];
  }
  if(max<190)continue;
  x/=ring.length-1;y/=ring.length-1;
  const point=location(x,y),pos=map.project(point);
  if(pos.x< -40||pos.y< -40||pos.x>w+40||pos.y>h+140)continue;
  let inside=false,clearance=Infinity;
  for(let i=1;i<ring.length;i++){
   const [a,b]=ring[i-1],[c,d]=ring[i],dx=c-a,dy=d-b;
   if((b>y)!==(d>y) && x<a+dx*(y-b)/dy)inside=!inside;
   const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
   clearance=Math.min(clearance,Math.hypot(x-a-t*dx,y-b-t*dy));
  }
  const key=Math.round(x)+'/'+Math.round(y);
  if(!inside||clearance<5||seen.has(key))continue;
  seen.add(key);
  const height=Math.min(140,Number(feature.properties.render_height)||7);
  result.push({point,orientation,height,solar:clearance>7&&noise(Math.round(x),Math.round(y),545)>.63});
  if(result.length>=limit)break;
 }
 return result;
}
