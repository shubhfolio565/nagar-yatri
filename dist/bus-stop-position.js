// Highlight a stop only when the feed or a fresh, unambiguous nearby fix supports it.
function busStopPosition(vehicle, ids, stops, now) {
 const supplied=vehicle.reportedStop;
 if(supplied){
  const index=ids.indexOf(supplied);
  return index>=0 && index===ids.lastIndexOf(supplied) ? {index,reported:true} : null;
 }
 const age=now-vehicle.fixAt;
 if(vehicle.assignment!=='trip' || !vehicle.fixAt || age<0 || age>90)return null;
 const metersPerDegree=111195, horizontal=metersPerDegree*Math.cos(vehicle.latitude*Math.PI/180);
 const distances=ids.map(id=>{
  const [,x,y]=stops[id];
  return Math.hypot((x-vehicle.longitude)*horizontal,(y-vehicle.latitude)*metersPerDegree);
 });
 const nearest=Math.min(...distances);
 if(nearest>120)return null;
 const index=distances.indexOf(nearest);
 if(distances.some((d,i)=>i!==index && d<nearest+50))return null;
 return {index,reported:false};
}
if(typeof module!=='undefined')module.exports=busStopPosition;
