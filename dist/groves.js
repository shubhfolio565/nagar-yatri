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
function maskFeatures(map,box,onRoads){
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
 onRoads(roads,box);
 function roadWidth(f){
  const c=f.properties.class;
  return /motorway|primary|trunk/.test(c)?23:/secondary|tertiary/.test(c)?17:/path|foot|cycle/.test(c)?5:11;
 }
 for(const f of roads){
  const width=roadWidth(f);
  if(width>=17||f.properties.class==='minor')draw(f,'#0000ff',width+(width>=17?16:9));
 }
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
export function plant(map,limit,onRoads){
 const [x,y]=coordinate(map.getCenter().toArray());
 const bounds=map.getBounds(),a=coordinate(bounds.getSouthWest().toArray()),b=coordinate(bounds.getNorthEast().toArray());
 const span=Math.min(4500,Math.max(650,b[0]-a[0],b[1]-a[1])*1.12);
 const cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;
 const mask=maskFeatures(map,{x:cx,y:cy,span},onRoads);
 const half=span/2, gap=13, trees=[];
 const lowZoom=Math.min(1,2**((map.getZoom()-16)*1.7));
 for(let i=Math.floor((cx-half)/gap);i<(cx+half)/gap;i++){
  for(let j=Math.floor((cy-half)/gap);j<(cy+half)/gap;j++){
   const u=(i+noise(i,j,17)*.89)*gap,v=(j+noise(i,j,305)*.89)*gap;
   const kind=mask(u,v);
   if(!kind)continue;
   // Broad patches of open lawn break up the fine scatter in parks.
   const patch=Math.sin(i*.34+j*.58)+Math.cos(j*.3-i*.44)+Math.sin(i*.81-j*.36);
   const chance=kind===3?.92:kind===2?Math.max(.065,.31+patch*.21):.39;
   if(noise(i,j,532)>chance*lowZoom)continue;
   const point=location(u,v),pixel=map.project(point);
   const w=map.getContainer().clientWidth,h=map.getContainer().clientHeight;
   if(pixel.x<-.16*w || pixel.x>w*1.16 || pixel.y<-.2*h || pixel.y>h*1.22)continue;
   trees.push({point,size:(kind===1?.83:1.04)*(.7+noise(i,j,115)*.64),
    variety:noise(i,j,1400),angle:noise(i,j,820)*6.28,distance:(u-x)**2+(v-y)**2});
  }
 }
 if(trees.length>limit)trees.sort((a,b)=>a.distance-b.distance).length=limit;
 return trees;
}

// Decorative pools of light along mapped roads. Intersect the dominant
// axis with a fixed metre grid, so panning, tile cuts and reversing a
// linestring do not reset the spacing or move lamps to the other kerb.
export function lampSites(roads,box,limit){
 const seen=new Set(),sites=[];
 for(const feature of roads){
  const kind=feature.properties.class;
  if(!/^(primary|trunk|motorway|secondary|tertiary|minor)$/.test(kind))continue;
  const major=kind!=='minor',space=major?37:57,offset=major?6.1:3.1;
  const g=feature.geometry;
  if(!g.type.includes('LineString'))continue;
  for(const line of g.type==='LineString'?[g.coordinates]:g.coordinates){
   for(let i=1;i<line.length;i++){
    const a=coordinate(line[i-1]),b=coordinate(line[i]);
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    const axis=Math.abs(dx)>=Math.abs(dy)?0:1;
    const low=Math.min(a[axis],b[axis]),high=Math.max(a[axis],b[axis]);
    if(high===low)continue;
    for(let k=Math.ceil(low/space);k*space<high;k++){
     const f=(k*space-a[axis])/(b[axis]-a[axis]);
     const side=Math.sign(b[axis]-a[axis])*(k%2?1:-1);
     const x=a[0]+f*dx-side*dy/length*offset;
     const y=a[1]+f*dy+side*dx/length*offset;
     if(Math.abs(x-box.x)>box.span*.5||Math.abs(y-box.y)>box.span*.5)continue;
     const key=Math.round(x/13)+'/'+Math.round(y/13);
     if(seen.has(key))continue;
     seen.add(key);
     sites.push({point:location(x,y),major,distance:(x-box.x)**2+(y-box.y)**2});
    }
   }
  }
 }
 if(sites.length>limit)sites.sort((a,b)=>Number(b.major)-Number(a.major)||a.distance-b.distance).length=limit;
 return sites;
}
