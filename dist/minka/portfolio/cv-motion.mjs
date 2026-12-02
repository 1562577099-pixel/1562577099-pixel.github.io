const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t);};
export function introState(progress){
 const p=clamp(progress);return {coverOpacity:1-smooth(.07,.34,p),coverScale:1-.075*smooth(0,.4,p),cvOpacity:smooth(.13,.29,p),cvScale:.72+.28*smooth(.14,.77,p),cvTilt:11*(1-smooth(.15,.8,p))};
}
export function boundWindowPosition(position,box,stage){
 const limit=(n,start,size,total)=>Math.max(-start,Math.min(Math.max(0,total-size)-start,n));
 return {x:limit(position.x,box.left,box.width,stage.width),y:limit(position.y,box.top,box.height,stage.height)};
}
function mountWindows(stage,mobile){
 const windows=[...stage.querySelectorAll('[data-cv-window]')],positions=new Map(windows.map(win=>[win,{x:0,y:0}]));
 let front=10,drag=null;
 function raise(win){windows.forEach(item=>item.classList.toggle('is-front',item===win));win.style.zIndex=String(++front);}
 function move(win,position){
  const next=boundWindowPosition(position,{left:win.offsetLeft,top:win.offsetTop,width:win.offsetWidth,height:win.offsetHeight},{width:stage.clientWidth,height:stage.clientHeight});
  positions.set(win,next);win.style.setProperty('--window-x',`${next.x}px`);win.style.setProperty('--window-y',`${next.y}px`);
 }
 function finish(){if(!drag)return;const {win,id}=drag;drag=null;win.classList.remove('is-dragging');if(win.hasPointerCapture(id))win.releasePointerCapture(id);}
 windows.forEach(win=>{
  const bar=win.querySelector('.cv-window-bar');
  win.addEventListener('pointerdown',event=>{
   if(event.button!==0)return;raise(win);
   if(mobile.matches||event.target.closest('.cv-window-content,.cv-expand'))return;
   event.preventDefault();bar.focus({preventScroll:true});
   const rect=stage.getBoundingClientRect();
   drag={win,id:event.pointerId,origin:positions.get(win),x:event.clientX,y:event.clientY,scaleX:rect.width/stage.clientWidth,scaleY:rect.height/stage.clientHeight};
   win.setPointerCapture(event.pointerId);win.classList.add('is-dragging');
  });
  win.addEventListener('pointermove',event=>{
   if(!drag||drag.win!==win||drag.id!==event.pointerId)return;
   move(win,{x:drag.origin.x+(event.clientX-drag.x)/drag.scaleX,y:drag.origin.y+(event.clientY-drag.y)/drag.scaleY});
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>win.addEventListener(type,finish));
  win.addEventListener('focusin',()=>raise(win));
  bar.addEventListener('keydown',event=>{
   const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},direction=directions[event.key];
   if(!direction||mobile.matches)return;event.preventDefault();raise(win);
   const current=positions.get(win),step=event.shiftKey?30:10;move(win,{x:current.x+direction[0]*step,y:current.y+direction[1]*step});
  });
 });
 function resize(){finish();windows.forEach(win=>{win.querySelector('.cv-window-bar').disabled=mobile.matches;move(win,mobile.matches?{x:0,y:0}:positions.get(win));});}
 addEventListener('resize',resize,{passive:true});mobile.addEventListener('change',resize);resize();
}
export function mountCV(){
 const sequence=document.querySelector('.intro-sequence');if(!sequence)return;
 const cover=sequence.querySelector('.hero'),scene=sequence.querySelector('.cv-scene'),layers=[...sequence.querySelectorAll('[data-cv-layer]')],reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:760px)');
 let scheduled=false;
 function render(){
  scheduled=false;const vh=innerHeight,rect=sequence.getBoundingClientRect(),p=clamp(-rect.top/Math.max(1,rect.height-vh)),s=introState(p),off=reduced.matches||mobile.matches;
  sequence.dataset.scrollProgress=p.toFixed(3);
  cover.style.opacity=off?'1':s.coverOpacity;cover.style.transform=off?'none':`translate3d(0,${-p*vh*.14}px,0) scale(${s.coverScale})`;cover.inert=!off&&s.coverOpacity<.02;
  scene.style.opacity=off?'1':s.cvOpacity;scene.style.transform=off?'none':`translate3d(0,${(1-smooth(.12,.72,p))*vh*.19}px,0) rotateX(${s.cvTilt}deg) scale(${s.cvScale})`;scene.inert=!off&&s.cvOpacity<.1;
  layers.forEach((layer,i)=>{
   const start=Number(layer.dataset.enter||.2),t=reduced.matches?1:mobile.matches?smooth(0,vh*.33,vh-layer.getBoundingClientRect().top):smooth(start,start+.33,p),e=1-Math.pow(1-t,3),dx=mobile.matches?0:Number(layer.dataset.dx||0),dy=mobile.matches?Math.min(24,Number(layer.dataset.dy||100)):Number(layer.dataset.dy||100);
   layer.style.opacity=t===0?'0':String(Math.min(1,t*1.5));layer.style.transform=`translate3d(${dx*(1-e)}px,${dy*(1-e)}px,0) rotate(${Number(layer.dataset.rotate||0)*(1-e)}deg)`;
  });
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});reduced.addEventListener('change',schedule);mobile.addEventListener('change',schedule);render();
 // Keep the sclera anchored to each hand; only its separate pupil follows.
 const eyes=[...scene.querySelectorAll('.cv-eye-white')];
 function resetEyes(){eyes.forEach(eye=>{eye.style.setProperty('--eye-x','0px');eye.style.setProperty('--eye-y','0px');});}
 addEventListener('pointermove',event=>{
  if(reduced.matches||scene.inert)return;
  eyes.forEach(eye=>{const r=eye.getBoundingClientRect(),x=event.clientX-r.left-r.width/2,y=event.clientY-r.top-r.height/2,distance=Math.hypot(x,y)||1,strength=Math.min(1,distance/180),radius=Math.min(r.width,r.height)*.12;
   eye.style.setProperty('--eye-x',`${x/distance*radius*strength}px`);eye.style.setProperty('--eye-y',`${y/distance*radius*strength}px`);
  });
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',resetEyes);reduced.addEventListener('change',resetEyes);
 mountWindows(scene.querySelector('.cv-stage'),mobile);
 const dialog=document.querySelector('#cv-window-detail');
 document.querySelectorAll('[data-expand-cv]').forEach(button=>button.addEventListener('click',()=>{const source=document.querySelector(`[data-cv-window="${button.dataset.expandCv}"] .cv-window-content`);dialog.querySelector('.expanded-cv').replaceChildren(source.cloneNode(true));dialog.querySelector('h2').textContent=button.dataset.expandCv;dialog.showModal();}));
 dialog?.addEventListener('close',()=>dialog.querySelector('.expanded-cv').replaceChildren());
}
