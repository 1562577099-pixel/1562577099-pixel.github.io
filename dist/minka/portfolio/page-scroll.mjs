let motion=null;
export const easeScroll=t=>1-Math.pow(1-Math.max(0,Math.min(1,t)),3);
export function introSnapTarget(position,direction,stops,tolerance=3){
 if(!direction||position<stops[0]-tolerance||position>stops.at(-1)+tolerance)return null;
 return direction>0?stops.find(stop=>stop>position+tolerance)??null:[...stops].reverse().find(stop=>stop<position-tolerance)??null;
}
export function stopScrollMotion(){if(motion){cancelAnimationFrame(motion.frame);motion.resolve(false);motion=null;}}
export function isScrollAnimating(){return Boolean(motion);}
export function scrollToPosition(top,{duration=620}={}){
 stopScrollMotion();
 const target=Math.max(0,Math.min(top,document.documentElement.scrollHeight-innerHeight)),start=scrollY;
 if(duration===0||Math.abs(target-start)<1||matchMedia('(prefers-reduced-motion: reduce)').matches){scrollTo({top:target,behavior:'instant'});return Promise.resolve(true);}
 return new Promise(resolve=>{
  const state={resolve,frame:0,started:performance.now()};motion=state;
  function frame(now){
   if(motion!==state)return;
   const p=Math.min(1,(now-state.started)/duration);
   scrollTo({top:start+(target-start)*easeScroll(p),behavior:'instant'});
   if(p<1)state.frame=requestAnimationFrame(frame);else{motion=null;resolve(true);}
  }
  state.frame=requestAnimationFrame(frame);
 });
}
