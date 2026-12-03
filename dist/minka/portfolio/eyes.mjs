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

export function pupilOffset(dx,dy,scale=1){
 const distance=Math.hypot(dx,dy)||1,strength=Math.min(1,distance/180);
 return {x:dx/distance*strength*1.7*scale,y:dy/distance*strength*(dy<0?2:.6)*scale};
}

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
  const {base,pupil}=splitEyePixels(ctx.getImageData(0,0,width,height).data,width,height);
  for(const [name,pixels] of [['eye-white',base],['eye-pupil',pupil]]){
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.className=name;canvas.setAttribute('aria-hidden','true');
   canvas.getContext('2d').putImageData(new ImageData(pixels,width,height),0,0);el.append(canvas);
  }
  el.classList.add('eye-ready');eyes.push({el,x:0,y:0,targetX:0,targetY:0});
 }
 cover.dataset.rasterEyes='ready';
 function reset(){eyes.forEach(eye=>{eye.targetX=eye.targetY=eye.x=eye.y=0;eye.el.style.setProperty('--pupil-x','0px');eye.el.style.setProperty('--pupil-y','0px');});}
 addEventListener('pointermove',event=>{
  if(reduced.matches||cover.inert||cover.closest('main').hidden)return;
  eyes.forEach(eye=>{
   const r=eye.el.getBoundingClientRect();
   const offset=pupilOffset(event.clientX-r.left-r.width/2,event.clientY-r.top-r.height/2,1);
   eye.targetX=offset.x;eye.targetY=offset.y;
  });
 },{passive:true});
 document.documentElement.addEventListener('pointerleave',reset);reduced.addEventListener('change',reset);
 let last=0;
 function frame(now){
  requestAnimationFrame(frame);
  if(now-last<1000/30)return;last=now;
  if(document.hidden||reduced.matches||cover.inert||cover.closest('main').hidden)return;
  for(const eye of eyes){
   eye.x+=(eye.targetX-eye.x)*.16;eye.y+=(eye.targetY-eye.y)*.16;
   eye.el.style.setProperty('--pupil-x',eye.x.toFixed(3)+'px');eye.el.style.setProperty('--pupil-y',eye.y.toFixed(3)+'px');
  }
 }
 requestAnimationFrame(frame);
}
