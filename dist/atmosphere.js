// A translucent, procedural border for the model. Clouds carry no weather data.
(() => {
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 function clouds(){
  const c=document.createElement('canvas');c.width=640;c.height=185;
  const ctx=c.getContext('2d');
  const buffer=ctx.createImageData(c.width,c.height);
  let seed=5321;
  const noise=new Float32Array(256*256);
  for(let i=0;i<noise.length;i++)noise[i]=(seed=16807*seed%2147483647)/2147483647;
  const sample=(x,y)=>noise[(x&255)+((y&255)<<8)];
  const mix=(a,b,x)=>a+(b-a)*x*x*(3-2*x);
  function smooth(x,y){
   const u=Math.floor(x),v=Math.floor(y);
   return mix(mix(sample(u,v),sample(u+1,v),x-u),mix(sample(u,v+1),sample(u+1,v+1),x-u),y-v);
  }
  for(let y=0,o=0;y<c.height;y++)for(let x=0;x<c.width;x++,o+=4){
   let n=0;for(let s=1,a=.49;s<64;s*=2,a*=.55)n+=a*smooth(x*s/84+15,y*s/52+28);
   const edge=Math.max(0,1-y/184);
   const p=Math.max(0,Math.min(1,2.35*(n-.26)+edge*.75-.72));
   const v=Math.min(255,167+142*n);
   buffer.data[o]=v;buffer.data[o+1]=v+7;buffer.data[o+2]=v+16;
   buffer.data[o+3]=Math.round(235*p*edge);
  }
  ctx.putImageData(buffer,0,0);
  const layer=document.createElement('div');layer.className='weather-edge';
  layer.setAttribute('aria-hidden','true');
  layer.append(c,c.cloneNode(false));
  layer.lastChild.getContext('2d').drawImage(c,0,0);
  document.querySelector('article').append(layer);
  const toggle=document.getElementById('clouds');
  const update=()=>{layer.hidden=!toggle.checked};
  toggle.onchange=update;update();
 }
 if('requestIdleCallback' in window)requestIdleCallback(clouds,{timeout:2400});
 else setTimeout(clouds,500);
 // Use a single short, interruptible transition for dialogs and their results.
 if(window.gsap){
  for(const dialog of document.querySelectorAll('dialog')){
   const changed=new MutationObserver(()=>{
    if(dialog.open && !calm.matches)gsap.fromTo(dialog,{opacity:.45,y:9},{duration:.22,ease:'power2.out',y:0,opacity:1,overwrite:true,clearProps:'transform,opacity'});
   });
   changed.observe(dialog,{attributes:true,attributeFilter:['open']});
  }
 }
 const tools=document.getElementById('city-tools');
 const dock=matchMedia('(min-width: 851px) and (min-height: 700px)');
 function layout(){
  if(dock.matches)document.querySelector('.intro').append(tools);
  else document.getElementById('dimension').before(tools);
 }
 layout();dock.addEventListener('change',layout);
})();
