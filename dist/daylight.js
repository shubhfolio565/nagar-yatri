// One city clock for the basemap, miniature, controls and loading screen.
// The sun is calculated over Bengaluru, even on a device in another time zone.
const Daylight=(()=>{
 const rad=Math.PI/180;
 const clamp=n=>Math.max(0,Math.min(1,n));
 function elevation(ms){
  const t=new Date(ms),y=t.getUTCFullYear();
  const year=Date.UTC(y,0,1),days=(Date.UTC(y+1,0,1)-year)/86400000;
  // NOAA fractional-year approximation, longitude positive east.
  const g=2*Math.PI*((ms-year)/86400000-.5)/days;
  const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  const hour=((ms%86400000)/240000+eq/4+77.5886-180)*rad,lat=12.9744*rad;
  return Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour))/rad;
 }
 function sample(ms){
  const angle=elevation(ms);
  const night=clamp((4-angle)/12);
  const gold=clamp((17-angle)/14)*(1-night);
  return {night,gold,dark:night>.5};
 }
 let light=sample(Date.now());
 function refresh(){
  const next=sample(Date.now());
  const html=document.documentElement;
  html.toggleAttribute('data-night',next.dark);
  html.style.setProperty('--night',next.night.toFixed(3));
  html.style.setProperty('--gold',next.gold.toFixed(3));
  document.querySelector('meta[name=theme-color]').content=next.dark?'#152039':'#fffbf3';
  const changed=light.night!==next.night || light.gold!==next.gold;
  light=next;
  if(changed)document.dispatchEvent(new Event('citylight'));
 }
 if(typeof document!=='undefined'){
  refresh();
  setInterval(()=>{if(!document.hidden)refresh()},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  window.addEventListener('pageshow',refresh);
 }
 function stopPaint(){
  return light.dark?{'text-color':'#e7f6ff','text-halo-color':'#101a30'}:
   {'text-color':'#476674','text-halo-color':'#ffffff'};
 }
 return {sample,elevation,stopPaint,get current(){return light}};
})();
if(typeof module!=='undefined')module.exports=Daylight;
