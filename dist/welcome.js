(() => {
 const intro=document.getElementById('welcome');
 if(!intro)return;
 function dismiss(){
  if(intro.inert)return;
  clearTimeout(timer);
  document.removeEventListener('keydown',skip,true);
  document.removeEventListener('focusin',onFocus,true);
  intro.classList.add('leaving');
  intro.inert=true;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)intro.remove();
  else setTimeout(()=>intro.remove(),350);
 }
 function skip(event){if(event.key==='Escape')dismiss()}
 function onFocus(event){if(!intro.contains(event.target))dismiss()}
 const timer=setTimeout(dismiss,18000);
 document.addEventListener('keydown',skip,true);
 document.addEventListener('focusin',onFocus,true);
 intro.addEventListener('click',dismiss);
 intro.addEventListener('mapready',dismiss,{once:true});
})();
