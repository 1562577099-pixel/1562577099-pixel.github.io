import * as T from '../vendor/three/three.module.js';

// Authored head-and-collar meshes for the owner's approved faceted concept.
// Colour is stored on vertices, so the static pieces share one draw per group.
const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,flatShading:true});
const eyePaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:0});
function coloured(geometry,colour,variation=.025){
 const g=geometry.index?geometry.toNonIndexed():geometry.clone(),p=g.attributes.position,colours=[];
 const base=new T.Color(colour);
 for(let i=0;i<p.count;i+=3){
  const shade=1+Math.sin((i+7)*12.9898)*variation;
  for(let j=0;j<3;j++)colours.push(base.r*shade,base.g*shade,base.b*shade);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3));return g;
}
function piece(parent,geometry,colour,pos=[0,0,0],scale=[1,1,1],name='',variation=.025){
 const obj=new T.Mesh(coloured(geometry,colour,variation),paint);
 obj.position.set(...pos);obj.scale.set(...scale);obj.name=name;parent.add(obj);return obj;
}
function oval(parent,colour,pos,scale,name='',detail=1){
 return piece(parent,new T.IcosahedronGeometry(1,detail),colour,pos,scale,name);
}
function form(parent,points,faces,colour,name=''){
 const data=[];for(const face of faces)for(let j=1;j<face.length-1;j++)for(const i of [face[0],face[j],face[j+1]])data.push(...points[i]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();
 return piece(parent,g,colour,[0,0,0],[1,1,1],name);
}
function line(parent,points,colour,radius=.012,segments=8,name=''){
 return piece(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),segments,radius,5,false),colour,[0,0,0],[1,1,1],name,.01);
}
// Tapered, sculpted locks. An elliptical cross-section avoids cylindrical hair.
function lock(parent,points,widths,depths,colour,name='',segments=10,sides=6){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),vertices=[],faces=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,p=curve.getPoint(t),tangent=curve.getTangent(t).normalize();
  const across=new T.Vector3(0,0,1).cross(tangent).normalize(),depth=new T.Vector3().crossVectors(tangent,across).normalize();
  const f=t*(widths.length-1),a=Math.min(widths.length-2,Math.floor(f)),blend=f-a;
  const w=T.MathUtils.lerp(widths[a],widths[a+1],blend),d=T.MathUtils.lerp(depths[a],depths[a+1],blend);
  for(let j=0;j<sides;j++){const angle=j/sides*Math.PI*2;vertices.push(p.clone().addScaledVector(across,Math.cos(angle)*w).addScaledVector(depth,Math.sin(angle)*d).toArray());}
 }
 for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides;faces.push([a,b,b+sides,a+sides]);}
 faces.push([...Array(sides).keys()].reverse(),Array.from({length:sides},(_,j)=>segments*sides+j));
 return form(parent,vertices,faces,colour,name);
}
function faceMesh(head,colour,{round=false,slender=false}={}){
 const rows=round?[[.72,.13,.15],[.6,.43,.34],[.38,.64,.47],[.08,.71,.52],[-.22,.67,.48],[-.46,.51,.38],[-.62,.28,.25],[-.68,.07,.09]]:
 [[.88,.13,.13],[.72,.4,.33],[.46,.52,.44],[.15,.55,.48],[-.13,.52,.45],[-.39,.43,.38],[-.60,.27,.26],[-.72,.10,.16]];
 const points=[],faces=[],n=20;
 rows.forEach(([y,x,z],r)=>{for(let i=0;i<n;i++){const a=(i+(r%2)*.45)/n*Math.PI*2;points.push([Math.sin(a)*x*(slender?.94:1),y+Math.sin(i*2.7+r)*.012,Math.cos(a)*z+.015]);}});
 for(let r=0;r<rows.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n;faces.push([a,b+n,b],[a,a+n,b+n]);}
 faces.push([...Array(n).keys()].reverse(),Array.from({length:n},(_,j)=>(rows.length-1)*n+j));
 return form(head,points,faces,colour,'Sculpted_face');
}
function almondPoint(x,width,top,bottom){const u=Math.max(0,1-(x/width)**2);return [bottom*u,top*u];}
function eyes(head,{skin,iris,brow,sleepy=false,round=false}){
 const result=[],updates=[],width=round?.205:.178,top=sleepy?.065:round?.095:.077,bottom=round?-.072:-.053;
 for(const side of [-1,1]){
  const eye=new T.Group();eye.name=side<0?'Eye_Left':'Eye_Right';
  eye.position.set(side*(round?.29:.23),round?.11:.13,round?.502:.472);eye.rotation.y=side*.16;head.add(eye);
  const outline=[],count=18;
  for(let i=0;i<=count;i++){const x=-width+2*width*i/count;outline.push(new T.Vector2(x,almondPoint(x,width,top,bottom)[1]));}
  for(let i=count;i>=0;i--){const x=-width+2*width*i/count;outline.push(new T.Vector2(x,almondPoint(x,width,top,bottom)[0]));}
  const white=piece(eye,new T.ShapeGeometry(new T.Shape(outline)),'#f3eee0',[0,0,.018],[1,1,1],'Fixed_almond_sclera',0);
  const gaze=new T.Group();gaze.name=side<0?'Gaze_Left':'Gaze_Right';eye.add(gaze);
  const discs=[];
  function disc(radius,colour,z,offsetX=0,offsetY=0){
   const g=new T.CircleGeometry(radius,24),m=piece(gaze,g,colour,[0,0,0],[1,1,1],'Gaze_disc',0);
   m.material=eyePaint;discs.push({g:m.geometry,radius,z,offsetX,offsetY});return m;
  }
  const radius=round?.092:.078;
  disc(radius,iris,.026);disc(radius*.49,'#24271d',.030);
  disc(.012,'#fff9dd',.033,-radius*.28,radius*.32);
  function update(x,y){
   for(const d of discs){const a=d.g.attributes.position;
    for(let i=0;i<a.count;i++){
     const corner=i%3,angle=(Math.floor(i/3)+(corner===2?1:0))/24*Math.PI*2,r=corner===0?0:d.radius;
     const px=r*Math.cos(angle)+x*.043+d.offsetX,py=r*Math.sin(angle)+y*.026+d.offsetY;
     const [low,high]=almondPoint(px,width,top,bottom);
     a.setXYZ(i,px,Math.max(low+.001,Math.min(high-.001,py)),d.z);
    }a.needsUpdate=true;d.g.computeVertexNormals();
   }
  }
  updates.push(update);update(0,0);
  const upper=[],lower=[];
  for(let i=0;i<=10;i++){const x=-width+2*width*i/10;const [lo,hi]=almondPoint(x,width,top,bottom);upper.push([x,hi+.006,.036]);lower.push([x,lo-.009,.020]);}
  line(eye,upper,sleepy?'#42342d':'#755744',sleepy?.013:.009,12,'Upper_lid');
  line(eye,lower,'#cb9e86',.008,12,'Lower_lid');
  // Subtle upper-lid fold, brows and painted cheek planes rather than eyebags.
  line(eye,[[-width*.8,top+.048,.008],[0,top+.075,.012],[width*.8,top+.045,-.005]],'#d5a78c',.010,8,'Lid_fold');
  line(head,[[side*.23-.16,round?.39:.37,.421],[side*.23,round?.44:.405,.469],[side*.23+.15,round?.40:.37,.408]],brow,.018,8,'Eyebrow');
  oval(head,'#e6ad94',[side*(round?.48:.37),round?-.13:-.095,round?.408:.377],[round?.105:.09,.046,.012],'Painted_blush',1);
  result.push(gaze);
 }
 return {eyes:result,look:(x,y)=>updates.forEach(fn=>fn(x,y))};
}
function noseAndMouth(head,skin,{round=false}={}){
 const y=round?-.06:-.08,z=round?.52:.49;
 form(head,[[-.035,y+.115,z],[.033,y+.115,z],[.052,y-.13,z-.006],[.014,y-.156,z+.115],[-.063,y-.13,z+.065],[.005,y-.02,z+.145]],
 [[5,1,0],[5,3,2,1],[5,4,3],[4,5,0],[3,4,2]],skin,'Sculpted_nose');
 line(head,round?[[-.075,-.38,.425],[.012,-.385,.438],[.08,-.38,.421]]:[[-.075,-.43,.365],[.0,-.418,.393],[.075,-.432,.365]],round?'#a87935':'#9d705b',.009,8,'Mouth');
}
function base(name,id,skin,options={}){
 const root=new T.Group(),body=new T.Group(),head=new T.Group();
 root.name=name;body.name='Collar';head.name='Head';head.position.y=.58;root.add(body,head);
 root.userData={assetType:'low-poly-character-bust',style:'approved faceted concept A',gazeNodes:['Gaze_Left','Gaze_Right'],units:'metres'};
 faceMesh(head,skin,options);
 for(const side of [-1,1])oval(head,skin,[side*(options.round?.66:.51),-.01,-.015],[.105,.17,.085],'Ear',1);
 piece(body,new T.CylinderGeometry(.135,.17,.65,10),skin,[0,-.16,0],[1,1,1],'Neck');
 return {root,body,head,id};
}
function finish(c,features){
 c.eyes=features.eyes;c.look=features.look;
 mergeStatic(c.head,'Head_surface');mergeStatic(c.body,'Collar_surface');
 return c;
}
// Merge transformed pieces while keeping the two eye gaze nodes independent.
function mergeStatic(group,name){
 group.updateMatrixWorld(true);
 const meshes=[];group.traverse(n=>{if(n.isMesh&&!n.parent.name.startsWith('Gaze_'))meshes.push(n);});if(!meshes.length)return;
 const inverse=group.matrixWorld.clone().invert();
 const p=[],n=[],c=[];
 for(const obj of meshes){
  const g=obj.geometry.clone().applyMatrix4(inverse.clone().multiply(obj.matrixWorld));
  for(const [key,out] of [['position',p],['normal',n],['color',c]])out.push(...g.attributes[key].array);
  obj.geometry.dispose();g.dispose();obj.parent.remove(obj);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const merged=new T.Mesh(g,paint);merged.name=name;group.add(merged);
}
export function createBobGirl(){
 const skin='#efc3a7',hair='#302d28',c=base('Bob_and_olive_scarf','bob-girl',skin);
 oval(c.head,hair,[0,.1,-.22],[.65,.91,.54],'Bob_back',2);
 for(const side of [-1,1]){
  lock(c.head,[[side*.39,.78,-.04],[side*.55,.42,.11],[side*.57,-.15,.12],[side*.57,-.68,.13]],[.16,.14,.115],[.21,.19,.14],hair,'Bob_side',9,6);
  lock(c.head,[[side*.48,.67,.19],[side*.55,.17,.30],[side*.56,-.66,.28]],[.07,.065,.06],[.07,.075,.055],side<0?'#38332c':'#292823','Bob_edge',6,5);
 }
 const bangEnds=[[-.39,.29],[-.19,.35],[.015,.31],[.22,.37],[.40,.31]];
 bangEnds.forEach(([x,y],i)=>lock(c.head,[[x*.15,.94,.12],[x*.66,.72,.45],[x,y,.505]],[.115,.14,.105],[.1,.09,.035],i%2?'#302e29':'#36322b','Uneven_fringe',5,6));
 lock(c.head,[[.03,.89,-.13],[-.07,1.07,-.09],[-.34,1.11,-.04],[-.43,1.07,.0]],[.095,.068,.008],[.07,.04,.006],hair,'Crown_tuft',5,5);
 const features=eyes(c.head,{skin,iris:'#544b34',brow:'#47382c',sleepy:true});noseAndMouth(c.head,skin);
 // A layered wrapped scarf; folds are entire angular fabric volumes.
 oval(c.body,'#748087',[0,-.78,-.04],[.69,.37,.32],'Blue_cloak_shoulders',1);
 lock(c.body,[[-.4,-.25,.17],[0,-.45,.37],[.41,-.31,.11]],[.17,.19,.15],[.17,.18,.13],'#5a6240','Scarf_top',8,6);
 lock(c.body,[[.4,-.37,.18],[.06,-.65,.4],[-.43,-.61,.23]],[.2,.20,.15],[.16,.16,.10],'#626a46','Scarf_middle',8,6);
 lock(c.body,[[-.42,-.64,.11],[-.07,-.77,.40],[.45,-.65,.18]],[.19,.15,.15],[.10,.14,.10],'#4e593b','Scarf_lower',7,6);
 c.name='Bob and olive scarf';return finish(c,features);
}
export function createBlondeGirl(){
 const skin='#edb499',c=base('Blonde_and_rose_choker','blonde-girl',skin,{slender:true});
 const gold='#d6ba4b';
 oval(c.head,gold,[0,.07,-.24],[.71,.96,.53],'Golden_hair_back',2);
 for(const side of [-1,1]){
  lock(c.head,[[side*.14,.94,-.04],[side*.52,.76,.04],[side*.65,.21,-.04],[side*.68,-.44,.03],[side*.65,-.86,.24],[side*.43,-.87,.35]],[.2,.24,.26,.23],[.21,.23,.25,.14],gold,'Golden_main_lock',13,7);
  lock(c.head,[[side*.06,.91,.31],[side*.29,.88,.45],[side*.48,.55,.43],[side*.53,.08,.38],[side*.55,-.53,.34],[side*.69,-.77,.40],[side*.51,-.92,.43]],[.12,.16,.11,.10],[.10,.11,.09,.065],side<0?'#e4c65d':'#d9bb4c','Heart_part_and_sidelock',13,6);
  lock(c.head,[[side*.52,.65,.08],[side*.72,.10,.02],[side*.76,-.62,.14],[side*.57,-.90,.27]],[.10,.13,.11],[.11,.12,.055],'#c9ad40','Golden_outer_lock',10,5);
  lock(c.head,[[side*.015,.68,.47],[side*.23,.80,.48],[side*.42,.68,.47],[side*.52,.43,.42]],[.07,.125,.10],[.07,.08,.06],side<0?'#dfc258':'#d6b64a','Heart_shaped_hairline',7,6);
 }
 form(c.head,[[0,.89,.37],[-.13,.74,.50],[0,.64,.52],[.13,.74,.50]],[[0,1,2,3]],'#dbbd51','Widow_peak');
 const features=eyes(c.head,{skin,iris:'#737448',brow:'#99813c',sleepy:true});noseAndMouth(c.head,skin);
 piece(c.body,new T.CylinderGeometry(.176,.184,.095,12),'#b77c78',[0,-.36,0],[1,1,1],'Rose_choker');
 oval(c.body,'#e6c164',[0,-.8,.03],[.56,.31,.28],'Yellow_bodice',1);
 for(const side of [-1,1]){
  oval(c.body,'#eee4c8',[side*.46,-.80,-.02],[.27,.25,.25],'Cream_bolero',1);
  lock(c.body,[[side*.30,-.62,.06],[side*.15,-.70,.24],[0,-.75,.28]],[.09,.11,.015],[.06,.065,.015],'#f5ead2','White_neckline',5,5);
 }
 c.name='Blonde and rose choker';return finish(c,features);
}
export function createYarnDoll(){
 const skin='#edc4a9',c=base('Curly_yarn_doll','yarn-doll',skin,{round:true});
 oval(c.head,'#96883e',[0,.05,-.28],[.94,.89,.62],'Yarn_underlayer',2);
 for(const side of [-1,1]){
  oval(c.head,'#aa9848',[side*.8,.0,-.14],[.25,.59,.20],'Yarn_side_volume',2);
  oval(c.head,'#a99b49',[side*.69,-.53,-.14],[.25,.34,.20],'Yarn_lower_volume',1);
 }
 let seed=83457;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const palette=['#a99848','#b3a152','#c3b363','#9c8e41','#beac56'];
 for(let i=0;i<48;i++){
  const angle=i/48*Math.PI*2,side=Math.sin(angle),up=Math.cos(angle),r=.82+random()*.20;
  const x=side*r,y=up*.85+.07,z=.22+random()*.14,points=[];
  const length=.44+random()*.40,phase=random()*Math.PI*2;
  for(let j=0;j<8;j++){
   const t=j/7,wiggle=Math.sin(t*Math.PI*2.25+phase)*(.09+random()*.045);
   points.push([x+Math.cos(angle)*(t-.5)*length+side*wiggle,y-Math.sin(angle)*(t-.5)*length+up*wiggle,z+Math.cos(t*Math.PI*2.25+phase)*.09]);
  }
  lock(c.head,points,[.026,.068+random()*.022,.054,.02],[.027,.06,.046,.018],palette[i%palette.length],'Irregular_yarn_lock_'+i,10,5);
 }
 // Front fringe follows the crown, leaving the green eyes and face open.
 for(let i=0;i<9;i++){
  const x=(i-4)*.16,arch=.64+Math.sqrt(Math.max(0,1-(x/.9)**2))*.12;
  lock(c.head,[[x-.10,arch+.1,.31],[x-.14,arch-.02,.49],[x+.03,arch-.10,.54],[x+.09,arch+.02,.50]],[.046,.06,.042,.012],[.04,.045,.035,.01],palette[i%5],'Loose_front_curl',7,5);
 }
 const features=eyes(c.head,{skin,iris:'#859657',brow:'#91814c',round:true});noseAndMouth(c.head,skin,{round:true});
 oval(c.body,'#598269',[0,-.55,0],[.61,.37,.30],'Green_collar',1);
 piece(c.body,new T.CylinderGeometry(.24,.28,.34,12),'#668c60',[0,-.23,0],[1,1,1],'Ribbed_high_neck');
 for(let i=-3;i<=3;i++)line(c.body,[[i*.057,-.08,.246],[i*.065,-.39,.27]],i%2?'#a0a459':'#557c54',.014,2,'Collar_woven_rib');
 for(const side of [-1,1])lock(c.body,[[side*.4,-.43,.2],[side*.39,-.73,.28],[side*.38,-.94,.26]],[.037,.036,.035],[.025,.025,.025],'#917049','Brown_strap',4,4);
 line(c.body,[[-.10,-.61,.32],[.11,-.73,.34]],'#ae4936',.025,2,'Red_lace_A');
 line(c.body,[[.11,-.61,.32],[-.10,-.73,.34]],'#ba4c35',.025,2,'Red_lace_B');
 c.name='Curly yarn doll';return finish(c,features);
}
export const characterFactories=[createBobGirl,createBlondeGirl,createYarnDoll];
export function createTrio(){
 const root=new T.Group();root.name='Three_approved_character_busts';
 const rigs=characterFactories.map((factory,i)=>{
  const c=factory();c.root.position.set((i-1)*2.25,i===1?.045:0,0);root.add(c.root);return c;
 });
 return {root,rigs};
}
