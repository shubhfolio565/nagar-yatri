// Colours and seamless paint textures for the miniature. The flat map keeps
// Liberty's original paint. All patterns are ground-anchored, underneath roads.
const Landscape=(()=>{
 const palette={
  background:'#f2cd9d',landuse_residential:'#eac697',park:'#a4c76a',park_outline:'#749948',
  landcover_grass:'#b2d57b',landcover_wood:'#70aa63',landuse_pitch:'#7dbc71',
  landuse_cemetery:'#a1c682',landuse_track:'#e59866',landuse_hospital:'#f4b9a2',
  landuse_school:'#f8d48b',water:'#51b6c1',waterway_other:'#5ebcc9',waterway_river:'#51b6c1',
  waterway_tunnel:'#73bfca',landcover_sand:'#ffdc9a',building:'#dbac7d',
  aeroway_fill:'#bbb3a7',aeroway_runway:'#969598',aeroway_taxiway:'#aba09a'
 };
 const size=512;
 function brush(seed){
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const c=document.createElement('canvas');c.width=c.height=size;
  const ctx=c.getContext('2d');
  // Draw across all relevant edges so marks can straddle a tile boundary.
  function dab(x,y,r,h,angle,colour){
   ctx.fillStyle=colour;
   const span=Math.max(r,h);
   for(let a=x+span>=size?-size:0;a<=(x<span?size:0);a+=size){
    for(let b=y+span>=size?-size:0;b<=(y<span?size:0);b+=size){
     ctx.beginPath();ctx.ellipse(x+a,y+b,r,h,angle,0,2*Math.PI);ctx.fill();
    }
   }
  }
  return {rand,dab,ctx};
 }
 function grain(){
  const {rand,dab,ctx}=brush(2381);
  // Low-frequency washes, then dry strokes and tooth of the paper.
  for(let i=0;i<185;i++){
   const x=rand()*size,y=rand()*size,r=12+rand()*47,theta=.45*(rand()-.5);
   const tint=rand()<.5?'#9864470b':'#fff5d911';
   for(let k=0;k<6;k++)dab(x,y,r*(1-k*.11),r*(.57-k*.05),theta,tint);
  }
  for(let i=0;i<3400;i++)dab(rand()*size,rand()*size,.3+rand()*1.8,.3+rand()*.65,rand()-.6,rand()<.4?'#865b3e5a':'#fff2d86a');
  const pixels=ctx.getImageData(0,0,size,size),data=pixels.data;
  for(let i=0;i<data.length;i+=4){
   const n=rand()-.5;
   if(data[i+3]===0){
    data[i]=n>0?255:91;data[i+1]=n>0?249:64;data[i+2]=n>0?221:55;
   }
   data[i+3]+=Math.abs(n)*36;
  }
  return pixels;
 }
 function leaves(){
  const {rand,dab,ctx}=brush(914);
  for(let j=0;j<105;j++){
   const a=rand()*size,b=rand()*size,hue=rand();
   for(let tree=0;tree<6;tree++){
    const x=a+(rand()-.5)*57,y=b+(rand()-.5)*40,r=2+rand()*6;
    dab(x+2,y+3,r*1.2,r,.24,'#404e43a8');
    dab(x,y,r,r,.1,hue<.45?'#627b4f':'#7b905d');
    for(let k=0;k<5;k++){
     const q=k*1.25;
     dab(x+r*.62*Math.cos(q),y+r*.63*Math.sin(q),r*.61,r*.54,.2,
      k<3?'#75874e':hue>.965?'#df754b':'#a6b363');
    }
   }
  }
  return ctx.getImageData(0,0,size,size);
 }
 function patchwork(map){
  let seed=1968;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const size=1024;
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d',{willReadFrequently:true});
  const wash=['#dec4a2','#ebc6a3','#dfb792','#d4b698','#e3cba5','#f2cd9d','#c5ad91','#c8b48e','#bbac8a','#e7d3ae','#e6bc9a','#d8c19d'];
  const n=7;
  const grid=Array.from({length:n*n},()=>[.62*rand(),.5*rand()]);
  function node(i,j){
   const [u,v]=grid[(i+n)%n+((j+n)%n)*n];
   return [(i+u)*size/n,(j+v)*size/n];
  }
  function pencil(points,color){
   g.beginPath();g.moveTo(...points[0]);
   for(const p of points.slice(1))g.lineTo(...p);
   g.closePath();g.fillStyle=color;g.fill();g.lineWidth=1.5;g.strokeStyle='#7055384d';g.stroke();
  }
  g.fillStyle='#dec4a2';g.fillRect(0,0,size,size);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const [a,b,d,e]=[node(i,j),node(i+1,j),node(i+1,j+1),node(i,j+1)];
   const split=rand(),tone=()=>wash[Math.floor(wash.length*rand())];
   const color=tone(),alt=tone(),f=.32+.38*rand();
   const between=(p,q)=>[p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])];
   for(const dx of [-size,0])for(const dy of [-size,0]){
    g.setTransform(1,0,0,1,dx,dy);
    if(split<.33){
     const p=between(a,b),q=between(e,d);
     pencil([a,p,q,e],color);pencil([p,b,d,q],alt);
    }else pencil([a,b,d,e],color);
   }
  }
  g.resetTransform();
  for(let i=0;i<280;i++){
   const r=15+rand()*90,x=r+(size-2*r)*rand(),y=r+(size-2*r)*rand();
   const wash=g.createRadialGradient(x,y,0,x,y,r);
   wash.addColorStop(0,i%3?'#fff5ce28':'#89764a32');wash.addColorStop(1,'#e2c59000');
   g.fillStyle=wash;g.fillRect(x-r,y-r,r*2,r*2);
  }
  function flecks(k,color){
   for(let i=0;i<k;i++){
    const x=rand()*size,y=rand()*size;
    g.fillStyle=color;
    const s=.6+rand()*1.25;
    g.beginPath();
    for(const dx of [-1,0,1]){
     g.moveTo(x,y);g.lineTo(x+(dx*1.55-.45)*s,y-(1.6+rand())*s);g.lineTo(x+(dx+.55)*s,y-1.1*s);
    }
    g.fill();
    g.fillStyle='#fff4bd5a';g.fillRect(x-2,y+1,3,1);
   }
  }
  flecks(1640,'#665b3854');
  map.addImage('ochre',g.getImageData(0,0,size,size));
  map.addLayer({id:'paint-earth',type:'background',minzoom:11,paint:{
    'background-pattern':'ochre','background-opacity':['interpolate',['linear'],['zoom'],11,0,14,.34,16,.6,18,.73]}},'park');
 }
 function add(map){
  patchwork(map);
  const layers=map.getStyle().layers;
  map.addImage('paper-wash',grain(),{pixelRatio:1});
  map.addLayer({id:'paint-paper',type:'background',minzoom:11,
   paint:{'background-pattern':'paper-wash','background-opacity':['interpolate',['linear'],['zoom'],11,0,15,.44,18,.49]}},'block-shadow');
  map.addImage('copse',leaves(),{pixelRatio:1});
  for(const id of ['park','landcover_wood','landcover_grass']){
   const area=layers.find(l=>l.id===id);
   if(!area)continue;
   const density=id==='landcover_wood'?.72:id==='park'?.46:.15;
   map.addLayer({...area,id:'paint-'+id,minzoom:12,maxzoom:16.5,
    paint:{'fill-pattern':'copse','fill-opacity':['interpolate',['linear'],['zoom'],12,0,14,density,15,density*.7,16.5,0]}},'block-shadow');
  }
 }
 return {palette,add};
})();
