import {mountRasterEyes} from './eyes.mjs?v=minka-portrait-1';
import {mountPixelHands} from './hands.mjs?v=minka-portrait-1';

export function mountPortraitCover(cover){
 function fitCover(){
  const mobile=innerWidth<=760,width=mobile?390:1100,height=mobile?650:610;
  const scale=mobile
   ? Math.max(.35,Math.min(innerWidth/width,(innerHeight-150)/height,1.5))*.94
   : Math.max(.35,Math.min(innerWidth/width,(innerHeight-112)/height,1.7))*.85;
  const wrap=cover.querySelector('.portrait-wrap');
  wrap.style.width=width*scale+'px';wrap.style.height=height*scale+'px';
  cover.querySelector('.portrait-board').style.setProperty('--portrait-scale',scale);
 }
 fitCover();addEventListener('resize',fitCover,{passive:true});
 mountRasterEyes(cover).catch(console.error);
 mountPixelHands(cover);
}
