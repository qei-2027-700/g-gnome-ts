import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder.js';
import {Scene} from '@babylonjs/core/scene.js';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import {Color3} from '@babylonjs/core/Maths/math.color.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';

// Shared drawbridge leaf. Raised faces in the 2-2 cockpit shots
// assets/reference/merc-meson-tower/2-2-asdfsadf.png and
// assets/reference/missions/2-2-sadfsfasdff.png.
// Local +X is the tip, x=0 is the hinge, the road top is y=0, and the road is centered on Z.
// Both broad faces carry the pattern, because the far leaf shows its underside.
// Slot insets and thickness are provisional. A separate lowered-road photo was not used.
// The road top stays on the hinge. Thickness hangs below it, so a lowered leaf is not a wall.

export function makeBridgeLeaf(scene:Scene,hinge:TransformNode,side:number,span:number,road:number){
 const leaf=new TransformNode('bridge-leaf',scene);leaf.parent=hinge;leaf.rotation.y=side>0?Math.PI:0;
 const paint=(name:string,hex:string)=>{
  const existing=scene.getMaterialByName(name) as StandardMaterial|null;
  if(existing)return existing;
  const material=new StandardMaterial(name,scene);
  material.diffuseColor=Color3.FromHexString(hex);
  material.specularColor=new Color3(.08,.08,.08);
  return material;
 };
 const frame=paint('bridge-leaf-frame','#8a847c'),dark=paint('bridge-leaf-dark','#1a1918'),red=paint('bridge-leaf-red','#a64b38'),blue=paint('bridge-leaf-blue','#24386a'),pale=paint('bridge-leaf-mark','#8eacd4'),lip=paint('bridge-leaf-lip','#c8bba8');
 const thick=Math.max(1.8,span*.14);
 const box=(name:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,material:StandardMaterial)=>{
  const mesh=MeshBuilder.CreateBox(name,{width:sx,height:sy,depth:sz},scene);
  mesh.position.set(x,y,z);mesh.material=material;mesh.parent=leaf;mesh.isPickable=false;return mesh;
 };
 box('bridge-leaf-slab',span/2,thick/2,0,span,thick,road,frame);
 const face=(name:string,x:number,z:number,sx:number,sz:number,material:StandardMaterial,proud=0)=>{
  const sy=.08,y=thick+.06+proud+sy/2;
  box(name,x,y,z,sx,sy,sz,material);
  box(name,x,-(.06+proud+sy/2),z,sx,sy,sz,material);
 };
 // From the hinge toward the tip: grey skirt, thin red, navy, rust field, thin lip.
 const skirt=span*.1,lowRed=span*.07,blueH=span*.34,redH=span*.42,gap=span*.015;
 const lowRedX=skirt+lowRed/2,blueX=skirt+lowRed+gap+blueH/2,redX=skirt+lowRed+gap+blueH+gap+redH/2;
 const margin=road*.055,field=road-margin*2;
 face('bridge-leaf-red',redX,0,redH*.94,field,red);
 const slotW=field*.62,slotH=redH*.18;
 face('bridge-leaf-slot',redX-redH*.18,0,slotH,slotW,dark,.06);
 face('bridge-leaf-slot',redX+redH*.18,0,slotH,slotW,dark,.06);
 face('bridge-leaf-blue',blueX,0,blueH*.94,field,blue);
 face('bridge-leaf-mark',blueX+blueH*.02,-field*.08,blueH*.32,field*.24,pale,.06);
 face('bridge-leaf-red',lowRedX,0,lowRed*.8,field,red);
 for(const z of [-1,1]){
  for(let i=0;i<3;i++)face('bridge-leaf-column',redX+(i-1)*redH*.28,z*(road/2-margin*.45),redH*.14,margin*.7,i===1?blue:dark,.02);
 }
 // Four corners of the raised face: a light bracket with a dark center. Both faces, since the far leaf shows its underside.
 const arm=Math.min(span*.09,road*.08),t=Math.max(.35,arm*.42);
 for(const [xEnd,xDir] of [[span*.06,1],[span*.94,-1]] as [number,number][]){
  for(const zDir of [-1,1]){
   const zEnd=zDir*(field/2+margin*.15);
   face('bridge-leaf-corner',xEnd+xDir*arm/2,zEnd,arm,t,lip,.1);
   face('bridge-leaf-corner',xEnd,zEnd-zDir*arm/2,t,arm,lip,.1);
   face('bridge-leaf-corner-mark',xEnd+xDir*t*.2,zEnd-zDir*t*.2,t*.55,t*.55,dark,.16);
  }
 }
 // Guardrails sit on the roadway (+Y) along both long edges. The bright top bar is the lit edge in the raised shots.
 const postH=Math.max(1.25,span*.06),railZ=road/2+.16,x0=span*.08,x1=span*.92,railLen=x1-x0;
 for(const z of [-1,1]){
  box('bridge-leaf-rail',(x0+x1)/2,thick+postH*.92,z*railZ,railLen,.14,.18,lip);
  box('bridge-leaf-rail-low',(x0+x1)/2,thick+postH*.46,z*railZ,railLen,.1,.14,dark);
  for(let i=0;i<4;i++)box('bridge-leaf-rail-post',x0+railLen*(i+.5)/4,thick+postH*.4,z*railZ,.16,postH*.8,.16,frame);
  for(const x of [span*.045,span*.955]){
   box('bridge-leaf-corner-post',x,thick+postH*.58,z*railZ,.42,postH*1.16,.42,frame);
   box('bridge-leaf-corner-cap',x,thick+postH*1.16+.05,z*railZ,.48,.1,.48,lip);
  }
 }
 box('bridge-leaf-tip',span+.05,thick/2,0,.1,thick*.96,road*.98,lip);
 for(let i=0;i<3;i++)box('bridge-leaf-groove',span+.11,thick/2,(i-1)*road*.22,.04,thick*.7,Math.max(.35,road*.015),dark);
 for(const z of [-1,1])box('bridge-leaf-edge',span/2,thick/2,z*(road/2+.05),span*.98,thick*.94,.1,frame);
 // Shift meshes, not the leaf origin. The hinge rotation must stay on the road edge.
 for(const mesh of leaf.getChildMeshes())mesh.position.y-=thick;
}
