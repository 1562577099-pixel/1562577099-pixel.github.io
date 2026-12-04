import {introSnapTarget,scrollToPosition,stopScrollMotion,isScrollAnimating} from './page-scroll.mjs?v=one-page-1';
export function mountPageNavigation(){
 if(!document.body.hasAttribute('data-one-page'))return {ready(){}};
 const sections=['home','work','video','connect'].map(id=>document.getElementById(id));
 const links=[...document.querySelectorAll('[data-section-link]')],sequence=document.querySelector('.intro-sequence');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:760px)');
 let restoring=true,interacted=false,lastHash=location.hash,initialHash=location.hash,pendingSection=null,scheduled=false,snapSerial=0,snapping=false,gestureDirection=0,lastWheel=-Infinity,heldTarget=null;
 const position=element=>element.id==='home'?0:Math.max(0,element.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(element).scrollMarginTop)||0));
 function cancel(){snapSerial++;snapping=false;gestureDirection=0;heldTarget=null;pendingSection=null;stopScrollMotion();}
 function active(){
  scheduled=false;let current=sections[0];
  for(const section of sections)if(section.getBoundingClientRect().top<=130)current=section;
  document.body.dataset.activeSection=current.id;
  links.forEach(link=>{if(link.hash==='#'+current.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
  if(!restoring&&!isScrollAnimating()&&location.hash!=='#'+current.id){const url=new URL(location.href);url.hash=current.id;history.replaceState(history.state,'',url);lastHash=url.hash;}
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(active);}}
 async function go(id,{push=true,instant=false}={}){
  const target=document.getElementById(id);if(!target)return;
  cancel();pendingSection=id;const url=new URL(location.href);url.hash=id;
  if(push&&url.hash!==location.hash)history.pushState(history.state,'',url);
  lastHash=url.hash;
  const done=await scrollToPosition(position(target),{duration:instant?0:700});
  if(done)target.focus?.({preventScroll:true});schedule();
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-section-link]');
  if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();interacted=true;go(link.hash.slice(1));
 });
 window.__portfolioNavigate=path=>{
  const url=new URL(path,location.href),last=url.pathname.split('/').filter(Boolean).at(-1),id=url.hash.slice(1)||({work:'work',store:'video',connect:'connect'}[last])||'home';
  if(sections.some(section=>section.id===id)){interacted=true;go(id);}else location.assign(url.href);
 };
 function restore(){if(location.hash!==lastHash){lastHash=location.hash;go(location.hash.slice(1)||'home',{push:false});}}
 addEventListener('popstate',restore);addEventListener('hashchange',restore);
 function stops(){return [0,sequence.getBoundingClientRect().top+scrollY+sequence.offsetHeight-innerHeight,position(document.getElementById('work'))];}
 function protectedTarget(target){return target.closest?.('dialog,.cv-window-content,input,textarea,select,[contenteditable="true"]');}
 function snap(target,direction){
  const serial=++snapSerial;snapping=true;gestureDirection=direction;heldTarget=target;
  scrollToPosition(target,{duration:620}).then(()=>{if(serial===snapSerial)snapping=false;});
 }
 addEventListener('wheel',event=>{
  interacted=true;
  if(event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY)return;
  if(reduced.matches||mobile.matches||document.querySelector('dialog[open]')||protectedTarget(event.target)){cancel();return;}
  const direction=Math.sign(event.deltaY),now=performance.now();
  if(direction===gestureDirection&&(snapping||(now-lastWheel<180&&heldTarget!==null&&Math.abs(scrollY-heldTarget)<3))){event.preventDefault();lastWheel=now;return;}
  cancel();const target=introSnapTarget(scrollY,direction,stops());
  if(target===null)return;
  event.preventDefault();lastWheel=now;snap(target,direction);
 },{passive:false});
 addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||document.querySelector('dialog[open]')||protectedTarget(event.target))return;
  if(!['PageDown','PageUp',' ','Home','End','ArrowDown','ArrowUp','Escape'].includes(event.key))return;
  interacted=true;
  if(event.repeat&&snapping){event.preventDefault();return;}
  cancel();
  if(reduced.matches||mobile.matches||event.target.closest?.('button,a')||!['PageDown','PageUp',' '].includes(event.key))return;
  const direction=event.key==='PageUp'||(event.key===' '&&event.shiftKey)?-1:1,target=introSnapTarget(scrollY,direction,stops());
  if(target!==null){event.preventDefault();snap(target,direction);}
 });
 addEventListener('pointerdown',()=>{interacted=true;cancel();},{passive:true});
 addEventListener('touchstart',()=>{interacted=true;cancel();},{passive:true});
 addEventListener('resize',()=>{cancel();schedule();},{passive:true});
 reduced.addEventListener('change',cancel);mobile.addEventListener('change',cancel);
 addEventListener('scroll',schedule,{passive:true});active();
 return {ready(){restoring=false;const target=pendingSection||(!interacted?initialHash.slice(1):null);if(target)go(target,{push:false,instant:true});else schedule();}};
}
