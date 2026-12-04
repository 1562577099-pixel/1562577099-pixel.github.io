// Separate only the original dark raster pixels. Nothing is modelled or shaded.
export function splitEyePixels(source,width,height){
 const base=new Uint8ClampedArray(source),pupil=new Uint8ClampedArray(source.length);
 const dark=(x,y)=>{const p=(y*width+x)*4;return source[p+3]===255&&Math.max(source[p],source[p+1],source[p+2])<180;};
 let seed=-1;
 for(let y=Math.floor(height*.35);y<height&&seed<0;y++)for(let x=Math.floor(width*.2);x<width*.8;x++)if(dark(x,y)){seed=y*width+x;break;}
 if(seed<0)return {base,pupil};
 const visited=new Set([seed]),queue=[seed],rows=new Map();
 for(let head=0;head<queue.length;head++){
  const index=queue[head],x=index%width,y=Math.floor(index/width);
  const row=rows.get(y)||[width,-1];row[0]=Math.min(row[0],x);row[1]=Math.max(row[1],x);rows.set(y,row);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const nx=x+dx,ny=y+dy,ni=ny*width+nx;
   if(nx>=0&&nx<width&&ny>=0&&ny<height&&!visited.has(ni)&&dark(nx,ny)){visited.add(ni);queue.push(ni);}
  }
 }
 const grown=new Map();
 for(const [y,[left,right]] of rows)for(let ny=Math.max(0,y-1);ny<=Math.min(height-1,y+1);ny++){
  const r=grown.get(ny)||[width,-1];r[0]=Math.min(r[0],Math.max(0,left-1));r[1]=Math.max(r[1],Math.min(width-1,right+1));grown.set(ny,r);
 }
 for(const [y,[left,right]] of grown){
  const sample=(x)=>{
   const p=(y*width+Math.max(0,Math.min(width-1,x)))*4;
   return source[p+3]===255?[source[p],source[p+1],source[p+2]]:Array.from(source.slice((2*width+Math.floor(width/2))*4,(2*width+Math.floor(width/2))*4+3));
  };
  const a=sample(left-1),b=sample(right+1);
  for(let x=left;x<=right;x++){
   const p=(y*width+x)*4;if(source[p+3]!==255)continue;
   for(let c=0;c<4;c++)pupil[p+c]=source[p+c];
   const t=(x-left+1)/(right-left+2);
   for(let c=0;c<3;c++)base[p+c]=Math.round(a[c]*(1-t)+b[c]*t);
  }
 }
 return {base,pupil};
}

// The source pupil sits low in the shell. Calibrate its original pixels rather
// than restricting downward movement around that already off-centre pose.
export function measureEyeGeometry(source,width,height){
 let left=width,right=-1,top=height,bottom=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const p=(y*width+x)*4;
  if(source[p+3]===255&&Math.max(source[p],source[p+1],source[p+2])<90){
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
 }
 if(right<0)return {neutralX:0,neutralY:0,radiusX:2.5,radiusY:2.5};
 const radiusX=(right-left+1)/2,radiusY=(bottom-top+1)/2;
 return {
  neutralX:width/2-(left+right+1)/2,neutralY:height/2-(top+bottom+1)/2,
  radiusX:Math.max(1,Math.min(4.2,width/2-radiusX-.6)),
  radiusY:Math.max(1,Math.min(4.2,height/2-radiusY-.6))
 };
}

const defaultGeometry={neutralX:0,neutralY:-3.5,radiusX:3.4,radiusY:3.9};
export function pupilOffset(dx,dy,scale=1,geometry=defaultGeometry){
 const distance=Math.hypot(dx,dy);
 const strength=1-Math.exp(-distance/42);
 const nx=distance?dx/distance:0,ny=distance?dy/distance:0;
 return {
  x:(geometry.neutralX+nx*strength*geometry.radiusX)*scale,
  y:(geometry.neutralY+ny*strength*geometry.radiusY)*scale
 };
}

export function gazeFollowFactor(elapsed){return 1-Math.exp(-Math.max(0,elapsed)/25);}

