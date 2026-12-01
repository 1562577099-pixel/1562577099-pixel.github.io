import {mountVideoTheater} from './video-theater.mjs?v=cabinet-1';
import {mountCabinet} from './cabinet.mjs?v=cabinet-1';
const stage=document.querySelector('#character-stage');
if(stage)import('./hero.mjs').then(({mountCharacters})=>mountCharacters(stage)).catch(error=>{console.error('Character scene:',error);stage.innerHTML='<p class="scene-loading">3D 场景暂时不可用，请使用支持 WebGL 的浏览器。</p>';});
const videos=[...document.querySelectorAll('video')];
if(videos.length)mountVideoTheater(videos);
mountCabinet().catch(error=>{console.error(error);const grid=document.querySelector('.object-grid');if(grid)grid.textContent='作品暂时无法加载，请刷新重试。';});
const videoVisibility=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)e.target.pause();}),{threshold:.05});videos.forEach(v=>videoVisibility.observe(v));
const terminal=document.querySelector('#terminal'),command=document.querySelector('#command'),menu=document.querySelector('#mobile-menu');
function openTerminal(){if(!terminal.open)terminal.showModal();command.focus();}
document.querySelector('.terminal-toggle').addEventListener('click',openTerminal);
document.querySelector('.mobile-menu-toggle').addEventListener('click',()=>menu.showModal());
menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>menu.close()));
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA/.test(e.target.tagName)){e.preventDefault();openTerminal();}});
document.querySelector('#command-form').addEventListener('submit',e=>{e.preventDefault();const value=command.value.trim().toLowerCase();command.value='';
  if(['bw','negative'].includes(value)){document.body.classList.toggle('effect-'+value);terminal.close();return;}
  if(value==='reset'){document.body.classList.remove('effect-bw','effect-negative');terminal.close();return;}
  terminal.close();const route=value==='home'?'/':value==='objects'?'/store':value==='work'?'/work':['services','connect','store'].includes(value)?'/'+value:null;if(route)(window.__portfolioNavigate||location.assign.bind(location))(route);
});
for(const dialog of [terminal,menu])dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
