import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {Scene} from '@babylonjs/core/scene.js';import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder.js';import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';import {Color3} from '@babylonjs/core/Maths/math.color.js';import type {MissionDefinition} from '../content/missions/types.ts';
import {makeBridgeControlBuilding} from './bridge-control-building.ts';
import {makeDarkenPowerPlant} from './darken-facilities.ts';
import {makeScorpFacility} from './scorp-facilities.ts';
export function makeBase(scene:Scene,mission:MissionDefinition){const material=(name:string,hex:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=Color3.Black();return m;};const base=mission.base;
 if(base){
  // Reference image: separate low facilities standing directly on grass.
  // Dimensions and the assignment of silhouettes to facility roles remain provisional.
  const armor=material('base-armor','#919b8d'),roofPaint=material('base-roof-paint','#a6a28a'),dark=material('base-trim','#32423d'),glass=material('base-windows','#466e68');
  const box=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,paint:StandardMaterial)=>{const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);mesh.position.set(x,y,z);mesh.material=paint;return mesh;};
  for(const [index,b] of base.buildings.entries()){
   const before=new Set(scene.meshes),id=b.id??`facility-${b.kind??'command'}-${index}`;
   if(base.faction==='scorp'&&(b.kind==='command'||b.kind==='power-plant'||b.kind==='shield-generator'||b.kind==='mine-control')){makeScorpFacility(scene,b,id);continue;}
   if(base.faction==='darken'&&b.kind==='power-plant'){makeDarkenPowerPlant(scene,b,id);continue;}
   if(b.kind==='bridge-control'){makeBridgeControlBuilding(scene,b,id);continue;}
   if(b.kind==='volcano'){makeVolcano(scene,b,id);continue;}
   if(b.kind==='vehicle-elevator'){drawVehicleElevator(scene,`facility-${id}`,b,id);continue;}
   const paint=b.color?material(`facility-${id}-armor`,b.color):armor;
   const name=b.kind==='comm-array'?'latlon-comm-array':b.kind==='power-plant'?'power-plant':b.kind==='citadel'?'citadel':b.kind==='mine-control'?'minefield-control':b.kind==='popup-turret-control'?'popup-turret-control':b.kind==='shield-generator'?'shield-generator':b.kind==='sweep-turret'?'sweep-turret':'command-center';
   if(b.visual==='pyramid-fortress'){
    const root=new TransformNode(`facility-${id}`,scene);root.metadata={facilityId:id};
    const fortress=MeshBuilder.CreateCylinder(`${name}-pyramid`,{height:b.height,diameterBottom:1,diameterTop:.16,tessellation:4},scene);
    fortress.rotation.y=Math.PI/4;fortress.scaling.set(b.width*Math.SQRT2,1,b.depth*Math.SQRT2);
    fortress.position.set(b.x,b.height/2,b.z);fortress.material=paint;fortress.metadata={facility:b.kind??'citadel',facilityId:b.id};fortress.parent=root;
    continue;
   }
   const body=box(name,b.width,b.height*.8,b.depth,b.x,b.height*.4,b.z,paint);body.metadata={facility:b.kind??'command',facilityId:b.id};
   const roof=MeshBuilder.CreateCylinder(`${name}-roof`,{height:b.height*.2,diameterTop:.82,diameterBottom:1,tessellation:4},scene);
   roof.rotation.y=Math.PI/4;roof.scaling.set(b.width*Math.SQRT2,1,b.depth*Math.SQRT2);roof.position.set(b.x,b.height*.9,b.z);roof.material=b.color?paint:roofPaint;
   const front=b.x+b.width/2;
   // Narrow window bands and support ribs, without warehouse shutters or a paved yard.
   const bays=b.kind==='mine-control'?10:5,spacing=b.depth/(bays+1);
   for(let i=1;i<=bays;i++){
    const z=b.z-b.depth/2+spacing*i;
    box(`${name}-window`,.12,b.height*.2,spacing*.65,front+.08,b.height*.55,z,glass);
    box(`${name}-rib`,.3,b.height*.68,.45,front+.1,b.height*.34,z-spacing*.46,dark);
   }
   box(`${name}-entry`,.18,b.height*.36,2.2,front+.12,b.height*.18,b.z,dark);
   if(b.kind==='command'){
    box('command-center-upper-band',b.width*.55,b.height*.12,b.depth*.48,b.x,b.height*.78,b.z,glass);
    box('command-center-upper-room',b.width*.42,b.height*.2,b.depth*.5,b.x,b.height*.82,b.z,armor);
    for(const side of [-1,1])for(const end of [-1,1]){
     box('command-center-roof-turret',2.2,b.height*.18,2.2,b.x+side*b.width*.36,b.height*.88,b.z+end*b.depth*.34,armor);
    }
    for(const offset of [-1,0,1])box('command-center-antenna',.22,b.height*.13,.22,b.x,b.height*.93,b.z+offset*b.depth*.15,dark);
   }else if(b.kind==='comm-array'){
    for(const side of [-1,1])box('latlon-transmitter-band',.3,b.height*.12,b.depth*.8,b.x+side*b.width*.5,b.height*.57,b.z,glass);
   }else if(b.kind==='shield-generator'){
    for(const side of [-1,1])box('shield-generator-emitter',b.width*.18,b.height*.35,b.depth*.45,b.x+side*b.width*.28,b.height*.9,b.z,glass);
   }else if(b.kind==='sweep-turret'){
    box('sweep-turret-gun',b.width*.2,b.height*.2,b.depth*.9,b.x,b.height*.85,b.z, dark);
   }else{
    // Compact control equipment stays within the shared building collision envelope.
    for(const side of [-1,1])box('minefield-control-roof-equipment',3,b.height*.1,4,b.x+side*b.width*.3,b.height*.92,b.z,dark);
   }
   const root=new TransformNode(`facility-${id}`,scene);root.metadata={facilityId:id};for(const mesh of scene.meshes)if(!before.has(mesh))mesh.parent=root;
  }
 }
 if(mission.vehicleElevator&&!base?.buildings.some(building=>building.kind==='vehicle-elevator'))drawVehicleElevator(scene,'vehicle-elevator',mission.vehicleElevator);
 if(mission.minefields?.length){const red=material('mine-area-red','#de1717');red.alpha=.65;red.disableLighting=true;red.emissiveColor=Color3.FromHexString('#e52720');const edge=material('mine-area-border','#fb3028');edge.emissiveColor=Color3.FromHexString('#9d1912');
 for(const field of mission.minefields){
  const before=new Set(scene.meshes);
  if(field.visual==='markers')for(const mine of field.mines){
   const mark=MeshBuilder.CreateGround('minefield-red-mark',{width:3.5,height:2.2},scene);
   mark.position.set(mine.x,.34,mine.z);mark.material=red;
  }else{
   const area=MeshBuilder.CreateGround('red-minefield',{width:field.width,height:field.depth},scene);area.position.set(field.x,.32,field.z);area.material=red;
   for(const side of [-1,1]){
    for(const [w,d,x,z] of [[field.width,.5,field.x,field.z+side*field.depth/2],[.5,field.depth,field.x+side*field.width/2,field.z]]){const border=MeshBuilder.CreateGround('minefield-border',{width:w,height:d},scene);border.position.set(x,.36,z);border.material=edge;}
    for(let i=0;i<9;i++){const post=MeshBuilder.CreateCylinder('minefield-warning-post',{height:1.4,diameter:.16,tessellation:4},scene);post.position.set(field.x-field.width/2+i*field.width/8,.7,field.z+side*field.depth/2);post.material=edge;}
   }
  }
  const root=new TransformNode(`minefield-${field.id}`,scene);for(const mesh of scene.meshes)if(!before.has(mesh))mesh.parent=root;
 }
 }
}
function drawVehicleElevator(scene:Scene,rootName:string,e:{x:number;z:number;width:number;depth:number},facilityId?:string){
 const material=(name:string,hex:string)=>{const found=scene.getMaterialByName(name) as StandardMaterial|null;if(found)return found;const paint=new StandardMaterial(name,scene);paint.diffuseColor=Color3.FromHexString(hex);paint.specularColor=Color3.Black();return paint;};
 const metal=material('vehicle-elevator-deck','#737977'),rim=material('vehicle-elevator-rim','#b9a76a'),shaft=material('vehicle-elevator-shaft','#303a37');
 const root=new TransformNode(rootName,scene);if(facilityId)root.metadata={facilityId};
 const deck=MeshBuilder.CreateBox('vehicle-elevator-deck',{width:e.width,height:.8,depth:e.depth},scene);deck.position.set(e.x,.4,e.z);deck.material=metal;deck.parent=root;if(facilityId)deck.metadata={facility:'vehicle-elevator',facilityId};
 for(const side of [-1,1]){
  const rail=MeshBuilder.CreateBox('vehicle-elevator-rail',{width:.8,height:1.2,depth:e.depth},scene);rail.position.set(e.x+side*e.width/2,.7,e.z);rail.material=rim;rail.parent=root;
  const track=MeshBuilder.CreateBox('vehicle-elevator-track',{width:1.4,height:.12,depth:e.depth*.8},scene);track.position.set(e.x+side*e.width*.28,.87,e.z);track.material=shaft;track.parent=root;
 }
}
function volcanoMaterial(scene:Scene,name:string,hex:string,emissive:boolean){
 const found=scene.getMaterialByName(name) as StandardMaterial|null;if(found)return found;
 const paint=new StandardMaterial(name,scene);paint.diffuseColor=Color3.FromHexString(hex);paint.specularColor=Color3.Black();
 if(emissive){paint.emissiveColor=Color3.FromHexString(hex);paint.disableLighting=true;}
 return paint;
}
// One cone for every faction. Rock and lava colors are medians from the union-assault behind view.
// The placement box is the collision. The cone stays inside it. Yaw turns the vent only.
function makeVolcano(scene:Scene,b:NonNullable<MissionDefinition['base']>['buildings'][number],id:string){
 const root=new TransformNode(`facility-${id}`,scene);root.position.set(b.x,0,b.z);root.rotation.y=b.yaw??0;root.metadata={facilityId:id};
 const rock=volcanoMaterial(scene,'volcano-rock','#3b372d',false),lava=volcanoMaterial(scene,'volcano-lava','#aa4d2d',true);
 const foot=Math.min(b.width,b.depth);
 const cone=MeshBuilder.CreateCylinder(`volcano-${id}`,{height:b.height,diameterBottom:foot*.86,diameterTop:foot*.16,tessellation:12,updatable:true},scene);
 const positions=cone.getVerticesData('position')!;
 for(let i=0;i<positions.length;i+=3){const x=positions[i]!,y=positions[i+1]!,z=positions[i+2]!,angle=Math.atan2(z,x),n=Math.sin(angle*5+y)*.06+Math.sin(angle*2-y*.4)*.04;positions[i]=x*(1+n);positions[i+2]=z*(1+n);}
 cone.updateVerticesData('position',positions);cone.createNormals(true);
 cone.scaling.set(b.width/foot,1,b.depth/foot);cone.position.y=b.height/2;cone.material=rock;cone.metadata={facility:'volcano',facilityId:id};cone.parent=root;
 const crater=MeshBuilder.CreateCylinder(`volcano-crater-${id}`,{height:b.height*.08,diameterBottom:foot*.28,diameterTop:foot*.14,tessellation:8},scene);
 crater.scaling.set(b.width/foot,1,b.depth/foot);crater.position.y=b.height*.96;crater.material=lava;crater.parent=root;
 const vent=MeshBuilder.CreateBox(`volcano-vent-${id}`,{width:b.width*.16,height:b.height*.42,depth:foot*.1},scene);
 vent.position.set(0,b.height*.58,b.depth*.2);vent.rotation.x=.45;vent.material=lava;vent.parent=root;
}
