export function exhibitionTiming(width,speed=38){return Math.max(1,width/Math.max(1,speed));}
export function exhibitionPhase(offset,width){return width>0?((offset%width)+width)%width:0;}
export function mountExhibition(root,{onOpen}={}){
 if(!root)return;
 const viewport=root.querySelector('.exhibition-viewport'),track=root.querySelector('.exhibition-track'),groups=[...root.querySelectorAll('.exhibition-group')],toggle=root.querySelector('.exhibition-toggle'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const speed=38;let groupWidth=0,visible=false;
 const initial=new URLSearchParams(location.search).get('film');
 if(initial)for(const group of groups){const children=[...group.children],index=children.findIndex(card=>card.dataset.exhibitProject===initial);if(index>0)group.append(...children.slice(index),...children.slice(0,index));}
 function measure(){groupWidth=groups[0].getBoundingClientRect().width;root.style.setProperty('--exhibition-duration',exhibitionTiming(groupWidth,speed)+'s');}
 function updateVisibility(){root.dataset.exhibitionVisible=String(visible&&!document.hidden);}
 function browse(){
  if(root.dataset.exhibitionMode==='browse')return;
  const transform=getComputedStyle(track).transform,shift=transform==='none'?0:Math.max(0,-new DOMMatrixReadOnly(transform).m41);
  const offset=exhibitionPhase(shift+viewport.scrollLeft,groupWidth);
  root.dataset.exhibitionMode='browse';viewport.scrollLeft=offset;
  toggle.textContent='Play';toggle.setAttribute('aria-label','Play exhibition strip');toggle.setAttribute('aria-pressed','true');
 }
 function play(){
  if(reduced.matches)return;
  root.style.setProperty('--exhibition-delay',-exhibitionPhase(viewport.scrollLeft,groupWidth)/speed+'s');viewport.scrollLeft=0;
  root.dataset.exhibitionMode='auto';toggle.textContent='Pause';toggle.setAttribute('aria-label','Pause exhibition strip');toggle.setAttribute('aria-pressed','false');
 }
 toggle.addEventListener('click',()=>root.dataset.exhibitionMode==='browse'?play():browse());
 viewport.addEventListener('pointerdown',browse,{passive:true});
 viewport.addEventListener('focusin',event=>{
  const card=event.target.closest('[data-exhibit-project]');if(!card)return;
  browse();
  if(card.matches(':focus-visible'))viewport.scrollTo({left:Math.max(0,card.offsetLeft-(viewport.clientWidth-card.clientWidth)/2),behavior:'instant'});
 });
 viewport.addEventListener('wheel',event=>{if(Math.abs(event.deltaX)>Math.abs(event.deltaY)||event.shiftKey)browse();},{passive:true});
 root.addEventListener('click',event=>{const card=event.target.closest('[data-exhibit-project]');if(card)onOpen?.(card.dataset.exhibitProject,card);});
 const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);updateVisibility();},{rootMargin:'120px'});observer.observe(root);
 new ResizeObserver(measure).observe(groups[0]);
 document.addEventListener('visibilitychange',updateVisibility);
 function preference(){toggle.hidden=reduced.matches;if(reduced.matches)browse();}
 reduced.addEventListener('change',preference);measure();preference();root.dataset.exhibitionReady='true';updateVisibility();
}
