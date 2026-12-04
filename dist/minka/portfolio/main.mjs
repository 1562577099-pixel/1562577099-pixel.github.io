import {mountVideoTheater} from './video-theater.mjs?v=minka-portrait-1';
import {mountCabinet} from './cabinet.mjs?v=exhibition-1';
import {mountCV} from './cv-motion.mjs?v=one-page-1';
import {mountPageNavigation} from './navigation.mjs?v=one-page-1';
const cover=document.querySelector('.portrait-cover');
if(cover)import('./portrait-cover.mjs?v=paired-eyes-1').then(({mountPortraitCover})=>mountPortraitCover(cover)).catch(console.error);
const stage=document.querySelector('#character-stage');
if(stage){const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();import('./hero.mjs?v=minka-portrait-1').then(({mountCharacters})=>mountCharacters(stage)).catch(console.error);}},{rootMargin:'160px'});observer.observe(stage);}
const videos=[...document.querySelectorAll('video')],theater=videos.length?mountVideoTheater(videos):null;
mountCV();const navigation=mountPageNavigation();mountCabinet({closeTheater:()=>theater?.close()}).catch(error=>{console.error(error);const grid=document.querySelector('.object-grid');if(grid)grid.textContent='Projects could not be loaded. Please refresh.';}).finally(async()=>{await document.fonts?.ready;navigation.ready();});
const terminal=document.querySelector('#terminal'),menu=document.querySelector('#mobile-menu'),contact=document.querySelector('#contact-dialog');
document.querySelector('.mobile-menu-toggle').addEventListener('click',()=>menu.showModal());menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>menu.close()));
document.querySelectorAll('[data-contact-open]').forEach(button=>button.addEventListener('click',()=>{if(menu.open)menu.close();if(!contact.open)contact.showModal();}));
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-copy-email]');if(!button)return;
 const status=button.closest('.contact-content')?.querySelector('.copy-status')||button.parentElement.querySelector('.copy-status');
 try{await navigator.clipboard.writeText(button.dataset.copyEmail);if(status)status.textContent='Email copied.';}catch{if(status)status.textContent=button.dataset.copyEmail;}
});
document.addEventListener('keydown',event=>{if(event.key==='/'&&!/INPUT|TEXTAREA/.test(event.target.tagName)&&!document.querySelector('dialog[open]')){event.preventDefault();terminal.showModal();document.querySelector('#command').focus();}});
document.querySelector('#command-form').addEventListener('submit',event=>{
 event.preventDefault();const input=document.querySelector('#command'),value=input.value.trim().toLowerCase();input.value='';terminal.close();
 if(['bw','negative'].includes(value)){document.body.classList.toggle('effect-'+value);return;}
 if(value==='reset'){document.body.classList.remove('effect-bw','effect-negative');return;}
 const route={home:'#home',work:'#work',connect:'#connect',video:'#video',store:'#video'}[value];if(route)(window.__portfolioNavigate||location.assign.bind(location))(route);
});

