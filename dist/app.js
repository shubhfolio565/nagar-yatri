const $=id=>document.getElementById(id);
const json=async url=>{const res=await fetch(url);if(!res.ok)throw Error(res.status);return res.json()};
let map,ready=false,routes=[],stops={},current=-1,line=[],bus,popup,version=0;
const buckets=new Map();
function say(text){$('notice').textContent=text}
function button(parent,text,action){const b=document.createElement('button');b.textContent=text;b.onclick=action;parent.append(b)}
function showStop(id){const [name,x,y]=stops[id];if(!map)return;popup?.remove();popup=new maplibregl.Popup().setLngLat([x,y]).setText(name).addTo(map);map.easeTo({center:[x,y],zoom:15})}
function draw(){
 if(!ready||current<0)return;
 const ids=routes[current][2];
 map.getSource('path').setData({type:'FeatureCollection',features:line.length>1?[{type:'Feature',geometry:{type:'LineString',coordinates:line},properties:{}}]:[]});
 map.getSource('stations').setData({type:'FeatureCollection',features:ids.map(id=>({type:'Feature',geometry:{type:'Point',coordinates:stops[id].slice(1)},properties:{id}}))});
 if(line.length){const bounds=new maplibregl.LngLatBounds();line.forEach(p=>bounds.extend(p));map.fitBounds(bounds,{padding:48,maxZoom:15,duration:350})}
 demo();
}
function demo(){
 bus?.remove();bus=null;if(!ready||!$('demo').checked||line.length<2)return;
 const i=Math.floor((line.length-1)/2),p=line[i],q=line[i+1],dx=(q[0]-p[0])*Math.cos(p[1]*Math.PI/180),dy=q[1]-p[1];
 const el=document.createElement('button');el.className='marker';el.setAttribute('aria-label','Demo bus details');
 const arrow=document.createElement('i');arrow.textContent=dx||dy?'▲':'●';arrow.style.transform='rotate('+Math.atan2(dx,dy)*180/Math.PI+'deg)';
 const label=document.createElement('b');label.textContent=routes[current][0]+' · Demo';el.append(arrow,label);
 bus=new maplibregl.Marker({element:el}).setLngLat(p).setPopup(new maplibregl.Popup().setText('Demo position · toward '+routes[current][1])).addTo(map)
}
async function selectRoute(index){
 const request=++version;current=index;const [name,head,ids,,shape]=routes[index];
 popup?.remove();bus?.remove();$('summary').replaceChildren();const h=document.createElement('h2');h.textContent='Route '+name;$('summary').append(h);
 const dir=$('direction');dir.replaceChildren();routes.forEach((r,i)=>{if(r[0]===name){const option=new Option(r[1]+' · '+r[2].length+' stops',i);dir.add(option)}});dir.value=index;
 $('stops').replaceChildren();ids.forEach(id=>button($('stops'),stops[id][0],()=>showStop(id)));
 const bucket=Array.from(new TextEncoder().encode(shape)).reduce((a,b)=>a+b,0)%128;
 let points;try{if(!buckets.has(bucket))buckets.set(bucket,await json('data/shapes-'+bucket+'.json'));points=buckets.get(bucket)[shape]}catch{}
 if(request!==version)return;line=points?.length?points:ids.map(id=>stops[id].slice(1));draw()
}
function search(){
 const term=$('search').value.trim().toLowerCase(),box=$('results');box.replaceChildren();if(!term)return;
 const found=routes.map((r,i)=>[r,i]).filter(([r])=>r[0].toLowerCase().includes(term)).sort(([a],[b])=>(b[0].toLowerCase()===term)-(a[0].toLowerCase()===term));
 function choose(i){box.replaceChildren();$('search').value='';selectRoute(i)}
 found.slice(0,8).forEach(([r,i])=>button(box,r[0]+' · '+r[1],()=>choose(i)));
 const matches=Object.keys(stops).filter(id=>stops[id][0].toLowerCase().includes(term)).slice(0,8);
 matches.forEach(id=>button(box,'Stop · '+stops[id][0],()=>{box.replaceChildren();showStop(id);routes.forEach((r,i)=>{if(r[2].includes(id))button(box,r[0]+' · '+r[1],()=>choose(i))})}));
 if(!found.length&&!matches.length)box.textContent='No matching routes or stops.'
}
$('search').oninput=search;$('direction').onchange=e=>selectRoute(Number(e.target.value));$('demo').onchange=demo;
try{
 map=new maplibregl.Map({container:'map',style:'liberty.json',center:[77.5946,12.9716],zoom:11,pitch:0,maxPitch:0,dragRotate:false,pitchWithRotate:false,touchPitch:false});map.touchZoomRotate.disableRotation();map.addControl(new maplibregl.NavigationControl({showCompass:false}));
 map.on('error',()=>say('Some map tiles could not load. Route and stop search is available.'));
 map.on('load',()=>{for(const id of ['path','stations'])map.addSource(id,{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 map.addLayer({id:'route-line',type:'line',source:'path',paint:{'line-color':'#116c59','line-width':4}});
 map.addLayer({id:'stop-points',type:'circle',source:'stations',paint:{'circle-color':'white','circle-stroke-color':'#126951','circle-stroke-width':2,'circle-radius':4}});
 map.on('click','stop-points',e=>showStop(e.features[0].properties.id));ready=true;draw()})
}catch{say('Map unavailable. Browse routes and stops below.')}
Promise.all([json('data/routes.json'),json('data/stops.json')]).then(([r,s])=>{routes=r;stops=s;selectRoute(Math.max(0,routes.findIndex(v=>v[0]==='500-D')));search()}).catch(()=>{$('summary').textContent='Route data could not load. Please refresh.'})
