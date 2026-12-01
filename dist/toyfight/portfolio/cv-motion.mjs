const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t);};
export function introState(progress){
 const p=clamp(progress);return {coverOpacity:1-smooth(.07,.34,p),coverScale:1-.075*smooth(0,.4,p),cvOpacity:smooth(.13,.29,p),cvScale:.72+.28*smooth(.14,.77,p),cvTilt:11*(1-smooth(.15,.8,p))};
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
 addEventListener('pointermove',event=>{if(reduced.matches)return;const r=scene.getBoundingClientRect();scene.style.setProperty('--eye-x',`${Math.max(-3,Math.min(3,(event.clientX-r.left-r.width/2)/r.width*5))}px`);scene.style.setProperty('--eye-y',`${Math.max(-2,Math.min(2,(event.clientY-r.top-r.height/2)/r.height*4))}px`);},{passive:true});
 const dialog=document.querySelector('#cv-window-detail');
 document.querySelectorAll('[data-expand-cv]').forEach(button=>button.addEventListener('click',()=>{const source=document.querySelector(`[data-cv-window="${button.dataset.expandCv}"] .cv-window-content`);dialog.querySelector('.expanded-cv').replaceChildren(source.cloneNode(true));dialog.querySelector('h2').textContent=button.dataset.expandCv;dialog.showModal();}));
 dialog?.addEventListener('close',()=>dialog.querySelector('.expanded-cv').replaceChildren());
}