export async function mountRasterEyes(cover){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const elements=[...cover.querySelectorAll('.portrait-eye')],eyes=[];
 const mobilePositions=[
  [31,24],[186,20],[343,32],[362,136],[376,546],[74,169],[296,157],[29,312],
  [80,552],[29,228],[107,364],[56,446],[324,532],[208,539],[141,595],[355,619],
  [24,630],[239,631],[185,142],[88,85],[366,440],[289,588]
 ];
 for(let i=0;i<elements.length;i++){
  const el=elements[i],img=el.querySelector('img');
  el.style.setProperty('--mobile-left',mobilePositions[i][0]+'px');el.style.setProperty('--mobile-top',mobilePositions[i][1]+'px');
  await img.decode();
  const width=img.naturalWidth,height=img.naturalHeight,sampling=document.createElement('canvas');sampling.width=width;sampling.height=height;
  const ctx=sampling.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
  const pixels=ctx.getImageData(0,0,width,height).data;
  const {base,pupil}=splitEyePixels(pixels,width,height),geometry=measureEyeGeometry(pixels,width,height);
  for(const [name,pixels] of [['eye-white',base],['eye-pupil',pupil]]){
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.className=name;canvas.setAttribute('aria-hidden','true');
   canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);el.append(canvas);
  }
  const {x,y}=pupilOffset(0,0,1,geometry);
  el.style.setProperty('--pupil-x',x+'px');el.style.setProperty('--pupil-y',y+'px');
  el.classList.add('eye-ready');eyes.push({el,width,geometry,x,y,targetX:x,targetY:y});
 }
 cover.dataset.rasterEyes='ready';
 let last=0,raf=0,pendingPointer=null;
 const visible=()=>!document.hidden&&!cover.inert&&!cover.closest('main').hidden;
 function schedule(){if(!raf&&!reduced.matches)raf=requestAnimationFrame(frame);}
 function reset(immediate=false){
  pendingPointer=null;
  for(const eye of eyes){
   const neutral=pupilOffset(0,0,1,eye.geometry);
   eye.targetX=neutral.x;eye.targetY=neutral.y;
   if(immediate){
    eye.x=neutral.x;eye.y=neutral.y;
    eye.el.style.setProperty('--pupil-x',eye.x+'px');eye.el.style.setProperty('--pupil-y',eye.y+'px');
   }
  }
  if(immediate){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}else schedule();
 }
 function followPointer(event){
  if(reduced.matches||!visible())return;
  pendingPointer={x:event.clientX,y:event.clientY};schedule();
 }
 addEventListener('pointermove',followPointer,{passive:true});
 addEventListener('pointerdown',followPointer,{passive:true});
 document.documentElement.addEventListener('pointerleave',()=>reset());
 addEventListener('blur',()=>reset());
 addEventListener('resize',()=>reset());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset(true);});
 reduced.addEventListener('change',()=>reset(true));
 function frame(now){
  raf=0;
  if(!visible()||reduced.matches){last=0;return;}
  // Coalesce pointer events and read layout once per display frame.
  if(pendingPointer){
   const pointer=pendingPointer;pendingPointer=null;
   for(const eye of eyes){
    const r=eye.el.getBoundingClientRect(),scale=r.width/eye.width||1;
    const target=pupilOffset((pointer.x-r.left-r.width/2)/scale,(pointer.y-r.top-r.height/2)/scale,1,eye.geometry);
    eye.targetX=target.x;eye.targetY=target.y;
   }
  }
  const factor=gazeFollowFactor(last?Math.min(now-last,50):1000/60);last=now;
  let moving=false;
  for(const eye of eyes){
   eye.x+=(eye.targetX-eye.x)*factor;eye.y+=(eye.targetY-eye.y)*factor;
   if(Math.hypot(eye.targetX-eye.x,eye.targetY-eye.y)<.006){eye.x=eye.targetX;eye.y=eye.targetY;}else moving=true;
   eye.el.style.setProperty('--pupil-x',eye.x.toFixed(3)+'px');eye.el.style.setProperty('--pupil-y',eye.y.toFixed(3)+'px');
  }
  if(moving||pendingPointer)schedule();else last=0;
 }
}
