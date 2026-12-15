// Stop and shape coordinates are WGS84 [longitude, latitude].
const Trip = (() => {
 const rad=Math.PI/180;
 function meters([x,y],[lon,lat]){
  const a=Math.sin((lat-y)*rad/2)**2+Math.cos(y*rad)*Math.cos(lat*rad)*Math.sin((lon-x)*rad/2)**2;
  return 12742000*Math.asin(Math.min(1,Math.sqrt(a)));
 }
 // Minimise the total squared snap error in stop order, using all stops
 // to disambiguate crossings. A globally distant or impossible match fails closed.
 function clip(points,positions,a,b){
  if(!points || points.length<2 || a<0 || b<=a || b>=positions.length)return null;
  let prev=[{cost:0,t:-1}];
  for(const [x,y] of positions){
   const scale=Math.cos(rad*y),next=[];
   let k=0,best=null;
   for(let i=0;i+1<points.length;i++){
    const [u,v]=points[i],dx=points[i+1][0]-u,dy=points[i+1][1]-v;
    const len=dx*dx*scale*scale+dy*dy;
    if(!len)continue;
    const f=Math.max(0,Math.min(1,((x-u)*dx*scale*scale+(y-v)*dy)/len));
    const t=i+f,p=[u+dx*f,v+dy*f],error=meters(p,[x,y]);
    if(error>200)continue;
    while(k<prev.length && prev[k].t<=t){
     if(!best || best.cost>prev[k].cost)best=prev[k];
     k++;
    }
    if(best)next.push({cost:best.cost+error**2,t,p,prev:best});
   }
   if(!next.length)return null;
   prev=next;
  }
  const chain=[];
  let end=prev.reduce((m,n)=>m.cost<=n.cost?m:n);
  while(end.prev){chain.unshift(end);end=end.prev}
  const start=chain[a],exit=chain[b];
  if(start.t>=exit.t)return null;
  const line=[start.p,...points.slice(Math.floor(start.t)+1,Math.ceil(exit.t)),exit.p];
  const length=line.slice(1).reduce((sum,p,i)=>sum+meters(line[i],p),0);
  return length>0?{points:line,meters:length}:null;
 }
 function totals(legs){
  const timed=legs.length && legs.every((l,i)=>Number.isFinite(l.at)&&l.end>l.at&&(!i||l.at>=legs[i-1].end+300));
  return {
   seconds:timed?legs.at(-1).end-legs[0].at:null,
   fare:legs.length&&legs.every(l=>Number.isFinite(l.price))?legs.reduce((s,l)=>s+l.price,0):null,
   km:legs.length&&legs.every(l=>l.path?.meters>0)?legs.reduce((s,l)=>s+l.path.meters,0)/1000:null
  };
 }
 return {meters,clip,totals};
})();
if(typeof module!=='undefined')module.exports=Trip;
