// GPS remains the source of record. A marker may follow a nearby road
// only when its bearing and the local street geometry support one position.
function roadPosition(vehicle, roads) {
 const {longitude:x,latitude:y,bearing}=vehicle;
 if(!Number.isFinite(bearing))return null;
 const rad=Math.PI/180, north=111195, east=north*Math.cos(y*rad);
 const hx=Math.sin(bearing*rad),hy=Math.cos(bearing*rad);
 const candidates=[];
 for(const {kind,line} of roads){
  if(!['motorway','trunk','primary','secondary','tertiary','minor','service','residential','unclassified'].includes(kind))continue;
  for(let i=1;i<line.length;i++){
   const [a,b]=line[i-1],[c,d]=line[i];
   const u=(a-x)*east,v=(b-y)*north,dx=(c-a)*east,dy=(d-b)*north;
   const length=Math.hypot(dx,dy);
   if(length<1 || Math.abs(dx*hx+dy*hy)<length*Math.cos(30*rad))continue;
   const t=-(u*dx+v*dy)/(length*length);
   if(t<0 || t>1)continue;
   const px=u+t*dx,py=v+t*dy,distance=Math.hypot(px,py);
   if(distance<=15)candidates.push({px,py,distance});
  }
 }
 candidates.sort((a,b)=>a.distance-b.distance);
 const best=candidates[0];
 if(!best || best.distance>10)return null;
 // Adjacent segments and overlapping tiles often give the same answer.
 // Two distinct, nearly equidistant carriageways are ambiguous.
 if(candidates.some(p=>p.distance-best.distance<5 && Math.hypot(p.px-best.px,p.py-best.py)>3))return null;
 return [x+best.px/east,y+best.py/north];
}
if(typeof module!=='undefined')module.exports=roadPosition;
