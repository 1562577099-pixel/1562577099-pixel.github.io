import * as T from '../vendor/three/three.module.js';
const skinMaterial=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const irisMaterial=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
let cache;
export async function createTrio(options={}){
 const data=options.data||await(cache||=fetch(new URL('./models/reference-busts.json?v=reference-1',import.meta.url)).then(r=>{if(!r.ok)throw new Error('Character mesh load failed');return r.json();}));
 const loadTexture=options.loadTexture||(name=>new T.TextureLoader().loadAsync(new URL('./models/'+name,import.meta.url).href));
 const root=new T.Group();root.name='Reference_fitted_portraits';
 const rigs=await Promise.all(data.characters.map(async(c,i)=>{
  const body=new T.Group(),head=new T.Group();body.name=c.id;head.name='Head';body.add(head);
  body.position.set([-2.45,0,2.55][i],i===2?.17:0,0);root.add(body);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(c.positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(c.colours,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(c.uvs,2));
  geometry.setIndex(c.indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  const texture=await loadTexture(c.texture);texture.colorSpace=T.SRGBColorSpace;
  geometry.addGroup(0,c.frontIndexCount,0);geometry.addGroup(c.frontIndexCount,c.indices.length-c.frontIndexCount,1);
  const mesh=new T.Mesh(geometry,[new T.MeshBasicMaterial({map:texture,toneMapped:false}),skinMaterial]);mesh.name='Reference_fitted_volume';head.add(mesh);
  const eyes=[],updaters=[];
  c.eyes.forEach((e,side)=>{
   const eye=new T.Group();eye.name=side===0?'Eye_Left':'Eye_Right';eye.position.set(e.x,e.y,e.z);head.add(eye);
   const width=x=>x<0?e.widthL:e.widthR;
   const limits=x=>{const k=Math.max(0,1-(x/width(x))**2);return [-e.lower*k,e.upper*k];};
   const outline=[];
   for(let j=0;j<=24;j++){const x=-e.widthL+(e.widthL+e.widthR)*j/24;outline.push(new T.Vector2(x,limits(x)[1]));}
   for(let j=24;j>=0;j--){const x=-e.widthL+(e.widthL+e.widthR)*j/24;outline.push(new T.Vector2(x,limits(x)[0]));}
   // The original lids, sclera and iris colour stay on the calibrated surface.
   const gaze=new T.Group();gaze.name=side===0?'Gaze_Left':'Gaze_Right';eye.add(gaze);eyes.push(gaze);
   const discs=[];
   function disc(radius,colour,z,ox=0,oy=0){
    const g=new T.CircleGeometry(radius,32).toNonIndexed(),colourObject=new T.Color(colour),colors=[];
    for(let k=0;k<g.attributes.position.count;k++)colors.push(...colourObject.toArray());
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const m=new T.Mesh(g,irisMaterial);m.name='Iris_paint';gaze.add(m);discs.push({g,radius,z,ox,oy});
   }
   disc(e.radius*.56,'#29271d',.005);disc(e.radius*.10,'#f1efdc',.007,-e.radius*.18,e.radius*.31);
   const update=(x,y)=>{for(const d of discs){
    const p=d.g.attributes.position;
    for(let k=0;k<p.count;k++){const corner=k%3,a=(Math.floor(k/3)+(corner===2?1:0))/32*Math.PI*2,r=corner===0?0:d.radius;
     const px=Math.cos(a)*r+x*e.radius*.12+d.ox,py=Math.sin(a)*r+y*e.radius*.10+d.oy;
     const [lo,hi]=limits(px);p.setXYZ(k,px,Math.max(lo+.0001,Math.min(hi-.0001,py)),d.z);
    }p.needsUpdate=true;
   }};
   update(0,0);updaters.push(update);
  });
  return {root:body,head,eyes,id:c.id,look:(x,y)=>updaters.forEach(update=>update(x,y))};
 }));
 return {root,rigs};
}
