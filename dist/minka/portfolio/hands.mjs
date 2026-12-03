const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ease=t=>{const p=clamp(t,0,1);return p*p*(3-2*p);};

function tapEnvelope(elapsed){
 if(elapsed<0||elapsed>=430)return 0;
 if(elapsed<95)return ease(elapsed/95);
 if(elapsed<185)return 1-1.15*ease((elapsed-95)/90);
 return -.15*(1-ease((elapsed-185)/245));
}

// Only translations are applied to the eight existing PNGs.
export function mountPixelHands(cover){
 const fan=cover.querySelector('.portrait-hands');
 if(!fan)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const hands=[...fan.querySelectorAll('.portrait-hand')].map((el,index)=>{
  const angle=Number(el.dataset.handAngle)*Math.PI/180;
  return {el,index,axisX:Math.cos(angle),axisY:Math.sin(angle),push:0};
 });
 let hovered=-1,hoverStrength=0,keyboard=-1,tapIndex=-1,tapAt=-Infinity,raf=0,last=0;
 const screen=cover.closest('main');
 const active=()=>!document.hidden&&!screen.hidden&&!cover.inert;
 function schedule(){if(!raf&&!reduced.matches)raf=requestAnimationFrame(render);}
 function clear(){
  hovered=keyboard=tapIndex=-1;hoverStrength=0;tapAt=-Infinity;
  if(raf)cancelAnimationFrame(raf);raf=0;last=0;
  for(const hand of hands){
   hand.push=0;hand.el.style.setProperty('--hand-x','0px');hand.el.style.setProperty('--hand-y','0px');
   hand.el.classList.remove('is-responding');
  }
 }
 function render(now){
  raf=0;
  if(!active()||reduced.matches){clear();return;}
  const dt=last?Math.min(now-last,40):16.67;last=now;
  const blend=1-Math.pow(.8,dt/16.67),selected=hovered>=0?hovered:keyboard;
  const strength=hovered>=0?hoverStrength:keyboard>=0?1:0;
  const tapElapsed=now-tapAt;
  let unsettled=false;
  for(const hand of hands){
   const distance=Math.abs(hand.index-selected);
   const hover=selected<0?0:9*strength*Math.exp(-distance*distance*.75);
   const tapDistance=Math.abs(hand.index-tapIndex);
   const tap=tapIndex<0?0:17*Math.exp(-tapDistance*1.1)*tapEnvelope(tapElapsed-tapDistance*55);
   const target=clamp(hover+tap,-3,24);
   hand.push+=(target-hand.push)*blend;
   if(Math.abs(target-hand.push)<.008)hand.push=target;
   hand.el.style.setProperty('--hand-x',(hand.axisX*hand.push).toFixed(3)+'px');
   hand.el.style.setProperty('--hand-y',(hand.axisY*hand.push).toFixed(3)+'px');
   hand.el.classList.toggle('is-responding',Math.abs(hand.push)>.05);
   if(Math.abs(target-hand.push)>.008)unsettled=true;
  }
  if(unsettled||(tapIndex>=0&&tapElapsed<850))schedule();
  else last=0;
 }
 addEventListener('pointermove',event=>{
  if(event.pointerType==='touch'||!active()||reduced.matches)return;
  const rect=fan.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const x=(event.clientX-rect.left)*fan.offsetWidth/rect.width;
  const y=(event.clientY-rect.top)*fan.offsetHeight/rect.height;
  let nearest=-1,distance=Infinity;
  for(const hand of hands){
   // offsetLeft/Top stay fixed while the rendered image responds to the pointer.
   const dx=x-hand.el.offsetLeft-hand.el.offsetWidth/2;
   const dy=y-hand.el.offsetTop-hand.el.offsetHeight/2;
   const d=Math.hypot(dx,dy);
   if(d<distance){nearest=hand.index;distance=d;}
  }
  hovered=distance<150?nearest:-1;
  hoverStrength=hovered<0?0:.5+.5*(1-clamp(distance/150,0,1));
  schedule();
 },{passive:true});
 for(const hand of hands){
  hand.el.addEventListener('pointerdown',()=>{keyboard=-1;});
  hand.el.addEventListener('focus',()=>{
   if(hand.el.matches(':focus-visible')){keyboard=hand.index;schedule();}
  });
  hand.el.addEventListener('blur',()=>{if(keyboard===hand.index)keyboard=-1;schedule();});
  hand.el.addEventListener('click',()=>{
   if(reduced.matches)return;
   tapIndex=hand.index;tapAt=performance.now();schedule();
  });
 }
 document.documentElement.addEventListener('pointerleave',()=>{hovered=-1;hoverStrength=0;schedule();});
 addEventListener('resize',clear,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 reduced.addEventListener('change',clear);
 cover.dataset.pixelHands='ready';
 return clear;
}
