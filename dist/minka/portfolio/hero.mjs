import * as T from '../vendor/three/three.module.js';
import {createTrio} from './reference-characters.mjs?v=reference-1';

export async function mountCharacters(container){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,1.8,-.8,.1,30);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.93;
 renderer.domElement.setAttribute('aria-label','Three faceted character portraits whose pupils follow your cursor');renderer.domElement.setAttribute('role','img');
 container.append(renderer.domElement);
 scene.add(new T.HemisphereLight('#fff4df','#dfcbb5',1.6));
 scene.add(new T.AmbientLight('#fff4e4',.3));
 const key=new T.DirectionalLight('#fff0d4',2.2);key.position.set(-3,5,7);scene.add(key);
 const fill=new T.DirectionalLight('#e4ecff',.7);fill.position.set(4,2,4);scene.add(fill);
 const {root,rigs}=await createTrio();scene.add(root);
 camera.position.set(0,.50,10);camera.lookAt(0,.50,0);
 const pointer=new T.Vector2(),target=new T.Vector2(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let visible=true,raf=0,last=0,settled=false,frames=0;
 const hero=container.closest('.hero'),shown=()=>visible&&Number(getComputedStyle(hero).opacity)>.05;
 function draw(){
  renderer.render(scene,camera);
  renderer.domElement.dataset.triangles=String(renderer.info.render.triangles);
  renderer.domElement.dataset.drawCalls=String(renderer.info.render.calls);
  renderer.domElement.dataset.frames=String(++frames);
 }
 function resize(){
  const {width,height}=container.getBoundingClientRect();if(!width||!height)return;
  renderer.setSize(width,height,false);
  const aspect=width/height,worldWidth=Math.max(8.25,2.6*aspect),worldHeight=worldWidth/aspect;
  camera.left=-worldWidth/2;camera.right=worldWidth/2;camera.top=worldHeight/2;camera.bottom=-worldHeight/2;
  camera.position.y=1.76-worldHeight/2;camera.lookAt(0,camera.position.y,0);camera.updateProjectionMatrix();
  settled=false;draw();request();
 }
 function request(){if(!raf&&shown()&&!document.hidden)raf=requestAnimationFrame(animate);}
 function animate(time){
  raf=0;if(!shown()||document.hidden)return;
  if(time-last<1000/45){request();return;}last=time;
  if(reduced.matches)pointer.set(0,0);else pointer.lerp(target,.16);
  rigs.forEach(c=>c.look(pointer.x,pointer.y));
  renderer.domElement.dataset.gazeX=pointer.x.toFixed(3);renderer.domElement.dataset.gazeY=pointer.y.toFixed(3);
  draw();settled=pointer.distanceToSquared(target)<.00002;
  if(!settled&&!reduced.matches)request();
 }
 function move(event){
  if(!shown())return;
  const r=container.getBoundingClientRect();
  target.set(T.MathUtils.clamp((event.clientX-r.left)/r.width*2-1,-1,1),T.MathUtils.clamp(1-(event.clientY-r.top)/r.height*2,-1,1));settled=false;request();
 }
 function reset(){target.set(0,0);settled=false;request();}
 const observer=new ResizeObserver(resize);observer.observe(container);
 const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request();},{rootMargin:'20px'});intersection.observe(container);
 const visibility=()=>{if(!document.hidden)request();};document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pointermove',move,{passive:true});document.documentElement.addEventListener('pointerleave',reset);reduced.addEventListener('change',reset);
 renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();container.classList.remove('scene-ready');});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{container.classList.add('scene-ready');resize();});
 resize();container.classList.add('scene-ready');
 return ()=>{cancelAnimationFrame(raf);observer.disconnect();intersection.disconnect();window.removeEventListener('pointermove',move);document.documentElement.removeEventListener('pointerleave',reset);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',reset);scene.traverse(obj=>obj.geometry?.dispose());renderer.dispose();};
}
