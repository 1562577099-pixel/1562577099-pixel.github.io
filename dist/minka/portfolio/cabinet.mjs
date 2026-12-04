import {selectWorks,paginate} from './catalog.mjs?v=minka-2027-1';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const duration=n=>`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;
export async function mountCabinet({closeTheater=()=>Promise.resolve()}={}){
  const root=document.querySelector('#cabinet');if(!root)return;
  const config=await fetch(new URL('./content.json?v=yellow-green-blue-cover-1',import.meta.url)).then(r=>{if(!r.ok)throw Error('Projects could not be loaded.');return r.json();});
  const works=[...config.works].sort((a,b)=>(a.displayOrder??100)-(b.displayOrder??100)),grid=root.querySelector('.object-grid'),search=root.querySelector('#project-search'),software=root.querySelector('#software-filter'),dialog=document.querySelector('#project-detail'),video=dialog.querySelector('video');
  const defaults={q:'',category:'all',software:'all',view:root.dataset.defaultView||'grid',page:1};
  let state={...defaults},selected=null,opener=null,ownsEntry=false;
  function readURL(){const p=new URLSearchParams(location.search);state={...defaults,q:p.get('q')||'',category:p.get('category')||'all',software:p.get('software')||'all',view:p.get('view')==='index'?'index':p.get('view')==='grid'?'grid':defaults.view,page:Number(p.get('page'))||1};return p.get('project');}
  function writeURL(push=false,project=null){const u=new URL(location.href);for(const key of ['q','category','software','view','page','project'])u.searchParams.delete(key);for(const key of ['q','category','software','view','page'])if(state[key]!==defaults[key])u.searchParams.set(key,state[key]);if(project)u.searchParams.set('project',project);history[push?'pushState':'replaceState']({},'',u);}
  for(const name of [...new Set(works.flatMap(w=>w.software||[]))]){const option=document.createElement('option');option.value=name;option.textContent=name;software.append(option);}
  function render(){
    const filtered=selectWorks(works,state),page=paginate(filtered,state.page);state.page=page.page;
    grid.dataset.view=state.view;search.value=state.q;software.value=state.software;
    root.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===state.category)));
    root.querySelectorAll('button[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===state.view)));
    root.querySelector('.result-count').textContent=`${page.total} projects · ${page.page} / ${page.pages}`;
    grid.innerHTML=page.items.map(w=>`<button class="object-card poster-card" data-project="${esc(w.id)}" aria-label="View project: ${esc(w.title)}"><span class="object-art"><img src="${esc(w.poster)}" alt="${esc(w.title)}" loading="lazy" decoding="async" width="1280" height="720"><span class="poster-play" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M10 5 27 16 10 27Z" fill="currentColor"/></svg></span></span><span class="object-label">${esc(w.title)}</span><span class="object-caption"><span>${esc(w.category)}</span><span>${duration(w.duration)}</span></span><span class="software-tags">${w.software.length?w.software.map(s=>`<span>${esc(s)}</span>`).join(''):''}</span></button>`).join('');
    root.querySelector('.empty-state').hidden=page.total!==0;
    root.querySelector('[data-page="prev"]').disabled=page.page===1;root.querySelector('[data-page="next"]').disabled=page.page===page.pages;
    const jump=root.querySelector('#page-jump');jump.max=page.pages;jump.value=page.page;root.querySelector('.page-total').textContent=`/ ${page.pages}`;
    return filtered;
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function goTop(){window.scrollTo({top:grid.getBoundingClientRect().top+window.scrollY-root.querySelector('.library-toolbar').getBoundingClientRect().height-(innerWidth<=760?88:104)-24,behavior:reduced?'instant':'smooth'});}
  function showProject(id,push=true){
    const work=works.find(w=>w.id===id);if(!work)return;
    selected=work;video.pause();video.src=work.src;video.poster=work.poster;video.setAttribute('aria-label',work.title);video.closest('.film-frame').classList.remove('playing');
    dialog.querySelector('.project-title').textContent=work.title;dialog.querySelector('.project-category').textContent=work.category;dialog.querySelector('.project-description').textContent=work.description;
    dialog.querySelector('.project-software').textContent=work.software.length?work.software.join(' / '):'';
    dialog.querySelector('.film-play').setAttribute('aria-label',`Play ${work.title}`);
    const index=works.indexOf(work);dialog.querySelector('.project-position').textContent=`${String(index+1).padStart(2,'0')} / ${String(works.length).padStart(2,'0')}`;
    dialog.querySelector('[data-project-step="-1"]').disabled=index===0;dialog.querySelector('[data-project-step="1"]').disabled=index===works.length-1;
    if(!dialog.open){dialog.showModal();document.documentElement.classList.add('project-open');if(!reduced)dialog.animate([{opacity:0,transform:'translateY(35px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,easing:'cubic-bezier(.22,1,.36,1)'});}
    dialog.scrollTop=0;dialog.querySelector('.project-close').focus({preventScroll:true});
    if(push){ownsEntry=true;writeURL(true,id);}else if(push===false)writeURL(false,id);
  }
  function hideProject(){video.pause();video.removeAttribute('src');video.load();dialog.close();document.documentElement.classList.remove('project-open');const target=root.querySelector(`[data-project="${opener?.dataset.project||selected?.id}"]`);selected=null;target?.focus({preventScroll:true});}
  function closeProject(){if(ownsEntry){ownsEntry=false;history.back();}else{hideProject();writeURL();}}
  grid.addEventListener('click',event=>{const b=event.target.closest('[data-project]');if(b){opener=b;showProject(b.dataset.project);}});
  let searchTimer;search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{state.q=search.value;state.page=1;render();writeURL();},160);});
  software.addEventListener('change',()=>{state.software=software.value;state.page=1;render();writeURL();goTop();});
  root.addEventListener('click',event=>{
    const category=event.target.closest('[data-category]'),view=event.target.closest('button[data-view]'),page=event.target.closest('[data-page]'),reset=event.target.closest('[data-reset]');
    if(category){state.category=category.dataset.category;state.page=1;render();writeURL();goTop();}
    if(view){state.view=view.dataset.view;render();writeURL();}
    if(page&&!page.disabled){state.page+=page.dataset.page==='next'?1:-1;render();writeURL(true);goTop();}
    if(reset){state={...defaults,view:state.view};render();writeURL();goTop();}
  });
  root.querySelector('.page-jump').addEventListener('submit',event=>{event.preventDefault();state.page=Number(root.querySelector('#page-jump').value);render();writeURL(true);goTop();});
  dialog.querySelector('.project-close').addEventListener('click',closeProject);dialog.addEventListener('cancel',event=>{event.preventDefault();closeProject();});
  dialog.querySelectorAll('[data-project-step]').forEach(button=>button.addEventListener('click',()=>{const next=works[works.indexOf(selected)+Number(button.dataset.projectStep)];if(next)showProject(next.id,false);}));
  const feature=document.querySelector('#video'),featureVideo=feature?.querySelector('video'),featureSelect=feature?.querySelector('[data-video-select]');
  let featured=null;
  function showFeature(id,write=false){
    if(!feature)return;
    const work=works.find(w=>w.id===id)||works[0];featured=work;
    featureVideo.pause();featureVideo.src=work.src;featureVideo.poster=work.poster;featureVideo.setAttribute('aria-label',work.title);featureVideo.closest('.film-frame').classList.remove('playing');
    for(const [field,value] of [['title',work.title],['category',work.category],['description',work.description],['software',(work.software||[]).join(' / ')]])feature.querySelector(`[data-feature-${field}]`).textContent=value;
    feature.querySelector('.film-play').setAttribute('aria-label',`Play ${work.title}`);featureSelect.value=work.id;
    const index=works.indexOf(work);feature.querySelector('[data-video-position]').textContent=`${String(index+1).padStart(2,'0')} / ${String(works.length).padStart(2,'0')}`;
    feature.querySelector('[data-video-step="-1"]').disabled=index===0;feature.querySelector('[data-video-step="1"]').disabled=index===works.length-1;
    if(write){const url=new URL(location.href);url.searchParams.set('film',work.id);history.replaceState(history.state,'',url);}
  }
  featureSelect?.addEventListener('change',()=>showFeature(featureSelect.value,true));
  feature?.querySelectorAll('[data-video-step]').forEach(button=>button.addEventListener('click',()=>{const next=works[works.indexOf(featured)+Number(button.dataset.videoStep)];if(next)showFeature(next.id,true);}));
  window.addEventListener('popstate',async()=>{await closeTheater();const id=readURL();render();if(id)showProject(id,null);else if(dialog.open)hideProject();showFeature(new URLSearchParams(location.search).get('film'));});
  const initial=readURL();render();showFeature(new URLSearchParams(location.search).get('film'));if(initial)showProject(initial,null);
}
