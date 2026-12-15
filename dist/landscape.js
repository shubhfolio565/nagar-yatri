// Colours and seamless paint textures for the miniature. The flat map keeps
// Liberty's original paint. All patterns are ground-anchored, underneath roads.
const Landscape=(()=>{
 const palette={
  background:'#e5c8a8',landuse_residential:'#dbc6a6',park:'#b6bb83',park_outline:'#9ba371',
  landcover_grass:'#b8be88',landcover_wood:'#95a575',landuse_pitch:'#a5b582',
  landuse_cemetery:'#a8b687',landuse_track:'#d6b78e',landuse_hospital:'#e9bfa9',
  landuse_school:'#e4d3b2',water:'#84b9b0',waterway_other:'#88b5ab',waterway_river:'#84b9b0',
  waterway_tunnel:'#9cc1b9',landcover_sand:'#e7d0a8',building:'#c8b190',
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
 function add(map){
  const layers=map.getStyle().layers;
  map.addImage('paper-wash',grain(),{pixelRatio:1});
  map.addLayer({id:'paint-paper',type:'background',minzoom:11,
   paint:{'background-pattern':'paper-wash','background-opacity':['interpolate',['linear'],['zoom'],11,0,15,.57,18,.66]}},'block-shadow');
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
