import {DARKEN_INFANTRY_PALETTE,MERC_INFANTRY_PALETTE,SCORP_INFANTRY_PALETTE,UNION_INFANTRY_PALETTE} from '../content/infantry.ts';
import {weatheredArmor,mesonWeatheredArmor} from './vehicle-finish.ts';
import {initialCameraMode,REAR_CAMERA_DISTANCE_SCALE} from './camera-mode.ts';
import {isEmbarked} from '../simulation/infantry.ts';
import {makeBase} from './base.ts';
import {makeBridgeLeaf} from './bridge-leaf.ts';
import {makeFacilityRuin} from './facility-ruins.ts';
import {boulderTexture,grassTexture,snowTexture,volcanicTexture,overcastSky,rockyMountains} from './landscape.ts';
import {deckAltitude} from '../simulation/battlefield.ts';
import {DARKEN_ASV_PALETTE,DARKEN_ROCKET_PALETTE,DARKEN_TACTICAL_HIP_Y,DARKEN_TACTICAL_HIP_Z,DARKEN_TACTICAL_HUNCH,DARKEN_TACTICAL_SHIN,DARKEN_TACTICAL_THIGH,DARKEN_TACTICAL_TORSO_Y,MERC_TACTICAL_PALETTE,MERC_MESON_PALETTE,MERC_ROCKET_TOWER_PALETTE,SCORP_ASV_PALETTE,SCORP_SENTRY_SHIN,SCORP_SENTRY_SPLAY,SCORP_SENTRY_THIGH,SCORP_TACTICAL_SHIN,SCORP_TACTICAL_THIGH,SCORP_TOWER_PALETTE,VEHICLES,type Faction} from '../content/vehicles.ts';
// Register rendering extensions and shaders before the first frame, including dev reloads.
import '@babylonjs/core';
import '@babylonjs/core/Shaders/default.vertex.js';
import '@babylonjs/core/Shaders/default.fragment.js';
import '@babylonjs/core/Shaders/color.vertex.js';
import '@babylonjs/core/Shaders/color.fragment.js';
import {Engine} from '@babylonjs/core/Engines/engine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color.js';
import {Matrix,Quaternion,Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight.js';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight.js';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera.js';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder.js';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js';
import {Mesh} from '@babylonjs/core/Meshes/mesh.js';
import {GroundMesh} from '@babylonjs/core/Meshes/groundMesh.js';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer.js';
import {GAITS,legPose,INFANTRY_GAIT,infantryLegPose} from './locomotion.ts';
import {PARTS,type BodyPart} from '../simulation/parts.ts';
import {VISOM_GUIDANCE,INFANTRY_WEAPONS} from '../content/weapons.ts';
import {isLaser} from '../simulation/weapons.ts';
import {mercAssaultLegPose,scorpAssaultLegPose,unionAssaultLegPose,UNION_ASSAULT_FULL_STEP_SPEED,VEHICLE_SHAPES,FACILITY_WRECK,MERC_TACTICAL_RAID_MUZZLE,SCORP_TACTICAL_RAID_MUZZLES,SCORP_ROCKET_TOWER_PORTS,MERC_ROCKET_TOWER_PORTS,DARKEN_ROCKET_TOWER_PORTS} from '../content/vehicle-shapes.ts';
import {Simulation,isVehicle,isFacility,targetHeight,type SelectionTarget,type CombatTarget,type Unit,type GameEvent,type Point3} from '../simulation/simulation.ts';
import {riverDistance,riverFrameAtZ,riverSamples,terrainRivers} from '../content/missions/river.ts';
const GAUS30_BEAM_WIDTH=1.5;
const GAUS30_BEAM_THICKNESS=.035;
const RED_LASER='#ff2413';
const YELLOW_LASER='#ffe529';
const GREEN_LASER='#25ff43';
const LASER_CORE='#fff3df';
// RAID and FIL-30 share this slender red bolt. Provisional visible size.
const SLENDER_LASER={length:1.8,diameter:.1,tessellation:8,coreLength:1.65,coreDiameter:.035,coreTessellation:6,color:RED_LASER,coreColor:LASER_CORE} as const;
// TAR12 and HOMP11 share this diamond bolt. Only the shell color differs.
const DIAMOND_LASER={radius:.55,tessellation:4,coreRadius:.23,coreOffset:-.015,coreColor:LASER_CORE} as const;
const TAR12_LASER_COLOR=YELLOW_LASER;
const HOMP11_LASER_COLOR=YELLOW_LASER;
const isYellowLaser=(weapon?:string)=>weapon==='RUPP'||weapon==='TAR12'||weapon==='HOMP11';
function diamondLaserColor(weapon?:string){
  if(weapon==='TAR12')return TAR12_LASER_COLOR;
  if(weapon==='HOMP11')return HOMP11_LASER_COLOR;
  if(weapon==='RUPP')return YELLOW_LASER;
  if(weapon==='CETI'||weapon==='LRIP')return GREEN_LASER;
  return RED_LASER;
}
function laserMaterialName(hex:string){
  if(hex===RED_LASER)return 'laser-red';
  if(hex===YELLOW_LASER)return 'laser-yellow';
  if(hex===GREEN_LASER)return 'laser-green';
  return `laser-${hex}`;
}
const color=(hex:string)=>Color3.FromHexString(hex);
type Effect={mesh:Mesh;life:number;duration:number;kind:'beam'|'tracer'|'flash'|'smoke'|'blast'|'blood';velocity?:Vector3};
type PartVisual={meshes:Mesh[];paint:{material:StandardMaterial;base:Color3;glow:Color3}[];flash:number;smoke:number};
type SpiderLeg={side:number;front:number;upper:Mesh;lower:Mesh;foot:Mesh};
export function applyAssaultLegPose(kind:Unit['kind'],legs:readonly SpiderLeg[],phase=0,run=0){
 for(const leg of legs){
  const pose=kind==='scorp-assault'?scorpAssaultLegPose(leg.side,leg.front,phase,run):kind==='union-assault'?unionAssaultLegPose(leg.side,leg.front,phase,run):mercAssaultLegPose(leg.side,leg.front,phase,run);
  for(const [mesh,a,b] of [[leg.upper,pose.hip,pose.knee],[leg.lower,pose.foot,pose.knee]] as const){
   const from=new Vector3(a.x,a.y,a.z),to=new Vector3(b.x,b.y,b.z),delta=to.subtract(from);
   mesh.position.copyFrom(from.add(to).scale(.5));mesh.scaling.y=delta.length();
   if(kind==='union-assault'){
    // Width stays sideways. The segment pitches forward and back without rolling around itself.
    const y=delta.lengthSquared()>1e-8?delta.normalize():Vector3.Up(),lateral=new Vector3(1,0,0);
    let x=lateral.subtract(y.scale(Vector3.Dot(lateral,y)));if(x.lengthSquared()<1e-8)x=new Vector3(0,0,1);x.normalize();
    mesh.rotationQuaternion=Quaternion.RotationQuaternionFromAxis(x,y,Vector3.Cross(x,y));
   }else mesh.rotationQuaternion=Quaternion.FromUnitVectorsToRef(Vector3.Up(),delta.normalize(),new Quaternion());
  }
  leg.foot.position.set(pose.foot.x,pose.foot.y,pose.foot.z);
  if(kind==='union-assault'&&'footPitch' in pose){leg.foot.rotationQuaternion=null;leg.foot.rotation.set(pose.footPitch,0,0);}
 }
}
type Rig={spiderLegs?:SpiderLeg[];cannon?:TransformNode;root:TransformNode;torso:TransformNode;legs:TransformNode[];knees:TransformNode[];feet:TransformNode[];phase:number;run:number;lastX:number;lastZ:number;recoil:number;parts:Record<BodyPart,PartVisual>};
export function poseHawkWalk(rig:Rig,kind:Unit['kind'],phase:number,run:number){
 const profile=GAITS[kind],strength=Math.max(0,Math.min(1,run));
 if(kind==='merc-assault'||kind==='scorp-assault'||kind==='union-assault'){applyAssaultLegPose(kind,rig.spiderLegs??[],phase,strength);return;}
 if(!rig.legs.length)return;
 rig.root.position.y=-.55*strength+Math.abs(Math.sin(phase))*profile.bounce*(kind==='merc-tactical'?strength:Math.sqrt(strength));
 rig.root.rotation.x=profile.lean*strength;rig.root.rotation.z=Math.sin(phase)*(kind==='merc-tactical'?.055:.025)*strength;
 const height=VEHICLES[kind].height;
 rig.legs.forEach((leg,i)=>{const pose=legPose(kind,phase+i*Math.PI,strength,leg.position.y+rig.root.position.y,height);leg.rotation.x=pose.hip;rig.knees[i].rotation.x=pose.knee;rig.feet[i].rotation.x=pose.ankle;});
}
export const SOLDIER_PROPORTIONS={height:1.9,headHeight:1.9/8,hipHeight:INFANTRY_GAIT.upper+INFANTRY_GAIT.lower+INFANTRY_GAIT.sole} as const;
export const VEHICLE_DESTRUCTION={engulf:.85,burn:12,smokeEnd:15,clear:18} as const;
// Provisional look. Tongue heights are for visibility, not an original measurement.
export const MINEFIELD_BURN={flameCount:3,flameHeight:11,flameStep:3,flameWidth:2.3,smokeLife:3.8,smokeRise:7.2,smokeDiameter:4.4,smokeStart:2.4,sitesPerTick:6,controlFlame:1.7,controlSmokeLife:3.8,controlSmokeRise:6.4,controlSmokeDiameter:4.4} as const;
// Provisional airflow heave. Shake only from this airspeed (m/s); the hull stays clear of the ground at the 1.8 m cruise height.
export const AIP_HOVER_BOB_SPEED=40/3.6;
export const aipHoverBob=(time:number,x:number)=>Math.sin(time*22)*.16+Math.sin(time*47+x*.03)*.1;
export type SoldierRig={root:TransformNode;upper:TransformNode;legs:TransformNode[];knees:TransformNode[];ankles:TransformNode[];arms:TransformNode[];lastX:number;lastZ:number;phase:number;run:number;direction:number};
export function poseSoldierWalk(rig:SoldierRig,phase:number,run:number,direction=1){
 const strength=Math.max(0,Math.min(1,run)),bob=strength*(-.035+.012*Math.abs(Math.sin(phase*2)));
 rig.upper.rotation.set(.12*strength*direction,0,Math.sin(phase)*.035*strength);
 rig.legs.forEach((leg,i)=>{
  const pose=infantryLegPose(phase+i*Math.PI,strength,SOLDIER_PROPORTIONS.hipHeight+bob,direction);
  leg.rotation.x=pose.hip;rig.knees[i].rotation.x=pose.knee;rig.ankles[i].rotation.x=pose.ankle;
  rig.arms[i].rotation.x=Math.sin(phase+i*Math.PI)*strength*(i===0?.55:.22);
 });
 return bob;
}
type Destruction={age:number;smokeTimer:number;root:TransformNode;flames:Mesh[];mineFlames?:Mesh[];mineCursor?:number};
export function buildVehicleModel(scene:Scene,u:Unit,material:(name:string,hex:string,glow?:boolean)=>StandardMaterial):Rig {const spec=u.spec,scorp=u.kind==='scorp-asv',tower=spec.category==='tower';const root=new TransformNode(u.id,scene);const torso=new TransformNode('upper',scene);torso.parent=root;torso.position.y=spec.height*.6;
    const shell=material(`${u.id}-paint`,spec.color);const dark=material(`${u.id}-joints`,tower?SCORP_TOWER_PALETTE.dark:scorp?SCORP_ASV_PALETTE.black:u.kind==='merc-tactical'?MERC_TACTICAL_PALETTE.black:u.kind==='merc-sentry'?'#090d13':'#343d39');const glow=material(`${u.id}-visor`,tower?SCORP_TOWER_PALETTE.panel:scorp?SCORP_ASV_PALETTE.green:u.kind==='darken-sentry'?'#3d6ad4':u.kind==='merc-tactical'?MERC_TACTICAL_PALETTE.black:u.kind==='merc-sentry'?'#0d1722':'#1b252b');
    const unionTactical=u.kind==='union-tactical',union=u.kind==='union-sentry',merc=u.kind==='merc-sentry',darkenSentry=u.kind==='darken-sentry',scorpSentry=u.kind==='scorp-sentry',scorpTactical=u.kind==='scorp-tactical',darkenTactical=u.kind==='darken-tactical',heavy=u.kind.endsWith('-tactical'),shape=VEHICLE_SHAPES[u.kind];
    if(darkenTactical)torso.position.y=DARKEN_TACTICAL_TORSO_Y;
    const accent=material(`${u.id}-${heavy?'blue':'red'}-panels`,tower?SCORP_TOWER_PALETTE.ochre:scorp?SCORP_ASV_PALETTE.ochre:unionTactical?'#98463e':darkenTactical?'#b4231c':heavy?MERC_TACTICAL_PALETTE.blue:union?'#983f3b':darkenSentry?'#c4472c':'#813c3e');
    const darkenPod=darkenSentry?material(`${u.id}-green-weapon-pods`,'#4e6a2c'):null;
    const scorpCanopy=scorpSentry?material(`${u.id}-scorp-canopy`,'#3a4d86'):null,scorpChest=scorpSentry?material(`${u.id}-scorp-chest`,'#e0e3e6'):null,scorpArm=scorpSentry?material(`${u.id}-scorp-arm`,'#d4a23a'):null,scorpForearm=scorpSentry?material(`${u.id}-scorp-forearm`,'#9bb5a4'):null,scorpThigh=scorpSentry?material(`${u.id}-scorp-thigh`,'#c47830'):null,scorpShin=scorpSentry?material(`${u.id}-scorp-shin`,'#9bb5a4'):null,scorpFoot=scorpSentry?material(`${u.id}-scorp-foot`,'#f3f0e8'):null;
    const tdSilver=scorpTactical?material(`${u.id}-td-silver`,'#969f9e'):null,tdOrange=scorpTactical?material(`${u.id}-td-orange`,'#b8792d'):null,tdTeal=scorpTactical?material(`${u.id}-td-teal`,'#416f68'):null,tdFoot=scorpTactical?material(`${u.id}-td-foot`,'#d8ded9'):null;
    const tdBlue=scorpTactical?material(`${u.id}-td-blue`,'#5267a9'):null;
    const rampageGold=unionTactical?material(`${u.id}-rampage-gold`,'#b99757'):null;
    if(u.kind==='union-asv'){shell.diffuseColor=Color3.White();shell.diffuseTexture=weatheredArmor(scene);}
    if(unionTactical)shell.diffuseColor=Color3.FromHexString('#b4b5b0');
    const trim=material(`${u.id}-edge-panels`,tower?SCORP_TOWER_PALETTE.metal:scorp?SCORP_ASV_PALETTE.metal:darkenTactical?'#5e635c':heavy?MERC_TACTICAL_PALETTE.gray:'#a0a5a5');
    const box=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,mat:StandardMaterial,parent:TransformNode,part?:BodyPart)=>{const b=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);b.parent=parent;b.position.set(x,y,z);b.material=mat;if(part)b.metadata={bodyPart:part};return b;};
    const prism=(name:string,topW:number,botW:number,topD:number,botD:number,y0:number,y1:number,z:number,mat:StandardMaterial,parent:TransformNode,part?:BodyPart)=>{
      const mesh=new Mesh(name,scene),data=new VertexData(),a=topW/2,b=botW/2,c=topD/2,e=botD/2;
      data.positions=[-a,y1,z+c,a,y1,z+c,a,y1,z-c,-a,y1,z-c,-b,y0,z+e,b,y0,z+e,b,y0,z-e,-b,y0,z-e];
      const faces=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0],rev:number[]=[];
      for(let i=0;i<faces.length;i+=3)rev.push(faces[i],faces[i+2],faces[i+1]);
      data.indices=[...faces,...rev];data.normals=[];VertexData.ComputeNormals(data.positions,data.indices,data.normals);data.applyToMesh(mesh);mesh.convertToFlatShadedMesh();
      mesh.parent=parent;mesh.material=mat;if(part)mesh.metadata={bodyPart:part};return mesh;
    };
    let cannon:TransformNode|undefined;
    const extraMaterials:StandardMaterial[]=[];
    const legs:TransformNode[]=[],knees:TransformNode[]=[],feet:TransformNode[]=[],spiderLegs:SpiderLeg[]=[];
    if(spec.category==='hovercraft'){
      const {hull,cockpit}=shape;
      if(u.kind==='union-aip'){
        const armor=material(`${u.id}-union-armor`,'#d7d9d5');
        const edge=material(`${u.id}-union-edge`,'#595b58');
        const gold=material(`${u.id}-union-gold`,'#b4924d');
        const glass=material(`${u.id}-union-glass`,'#173c54');
        const fan=material(`${u.id}-union-fan`,'#494b47');
        extraMaterials.push(armor,edge,gold,glass,fan);
        const wing=(side:number,inset:boolean)=>{
          const outline=inset?[[1.4,1.55],[2.68,1.28],[2.84,-.32],[1.4,-1.58]]:[[1.03,2.2],[2.92,1.62],[3.2,-.55],[1.12,-2.18]];
          const thickness=inset?.025:.28;
          const mesh=new Mesh(inset?'union-wing-white':'union-wing',scene),data=new VertexData();
          data.positions=[...outline.flatMap(([x,z])=>[side*x,(x<1.5?-.16:-.8)+(inset?.04:0),z]),...outline.flatMap(([x,z])=>[side*x,(x<1.5?-.16:-.8)+(inset?.04:0)-thickness,z])];
          const faces=[0,1,2,0,2,3,7,6,5,7,5,4,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0],reverse:number[]=[];
          for(let i=0;i<faces.length;i+=3)reverse.push(faces[i],faces[i+2],faces[i+1]);
          data.indices=[...faces,...reverse];data.normals=[];VertexData.ComputeNormals(data.positions,data.indices,data.normals);data.applyToMesh(mesh);mesh.parent=torso;mesh.material=armor;mesh.metadata={bodyPart:'hull'};
        };
        box('union-center-hull',2.45,.62,4.15,0,-.72,.05,armor,torso,'hull');
        box('union-center-keel',1.65,.3,3.4,0,-1.12,.1,edge,torso,'hull');
        for(const side of [-1,1]){
          wing(side,false);wing(side,true);
          const face=new Mesh('union-wing-front-white',scene),faceData=new VertexData();
          faceData.positions=[[1.92,-.18,2.28],[2.93,-.48,1.82],[2.9,-.78,1.83],[1.92,-.54,2.29]].flatMap(([x,y,z])=>[side*x,y,z]);
          faceData.indices=side>0?[2,1,0,3,2,0]:[0,1,2,0,2,3];faceData.normals=[];VertexData.ComputeNormals(faceData.positions,faceData.indices,faceData.normals);faceData.applyToMesh(face);face.parent=torso;face.material=armor;face.metadata={bodyPart:'hull'};
          box('union-wing-gold-band',1.3,.12,.4,side*1.95,-.22,-1.05,gold,torso,'hull');
          const rotor=MeshBuilder.CreateCylinder('union-front-rotor',{height:.16,diameter:1.05,tessellation:12},scene);
          rotor.parent=torso;rotor.rotation.x=Math.PI/2;rotor.position.set(side*1.48,-.58,2.13);rotor.material=fan;rotor.metadata={bodyPart:'hull'};
          const rim=MeshBuilder.CreateTorus('union-front-rotor-rim',{diameter:1.13,thickness:.1,tessellation:12},scene);
          rim.parent=torso;rim.rotation.x=Math.PI/2;rim.position.set(side*1.48,-.58,2.23);rim.material=edge;rim.metadata={bodyPart:'hull'};
          box('union-weapon-housing',.42,.28,1.4,side*2.65,-.28,.35,edge,torso,side<0?'leftWeapon':'rightWeapon');
          box('union-weapon-muzzle',.29,.16,.2,side*2.65,-.28,1.15,dark,torso,side<0?'leftWeapon':'rightWeapon');
          const nozzle=MeshBuilder.CreateCylinder('aip-rear-nozzle',{height:.22,diameter:.9,tessellation:16},scene);
          nozzle.parent=torso;nozzle.rotation.x=Math.PI/2;nozzle.position.set(side*.9,-.7,-2.15);nozzle.material=fan;nozzle.metadata={bodyPart:'hull'};
          box('union-rear-red-panel',.16,.08,.55,side*1.1,-.12,-1.55,accent,torso,'hull');
        }
        box('union-cockpit-base',1.55,.44,2.25,0,-.22,.45,armor,torso,'cockpit');
        prism('union-cockpit-roof',.78,1.5,1.05,1.8,-.02,.55,.18,armor,torso,'cockpit');
        box('union-front-window',.88,.43,.08,0,.02,1.55,glass,torso,'cockpit');
        box('union-window-sill',1.1,.1,.16,0,-.26,1.6,edge,torso,'cockpit');
        box('union-roof-gold',1.4,.12,.4,0,.38,-.55,gold,torso,'cockpit');
      }else{
      // A low faceted diamond: the supplied tower view shows pointed shoulders, not a square platform.
      const platform=new Mesh('aip-diamond-platform',scene),data=new VertexData();
      const points=[[0,hull.y+hull.h/2,0],[-hull.w/2,hull.y-.1,0],[0,hull.y-.1,hull.d/2],[hull.w/2,hull.y-.1,0],[0,hull.y-.1,-hull.d/2],[0,hull.y-hull.h/2,0]];
      const faces=[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]],positions:number[]=[],indices:number[]=[];
      for(const face of faces){const start=positions.length/3;for(const index of face)positions.push(...points[index]);indices.push(start,start+1,start+2);}
      data.positions=positions;data.indices=indices;data.normals=[];VertexData.ComputeNormals(positions,indices,data.normals);data.applyToMesh(platform);platform.parent=torso;platform.material=shell;platform.metadata={bodyPart:'hull'};
      const canopy=MeshBuilder.CreateCylinder('aip-cockpit',{height:cockpit.h,diameterTop:.28,diameterBottom:1,tessellation:4},scene);canopy.parent=torso;canopy.bakeTransformIntoVertices(Matrix.RotationY(Math.PI/4));canopy.scaling.set(cockpit.w*Math.SQRT2,1,cockpit.d*Math.SQRT2);canopy.position.set(0,cockpit.y,cockpit.z);canopy.material=dark;canopy.metadata={bodyPart:'cockpit'};

      for(const side of [-1,1]){box('aip-pod',.5,.5,2.4,side*2,-.2,0,shell,torso,'hull');box('aip-gun',.7,.7,2.7,side*2.4,.1,1,dark,torso,side<0?'leftWeapon':'rightWeapon');}
      }
     }else if(u.kind==='scorp-assault'){
      const {hull,cockpit,weapon,spider}=VEHICLE_SHAPES['scorp-assault'];
      const olive=material(`${u.id}-assault-olive`,'#68765a'),bronze=material(`${u.id}-assault-bronze`,'#9c7936'),yellow=material(`${u.id}-assault-canopy`,'#b7a343'),joint=material(`${u.id}-assault-joint`,'#555a4b');
      const body=MeshBuilder.CreateCylinder('scorp-assault-hull',{height:hull.h,diameterTop:.78,diameterBottom:1,tessellation:6},scene);body.parent=torso;body.scaling.set(hull.w,1,hull.d);body.position.set(0,hull.y,hull.z);body.material=olive;body.metadata={bodyPart:'hull'};
      const wedge=(name:string,rear:{w:number;bottom:number;top:number;z:number},front:{w:number;bottom:number;top:number;z:number},material:StandardMaterial)=>{
       const mesh=new Mesh(name,scene),data=new VertexData();
       data.positions=[-rear.w/2,rear.bottom,rear.z,rear.w/2,rear.bottom,rear.z,rear.w/2,rear.top,rear.z,-rear.w/2,rear.top,rear.z,-front.w/2,front.bottom,front.z,front.w/2,front.bottom,front.z,front.w/2,front.top,front.z,-front.w/2,front.top,front.z];
       data.indices=[0,2,1,0,3,2,4,5,6,4,6,7,0,4,7,0,7,3,1,2,6,1,6,5,3,7,6,3,6,2,0,1,5,0,5,4];
       data.normals=[];VertexData.ComputeNormals(data.positions,data.indices,data.normals);data.applyToMesh(mesh);mesh.parent=torso;mesh.material=material;mesh.metadata={bodyPart:'cockpit'};return mesh;
      };
      wedge('scorp-assault-prow',{w:1.85,bottom:-1.9,top:-.5,z:-.5},{w:.85,bottom:-1.75,top:-1.1,z:4.45},shell);
      wedge('scorp-assault-canopy',{w:1.3,bottom:-.48,top:-.36,z:.55},{w:.6,bottom:-1.04,top:-.92,z:3.8},yellow);
      box('scorp-assault-canopy-rear',cockpit.w,.2,.6,0,cockpit.y+.38,cockpit.z-1.3,olive,torso,'cockpit');
      box('scorp-assault-spine',.72,.45,2.5,0,hull.y+.57,-.55,bronze,torso,'hull');
      box('scorp-assault-gun-base',.7,.85,.75,0,weapon.y-.95,weapon.z,bronze,torso,'hull');
      const neck=MeshBuilder.CreateCylinder('scorp-assault-gun-neck',{height:1.5,diameterTop:.31,diameterBottom:.65,tessellation:6},scene);neck.parent=torso;neck.position.set(0,weapon.y-.2,weapon.z);neck.rotation.x=-.32;neck.material=joint;neck.metadata={bodyPart:'hull'};
      box('scorp-assault-gun-shroud',1.1,.65,1.5,0,weapon.y+.1,weapon.z,olive,torso,'leftWeapon');
      for(const side of [-1,1]){
       box('scorp-assault-gun-pod',weapon.w,weapon.h,weapon.d,side*weapon.x,weapon.y,weapon.z,olive,torso,side<0?'leftWeapon':'rightWeapon');
       box('scorp-assault-gun-muzzle',weapon.w*.45,weapon.h*.48,.3,side*weapon.x,weapon.y,weapon.z+weapon.d/2,dark,torso,side<0?'leftWeapon':'rightWeapon');
       for(const position of [-1,0,1]){
        const part:BodyPart=side<0?'leftLeg':'rightLeg';
        box('scorp-assault-hip',.58,.33,.7,side*spider.hipX,spider.hipY,position*spider.hipZ,bronze,root,part);
        const upper=MeshBuilder.CreateCylinder('scorp-assault-upper-leg',{height:1,diameterTop:spider.upperWidth*.8,diameterBottom:spider.upperWidth,tessellation:5},scene);upper.parent=root;upper.material=olive;upper.metadata={bodyPart:part};
        const lower=MeshBuilder.CreateCylinder('scorp-assault-lower-leg',{height:1,diameterTop:spider.lowerWidth,diameterBottom:.07,tessellation:5},scene);lower.parent=root;lower.material=dark;lower.metadata={bodyPart:part};
        const foot=box('scorp-assault-foot',.17,.16,.42,0,0,0,dark,root,part);spiderLegs.push({side,front:position,upper,lower,foot});
       }
      }
     }else if(u.kind==='merc-assault'){
      const {hull,cockpit,weapon,spider}=VEHICLE_SHAPES['merc-assault'];shell.diffuseColor=Color3.FromHexString('#c6c7c2');accent.diffuseColor=Color3.FromHexString('#5863a1');dark.diffuseColor=Color3.FromHexString('#303335');
      const body=MeshBuilder.CreateCylinder('assault-low-hull',{height:hull.h,diameterTop:.65,diameterBottom:1,tessellation:4},scene);body.parent=torso;body.bakeTransformIntoVertices(Matrix.RotationY(Math.PI/4));body.scaling.set(hull.w*Math.SQRT2,1,hull.d*Math.SQRT2);body.position.set(0,hull.y,hull.z);body.material=shell;body.metadata={bodyPart:'hull'};
      box('assault-cockpit',cockpit.w,cockpit.h,cockpit.d,0,cockpit.y,cockpit.z,shell,torso,'cockpit');
      box('assault-blue-roof',cockpit.w+.1,.18,cockpit.d+.1,0,cockpit.y+cockpit.h/2,cockpit.z,accent,torso,'cockpit');
      box('assault-front-window',cockpit.w*.82,.55,.09,0,cockpit.y,cockpit.z+cockpit.d/2+.05,dark,torso,'cockpit');
      for(const side of [-1,1]){
       box('assault-side-window',.08,.55,cockpit.d*.8,side*(cockpit.w/2+.05),cockpit.y,cockpit.z,dark,torso,'cockpit');
       box('assault-weapon',weapon.w,weapon.h,weapon.d,side*weapon.x,weapon.y,weapon.z,accent,torso,side<0?'leftWeapon':'rightWeapon');
       for(const front of [-1,1]){
        const part:BodyPart=side<0?'leftLeg':'rightLeg';
        const upper=MeshBuilder.CreateBox('assault-upper-leg',{width:spider.upperWidth,height:1,depth:spider.upperWidth},scene);upper.parent=root;upper.material=trim;upper.metadata={bodyPart:part};
        for(let rib=0;rib<6;rib++)box('assault-leg-rib',spider.upperWidth*1.12,.035,spider.upperWidth*1.12,0,-.4+rib*.16,0,shell,upper,part);
        const lower=MeshBuilder.CreateCylinder('assault-lower-leg',{height:1,diameterTop:spider.lowerWidth,diameterBottom:.09,tessellation:4},scene);lower.parent=root;lower.material=dark;lower.metadata={bodyPart:part};
        const foot=box('assault-foot',.45,.2,.65,0,0,0,dark,root,part);spiderLegs.push({side,front,upper,lower,foot});
       }
      }
     }else if(u.kind==='union-assault'){
      const {hull,cockpit,weapon,spider}=VEHICLE_SHAPES['union-assault'];
      shell.diffuseColor=Color3.FromHexString('#d5d6d1');accent.diffuseColor=Color3.FromHexString('#9c2e2e');dark.diffuseColor=Color3.FromHexString('#2c3130');trim.diffuseColor=Color3.FromHexString('#8d908b');
      box('union-assault-hull',hull.w,hull.h,hull.d,0,hull.y,hull.z,shell,torso,'hull');
      box('union-assault-withers',hull.w*.55,.28,hull.d*.22,0,hull.y+hull.h/2-.02,hull.z-.15,shell,torso,'hull');
      box('union-assault-cockpit',cockpit.w,cockpit.h,cockpit.d,0,cockpit.y,cockpit.z,shell,torso,'cockpit');
      box('union-assault-window',cockpit.w*.55,.5,.1,0,cockpit.y+cockpit.h*.36,cockpit.z+cockpit.d/2,dark,torso,'cockpit');
      box('union-assault-snout',cockpit.w*.72,cockpit.h*.32,1.25,0,cockpit.y-cockpit.h*.3,cockpit.z+cockpit.d/2+.32,shell,torso,'cockpit');
      for(const side of [-1,1]){
       box('union-assault-weapon',weapon.w,weapon.h,weapon.d,side*weapon.x,weapon.y,weapon.z,dark,torso,side<0?'leftWeapon':'rightWeapon');
       box('union-assault-muzzle',weapon.w*.7,weapon.h*.7,.16,side*weapon.x,weapon.y,weapon.z+weapon.d/2,accent,torso,side<0?'leftWeapon':'rightWeapon');
       for(const front of [-1,1]){
        const part:BodyPart=side<0?'leftLeg':'rightLeg',rest=unionAssaultLegPose(side,front);
        box('union-assault-hip',1.55,1.15,1.55,rest.hip.x,rest.hip.y,rest.hip.z,accent,root,part);
        const upper=MeshBuilder.CreateBox('union-assault-upper-leg',{width:spider.upperWidth,height:1,depth:spider.upperWidth*.85},scene);upper.parent=root;upper.material=accent;upper.metadata={bodyPart:part};
        box('union-assault-leg-band',spider.upperWidth*1.08,.14,spider.upperWidth*.95,0,.12,0,shell,upper,part);
        const lower=MeshBuilder.CreateCylinder('union-assault-lower-leg',{height:1,diameterTop:spider.lowerWidth,diameterBottom:spider.lowerWidth*.72,tessellation:6},scene);lower.parent=root;lower.material=accent;lower.metadata={bodyPart:part};
        const foot=box('union-assault-foot',1.15,.32,1.45,0,0,0,trim,root,part);spiderLegs.push({side,front,upper,lower,foot});
       }
      }
    }else if(u.kind==='merc-cruiser'){
      const shape=VEHICLE_SHAPES['merc-cruiser'];box('cruiser-hull',2.4,2,2.8,0,1.4,0,shell,torso,'hull');box('cruiser-cockpit',2,2.6,2.4,0,3.2,0,glow,torso,'cockpit');
      for(const side of [-1,1]){box('cruiser-gun',.6,.6,2.4,side*.9,2.6,1.3,trim,torso,side<0?'leftWeapon':'rightWeapon');for(const front of [-1,1]){const leg=MeshBuilder.CreateTube('cruiser-leg',{path:[new Vector3(side*1,9,front),new Vector3(side*shape.legX,7,front*3.2),new Vector3(side*shape.legX,.1,front*3.2)],radius:.18,tessellation:5},scene);leg.parent=root;leg.material=trim;leg.metadata={bodyPart:side<0?'leftLeg':'rightLeg'};}}
    }else if(u.kind==='scorp-meson-tower'){
      const {hull,cockpit,weapon}=shape;
      const column=MeshBuilder.CreateCylinder('scorp-meson-column',{height:hull.h,diameterTop:hull.w,diameterBottom:hull.w*.65,tessellation:8},scene);column.parent=root;column.position.y=hull.h/2;column.material=shell;column.metadata={bodyPart:'hull'};
      const upper=MeshBuilder.CreateCylinder('scorp-meson-upper',{height:2.75,diameterTop:6.25,diameterBottom:5.1,tessellation:8},scene);upper.parent=root;upper.position.y=8.02;upper.material=glow;upper.metadata={bodyPart:'hull'};
      for(const side of [-1,1]){
       box('scorp-meson-upper-panel',1.9,2.05,.14,side*1.18,7.85,3.05,shell,root,'hull');
       box('scorp-meson-upper-seam',.16,2.35,.12,side*2.36,7.9,3.03,dark,root,'hull');
      }
      const roof=MeshBuilder.CreateCylinder('scorp-meson-roof',{height:.48,diameterTop:5.8,diameterBottom:7.75,tessellation:4},scene);roof.parent=torso;roof.rotation.y=Math.PI/4;roof.position.y=cockpit.y;roof.material=trim;roof.metadata={bodyPart:'cockpit'};
      box('scorp-meson-gun-socket',1.6,1.05,2,0,3.82,0,glow,torso,'cockpit');
      for(const side of [-1,1])for(const x of [.38,1.15,1.92,2.69])box('scorp-meson-roof-rim',.63,.34,.45,side*x,9.62,3.0,accent,root,'cockpit');
      for(const side of [-1,1]){
       for(const y of [1.6,2.65,3.7,4.75])box('scorp-meson-ochre-stripe',.45,.68,.13,side*1.45,y,2.42,accent,root,'hull');
       const brace=MeshBuilder.CreateCylinder('scorp-meson-brace',{height:5.1,diameterTop:.64,diameterBottom:1.55,tessellation:4},scene);brace.parent=root;brace.position.set(side*3.05,2.65,0);brace.rotation.z=side*.3;brace.scaling.z=.7;brace.material=trim;brace.metadata={bodyPart:side<0?'leftLeg':'rightLeg'};
       box('scorp-meson-brace-inset',.24,2.6,.14,side*2.45,3.9,.48,accent,root,side<0?'leftLeg':'rightLeg');
      }
      // One thin barrel so the roof reads as a single GAUS. Length is this tower's prototype.
      cannon=new TransformNode(`scorp-meson-cannon-pivot-${u.id}`,scene);cannon.parent=torso;cannon.position.y=weapon.y;
      box('scorp-meson-gun-housing',.62,.36,.5,0,0,weapon.z-weapon.d/2+.2,glow,cannon,'leftWeapon');
      box('scorp-meson-cannon',weapon.w,weapon.h,weapon.d,0,0,weapon.z,trim,cannon,'leftWeapon');
      box('scorp-meson-muzzle',.26,.18,.1,0,0,weapon.z+weapon.d/2,dark,cannon,'leftWeapon');
    }else if(u.kind==='merc-meson-tower'||u.kind==='darken-meson-tower'){
      const {hull,cockpit,roof,weapon,support}=VEHICLE_SHAPES['merc-meson-tower'];
      const metal=material(`${u.id}-meson-metal`,MERC_MESON_PALETTE.metal),rim=material(`${u.id}-meson-rim`,MERC_MESON_PALETTE.rim),red=material(`${u.id}-meson-red`,MERC_MESON_PALETTE.red);
      metal.diffuseTexture=mesonWeatheredArmor(scene);shell.diffuseTexture=mesonWeatheredArmor(scene,true);dark.diffuseColor=color(MERC_MESON_PALETTE.dark);
      // merc-mison.png: broad navy bowl, narrow waist, flared weathered pedestal and single roof cannon.
      const base=MeshBuilder.CreateCylinder('meson-pedestal',{height:hull.h,diameterTop:hull.w*.56,diameterBottom:hull.w,tessellation:8},scene);base.parent=root;base.position.y=hull.h/2;base.material=metal;base.metadata={bodyPart:'hull'};
      const facetScale=1/Math.cos(Math.PI/8),head=MeshBuilder.CreateCylinder('meson-head',{height:cockpit.h,diameterTop:1,diameterBottom:.44,tessellation:8},scene);head.bakeTransformIntoVertices(Matrix.RotationY(Math.PI/8));head.parent=torso;head.scaling.set(cockpit.w*facetScale,1,cockpit.d*facetScale);head.position.y=cockpit.y;head.material=shell;head.metadata={bodyPart:'cockpit'};
      const lip=MeshBuilder.CreateCylinder('meson-head-rim',{height:.2,diameter:1,tessellation:8},scene);lip.bakeTransformIntoVertices(Matrix.RotationY(Math.PI/8));lip.parent=torso;lip.scaling.set(cockpit.w*facetScale,1,cockpit.d*facetScale);lip.position.y=cockpit.y+cockpit.h/2;lip.material=rim;lip.metadata={bodyPart:'cockpit'};
      const cap=MeshBuilder.CreateCylinder('meson-roof-cap',{height:roof.h,diameterTop:.35,diameterBottom:1,tessellation:6},scene);cap.parent=torso;cap.scaling.set(roof.w,1,roof.d);cap.position.set(0,roof.y,roof.z);cap.material=metal;cap.metadata={bodyPart:'cockpit'};
      for(let i=0;i<13;i++)box('meson-upper-vent',.065,.38,.05,(i-6)*.2,cockpit.y+cockpit.h/2-.38,cockpit.d/2-.18,dark,torso,'cockpit');
      for(let i=0;i<9;i++){const theta=(i-4)*.21,rivet=MeshBuilder.CreateSphere('meson-head-fastener',{diameter:.12,segments:4},scene);rivet.parent=torso;rivet.position.set(Math.sin(theta)*cockpit.w*.305,cockpit.y-.7,Math.cos(theta)*cockpit.d*.305);rivet.material=metal;rivet.metadata={bodyPart:'cockpit'};}
      const taper=(hull.w-hull.w*.56)/2/hull.h;
      for(const [y,height] of [[2,.7],[2.85,1]] as const){const mark=box('meson-pedestal-red-mark',.68,height,.045,-.38,y,hull.w/2-taper*y+.03,red,root,'hull');mark.rotation.x=-Math.atan(taper);}
      box('meson-pedestal-hatch',.72,.62,.08,0,4.85,hull.w/2-taper*4.85+.025,dark,root,'hull');
      for(const side of [-1,1]){const seam=box('meson-pedestal-seam',.07,4.7,.035,side*.86,2.6,hull.w/2-taper*2.6+.015,rim,root,'hull');seam.rotation.x=-Math.atan(taper);}
      // One thin barrel on the bowl. Shorter than the Scorp gun, and not the Union roof stub.
      cannon=new TransformNode(`meson-cannon-pivot-${u.id}`,scene);cannon.parent=torso;cannon.position.y=weapon.y;
      box('meson-cannon-housing',.55,.34,.42,0,0,weapon.z-weapon.d/2+.16,metal,cannon,'leftWeapon');
      box('meson-cannon',weapon.w,weapon.h,weapon.d,0,0,weapon.z,metal,cannon,'leftWeapon');
      box('meson-muzzle',.3,.22,.08,0,0,weapon.z+weapon.d/2,dark,cannon,'leftWeapon');
      const foot=MeshBuilder.CreateCylinder('meson-foot',{height:support.h,diameterTop:support.w*.95,diameterBottom:support.w,tessellation:8},scene);foot.parent=root;foot.position.y=support.y;foot.material=metal;foot.metadata={bodyPart:'leftLeg'};
      torso.rotation.y=u.aim;
    }else if(u.kind.endsWith('-popup-turret')||u.kind.endsWith('-sweep-turret')){
      const {hull,cockpit,weapon}=shape;
      const socket=MeshBuilder.CreateCylinder('popup-turret-socket',{height:.55,diameter:4.3,tessellation:8},scene);socket.parent=root;socket.position.y=.28;socket.material=trim;socket.metadata={bodyPart:'hull'};
      box('popup-turret-column',hull.w,hull.h,hull.d,0,hull.y,0,shell,torso,'hull');
      box('popup-turret-head',cockpit.w,cockpit.h,cockpit.d,0,cockpit.y,0,accent,torso,'cockpit');
      if(u.kind.endsWith('-sweep-turret')){
        for(const side of [-1,1] as const){
          const part:BodyPart=side<0?'leftWeapon':'rightWeapon';
          box('popup-turret-gun',weapon.w,weapon.h,weapon.d,side*weapon.x,weapon.y,weapon.z,dark,torso,part);
          box('popup-turret-muzzle',weapon.w*.7,weapon.h*.7,.18,side*weapon.x,weapon.y,weapon.z+weapon.d/2,glow,torso,part);
        }
      }else{
        box('popup-turret-gun',weapon.w,weapon.h,weapon.d,0,weapon.y,weapon.z,dark,torso,'leftWeapon');
        box('popup-turret-muzzle',weapon.w*.7,weapon.h*.7,.18,0,weapon.y,weapon.z+weapon.d/2,glow,torso,'leftWeapon');
      }
    }else if(u.kind==='union-rocket-tower'||u.kind==='union-meson-tower'){
      const meson=u.kind==='union-meson-tower';
      const origin=spec.height*.6;
      const concrete=material(`${u.id}-union-concrete`,'#a7aaa6');
      const pale=material(`${u.id}-union-pale`,'#c9cbc6');
      const red=material(`${u.id}-union-red`,'#9f241e');
      const window=material(`${u.id}-union-window`,'#1b201e');
      extraMaterials.push(concrete,pale,red,window);
      // Both Union cards are near frontal views. Depth and rear details are provisional.
      prism('union-tower-foot',4.8,6,4.6,5.8,.15-origin,3.45-origin,0,concrete,torso,'hull');
      box('union-tower-shaft',4.8,4.4,4.6,0,5.55-origin,0,pale,torso,'hull');
      box('union-tower-waist-band',5.2,.42,4.95,0,4.25-origin,0,red,torso,'hull');
      box('union-tower-waist-cap',5.15,.18,4.9,0,7.72-origin,0,red,torso,'hull');
      prism('union-tower-head',5.75,6.4,5.25,5.85,7.78-origin,10.9-origin,0,pale,torso,'cockpit');
      box('union-tower-roof',6.55,.32,6,0,10.9-origin,0,red,torso,'cockpit');
      for(const side of [-1,1]){
        const part:BodyPart=side<0?'leftWeapon':'rightWeapon';
        box('union-tower-head-corner',.36,2.85,.36,side*3.05,9.25-origin,2.72,red,torso,'cockpit');
        box('union-tower-shaft-corner',.22,4.15,.22,side*2.42,5.55-origin,2.34,red,torso,'hull');
        if(!meson){
          box('union-tower-rack',1.25,1.5,.18,side*1.37,6.75-origin,2.43,concrete,torso,part);
          box('union-tower-rack-mouth',.94,.3,.035,side*1.37,7.2-origin,2.55,red,torso,part);
        }
        box('union-tower-base-slit',.15,1.45,.025,side*2.12,2.35-origin,2.72,window,torso,'hull');
      }
      for(const x of [-1.9,0,1.9]){
        box('union-tower-window',.78,.43,.025,x,9.36-origin,2.82,window,torso,'cockpit');
        box('union-tower-window-brow',1,.14,.09,x,9.68-origin,2.8,concrete,torso,'cockpit');
      }
      box('union-tower-door-frame',1.35,2,.07,0,1.15-origin,2.92,red,torso,'hull');
      box('union-tower-door',.9,1.78,.04,0,1.06-origin,2.97,window,torso,'hull');
      if(meson){
        box('union-meson-mid',1.2,.9,.42,0,6.6-origin,2.5,concrete,torso,'hull');
        const weapon=VEHICLE_SHAPES['union-meson-tower'].weapon,reach=weapon.z+weapon.d/2;
        cannon=new TransformNode(`union-meson-cannon-pivot-${u.id}`,scene);cannon.parent=torso;cannon.position.y=weapon.y;
        box('union-meson-housing',weapon.w,weapon.h,1.05,0,0,reach-.7-1.05/2,concrete,cannon,'leftWeapon');
        box('union-meson-cannon',.48,.36,.7,0,0,reach-.35,pale,cannon,'leftWeapon');
        box('union-meson-muzzle',.42,.3,.08,0,0,reach-.04,dark,cannon,'leftWeapon');
      }else{
        box('union-tower-antenna-base',.9,.55,.9,0,11.23-origin,0,trim,torso,'cockpit');
        box('union-tower-antenna',.22,.8,.22,0,11.8-origin,0,dark,torso,'cockpit');
      }
    }else if(u.kind==='darken-rocket-tower'){
      const gold=material(`${u.id}-darken-rocket-gold`,DARKEN_ROCKET_PALETTE.gold);
      const goldDeep=material(`${u.id}-darken-rocket-gold-deep`,DARKEN_ROCKET_PALETTE.goldDeep);
      const metal=material(`${u.id}-darken-rocket-metal`,DARKEN_ROCKET_PALETTE.metal);
      const recess=material(`${u.id}-darken-rocket-recess`,DARKEN_ROCKET_PALETTE.recess);
      const blue=material(`${u.id}-darken-rocket-blue`,DARKEN_ROCKET_PALETTE.blue);
      const pale=material(`${u.id}-darken-rocket-pale`,DARKEN_ROCKET_PALETTE.pale);
      extraMaterials.push(gold,goldDeep,metal,recess,blue,pale);
      // Front card only. Depth is a prototype so the tower has volume. The face stays on the placed yaw.
      prism('darken-rocket-base',4,9.1,2.5,5.6,.12,6.4,0,gold,root,'hull');
      prism('darken-rocket-waist',5.3,4,3.3,2.5,6.4,8.34,0,gold,root,'hull');
      box('darken-rocket-ledge',5.7,.42,3.6,.3,8.55,0,metal,root,'hull');
      box('darken-rocket-neck',3.7,.55,2.3,0,8.95,0,goldDeep,root,'cockpit');
      prism('darken-rocket-cap',1.2,4.55,.85,2.85,9.15,12,0,gold,root,'cockpit');
      box('darken-rocket-cap-mark',.32,1.15,.1,.55,11,.86,pale,root,'cockpit');
      box('darken-rocket-pod',1.75,1.55,.42,-.67,10.26,1.22,metal,root,'rightWeapon');
      for(const point of DARKEN_ROCKET_TOWER_PORTS){
        const port=MeshBuilder.CreateCylinder('darken-rocket-port',{height:.06,diameter:.28,tessellation:10},scene);
        port.parent=root;port.rotation.x=Math.PI/2;port.position.set(point.x,point.y,point.z);port.material=recess;port.metadata={bodyPart:point.x>-0.4?'leftWeapon':'rightWeapon'};
      }
      box('darken-rocket-slit',.42,2.4,.14,.4,7.54,1.62,recess,root,'hull');
      box('darken-rocket-cheek',.55,1.7,.45,2.35,6.55,1.05,metal,root,'hull');
      box('darken-rocket-crest',1.45,1.4,.16,1.7,2.85,2.22,blue,root,'hull');
      box('darken-rocket-crest-mark',.62,.82,.08,1.7,2.9,2.32,pale,root,'hull');
      box('darken-rocket-base-block',2.15,3.15,.55,-2.45,1.85,2.35,metal,root,'hull');
      box('darken-rocket-keyhole',.62,1.45,.1,-2.25,2.05,2.66,recess,root,'hull');
    }else if(u.kind==='merc-rocket-tower'){
      const origin=spec.height*.6;
      const metal=material(`${u.id}-merc-rocket-metal`,MERC_ROCKET_TOWER_PALETTE.metal);
      const pale=material(`${u.id}-merc-rocket-pale`,MERC_ROCKET_TOWER_PALETTE.pale);
      const navy=material(`${u.id}-merc-rocket-navy`,MERC_ROCKET_TOWER_PALETTE.navy);
      const blue=material(`${u.id}-merc-rocket-blue`,MERC_ROCKET_TOWER_PALETTE.blue);
      const red=material(`${u.id}-merc-rocket-red`,MERC_ROCKET_TOWER_PALETTE.red);
      const dark=material(`${u.id}-merc-rocket-dark`,MERC_ROCKET_TOWER_PALETTE.dark);
      extraMaterials.push(metal,pale,navy,blue,red,dark);
      // The reference card shows a broad blue head on a narrow red-banded neck and flared metal base.
      prism('merc-rocket-pedestal',2.55,4.2,2.4,3.8,.12,5.55,0,metal,root,'hull');
      box('merc-rocket-base-red-panel',.92,.52,.1,0,1.35,1.72,red,root,'hull');
      box('merc-rocket-base-red-panel-upper',.72,.42,.1,0,2.35,1.56,red,root,'hull');
      for(const side of [-1,1]){
        box('merc-rocket-base-seam',.09,4.25,.06,side*1.22,2.85,1.52,dark,root,'hull');
        box('merc-rocket-base-rivet',.18,.18,.08,side*.78,4.75,1.31,pale,root,'hull');
      }
      const neck=MeshBuilder.CreateCylinder('merc-rocket-neck',{height:1.15,diameterTop:3.05,diameterBottom:2.55,tessellation:8},scene);
      neck.parent=torso;neck.position.y=5.9-origin;neck.material=navy;neck.metadata={bodyPart:'cockpit'};
      for(const y of [6.25,6.82]){
        const band=MeshBuilder.CreateCylinder('merc-rocket-red-band',{height:.22,diameterTop:3.15,diameterBottom:2.85,tessellation:8},scene);
        band.parent=torso;band.position.y=y-origin;band.material=red;band.metadata={bodyPart:'cockpit'};
      }
      const bowl=MeshBuilder.CreateCylinder('merc-rocket-bowl',{height:3.45,diameterTop:5.25,diameterBottom:3.05,tessellation:8},scene);
      bowl.parent=torso;bowl.scaling.z=.86;bowl.position.y=8.15-origin;bowl.material=navy;bowl.metadata={bodyPart:'cockpit'};
      const bowlLip=MeshBuilder.CreateCylinder('merc-rocket-bowl-lip',{height:.22,diameterTop:5.45,diameterBottom:5.05,tessellation:8},scene);
      bowlLip.parent=torso;bowlLip.scaling.z=.86;bowlLip.position.y=9.78-origin;bowlLip.material=metal;bowlLip.metadata={bodyPart:'cockpit'};
      box('merc-rocket-bowl-front-panel',3.3,.52,.12,0,8.85-origin,2.02,blue,torso,'cockpit');
      for(let i=0;i<7;i++)box('merc-rocket-bowl-vent',.16,1.05,.1,(i-3)*.35,8.2-origin,2.14,dark,torso,'cockpit');
      box('merc-rocket-bowl-red-mark',1.45,.32,.12,0,9.25-origin,2.05,red,torso,'cockpit');
      const sideSensor=MeshBuilder.CreateCylinder('merc-rocket-side-sensor',{height:.32,diameter:1.18,tessellation:12},scene);
      sideSensor.parent=torso;sideSensor.rotation.z=Math.PI/2;sideSensor.position.set(2.42,8.7-origin,.15);sideSensor.material=metal;sideSensor.metadata={bodyPart:'cockpit'};
      const sideSensorFace=MeshBuilder.CreateCylinder('merc-rocket-side-sensor-face',{height:.06,diameter:.74,tessellation:12},scene);
      sideSensorFace.parent=torso;sideSensorFace.rotation.z=Math.PI/2;sideSensorFace.position.set(2.61,8.7-origin,.15);sideSensorFace.material=dark;sideSensorFace.metadata={bodyPart:'cockpit'};
      const rackBase=MeshBuilder.CreateCylinder('merc-rocket-rack-base',{height:.45,diameterTop:3.35,diameterBottom:3.75,tessellation:8},scene);
      rackBase.parent=torso;rackBase.position.y=10.05-origin;rackBase.material=blue;rackBase.metadata={bodyPart:'cockpit'};
      box('merc-rocket-rack',3.75,1.7,.62,0,10.92-origin,1.91,pale,torso,'cockpit');
      box('merc-rocket-rack-red-mark',2.55,.18,.08,0,11.72-origin,2.24,red,torso,'cockpit');
      for(const point of MERC_ROCKET_TOWER_PORTS){
        const part:BodyPart=point.x<0?'leftWeapon':'rightWeapon';
        const rim=MeshBuilder.CreateCylinder('merc-rocket-port-rim',{height:.08,diameter:.48,tessellation:12},scene);
        rim.parent=torso;rim.rotation.x=Math.PI/2;rim.position.set(point.x,point.y-origin,point.z);rim.material=metal;rim.metadata={bodyPart:part};
        const port=MeshBuilder.CreateCylinder('merc-rocket-port',{height:.09,diameter:.3,tessellation:10},scene);
        port.parent=torso;port.rotation.x=Math.PI/2;port.position.set(point.x,point.y-origin,point.z+.035);port.material=dark;port.metadata={bodyPart:part};
      }
    }else if(tower){
      const {hull,cockpit,weapon}=shape,origin=spec.height*.6;
      const pedestal=new TransformNode(`tower-pedestal-${u.id}`,scene);pedestal.parent=root;pedestal.position.y=origin;
      // Photo reference: green faceted body, flared braces and a broad metal canopy.
      const column=MeshBuilder.CreateCylinder('tower-column',{height:hull.h,diameterTop:hull.w,diameterBottom:hull.w*.67,tessellation:8},scene);column.parent=pedestal;column.position.y=hull.y;column.material=shell;column.metadata={bodyPart:'hull'};
      box('tower-upper-housing',5.3,2.55,5.25,0,8.05-origin,0,glow,pedestal,'hull');
      box('tower-ochre-rim',5.75,.42,5.65,0,9.28-origin,0,accent,pedestal,'hull');
      for(const side of [-1,1]){
        box('tower-face-armor',1.72,2.25,.2,side*1.28,7.96-origin,2.7,shell,pedestal,'hull');
        box('tower-face-seam',.17,2.55,.1,side*2.25,7.95-origin,2.82,dark,pedestal,'hull');
        box('tower-ochre-rail',.2,5.4,.22,side*2.17,3.15-origin,2.13,accent,pedestal,'hull');
        box('tower-lower-armor',1.5,3.9,.13,side*.95,3.45-origin,2.25,glow,pedestal,'hull');
      }
      const canopy=MeshBuilder.CreateCylinder('tower-metal-canopy',{height:.55,diameterTop:7.2,diameterBottom:11.2,tessellation:4},scene);canopy.parent=torso;canopy.rotation.y=Math.PI/4;canopy.position.y=9.8-origin;canopy.material=trim;canopy.metadata={bodyPart:'cockpit'};
      box('tower-rocket-rack',3.7,2.15,.7,.85,10.78-origin,1.84,trim,torso,'cockpit');
      for(const point of SCORP_ROCKET_TOWER_PORTS){
        const port=MeshBuilder.CreateCylinder('tower-rocket-port',{height:.055,diameter:.43,tessellation:10},scene);port.parent=torso;port.rotation.x=Math.PI/2;port.position.set(point.x,point.y-origin,point.z);port.material=dark;port.metadata={bodyPart:'cockpit'};
      }
      const sensor=MeshBuilder.CreateCylinder('tower-round-sensor',{height:.9,diameter:2.2,tessellation:12},scene);sensor.parent=torso;sensor.rotation.x=Math.PI/2;sensor.position.set(-2.12,10.7-origin,1.92);sensor.material=glow;sensor.metadata={bodyPart:'cockpit'};
      const sensorFace=MeshBuilder.CreateCylinder('tower-round-sensor-face',{height:.08,diameter:1.28,tessellation:12},scene);sensorFace.parent=torso;sensorFace.rotation.x=Math.PI/2;sensorFace.position.set(-2.12,10.7-origin,2.43);sensorFace.material=dark;sensorFace.metadata={bodyPart:'cockpit'};
      for(const side of [-1,1]){
        const part:BodyPart=side<0?'leftWeapon':'rightWeapon';box('tower-launch-panel',weapon.w,weapon.h,weapon.d,side*weapon.x,weapon.y,weapon.z,shell,pedestal,part);
        box('tower-launch-recess',.7,.2,.1,side*weapon.x,weapon.y+.4,weapon.d/2+.06,dark,pedestal,part);
        for(const end of [-1,1]){
          const support=MeshBuilder.CreateTube('tower-support-strut',{path:[new Vector3(side*3.8,.3-origin,end*2.6),new Vector3(side*1.6,5.3-origin,end)],radius:.55,tessellation:4,cap:Mesh.CAP_ALL},scene);support.convertToFlatShadedMesh();support.parent=pedestal;support.material=trim;support.metadata={bodyPart:side<0?'leftLeg':'rightLeg'};
          box('tower-footing',1.4,.35,1.8,side*3.8,.2-origin,end*2.6,trim,pedestal,side<0?'leftLeg':'rightLeg');
        }
      }
    }else if('track' in shape){
      const {hull,cockpit,weapon,track}=shape;
      if(u.kind==='darken-asv'){
        const gold=material(`${u.id}-darken-asv-gold`,DARKEN_ASV_PALETTE.gold);
        const goldDeep=material(`${u.id}-darken-asv-gold-deep`,DARKEN_ASV_PALETTE.goldDeep);
        const trackMetal=material(`${u.id}-darken-asv-track`,DARKEN_ASV_PALETTE.track);
        const trackDark=material(`${u.id}-darken-asv-track-dark`,DARKEN_ASV_PALETTE.trackDark);
        const recess=material(`${u.id}-darken-asv-recess`,DARKEN_ASV_PALETTE.recess);
        extraMaterials.push(gold,goldDeep,trackMetal,trackDark,recess);
        const topY=cockpit.y+cockpit.h/2,botY=hull.y-hull.h/2;
        prism('darken asv hull',cockpit.w,hull.w,cockpit.d,hull.d,botY,topY,hull.z,gold,torso,'hull');
        // Center plate between the tracks. Same extents as the extra hull box in parts.ts.
        const plateTop=torso.position.y+botY,plateBottom=track.y-track.h*.15,plateH=plateTop-plateBottom,plateY=(plateTop+plateBottom)/2-torso.position.y,plateW=(shape.legX-track.w/2)*2-.72;
        box('darken asv skirt',plateW,plateH,hull.d*.68,0,plateY,hull.z+.12,gold,torso,'hull');
        box('darken asv lip',plateW*.92,.14,hull.d*.42,0,plateBottom-torso.position.y+.08,hull.z+.22,goldDeep,torso,'hull');
        const faceT=(y:number)=>(topY-y)/(topY-botY),faceZ=(y:number)=>hull.z+cockpit.d/2+faceT(y)*(hull.d-cockpit.d)/2;
        const slitY=topY-.18;
        box('darken asv slit',.38,.07,.1,.2,slitY,faceZ(slitY)+.04,recess,torso,'cockpit');
        const recessY=botY+(topY-botY)*.38;
        box('darken asv recess',1.22,.66,.16,0,recessY,faceZ(recessY)+.05,recess,torso,'hull');
        const sensor=MeshBuilder.CreateCylinder('darken asv sensor',{height:.16,diameter:.18,tessellation:8},scene);
        sensor.parent=torso;sensor.position.set(-.14,topY+.06,hull.z+cockpit.d*.15);sensor.material=trackDark;sensor.metadata={bodyPart:'cockpit'};
        for(const side of [-1,1]){
          const part:BodyPart=side<0?'leftWeapon':'rightWeapon';
          box('darken asv cheek',.7,.22,hull.d*.48,side*shape.legX,botY-.06,hull.z+.05,gold,torso,'hull');
          const strut=MeshBuilder.CreateTube('darken asv strut',{path:[new Vector3(side*(plateW/2-.02),botY-.08,.55),new Vector3(side*(shape.legX-track.w/2+.04),plateY-plateH*.32,.28)],radius:.065,tessellation:4,cap:Mesh.CAP_ALL},scene);
          strut.parent=torso;strut.material=gold;strut.metadata={bodyPart:'hull'};
          const gunY=recessY-.24;
          box('weapon pod',weapon.w,weapon.h,weapon.d*.55,side*weapon.x,gunY,weapon.z,recess,torso,part);
          box('barrel',.1,.1,.48,side*weapon.x,gunY,weapon.z+weapon.d*.48,trackMetal,torso,part);
          const tread=new TransformNode('track',scene);tread.parent=root;tread.position.x=side*shape.legX;legs.push(tread);
          const knee=new TransformNode('track-frame',scene);knee.parent=tread;knees.push(knee);
          const trackPart:BodyPart=side<0?'leftLeg':'rightLeg';
          feet.push(box('track-belt',track.w,track.h,track.d,0,track.y,track.z,trackDark,knee,trackPart));
          box('track-guard',track.w*.92,.1,track.d*.88,0,track.y+track.h/2-.04,track.z,goldDeep,knee,trackPart);
          for(let i=0;i<4;i++)box('front tread cleat',track.w*.7,.045,.06,0,track.y-track.h*.28+i*track.h*.16,track.z+track.d/2+.02,trackMetal,knee,trackPart);
          const wheelX=side*(track.w/2-.02);
          for(let i=0;i<5;i++){const wheel=MeshBuilder.CreateCylinder('road-wheel',{diameter:track.h*.28,height:.26,tessellation:12},scene);wheel.parent=knee;wheel.position.set(wheelX,track.y-.04,track.z-track.d*.28+i*track.d*.13);wheel.rotation.z=Math.PI/2;wheel.material=trackMetal;wheel.metadata={bodyPart:trackPart};}
          const idler=MeshBuilder.CreateCylinder('road-wheel',{diameter:track.h*.34,height:.24,tessellation:12},scene);idler.parent=knee;idler.position.set(wheelX,track.y,track.z+track.d*.36);idler.rotation.z=Math.PI/2;idler.material=trackMetal;idler.metadata={bodyPart:trackPart};
        }
      }else if(scorp){
        const wedge=MeshBuilder.CreateCylinder('hull',{height:hull.h,diameterTop:.7,diameterBottom:1,tessellation:4},scene);
        wedge.parent=torso;wedge.position.set(0,hull.y,hull.z);wedge.bakeTransformIntoVertices(Matrix.RotationY(Math.PI/4));wedge.scaling.set(hull.w*Math.SQRT2,1,hull.d*Math.SQRT2);wedge.material=shell;wedge.metadata={bodyPart:'hull'};
        const cabin=MeshBuilder.CreateCylinder('cockpit',{height:cockpit.h,diameterTop:.7,diameterBottom:1,tessellation:4},scene);
        cabin.parent=torso;cabin.position.set(0,cockpit.y,cockpit.z);cabin.bakeTransformIntoVertices(Matrix.RotationY(Math.PI/4));cabin.scaling.set(cockpit.w*Math.SQRT2,1,cockpit.d*Math.SQRT2);cabin.material=glow;cabin.metadata={bodyPart:'cockpit'};
        box('cabin white header',cockpit.w*.7,.16,cockpit.d*.7,0,cockpit.y+cockpit.h/2,cockpit.z,shell,torso,'cockpit');
        const turret=MeshBuilder.CreateCylinder('upper turret',{height:.48,diameterTop:.85,diameterBottom:1.45,tessellation:6},scene);
        turret.parent=torso;turret.position.set(0,1.23,-.3);turret.material=trim;turret.metadata={bodyPart:'cockpit'};
        box('turret black ring',1.48,.15,1.12,0,1.02,-.3,dark,torso,'cockpit');
        const glacis=MeshBuilder.CreateCylinder('front green glacis',{height:.75,diameterTop:.55,diameterBottom:1,tessellation:4},scene);
        glacis.parent=torso;glacis.position.set(0,-.34,hull.d*.47);glacis.bakeTransformIntoVertices(Matrix.RotationY(Math.PI/4));glacis.scaling.set(2.3*Math.SQRT2,1,.16*Math.SQRT2);glacis.material=glow;glacis.metadata={bodyPart:'hull'};
        for(const side of [-1,1]){
          box('sloped shoulder armor',1.9,.28,2.7,side*1.6,.03,.12,shell,torso,'hull').rotation.z=-side*.36;
          box('ochre shoulder brace',1.9,.09,.25,side*1.6,.22,.75,accent,torso,'hull').rotation.z=-side*.36;
        }
      }else{
        const body=MeshBuilder.CreateCylinder('hull',{height:hull.h,diameterTop:.83,diameterBottom:1,tessellation:4},scene);
        body.parent=torso;body.position.set(0,hull.y,hull.z);body.bakeTransformIntoVertices(Matrix.RotationY(Math.PI/4));body.scaling.set(hull.w*Math.SQRT2,1,hull.d*Math.SQRT2);body.material=shell;body.metadata={bodyPart:'hull'};
        box('cockpit',cockpit.w,cockpit.h,cockpit.d,0,cockpit.y,cockpit.z,shell,torso,'cockpit');
        box('rear observation slit',cockpit.w*.82,.32,.12,0,cockpit.y+.03,cockpit.z-cockpit.d/2-.06,dark,torso,'cockpit');
        box('rear window upper rim',cockpit.w+.2,.12,.16,0,cockpit.y+.25,-1.08,trim,torso,'cockpit');
        box('rear engine grille',1.8,.35,.13,0,hull.y-.16,-hull.d/2-.04,dark,torso,'hull');
        for(let i=0;i<10;i++)box('engine grille slat',.07,.35,.16,-.8+i*.18,hull.y-.16,-hull.d/2-.08,trim,torso,'hull');
        for(const side of [-1,1]){
          box('rear bumper',1.3,.18,.35,side*1.18,-.58,-2.38,trim,torso,'hull');
          box('weathered shoulder rail',.7,.2,3.5,side*1.32,.23,0,shell,torso,'hull');
          box('rear marker',.18,.13,.08,side*1.42,-.2,-2.29,accent,torso,'hull');
        }
      }
      if(u.kind!=='darken-asv')box('visor',cockpit.w*.75,.3,.12,0,cockpit.y,cockpit.z+cockpit.d/2+.08,glow,torso,'cockpit');
      if(u.kind!=='darken-asv')for(const side of [-1,1]){
        const part:BodyPart=side<0?'leftWeapon':'rightWeapon';
        box('weapon pod',weapon.w,weapon.h,weapon.d,side*weapon.x,weapon.y,weapon.z,shell,torso,part);
        box('barrel',.18,.18,2.2,side*weapon.x,weapon.y,weapon.z+1.3,dark,torso,part);
        const tread=new TransformNode('track',scene);tread.parent=root;tread.position.x=side*shape.legX;legs.push(tread);
        const knee=new TransformNode('track-frame',scene);knee.parent=tread;knees.push(knee);
        feet.push(box('track-belt',track.w,track.h,track.d,0,track.y,track.z,dark,knee));
        if(scorp||u.kind==='union-asv'){
          const trackPart:BodyPart=side<0?'leftLeg':'rightLeg';
          for(let i=0;i<9;i++){
            const y=track.y-track.h*.43+i*track.h*.108;
            box('front tread cleat',track.w+.04,.10,.16,0,y,track.d/2+.04,trim,knee,trackPart);
            box('rear tread cleat',track.w+.04,.10,.16,0,y,-track.d/2-.04,trim,knee,trackPart);
          }
          for(let i=0;i<12;i++)box('upper tread cleat',track.w+.04,.12,.16,0,track.y+track.h/2,-track.d*.45+i*track.d*.082,trim,knee,trackPart);
          for(const edge of [-1,1]){
            box('ochre tread rail',.13,track.h,.18,edge*(track.w/2-.12),track.y,track.d/2+.14,accent,knee,trackPart);
            box('tread front rim',.12,track.h+.1,.16,edge*(track.w/2+.01),track.y,track.d/2+.06,shell,knee,trackPart);
          }
        }
        box('track-guard',track.w+.1,.18,track.d-.1,0,track.y+track.h/2,.1,shell,knee);
        for(let i=0;i<5;i++){const wheel=MeshBuilder.CreateCylinder('road-wheel',{diameter:track.h*.7,height:track.w+.04,tessellation:10},scene);wheel.parent=tread;wheel.position.set(0,track.y,-track.d*.36+i*track.d*.18);wheel.rotation.z=Math.PI/2;wheel.material=trim;}
      }
    }else{
    const {hull,cockpit,weapon}=shape;
    if(darkenTactical){
      const chest=new TransformNode('stalker upright chest',scene);chest.parent=torso;chest.position.set(0,hull.y,hull.z);chest.rotation.x=-DARKEN_TACTICAL_HUNCH;
      box('stalker central spine',hull.w*.5,1.18,.55,0,0,0,dark,chest,'hull');
      box('stalker chest collar',hull.w*.9,.18,.62,0,.59,0,shell,chest,'hull');
      box('stalker lower chest',hull.w*.72,.2,.6,0,-.56,0,shell,chest,'hull');
      for(const side of [-1,1]){
        box('stalker silver chest rail',.1,1.08,.15,side*.4,0,.26,trim,chest,'hull');
        box('stalker gold chest rib',.14,1.05,.18,side*.24,0,.35,shell,chest,'hull');
      }
    }else if(!scorpSentry&&!darkenSentry)box('hull',hull.w,hull.h,hull.d,0,hull.y,hull.z,shell,torso);
    if(heavy&&!darkenTactical&&!scorpTactical){
      if(unionTactical){
        box('rampage low cockpit',cockpit.w,cockpit.h,cockpit.d,0,cockpit.y,cockpit.z,dark,torso,'cockpit');
        box('rampage roof armor',cockpit.w+.12,.16,cockpit.d+.08,0,cockpit.y+cockpit.h/2,cockpit.z,shell,torso,'cockpit');
        box('rampage cockpit lower rim',cockpit.w*.9,.16,cockpit.d,0,cockpit.y-cockpit.h/2,cockpit.z,trim,torso,'cockpit');
        box('rampage cockpit support',1.45,1.1,1.0,0,.7,.1,shell,torso,'hull');
        box('rampage support front',1.25,.66,.12,0,.68,.67,trim,torso,'hull');
        for(const side of [-1,1]){
          const vent=MeshBuilder.CreateCylinder('rampage rear round vent',{height:.12,diameter:.45,tessellation:10},scene);
          vent.parent=torso;vent.rotation.x=Math.PI/2;vent.position.set(side*.43,1.46,-.55);vent.material=shell;vent.metadata={bodyPart:'cockpit'};
          const core=MeshBuilder.CreateCylinder('rampage rear red vent core',{height:.14,diameter:.23,tessellation:10},scene);
          core.parent=torso;core.rotation.x=Math.PI/2;core.position.set(side*.43,1.46,-.64);core.material=accent;core.metadata={bodyPart:'cockpit'};
        }
      }else{
        const cabin=MeshBuilder.CreateCylinder('cockpit',{height:cockpit.h,diameterTop:1,diameterBottom:.68,tessellation:4},scene);
        cabin.parent=torso;cabin.position.set(0,cockpit.y,cockpit.z);cabin.rotation.y=Math.PI/4;cabin.scaling.set(cockpit.w*Math.SQRT2,1,cockpit.d*Math.SQRT2);cabin.material=dark;cabin.metadata={bodyPart:'cockpit'};
        box('cab roof edge',cockpit.w+.16,.18,cockpit.d+.12,0,cockpit.y+cockpit.h/2,cockpit.z,shell,torso,'cockpit');
        box('cab lower rim',cockpit.w*.75,.18,cockpit.d*.8,0,cockpit.y-cockpit.h/2,cockpit.z,trim,torso,'cockpit');
      }
      box('shoulder crossbar',4.5,.28,1.05,0,2.05,-.25,trim,torso,'hull');
      box('waist bridge',unionTactical?4.25:3.0,.36,1.5,0,-.95,.1,shell,torso,'hull');
      box('waist dark inset',1.6,.3,.15,0,-.25,1.2,dark,torso,'hull');
      box('waist blue plate',1.7,.22,.18,0,-.52,1.24,accent,torso,'hull');
      if(u.kind==='merc-tactical'){
        // The reference is a rear view: expose the central cooling spine and the backs of both shoulder pods.
        box('rear spine housing',1.72,2.05,.3,0,.55,-1.32,shell,torso,'hull');
        box('rear spine recess',1.25,1.52,.12,0,.55,-1.5,dark,torso,'hull');
        box('rear spine header',1.4,.18,.14,0,1.27,-1.59,accent,torso,'hull');
        for(let i=0;i<6;i++)box('rear cooling slat',1.02,.09,.11,0,1.03-i*.19,-1.59,trim,torso,'hull');
        box('rear waist shell',2.5,.62,.2,0,-.78,-1.05,shell,torso,'hull');
        box('rear waist blue inset',1.45,.22,.12,0,-.82,-1.17,accent,torso,'hull');
        for(const side of [-1,1]){
          const x=side*weapon.x,z=weapon.z-weapon.d/2-.09;
          box('rear shoulder pod face',weapon.w*.82,.78,.16,x,weapon.y,z,trim,torso,side<0?'leftWeapon':'rightWeapon');
          box('rear shoulder pod inset',weapon.w*.52,.48,.08,x,weapon.y,z-.13,dark,torso,side<0?'leftWeapon':'rightWeapon');
          box('rear shoulder blue marker',weapon.w*.58,.12,.09,x,weapon.y-.38,z-.14,accent,torso,side<0?'leftWeapon':'rightWeapon');
        }
      }
      if(unionTactical){
        box('rampage front chest',1.85,.72,.24,0,.72,hull.z+hull.d/2+.1,shell,torso,'hull');
        box('rampage gold chest lamp',.7,.13,.08,0,.91,hull.z+hull.d/2+.27,rampageGold!,torso,'hull');
        box('rampage lower chest vent',1.2,.2,.08,0,.38,hull.z+hull.d/2+.27,dark,torso,'hull');
        for(const side of [-1,1])box('rampage hip brace',.6,.48,.62,side*1.75,-1.12,.1,trim,torso,'hull');
      }
    }else if(scorpTactical){
      box('td neck',.58,.38,.58,0,cockpit.y-.48,0,dark,torso,'hull');
      box('td silver head',cockpit.w,cockpit.h,cockpit.d,0,cockpit.y,cockpit.z,tdSilver!,torso,'cockpit');
      box('td dark face',cockpit.w*.65,cockpit.h*.38,.08,0,cockpit.y+.02,cockpit.z+cockpit.d/2+.04,dark,torso,'cockpit');
      box('td ochre chest',hull.w*.68,hull.h*.82,.16,0,hull.y,hull.z+hull.d/2+.04,shell,torso,'hull');
      box('td blue chest',hull.w*.48,hull.h*.72,.09,0,hull.y+.03,hull.z+hull.d/2+.17,tdBlue!,torso,'hull');
      box('td rear ochre plate',hull.w*.72,hull.h*.8,.12,0,hull.y,hull.z-hull.d/2-.04,shell,torso,'hull');
      box('td waist',1.22,.46,.8,0,-1.04,0,dark,torso,'hull');
      for(const side of [-1,1])box('td shoulder bridge',.68,.26,.55,side*1.02,.48,.06,tdOrange!,torso,'hull');
    }else if(darkenTactical){
      box('stalker dark waist',hull.w*.8,.48,hull.d*.9,0,-.65,.1,dark,torso,'hull');
      box('stalker pelvis bridge',shape.legX*2+.2,.22,.48,0,DARKEN_TACTICAL_HIP_Y-.12,DARKEN_TACTICAL_HIP_Z,dark,root,'hull');
      box('stalker pelvis shell',.9,.46,.7,0,DARKEN_TACTICAL_HIP_Y-.16,DARKEN_TACTICAL_HIP_Z,shell,root,'hull');
      for(const side of [-1,1]){
        const shoulder=box('stalker shoulder yoke',.92,.25,.66,side*.72,.83,.02,trim,torso,'hull');shoulder.rotation.z=-side*.2;
        box('stalker shoulder brace',.7,.2,.5,side*.72,.32,.04,dark,torso,'hull');
      }
      const head=new TransformNode('stalker head',scene);head.parent=torso;head.position.set(0,cockpit.y,cockpit.z);head.rotation.x=-DARKEN_TACTICAL_HUNCH;
      box('cockpit',cockpit.w,cockpit.h,cockpit.d,0,0,0,shell,head,'cockpit');
      box('stalker cockpit brow',cockpit.w*1.15,.1,cockpit.d,0,cockpit.h/2+.02,0,trim,head,'cockpit');
      box('stalker dark visor',cockpit.w*.72,.12,.05,0,.04,cockpit.d/2+.03,dark,head,'cockpit');
    }else if(scorpSentry){
      const chestTop=hull.y+hull.h/2,chestBot=hull.y-hull.h/2;
      prism('hull',hull.w,hull.w*.46,hull.d,hull.d*.78,chestBot,chestTop,hull.z,scorpChest!,torso,'hull');
      prism('cockpit',cockpit.w,cockpit.w*.72,cockpit.d,cockpit.d*.7,cockpit.y-cockpit.h/2,cockpit.y+cockpit.h/2,cockpit.z,scorpCanopy!,torso,'cockpit');
      for(const side of [-1,1] as const){
        box('scorp shoulder cap',.4,.18,.36,side*hull.w*.4,chestTop-.2,.02,scorpArm!,torso,'hull');
        box('scorp shoulder bridge',1.05,1.05,weapon.d,side*1.42,1.82,weapon.z,scorpArm!,torso,'hull');
      }
    }else if(darkenSentry){
      const headTop=cockpit.y+cockpit.h/2,headBot=cockpit.y-cockpit.h/2,chestTop=hull.y+hull.h/2,chestBot=hull.y-hull.h/2;
      prism('darken crown',.2,.85,.16,.42,headTop-.02,headTop+.26,cockpit.z-.04,shell,torso,'cockpit');
      prism('darken crown tip',.16,.4,.08,.14,headTop+.12,headTop+.26,cockpit.z-.16,trim,torso,'cockpit');
      prism('cockpit',1.25,cockpit.w,cockpit.d*.62,cockpit.d,headBot,headTop,cockpit.z,shell,torso,'cockpit');
      prism('visor',1.12,.55,.3,.62,headBot+.08,headTop-.16,.4,glow,torso,'cockpit');
      prism('hull',hull.w*.78,hull.w,hull.d*.74,hull.d,chestBot,chestTop,hull.z,shell,torso,'hull');
      box('darken waist',hull.w*.82,.55,hull.d*.72,0,chestBot-.08,.02,shell,torso,'hull');
      box('darken pelvis',3.05,1.02,1.1,0,3.5,.02,shell,root,'hull');
      prism('darken rear frame',1.4,1.72,.07,.07,.28,headTop-.04,-.38,trim,torso,'hull');
      prism('darken rear plate',1.14,1.46,.05,.05,.42,headTop-.18,-.46,shell,torso,'hull');
      prism('darken rear mark',.34,.06,.03,.03,1.42,2.02,-.51,dark,torso,'hull');
      prism('darken rear mark',.06,.34,.03,.03,.82,1.42,-.51,dark,torso,'hull');
      box('darken rear collar',.86,.26,.2,0,.04,-.48,trim,torso,'hull');
      for(let band=0;band<4;band++)box('darken hip rib',2.4,.08,.1,0,3.18+band*.22,-.62,dark,root,'hull');
    }else box('cockpit',cockpit.w,cockpit.h,cockpit.d,0,cockpit.y,cockpit.z,shell,torso);
    if(!heavy&&!darkenSentry&&!scorpSentry){const visor=box('visor',cockpit.w*.84,cockpit.h*.61,.13,0,cockpit.y+.05,cockpit.z+cockpit.d/2+.04,glow,torso);visor.rotation.x=-.15;}
    if(u.kind==='scorp-tactical'){const mount=SCORP_TACTICAL_RAID_MUZZLES;box('raid chin carriage',1.6,.35,.65,0,mount.y,mount.z-1.05,trim,torso,'hull');for(const side of [-1,1])box('scorp raid chin barrel',.18,.18,1.2,side*mount.x,mount.y,mount.z-.6,dark,torso,side<0?'leftWeapon':'rightWeapon');}
    if(u.kind==='merc-tactical'){const mount=MERC_TACTICAL_RAID_MUZZLE;box('raid chin mount',.65,.4,.6,0,mount.y,mount.z-.85,trim,torso,'hull');box('raid chin barrel',.2,.2,1.1,0,mount.y,mount.z-.55,dark,torso,'hull');}
    if(!heavy&&!darkenSentry&&!scorpSentry)box('rear cabin panel',cockpit.w*.7,cockpit.h*.45,.12,0,cockpit.y,cockpit.z-cockpit.d/2-.04,dark,torso,'cockpit');
    if(!heavy&&!darkenSentry&&!scorpSentry)box('cockpit brow',cockpit.w+.18,.16,cockpit.d+.12,0,cockpit.y+cockpit.h/2,cockpit.z,trim,torso,'cockpit');
    if(union){
      box('central lower armor',1.35,.48,1.2,0,hull.y-.3,.2,accent,torso,'hull').rotation.z=Math.PI/4;
      // Prowler: high outer shoulders descend into the low central cabin.
      for(const side of [-1,1]){
        const brace=MeshBuilder.CreateTube('prowler diagonal brace',{path:[new Vector3(side*.65,cockpit.y-.1,-.15),new Vector3(side*VEHICLE_SHAPES['union-sentry'].shoulder.x,VEHICLE_SHAPES['union-sentry'].shoulder.y-.25,-.15)],radius:.23,tessellation:4,cap:Mesh.CAP_ALL},scene);
        brace.parent=torso;brace.material=shell;brace.metadata={bodyPart:'hull'};
      }
    }
    if(merc){
      box('cabin roof rail',2.85,.2,2.4,0,2.5,0,trim,torso,'cockpit');
      box('lower chassis',1.7,.6,2,0,-.8,.15,dark,torso);
      box('centre red panel',.62,.72,.15,0,-.15,1.3,accent,torso);
    }
    for(const side of [-1,1]){
      const part:BodyPart=side<0?'leftWeapon':'rightWeapon',x=side*weapon.x;
      const pod=unionTactical?MeshBuilder.CreateCylinder('weapon pod',{diameter:2,height:1,tessellation:8},scene):scorpSentry?box('scorp upper arm',weapon.w,1.15,weapon.d,x,1.82,weapon.z,scorpArm!,torso,part):scorpTactical?box('td upper arm',weapon.w,weapon.h*.46,weapon.d,x,weapon.y+weapon.h*.24,weapon.z,tdOrange!,torso,part):box('weapon pod',weapon.w,weapon.h,weapon.d,x,weapon.y,weapon.z,darkenPod??(darkenTactical?trim:shell),torso,part);
      if(darkenSentry){
        for(let col=0;col<2;col++)for(let row=0;row<4;row++){
          const port=MeshBuilder.CreateCylinder('darken pod port',{height:.08,diameter:.16,tessellation:8},scene);
          port.parent=pod;port.rotation.x=Math.PI/2;port.position.set((col-.5)*.32,weapon.h*.34-row*weapon.h*.22,weapon.d/2+.04);port.material=dark;port.metadata={bodyPart:part};
        }
        const spike=MeshBuilder.CreateCylinder('darken head spike',{height:.46,diameterTop:.04,diameterBottom:.16,tessellation:6},scene);
        spike.parent=torso;spike.rotation.z=-side*Math.PI/2;spike.position.set(side*1.02,weapon.y-.08,cockpit.z+.05);spike.material=trim;spike.metadata={bodyPart:'hull'};
        box('darken hip red',.36,1.15,.62,side*1.48,3.72,.04,accent,root,side<0?'leftLeg':'rightLeg');
      }
      if(scorpTactical){
        box('td outer arm',weapon.w*.83,weapon.h*.49,weapon.d*.9,x,weapon.y-weapon.h*.25,weapon.z,tdTeal!,torso,part);
        box('td arm joint',weapon.w*.94,.25,weapon.d*.97,x,weapon.y-.03,weapon.z,dark,torso,part);
        box('td arm silver edge',.13,weapon.h*.43,weapon.d*.94,x+side*weapon.w*.4,weapon.y-weapon.h*.24,weapon.z,tdSilver!,torso,part);
        box('td arm tip',weapon.w*.9,.22,weapon.d*.88,x,weapon.y-weapon.h*.53,weapon.z,tdOrange!,torso,part);
      }
      if(darkenTactical){
        pod.rotation.x=-.98;
        const profile:[number,number][]=[[-.5,.13],[-.32,.42],[.28,.42],[.5,.31],[.5,-.4],[.3,-.5],[-.36,-.28],[-.5,-.12]];
        const positions:number[]=[],indices:number[]=[],n=profile.length;
        for(const sideX of [1,-1])for(const [z,y] of profile)positions.push(sideX*weapon.w/2,y*weapon.h,z*weapon.d);
        for(let i=1;i<n-1;i++){indices.push(0,i,i+1,n,n+i+1,n+i);}
        for(let i=0;i<n;i++){const next=(i+1)%n;indices.push(i,n+i,next,next,n+i,n+next);}
        const data=new VertexData();data.positions=positions;data.indices=indices;data.normals=[];VertexData.ComputeNormals(positions,indices,data.normals);data.applyToMesh(pod);
      }
      if(scorpSentry){box('scorp elbow',weapon.w*.92,.3,weapon.d*.92,x,1.12,weapon.z,scorpThigh!,torso,part);box('scorp forearm',weapon.w*.84,2.7,weapon.d*.82,x,-.28,weapon.z,scorpForearm!,torso,part);}
      if(unionTactical){
        pod.parent=torso;pod.position.set(x,weapon.y,weapon.z);pod.rotation.x=Math.PI/2;pod.scaling.set(weapon.w/2,weapon.d,weapon.h/2);pod.material=shell;pod.metadata={bodyPart:part};
        box('rampage shoulder amber plate',weapon.w*.8,.16,.62,x,weapon.y+weapon.h/2+.09,weapon.z-.12,rampageGold!,torso,part);
        const gun=MeshBuilder.CreateCylinder('rampage side cannon',{height:.72,diameterTop:.34,diameterBottom:.58,tessellation:8},scene);
        gun.parent=torso;gun.rotation.z=Math.PI/2;gun.position.set(side*3.12,weapon.y-.05,weapon.z+.22);gun.material=trim;gun.metadata={bodyPart:part};
        const muzzle=MeshBuilder.CreateCylinder('rampage side muzzle',{height:.1,diameter:.37,tessellation:8},scene);
        muzzle.parent=torso;muzzle.rotation.z=Math.PI/2;muzzle.position.set(side*3.48,weapon.y-.05,weapon.z+.22);muzzle.material=dark;muzzle.metadata={bodyPart:part};
      }
      if(!heavy&&!darkenSentry&&!scorpSentry){
        box('pod rim',weapon.w*.8,.14,weapon.d+.1,x,weapon.y+.35,weapon.z,trim,torso,part);
        box('weapon muzzle',weapon.w*.7,weapon.h*.55,.18,x,weapon.y,weapon.z+weapon.d/2+.07,dark,torso,part);
        box('weapon face panel',.36,.3,.2,x+side*.28,weapon.y+.05,weapon.z+weapon.d/2+.12,darkenPod??accent,torso,part);
      }
      if(heavy&&!darkenTactical&&!scorpTactical){
        if(unionTactical){
          box('rampage shoulder face',weapon.w*.64,weapon.h*.5,.13,x,weapon.y,weapon.z+weapon.d/2+.04,dark,torso,part);
          box('rampage shoulder red mark',.13,.4,.08,x+side*.28,weapon.y,weapon.z+weapon.d/2+.14,accent,torso,part);
          box('rampage shoulder lower rail',weapon.w,.12,weapon.d,x,weapon.y-weapon.h/2,weapon.z,trim,torso,part);
        }else{
          box('shoulder blue cap',weapon.w+.12,.27,weapon.d+.1,x,weapon.y+weapon.h/2+.05,weapon.z,accent,torso,part);
          box('shoulder black face',weapon.w*.75,weapon.h*.63,.16,x,weapon.y,weapon.z+weapon.d/2+.06,dark,torso,part);
          box('shoulder white divider',weapon.w*.88,.16,.2,x,weapon.y-.24,weapon.z+weapon.d/2+.12,shell,torso,part);
          box('shoulder lower rail',weapon.w+.06,.16,weapon.d+.12,x,weapon.y-weapon.h/2,weapon.z,trim,torso,part);
        }
      }
      if(darkenTactical){
        const podPart=part;
        box('stalker dark pod face',weapon.w*.72,weapon.h*.66,.06,0,0,weapon.d/2+.04,dark,pod,podPart);
        for(let band=0;band<3;band++)box('stalker pod red grille',weapon.w*.82,weapon.h*.055,.08,0,weapon.h*.31-band*weapon.h*.22,weapon.d/2+.09,accent,pod,podPart);
        for(const edge of [-1,1])box('stalker pod edge',.1,weapon.h*.9,weapon.d*.92,edge*(weapon.w/2-.05),0,0,trim,pod,podPart);
        for(let rib=0;rib<4;rib++)box('stalker pod top rib',weapon.w*.82,.055,.1,0,weapon.h/2+.035,-weapon.d*.32+rib*weapon.d*.2,dark,pod,podPart);
        box('stalker lower pod lip',weapon.w*.94,.12,weapon.d*.86,0,-weapon.h/2+.05,.05,accent,pod,podPart);
        box('stalker rear panel',weapon.w*.68,weapon.h*.55,.07,0,0,-weapon.d/2-.04,dark,pod,podPart);
        const panel=new Mesh('stalker pod side recess',scene),panelData=new VertexData();
        const outline:[number,number][]=[[-.38,.13],[.15,.2],[.36,.03],[.23,-.24],[-.23,-.19],[-.42,-.04]];
        panelData.positions=outline.flatMap(([z,y])=>[side*(weapon.w/2+.045),y*weapon.h,z*weapon.d]);
        panelData.indices=[0,1,2,0,2,3,0,3,4,0,4,5];panelData.normals=[];
        VertexData.ComputeNormals(panelData.positions,panelData.indices,panelData.normals);panelData.applyToMesh(panel);
        panel.parent=pod;panel.material=dark;panel.material.backFaceCulling=false;panel.metadata={bodyPart:podPart};
        const hinge=MeshBuilder.CreateCylinder('stalker pod side hinge',{height:.08,diameter:.48,tessellation:8},scene);hinge.parent=pod;hinge.position.set(side*(weapon.w/2+.05),-.12,-weapon.d*.14);hinge.rotation.z=Math.PI/2;hinge.material=dark;hinge.metadata={bodyPart:podPart};
      }
      if(!darkenSentry&&!scorpSentry&&!darkenTactical&&!scorpTactical)box('barrel',.22,.22,heavy?1.3:1.1,x,weapon.y-.17,weapon.z+weapon.d/2+.5,dark,torso,part);
      const leg=new TransformNode('leg',scene);leg.parent=root;leg.position.set(side*shape.legX,'legHip' in shape?shape.legHip:spec.height*.5,darkenTactical?DARKEN_TACTICAL_HIP_Z:0);if(scorpSentry)leg.rotation.z=side*SCORP_SENTRY_SPLAY;if('legScale' in shape)leg.scaling.set(shape.legScale.x,shape.legScale.y,shape.legScale.z);legs.push(leg);
      if(union){const shoulder=VEHICLE_SHAPES['union-sentry'].shoulder;const cap=MeshBuilder.CreateCylinder('prowler shoulder armor',{diameter:2,height:1,tessellation:8},scene);cap.parent=leg;cap.position.set(0,spec.height*.6+shoulder.y-spec.height*.5,shoulder.z);cap.rotation.x=Math.PI/2;cap.scaling.set(shoulder.w/2,shoulder.d,shoulder.h/2);cap.material=accent;cap.metadata={bodyPart:side<0?'leftLeg':'rightLeg'};}
      if(scorpSentry){
        box('scorp hip',.74,.5,.58,0,-.22,.02,scorpThigh!,leg,side<0?'leftLeg':'rightLeg');
        box('thigh',.58,SCORP_SENTRY_THIGH+.16,.5,0,-SCORP_SENTRY_THIGH/2,.02,scorpShin!,leg,side<0?'leftLeg':'rightLeg');
      }else box('thigh',darkenTactical?.62:scorpTactical?.72:darkenSentry?.62:heavy?1.12:.92,darkenTactical?DARKEN_TACTICAL_THIGH*.92:scorpTactical?SCORP_TACTICAL_THIGH*.92:spec.height*.26,darkenTactical?.46:scorpTactical?.62:darkenSentry?.52:.95,0,darkenTactical?-DARKEN_TACTICAL_THIGH*.5:scorpTactical?-SCORP_TACTICAL_THIGH*.5:-spec.height*.13,0,shell,leg);
      if(scorpTactical){box('td hip collar',1.1,.32,1.02,0,-.12,0,tdSilver!,leg,side<0?'leftLeg':'rightLeg');box('td thigh inset',.62,spec.height*.15,.12,0,-spec.height*.13,.52,tdOrange!,leg,side<0?'leftLeg':'rightLeg');}
      if(darkenTactical){box('stalker thigh dark channel',.12,DARKEN_TACTICAL_THIGH*.68,.08,side*.2,-DARKEN_TACTICAL_THIGH*.5,.25,dark,leg,side<0?'leftLeg':'rightLeg');box('stalker hip armor',.62,.42,.7,0,-.12,.02,trim,leg,side<0?'leftLeg':'rightLeg');}

      if(!heavy&&!darkenSentry&&!scorpSentry){
        if(union){const support=VEHICLE_SHAPES['union-sentry'].upperLeg;box('shoulder leg support',support.w,support.h,support.d,0,support.y-spec.height*.5,support.z,shell,leg);box('shoulder support inset',support.w*.55,support.h*.75,.13,0,support.y-spec.height*.5,support.z+support.d/2+.02,dark,leg);}
        box('hip armor',1.1,.65,1.22,0,-.2,.1,shell,leg);
        box('thigh inset',.68,.7,.12,0,-spec.height*.13,.52,dark,leg);
        box('leg side armor',.12,.82,.76,side*.51,-spec.height*.13,.08,accent,leg);
      }
      const knee=new TransformNode('knee',scene);knee.parent=leg;knee.position.y=darkenTactical?-DARKEN_TACTICAL_THIGH:scorpTactical?-SCORP_TACTICAL_THIGH:scorpSentry?-SCORP_SENTRY_THIGH:-spec.height*.26;knees.push(knee);
      if(scorpSentry)box('shin',.52,SCORP_SENTRY_SHIN+.16,.46,0,-SCORP_SENTRY_SHIN/2,.02,scorpShin!,knee,side<0?'leftLeg':'rightLeg');
      else box('shin',darkenTactical?.42:scorpTactical?.56:darkenSentry?.5:heavy?1.38:1.12,darkenTactical?DARKEN_TACTICAL_SHIN*.9:scorpTactical?SCORP_TACTICAL_SHIN*.92:spec.height*.22,darkenTactical?.38:scorpTactical?.52:darkenSentry?.44:1.15,0,darkenTactical?-DARKEN_TACTICAL_SHIN*.5:scorpTactical?-SCORP_TACTICAL_SHIN*.5:-spec.height*.11,darkenTactical||scorpTactical?0:darkenSentry?0:.12,darkenTactical?trim:scorpTactical?tdSilver!:shell,knee);
      if(scorpTactical){box('td knee',.78,.4,.76,0,-.08,0,dark,knee,side<0?'leftLeg':'rightLeg');box('td shin front rail',.14,SCORP_TACTICAL_SHIN*.7,.1,side*.2,-SCORP_TACTICAL_SHIN*.5,.3,tdOrange!,knee,side<0?'leftLeg':'rightLeg');box('td ankle cuff',.74,.28,.72,0,-SCORP_TACTICAL_SHIN+.12,0,tdOrange!,knee,side<0?'leftLeg':'rightLeg');}
      if(darkenTactical){box('stalker knee housing',.58,.4,.55,0,-.08,0,dark,knee,side<0?'leftLeg':'rightLeg');box('stalker shin gold rail',.1,DARKEN_TACTICAL_SHIN*.72,.08,side*.18,-DARKEN_TACTICAL_SHIN*.5,.2,shell,knee,side<0?'leftLeg':'rightLeg');box('stalker ankle cuff',.57,.23,.54,0,-DARKEN_TACTICAL_SHIN+.12,0,shell,knee,side<0?'leftLeg':'rightLeg');}
      if(darkenSentry){const legPart:BodyPart=side<0?'leftLeg':'rightLeg';box('darken knee armor',.82,.86,.9,0,.16,.16,trim,knee,legPart);const disc=MeshBuilder.CreateCylinder('darken knee disc',{height:.05,diameter:.3,tessellation:10},scene);disc.parent=knee;disc.rotation.x=Math.PI/2;disc.position.set(0,.22,.58);disc.material=dark;disc.metadata={bodyPart:legPart};box('darken shin red band',.56,.12,.48,0,-spec.height*.08,.04,accent,knee,legPart);box('darken shin gray cuff',.6,.26,.52,0,-spec.height*.175,0,trim,knee,legPart);}
      if(!heavy&&!darkenSentry&&!scorpSentry){
        box('knee band',1.24,.24,1.27,0,-.1,.12,trim,knee);
        box('shin red armor',.88,spec.height*.12,.16,0,-spec.height*.095,.77,accent,knee);
        box('shin rear armor',.88,spec.height*.1,.13,0,-spec.height*.095,-.49,accent,knee);
        box('ankle band',1.15,.2,1.28,0,-spec.height*.19,.12,trim,knee);
      }
      if(heavy&&!darkenTactical&&!scorpTactical){
        box('thigh black inset',.85,spec.height*.13,.12,0,-spec.height*.13,.54,dark,leg);
        box('upper leg white cuff',1.3,.3,1.12,0,-.22,.05,shell,leg);
        if(u.kind==='merc-tactical'){
          box('rear thigh armor',1.05,spec.height*.16,.16,0,-spec.height*.13,-.53,shell,leg,side<0?'leftLeg':'rightLeg');
          box('rear thigh inset',.62,spec.height*.11,.08,0,-spec.height*.13,-.65,dark,leg,side<0?'leftLeg':'rightLeg');
        }
        box('tactical knee band',1.5,.32,1.3,0,-.1,.12,trim,knee);
        if(unionTactical){
          box('rampage shin front armor',1.25,spec.height*.16,.16,0,-spec.height*.12,.79,trim,knee,side<0?'leftLeg':'rightLeg');
          const mark=MeshBuilder.CreateCylinder('rampage shin red roundel',{height:.08,diameter:.34,tessellation:10},scene);
          mark.parent=knee;mark.rotation.x=Math.PI/2;mark.position.set(0,-spec.height*.15,.9);mark.material=accent;mark.metadata={bodyPart:side<0?'leftLeg':'rightLeg'};
        }else{
          box('shin blue armor',1.3,spec.height*.13,.18,0,-spec.height*.115,.79,accent,knee);
          box('shin black vent',.9,.32,.2,0,-spec.height*.12,.89,dark,knee);
        }
        box('shin white seam',1.4,.18,.22,0,-spec.height*.065,.9,shell,knee);
        box('shin lower white cuff',1.5,.27,1.35,0,-spec.height*.2,.12,shell,knee);
        if(u.kind==='merc-tactical'){
          box('rear shin blue armor',1.25,spec.height*.14,.18,0,-spec.height*.115,-.66,accent,knee,side<0?'leftLeg':'rightLeg');
          box('rear shin dark vent',.78,.34,.12,0,-spec.height*.12,-.78,dark,knee,side<0?'leftLeg':'rightLeg');
          box('rear shin white seam',1.28,.16,.12,0,-spec.height*.065,-.81,shell,knee,side<0?'leftLeg':'rightLeg');
        }
      }
      let foot:TransformNode;
      if(darkenTactical){const ankle=new TransformNode('stalker ankle',scene);ankle.parent=knee;ankle.position.y=-DARKEN_TACTICAL_SHIN;foot=ankle;box('stalker broad gold foot',1.02,.16,1.7,0,-.02,.42,shell,ankle,side<0?'leftLeg':'rightLeg');box('stalker dark sole',1.16,.12,2.15,0,-.12,.62,dark,ankle,side<0?'leftLeg':'rightLeg');}
      else if(scorpTactical){const ankle=new TransformNode('td ankle',scene);ankle.parent=knee;ankle.position.y=-SCORP_TACTICAL_SHIN;foot=ankle;box('td long foot',.82,.16,1.45,0,-.02,.42,dark,ankle,side<0?'leftLeg':'rightLeg');for(const edge of [-1,1])box('td white claw',.32,.16,.62,edge*.27,.02,1.2,tdFoot!,ankle,side<0?'leftLeg':'rightLeg');}
      else if(scorpSentry){const ankle=new TransformNode('scorp ankle',scene);ankle.parent=knee;ankle.position.y=-SCORP_SENTRY_SHIN;ankle.rotation.z=-side*SCORP_SENTRY_SPLAY;foot=ankle;const toe:BodyPart=side<0?'leftLeg':'rightLeg';box('foot',.86,.16,.66,side*.12,-.05,.06,scorpFoot!,ankle,toe);for(const [toeZ,reach] of [[-.22,.72],[.02,.98],[.24,.64]] as const)box('foot',reach,.12,.2,side*(.22+reach/2),-.06,toeZ,scorpFoot!,ankle,toe);}
      else if(darkenSentry){const ankle=new TransformNode('darken ankle',scene);ankle.parent=knee;ankle.position.y=-spec.height*.22;foot=ankle;const toe:BodyPart=side<0?'leftLeg':'rightLeg';box('foot',.58,.14,.4,0,-.02,.04,trim,ankle,toe);for(const [toeZ,reach] of [[-.16,.46],[.02,.66],[.2,.4]] as const)box('darken foot claw',reach,.11,.14,side*(.18+reach/2),-.04,toeZ,trim,ankle,toe);}
      else foot=box('foot',heavy?1.65:1.5,.45,heavy?2.35:2,0,-spec.height*.22,.2,dark,knee);
      if(unionTactical){box('rampage foot armor',1.5,.17,1.65,0,.2,.18,shell,foot,side<0?'leftLeg':'rightLeg');box('rampage foot toe',1.65,.16,.52,0,.11,.9,trim,foot,side<0?'leftLeg':'rightLeg');}
      feet.push(foot);
      if(u.kind==='merc-tactical')for(const z of [-.75,-.25,.25,.75]){const tread=MeshBuilder.CreatePlane('merc-sole-tread',{width:1.35,height:.14,sideOrientation:Mesh.DOUBLESIDE},scene);tread.parent=foot;tread.rotation.x=Math.PI/2;tread.position.set(0,-.226,z);tread.material=trim;}
    }
    }
    if('track' in shape||spec.category==='hovercraft'){
      const body=new TransformNode('vehicle-body',scene);body.parent=root;body.position.y=torso.position.y;
      for(const mesh of torso.getChildMeshes()){
        if(mesh.metadata?.bodyPart==='leftWeapon'||mesh.metadata?.bodyPart==='rightWeapon'||mesh.name==='weapon pod'||mesh.name==='barrel'||mesh.name==='upper turret'||mesh.name==='turret black ring')continue;
        mesh.parent=body;
      }
    }
    const parts=Object.fromEntries(PARTS.map((part):[BodyPart,PartVisual]=>[part,{meshes:[],paint:[],flash:0,smoke:0}])) as Record<BodyPart,PartVisual>;
    for(const mesh of root.getChildMeshes() as Mesh[]){
      const part:BodyPart=mesh.metadata?.bodyPart??(mesh.isDescendantOf(legs[0])?'leftLeg':mesh.isDescendantOf(legs[1])?'rightLeg':mesh.name==='weapon pod'||mesh.name==='barrel'?(mesh.position.x<0?'leftWeapon':'rightWeapon'):mesh.name==='cockpit'||mesh.name==='visor'?'cockpit':'hull');
      const original=mesh.material as StandardMaterial,material=original.clone(`${u.id}-${part}-${mesh.name}`)!;
      mesh.material=material;mesh.metadata={bodyPart:part};parts[part].meshes.push(mesh);parts[part].paint.push({material,base:original.diffuseColor.clone(),glow:original.emissiveColor.clone()});
    }
    accent.dispose();trim.dispose();shell.dispose(false,true);dark.dispose();glow.dispose();darkenPod?.dispose();scorpCanopy?.dispose();scorpChest?.dispose();scorpArm?.dispose();scorpForearm?.dispose();scorpThigh?.dispose();scorpShin?.dispose();scorpFoot?.dispose();tdSilver?.dispose();tdOrange?.dispose();tdTeal?.dispose();tdFoot?.dispose();tdBlue?.dispose();rampageGold?.dispose();
    for(const paint of extraMaterials)paint.dispose();
    if(spiderLegs.length)applyAssaultLegPose(u.kind,spiderLegs);
    return {spiderLegs,cannon,root,torso,legs,knees,feet,phase:0,run:0,lastX:u.x,lastZ:u.z,recoil:0,parts} as Rig;
  }
export function buildSoldierModel(scene:Scene,id:string,hero=false,faction:Faction='merc',heroFaction:Faction='union',material:(name:string,hex:string,glow?:boolean)=>StandardMaterial=(name,hex)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=color(hex);return m;}):SoldierRig {
    const root=new TransformNode(id,scene),upper=new TransformNode('soldier-upper',scene),legs:TransformNode[]=[],knees:TransformNode[]=[],ankles:TransformNode[]=[],arms:TransformNode[]=[];upper.parent=root;
    faction=hero?heroFaction:faction;const union=faction==='union',scorp=faction==='scorp',merc=faction==='merc';root.metadata={faction:hero?heroFaction:faction,kind:scorp?'scorp-combatant':hero?'player':'enemy-soldier'};
    const unionPaint=UNION_INFANTRY_PALETTE,mercPaint=MERC_INFANTRY_PALETTE,scorpPaint=SCORP_INFANTRY_PALETTE,darkenPaint=DARKEN_INFANTRY_PALETTE;
    const metal=(mat:StandardMaterial)=>{mat.specularColor=new Color3(.38,.38,.36);mat.specularPower=28;return mat;};
    const paint=metal(material(union?'union-armor':scorp?'scorp-armor':merc?'merc-uniform':'darken-armor',union?unionPaint.armor:merc?mercPaint.blue:scorp?scorpPaint.armor:darkenPaint.armor));
    const skin=material(union?'union-face':scorp?'scorp-face':merc?'merc-face':'darken-face',union?unionPaint.armor:merc?mercPaint.face:scorp?scorpPaint.face:darkenPaint.armor);
    const dark=material(merc?'merc-black':union?'union-visor':scorp?'scorp-helmet':'darken-visor',merc?mercPaint.black:union?unionPaint.visor:scorp?scorpPaint.helmet:darkenPaint.visor);
    const trim=material(union?'union-seam':merc?'merc-gray':scorp?'scorp-dark':'darken-dark',union?unionPaint.seam:merc?mercPaint.gray:scorp?scorpPaint.dark:darkenPaint.dark);
    const accent=material(union?'union-band':merc?'merc-chevron':scorp?'scorp-orange':'darken-trim',union?unionPaint.band:merc?mercPaint.chevron:scorp?scorpPaint.orange:darkenPaint.dark);
    const boots=union?paint:merc?metal(material('merc-boot',mercPaint.boot)):scorp?material('scorp-foot',scorpPaint.foot):paint;
    const armor=merc?metal(material('merc-white-armor',mercPaint.white)):paint;
    const glove=union?paint:dark;
    const rifleBody=union?material('union-rifle',unionPaint.rifle):scorp?material('scorp-rifle',scorpPaint.rifle):dark;
    const rifleDark=union?material('union-rifle-dark',unionPaint.rifleDark):scorp?trim:dark;
    const box=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,parent:TransformNode,mat=paint)=>{const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);mesh.parent=parent;mesh.position.set(x,y,z);mesh.material=mat;return mesh;};
    const cylinder=(name:string,h:number,top:number,bottom:number,x:number,y:number,z:number,parent:TransformNode,mat=paint)=>{const mesh=MeshBuilder.CreateCylinder(name,{height:h,diameterTop:top,diameterBottom:bottom,tessellation:8},scene);mesh.parent=parent;mesh.position.set(x,y,z);mesh.material=mat;return mesh;};
    const span=(name:string,from:Vector3,to:Vector3,diameter:number,parent:TransformNode,mat:StandardMaterial)=>{const delta=to.subtract(from),mesh=MeshBuilder.CreateCylinder(name,{height:1,diameter,tessellation:8},scene);mesh.parent=parent;mesh.position.copyFrom(from.add(to).scale(.5));mesh.scaling.y=Math.max(.001,delta.length());mesh.rotationQuaternion=Quaternion.FromUnitVectorsToRef(Vector3.Up(),delta.normalize(),new Quaternion());mesh.material=mat;return mesh;};
    const {height,headHeight,hipHeight}=SOLDIER_PROPORTIONS;
    // The head sphere is the top of the 1.9 m, eight-head silhouette. Helmet pieces stay inside it.
    const head=MeshBuilder.CreateSphere('soldier-head',{diameter:1,segments:24},scene);head.parent=upper;head.scaling.set(.2,headHeight,.21);head.position.y=height-headHeight/2;head.material=skin;
    const helmet=MeshBuilder.CreateSphere('soldier-helmet',{diameter:1,segments:16},scene);helmet.parent=upper;helmet.scaling.set(.228,.1,.23);helmet.position.y=height-.05;helmet.material=scorp?dark:merc?armor:paint;
    cylinder('soldier-neck',.055,.09,.11,0,height-headHeight-.02,0,upper,scorp?paint:skin);
    if(union){box('soldier-visor',.15,.022,.02,0,1.775,.112,upper,dark);box('soldier-visor-bar',.026,.05,.016,0,1.742,.116,upper,dark);box('union-helmet-band',.15,.026,.15,0,1.845,.01,upper,accent);}
    else if(merc)box('merc-brow',.15,.028,.035,0,1.8,.09,upper,armor);
    else if(scorp)box('scorp-collar',.16,.05,.12,0,1.64,0,upper,dark);
    else box('soldier-visor',.14,.026,.018,0,1.772,.112,upper,dark);
    const body=cylinder('soldier-body',.50,.52,.42,0,1.35,0,upper);body.scaling.z=.7;
    box('soldier-pelvis',.4,.16,.28,0,1.02,0,root);box('soldier-belt',.42,.05,.3,0,1.105,0,root,trim);
    box('soldier-back-plate',.32,.32,.05,0,1.38,-.16,upper,trim);
    if(merc){box('merc-white-chest',.36,.3,.07,0,1.4,.18,upper,armor);box('merc-gray-waist',.32,.1,.05,0,1.2,.16,upper,trim);}
    else if(union){box('union-chest',.34,.28,.05,0,1.4,.175,upper,paint);box('union-chest-stripe',.04,.26,.016,0,1.4,.205,upper,trim);}
    else if(scorp){
      const emblem=MeshBuilder.CreateCylinder('scorp-chest-emblem',{height:.04,diameter:.2,tessellation:16},scene);emblem.parent=upper;emblem.position.set(0,1.42,.2);emblem.rotation.x=Math.PI/2;emblem.material=material('scorp-emblem',scorpPaint.emblem);
      const core=cylinder('scorp-chest-core',.03,.08,.08,0,1.42,.225,upper,accent);core.rotation.x=Math.PI/2;
    }else box('darken-chest',.32,.26,.05,0,1.4,.175,upper,paint);
    for(const side of [-1,1] as const){
      const pad=box(merc?'merc-pauldron':'soldier-pauldron',.26,.11,.22,side*.36,1.5,.04,upper,merc?paint:armor);pad.rotation.z=side*-.2;pad.rotation.x=.1;
      if(union)box('union-pauldron-rim',.24,.02,.2,side*.36,1.55,.05,upper,trim);
      if(scorp)box('scorp-shoulder-patch',.1,.05,.1,side*.42,1.52,.1,upper,accent);
      if(merc)box('merc-white-shoulder',.14,.04,.14,side*.34,1.55,.08,upper,armor);
      const arm=new TransformNode('soldier-shoulder',scene);arm.parent=upper;arm.position.set(side*.3,1.46,.04);arms.push(arm);
      const right=side===1,elbow=new Vector3(right?-.04:.06,-.26,.12),hand=new Vector3(right?-.14:.2,-.36,right?.22:.34);
      span('soldier-arm',Vector3.Zero(),elbow,.15,arm,paint);span('soldier-forearm',elbow,hand,.12,arm,paint);
      box('soldier-hand',.09,.09,.1,hand.x,hand.y,hand.z,arm,glove);
      const leg=new TransformNode('soldier-leg',scene);leg.parent=root;leg.position.set(side*.125,hipHeight,0);legs.push(leg);
      const thigh=scorp?material('scorp-pale',scorpPaint.pale):paint;
      cylinder('soldier-thigh',INFANTRY_GAIT.upper,.18,.15,0,-INFANTRY_GAIT.upper/2,0,leg,thigh);
      box('soldier-thigh-plate',.16,.22,.06,0,-INFANTRY_GAIT.upper*.42,.08,leg,merc?paint:thigh);
      const knee=new TransformNode('soldier-knee',scene);knee.parent=leg;knee.position.y=-INFANTRY_GAIT.upper;knees.push(knee);
      const cap=MeshBuilder.CreateSphere('soldier-kneecap',{diameter:.16,segments:12},scene);cap.parent=knee;cap.position.z=.05;cap.material=armor;
      cylinder('soldier-shin',INFANTRY_GAIT.lower,.15,.13,0,-INFANTRY_GAIT.lower/2,0,knee,paint);
      box('soldier-greave',.15,.28,.06,0,-INFANTRY_GAIT.lower*.55,.07,knee,merc?paint:armor);
      if(merc){box('merc-shin-chevron',.1,.022,.02,-.025,-.3,.1,knee,accent).rotation.z=.6;box('merc-shin-chevron',.1,.022,.02,.025,-.3,.1,knee,accent).rotation.z=-.6;}
      if(scorp)box('scorp-shin-band',.14,.09,.045,0,-.32,.08,knee,accent);
      const ankle=new TransformNode('soldier-ankle',scene);ankle.parent=knee;ankle.position.y=-INFANTRY_GAIT.lower;ankles.push(ankle);
      // The boot underside is the ground plane. Toes stay on or above it.
      box('soldier-boot',scorp?.16:.17,.12,scorp?.22:.32,0,-.06,scorp?.02:.05,ankle,boots);
      if(scorp)for(const toe of [-.05,0,.05])box('scorp-claw',.032,.045,.12,toe,-.09,.14,ankle,boots);
      else box('soldier-boot-toe',.12,.08,.12,0,-.05,.18,ankle,boots);
    }
    const gun=new TransformNode('soldier-rifle-mount',scene);gun.parent=arms[1];gun.position.set(-.12,-.34,.24);gun.rotation.y=.95;
    box('soldier-rifle',.08,.09,.62,0,0,.08,gun,rifleBody);
    box('soldier-rifle-stock',.07,.12,.16,0,.01,-.26,gun,rifleDark);
    const barrel=cylinder('soldier-rifle-barrel',.24,.038,.038,0,0,.5,gun,rifleDark);barrel.rotation.x=Math.PI/2;
    box('soldier-rifle-grip',.04,.09,.045,0,-.07,-.06,gun,rifleDark);
    const rig={root,upper,legs,knees,ankles,arms,lastX:NaN,lastZ:NaN,phase:0,run:0,direction:1};return rig;
  }
export function buildLaserProjectile(scene:Scene,weapon:string|undefined,name:string,fxMaterial:(name:string,hex:string,glow?:boolean)=>StandardMaterial,gausMaterial:(weapon?:string)=>StandardMaterial){
    if(weapon==='GAUS30'){
      const bolt=MeshBuilder.CreateBox(name,{width:GAUS30_BEAM_WIDTH,height:GAUS30_BEAM_THICKNESS,depth:24},scene);
      const paint=gausMaterial(weapon);bolt.material=paint;bolt.isPickable=false;bolt.metadata={weapon,visual:'blue-laser',shape:'thin-plate'};
      return bolt;
    }
    if(weapon==='GAUS20'){const bolt=MeshBuilder.CreateCylinder(name,{height:6,diameter:.12,tessellation:8},scene);bolt.rotation.x=Math.PI/2;bolt.material=fxMaterial('gaus-blue','#388bff',true);bolt.isPickable=false;bolt.metadata={weapon,visual:'blue-laser'};return bolt;}
    if(weapon==='RAID'||weapon==='FIL-30'){const bolt=MeshBuilder.CreateCylinder(name,{height:SLENDER_LASER.length,diameter:SLENDER_LASER.diameter,tessellation:SLENDER_LASER.tessellation},scene);bolt.rotation.x=Math.PI/2;bolt.material=fxMaterial(laserMaterialName(SLENDER_LASER.color),SLENDER_LASER.color,true);bolt.isPickable=false;bolt.metadata={weapon,visual:'slender-laser'};const core=MeshBuilder.CreateCylinder('slender-laser-core',{height:SLENDER_LASER.coreLength,diameter:SLENDER_LASER.coreDiameter,tessellation:SLENDER_LASER.coreTessellation},scene);core.parent=bolt;core.material=fxMaterial('laser-core',SLENDER_LASER.coreColor,true);core.isPickable=false;return bolt;}
    const bolt=MeshBuilder.CreateDisc(name,{radius:DIAMOND_LASER.radius,tessellation:DIAMOND_LASER.tessellation,sideOrientation:Mesh.DOUBLESIDE},scene);bolt.billboardMode=Mesh.BILLBOARDMODE_ALL;
    const paint=diamondLaserColor(weapon),yellow=paint===YELLOW_LASER;bolt.material=fxMaterial(laserMaterialName(paint),paint,true);bolt.isPickable=false;bolt.metadata={weapon,visual:yellow?'yellow-laser':paint===GREEN_LASER?'green-laser':'red-laser'};
    const core=MeshBuilder.CreateDisc('laser-white-core',{radius:DIAMOND_LASER.coreRadius,tessellation:DIAMOND_LASER.tessellation,sideOrientation:Mesh.DOUBLESIDE},scene);core.parent=bolt;core.position.z=DIAMOND_LASER.coreOffset;core.material=fxMaterial('laser-core',DIAMOND_LASER.coreColor,true);core.isPickable=false;
    return bolt;
  }
export function buildRocketProjectile(scene:Scene,weapon:string,material:(name:string,hex:string,glow?:boolean)=>StandardMaterial){
 const root=new TransformNode('missile-preview',scene),gas=weapon==='GASHR'||weapon==='EGGER';
 const body=MeshBuilder.CreateCylinder('missile-body',{height:gas?.45:1.6,diameter:gas?.22:.35,tessellation:8},scene);body.parent=root;body.rotation.x=Math.PI/2;body.material=material('missile-body','#d3d1b7');
 const nose=MeshBuilder.CreateCylinder('missile-nose',{height:.6,diameterTop:0,diameterBottom:.35,tessellation:8},scene);nose.parent=root;nose.rotation.x=Math.PI/2;nose.position.z=1.1;nose.material=material('missile-nose','#ac5e3b');nose.setEnabled(!gas);
 for(const spin of [0,Math.PI/2]){const fin=MeshBuilder.CreateBox('missile-fin',{width:1,height:.06,depth:.45},scene);fin.parent=root;fin.position.z=-.55;fin.rotation.z=spin;fin.material=material('missile-body','#d3d1b7');fin.setEnabled(!gas);}
 const flame=MeshBuilder.CreateCylinder('rocket-exhaust',{height:2,diameterTop:.4,diameterBottom:0,tessellation:6},scene);flame.parent=root;flame.position.z=-1.7;flame.rotation.x=Math.PI/2;flame.material=material('exhaust','#ffb94c',true);flame.setEnabled(!gas);
 return {root,flame};
}
export function buildGunTracer(scene:Scene,from:Vector3,to:Vector3,weapon:string,name:string,fxMaterial:(name:string,hex:string,glow?:boolean)=>StandardMaterial){
    const direction=to.subtract(from),length=direction.length();direction.normalize();
    const side=Vector3.Cross(direction,Math.abs(direction.y)>.95?Vector3.Right():Vector3.Up()).normalize().scale(.035),up=Vector3.Cross(direction,side).normalize().scale(.035);
    const positions:number[]=[],indices:number[]=[],count=Math.max(1,Math.min(40,Math.ceil(length/3))),spacing=length/count,dash=Math.min(1.2,spacing*.45);
    for(let i=0;i<count;i++){
      const start=from.add(direction.scale(i*spacing)),end=start.add(direction.scale(dash));
      for(const cross of [side,up]){const index=positions.length/3;for(const point of [start.subtract(cross),start.add(cross),end.add(cross),end.subtract(cross)])positions.push(point.x,point.y,point.z);indices.push(index,index+1,index+2,index,index+2,index+3);}
    }
    const tracer=new Mesh(name,scene),data=new VertexData();data.positions=positions;data.indices=indices;data.normals=Array(positions.length).fill(0);for(let i=1;i<data.normals.length;i+=3)data.normals[i]=1;data.applyToMesh(tracer);
    const paint=fxMaterial('machinegun-red-tracer','#ff2413',true);paint.disableLighting=true;paint.fogEnabled=false;paint.backFaceCulling=false;tracer.material=paint;tracer.isPickable=false;tracer.metadata={weapon,visual:'dashed-mg-tracer',segments:count};return tracer;
  }
export class World {
  destructions=new Map<string,Destruction>();
  wreckRigs=new Map<string,TransformNode>();
  engine:Engine;scene:Scene;camera:FreeCamera; rigs=new Map<string,Rig>();
  aipShadows=new Map<string,TransformNode>();
  facilityRuins=new Map<string,TransformNode>();
  private ground?:GroundMesh;
  private aipShadowPaint?:StandardMaterial;
  completionTime:number|null=null;
  mode=0;effects:Effect[]=[];waypoint:Mesh;
  soldierRigs=new Map<string,SoldierRig>();
  missileRigs=new Map<number,{root:TransformNode;smokeTimer:number;flame:Mesh}>();
  private fxMaterials=new Map<string,StandardMaterial>();
  private mineRigs=new Map<string,Mesh>();
  private mineControlFires=new Map<string,Destruction>();
  private burnedMineControls=new Set<string>();
  private updateMineControlSmoke(dt:number){
    const liveMines=new Set(this.sim.mines.filter(mine=>!mine.spent).map(mine=>mine.id));
    for(const field of this.sim.mission.minefields??[]){
      this.scene.getTransformNodeByName(`minefield-${field.id}`)?.setEnabled(field.mines.some(mine=>liveMines.has(mine.id)));
    }
    for(const control of this.sim.facilities.filter(facility=>facility.facilityType==='mine-control'&&!facility.alive)){
      if(this.burnedMineControls.has(control.id))continue;
      const mines=(this.sim.mission.minefields??[]).filter(field=>field.controlFacilityId===control.id).flatMap(field=>field.mines);
      let fire=this.mineControlFires.get(control.id);
      if(!fire){
        const root=new TransformNode(`mine-control-fire-${control.id}`,this.scene);root.position.set(control.x,0,control.z);
        const flames:Mesh[]=[];
        for(let i=0;i<8;i++){
          const flame=MeshBuilder.CreateCylinder('mine-control-flame',{height:1,diameterTop:0,diameterBottom:1,tessellation:5},this.scene);
          flame.parent=root;flame.rotation.y=i*1.7;flame.material=this.fxMaterial(i%2?'flame-orange':'flame-yellow',i%2?'#ff4810':'#ffc333',true);flame.isPickable=false;flames.push(flame);
        }
        const mineFlames:Mesh[]=[];
        for(const mine of mines)for(let i=0;i<MINEFIELD_BURN.flameCount;i++){
          const tongue=MeshBuilder.CreateCylinder('mine-site-flame',{height:1,diameterTop:0,diameterBottom:1,tessellation:5},this.scene);
          tongue.parent=root;tongue.rotation.y=i*1.7;tongue.material=this.fxMaterial(i%2?'flame-orange':'flame-yellow',i%2?'#ff4810':'#ffc333',true);tongue.isPickable=false;
          tongue.metadata={x:mine.x-control.x,z:mine.z-control.z,i};mineFlames.push(tongue);
        }
        fire={age:0,smokeTimer:0,root,flames,mineFlames};this.mineControlFires.set(control.id,fire);
        this.burst({x:control.x,y:control.height*.5,z:control.z},true);
      }
      fire.age+=dt;
      const fade=Math.max(0,1-Math.max(0,fire.age-VEHICLE_DESTRUCTION.burn)/(VEHICLE_DESTRUCTION.smokeEnd-VEHICLE_DESTRUCTION.burn));
      fire.flames.forEach((flame,i)=>{const pulse=.85+.15*Math.sin(fire.age*17+i*2.4),height=control.height*(.45+.1*(i%3))*MINEFIELD_BURN.controlFlame,width=1.8*MINEFIELD_BURN.controlFlame;flame.position.set(Math.sin(i*2.4)*control.width*.18,height*pulse*.5,Math.cos(i*2.4)*control.depth*.18);flame.scaling.set(width*pulse,height*pulse,width*pulse);flame.visibility=fade;});
      for(const tongue of fire.mineFlames??[]){const spot=tongue.metadata as {x:number;z:number;i:number},pulse=.85+.15*Math.sin(fire.age*17+spot.i*2.4),height=MINEFIELD_BURN.flameHeight+MINEFIELD_BURN.flameStep*(spot.i%3);tongue.position.set(spot.x+Math.sin(spot.i*2.4)*1.15,height*pulse*.5,spot.z+Math.cos(spot.i*2.4)*1.15);tongue.scaling.set(MINEFIELD_BURN.flameWidth*pulse,height*pulse,MINEFIELD_BURN.flameWidth*pulse);tongue.visibility=fade;}
      if(dt>0&&fire.age<VEHICLE_DESTRUCTION.smokeEnd){fire.smokeTimer+=dt;if(fire.smokeTimer>=.22){fire.smokeTimer%=.22;const smoke=MeshBuilder.CreateSphere('mine-control-smoke',{diameter:MINEFIELD_BURN.controlSmokeDiameter,segments:5},this.scene);smoke.position.set(control.x,control.height*.65,control.z);smoke.material=this.fxMaterial('smoke','#6d6a60');this.addEffect(smoke,MINEFIELD_BURN.controlSmokeLife,'smoke',new Vector3(.45,MINEFIELD_BURN.controlSmokeRise,.2));const count=Math.min(mines.length,MINEFIELD_BURN.sitesPerTick);for(let n=0;n<count;n++){const index=fire.mineCursor??0,mine=mines[index%mines.length]!;fire.mineCursor=index+1;const site=MeshBuilder.CreateSphere('mine-site-smoke',{diameter:MINEFIELD_BURN.smokeDiameter,segments:5},this.scene);site.position.set(mine.x,MINEFIELD_BURN.smokeStart,mine.z);site.material=this.fxMaterial('smoke','#6d6a60');this.addEffect(site,MINEFIELD_BURN.smokeLife,'smoke',new Vector3(.35,MINEFIELD_BURN.smokeRise,.2));}}}
      if(fire.age>=VEHICLE_DESTRUCTION.clear){fire.root.dispose();this.mineControlFires.delete(control.id);this.burnedMineControls.add(control.id);}
    }
  }
  private terrainRoot!:TransformNode;
  private groundShieldMeshes=new Map<string,Mesh>();
  private groundShieldFlames=new Map<string,{mesh:Mesh;base:number[];positions:number[];height:number;phase:number}[]>();
  private groundShieldTime=0;
  private kick=0;renderError:string|null=null;
  constructor(public canvas:HTMLCanvasElement,public sim:Simulation,engine?:Engine){
    this.mode=initialCameraMode(sim.mission.initialView,!!(sim.mounted??sim.passenger));
    this.engine=engine??new Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,limitDeviceRatio:2},true);this.scene=new Scene(this.engine);this.engine.onEffectErrorObservable.add(({errors})=>{this.renderError=errors;});this.scene.clearColor=new Color4(.46,.66,.79,1);this.scene.fogMode=Scene.FOGMODE_LINEAR;this.scene.fogStart=140;this.scene.fogEnd=680;this.scene.fogColor=new Color3(.67,.72,.67);
    this.camera=new FreeCamera('camera',new Vector3(0,1.7,0),this.scene);this.camera.minZ=.1;this.camera.maxZ=1400;this.camera.fov=1.15;
    const hemi=new HemisphericLight('sky',new Vector3(0,1,0),this.scene);hemi.intensity=.85;hemi.groundColor=color('#544c34');const sun=new DirectionalLight('sun',new Vector3(-.5,-1,.35),this.scene);sun.intensity=1.1;
    this.terrain();
    for(const unit of sim.units)this.makeMech(unit);
    const wpMat=this.material('wp','#b8e77b',true);this.waypoint=MeshBuilder.CreateTorus('waypoint',{diameter:38,thickness:.35,tessellation:40},this.scene);this.waypoint.position.set((this.sim.mission.waypoints[0]?.x??0),.25,(this.sim.mission.waypoints[0]?.z??0));this.waypoint.material=wpMat;this.waypoint.visibility=0;
    if(typeof window!=='undefined')window.addEventListener('resize',()=>this.engine.resize());
  }
  material(name:string,hex:string,glow=false){const m=new StandardMaterial(name,this.scene);m.diffuseColor=color(hex);m.specularColor=new Color3(.08,.08,.08);if(glow)m.emissiveColor=color(hex);return m;}
  terrain(){
    this.mineRigs.clear();this.groundShieldMeshes.clear();this.groundShieldFlames.clear();this.groundShieldTime=0;this.facilityRuins.clear();this.scene.getMeshByName('storm-cloud-dome')?.dispose(false,true);this.terrainRoot?.dispose(false,true);
    for(const node of [...this.scene.transformNodes])if(node.name.startsWith('minefield-')&&!node.parent)node.dispose(false,true);
    const before=new Set(this.scene.meshes),terrain=this.sim.mission.terrain;this.terrainRoot=new TransformNode('mission-terrain',this.scene);
    const amber=terrain.skyPalette==='amber',storm=terrain.weather==='overcast',grass=terrain.biome==='grassland',snow=terrain.biome==='snow',volcanic=terrain.biome==='volcanic',groundPaint=this.material(snow?'snow':grass?'grass':volcanic?'volcanic-ground':'sand',snow?'#eef5f8':grass?'#649638':volcanic?'#45403a':'#bbae80');
    this.scene.clearColor=amber?new Color4(.78,.48,.12,1):snow?new Color4(.76,.79,.81,1):storm?new Color4(.22,.28,.34,1):new Color4(.46,.66,.79,1);if(terrain.skyColor){const measured=color(terrain.skyColor);this.scene.clearColor=new Color4(measured.r,measured.g,measured.b,1);}this.scene.fogStart=storm?400:140;this.scene.fogEnd=storm?1550:680;this.scene.fogColor=volcanic?color('#55483b'):amber?color('#bf994c'):snow?color('#e3edf2'):storm?color('#697574'):grass?color('#b2c7a0'):new Color3(.67,.72,.67);const sun=this.scene.getLightByName('sun')!;sun.intensity=storm?.48:1.1;if(storm)overcastSky(this.scene,terrain.seed,snow,amber);if(terrain.ridgeStyle==='rocky')rockyMountains(this.scene,terrain);const sky=this.scene.getLightByName('sky') as HemisphericLight;sky.intensity=storm?.9:.85;sky.groundColor=color(snow?'#b6c7d8':grass?'#40582e':volcanic?'#292725':'#544c34');
    const shiftGround=grass||snow||terrain.minZ< -900||terrain.maxZ>900;
    const ground=MeshBuilder.CreateGround('valley',{width:Math.max(1800,terrain.halfWidth*2+1000),height:shiftGround?Math.max(1800,terrain.maxZ-terrain.minZ+(grass||snow?1200:400)):1800,subdivisions:90,updatable:true},this.scene);ground.material=groundPaint;if(grass&&(storm||terrain.grassTexture)){groundPaint.diffuseColor=Color3.White();groundPaint.diffuseTexture=grassTexture(this.scene,terrain.seed,this.sim.mission.id==='3-2');}if(snow){groundPaint.diffuseColor=Color3.White();groundPaint.diffuseTexture=snowTexture(this.scene,terrain.seed);}if(volcanic){groundPaint.diffuseColor=Color3.White();groundPaint.diffuseTexture=volcanicTexture(this.scene,terrain.seed);}if(shiftGround)ground.position.z=(terrain.minZ+terrain.maxZ)/2;
    // River coordinates are already in world space, including when the ground shifts along z.
    const rivers=terrainRivers(terrain);const vertices=ground.getVerticesData('position')!;const colors:number[]=[];for(let i=0;i<vertices.length;i+=3){const x=vertices[i],z=vertices[i+2],nearest=rivers.map(river=>({river,distance:riverDistance(river,x,z+ground.position.z)})).sort((a,b)=>a.distance-b.distance)[0],distance=nearest?.distance??Infinity,inner=nearest?nearest.river.width/2-8:0,outer=nearest?nearest.river.width/2+22:0,bank=distance<=inner?1:distance>=outer?0:1-((distance-inner)/(outer-inner))**2*(3-2*(distance-inner)/(outer-inner));vertices[i+1]=(snow?0:grass?Math.min(1,Math.max(0,(Math.abs(x)-terrain.halfWidth-10)/180))*(10+8*Math.sin(x*.009)*Math.cos(z*.007)):Math.abs(x)>terrain.halfWidth+10?Math.max(0,(Math.abs(x)-terrain.halfWidth-10)*.22)*(1+.3*Math.sin(z*.018)):0)-bank*1.5;const v=grass?.94+.045*Math.sin(x*.018+z*.012)*Math.cos(z*.008):.88+.09*Math.sin(x*.14+z*.07)*Math.cos(z*.032);colors.push(v*(1-bank)+(volcanic?.28:.48)*bank,(grass||snow?v:v*.98)*(1-bank)+(volcanic?.25:.38)*bank,(grass||snow?v:v*.85)*(1-bank)+(volcanic?.23:.25)*bank,1);}ground.updateVerticesData('position',vertices);ground.setVerticesData('color',colors);ground.receiveShadows=true;
    this.ground=ground;ground.updateCoordinateHeights();
    const decks=(terrain.cliffs??[]).filter(cliff=>cliff.surface==='deck');
    if(decks.length){
      this.scene.getMaterialByName('map-deck')?.dispose();
      const deckPaint=this.material('map-deck',volcanic?'#45403a':grass?'#649638':snow?'#eef5f8':'#bbae80');
      deckPaint.diffuseColor=groundPaint.diffuseColor.clone();
      if(groundPaint.diffuseTexture)deckPaint.diffuseTexture=groundPaint.diffuseTexture;
      for(const cliff of decks){
        const box=MeshBuilder.CreateBox(cliff.id,{width:cliff.width,height:cliff.height,depth:cliff.depth},this.scene);
        box.position.set(cliff.x,cliff.height/2,cliff.z);box.material=deckPaint;box.isPickable=false;box.metadata={terrainDeck:cliff.id};box.parent=this.terrainRoot;
      }
    }
    for(const river of rivers){
      const samples=riverSamples(river,Math.max(6,river.width/6)),halfWidth=river.width/2-7,left:Vector3[]=[],right:Vector3[]=[];
      for(const point of samples){const nx=point.tz,nz=-point.tx;left.push(new Vector3(point.x-nx*halfWidth,-.7,point.z-nz*halfWidth));right.push(new Vector3(point.x+nx*halfWidth,-.7,point.z+nz*halfWidth));}
      const water=MeshBuilder.CreateRibbon('river-water',{pathArray:[left,right],sideOrientation:Mesh.DOUBLESIDE},this.scene);water.material=this.material(`river-${river.bridgeId}`,river.surface==='lava'?'#d74712':'#245c9a');
      const waterMaterial=water.material as StandardMaterial;waterMaterial.specularColor=river.surface==='lava'?new Color3(.5,.13,.02):new Color3(.42,.52,.62);waterMaterial.emissiveColor=color(river.surface==='lava'?'#9b2208':'#10283b');
      if(river.bridgeWidth>0){const bridge=riverFrameAtZ(river,river.bridgeZ),bridgeYaw=Math.atan2(bridge.tx,bridge.tz);
      for(const side of [-1,1]){
        const hinge=new TransformNode(river===terrain.river?`bridge-hinge-${side}`:`bridge-hinge-${river.bridgeId}-${side}`,this.scene);hinge.parent=this.terrainRoot;hinge.position.set(bridge.x+bridge.tz*side*(river.width/2+9),.2,bridge.z-bridge.tx*side*(river.width/2+9));hinge.rotation.y=bridgeYaw;
        makeBridgeLeaf(this.scene,hinge,side,(river.width+18)/2,river.bridgeWidth);
      }}
    }
    const patchedJunctions:{x:number;z:number}[]=[];
    for(const river of rivers){
      for(const endpoint of river.path??[]){
        if(!endpoint||patchedJunctions.some(point=>Math.hypot(point.x-endpoint.x,point.z-endpoint.z)<.01))continue;
        if(!rivers.some(other=>other!==river&&other.surface===river.surface&&other.path?.some(point=>Math.hypot(point.x-endpoint.x,point.z-endpoint.z)<.01)))continue;
        const patch=MeshBuilder.CreateCylinder('river-junction',{diameter:river.width-14,height:.02,tessellation:12},this.scene);
        patch.position.set(endpoint.x,-.69,endpoint.z);patch.material=this.scene.getMaterialByName(`river-${river.bridgeId}`);patch.isPickable=false;
        patchedJunctions.push(endpoint);
      }
    }
    const stone=grass?null:this.material('sandstone',volcanic?'#54504b':'#bda16d');const band=grass?null:this.material('strata',volcanic?'#3d3935':'#897751');
    const rockPaint=grass&&this.sim.mission.rocks.length?this.material('boulder','#ffffff'):stone;if(rockPaint&&grass){rockPaint.diffuseTexture=boulderTexture(this.scene,terrain.seed);rockPaint.specularColor=Color3.Black();}
    const ridge=(x:number,z:number,i:number)=>{const h=terrain.ridgeHeight+(Math.sin(i*7.1+terrain.seed)+1)*terrain.ridgeVariation;const rock=MeshBuilder.CreateCylinder('mesa',{height:h,diameterTop:16+(i%4)*8,diameterBottom:75+(i%5)*18,tessellation:6,subdivisions:4},this.scene);rock.position.set(x,h/2-3,z);rock.rotation.y=i;rock.material=stone;const line=MeshBuilder.CreateCylinder('sediment',{height:2.5,diameterTop:40+(i%4)*7,diameterBottom:45+(i%4)*7,tessellation:6},this.scene);line.position.set(x,h*.61,z);line.rotation.y=i;line.material=band;};
    if(!grass&&!snow){for(let i=0;i<28;i++){ridge(-terrain.halfWidth-55-(i%3)*42,terrain.minZ-80+i*35,i);ridge(terrain.halfWidth+50+(i%4)*34,terrain.minZ-70+i*35,i+30);}for(let i=0;i<8;i++)ridge(-220+i*65,terrain.maxZ+100,i+60);}
    for(const [i,r] of this.sim.mission.rocks.entries()){const rock=MeshBuilder.CreateSphere('boulder',{diameter:r.r*2,segments:8,updatable:true},this.scene);const positions=rock.getVerticesData('position')!;for(let v=0;v<positions.length;v+=3){if(positions[v+1]>=0)continue;const horiz=Math.hypot(positions[v],positions[v+2]);if(horiz<1e-4)continue;const scale=r.r/horiz;positions[v]*=scale;positions[v+2]*=scale;}rock.updateVerticesData('position',positions);rock.createNormals(true);rock.scaling.y=.75;rock.position.set(r.x,r.r*.55,r.z);rock.rotation.y=.4*i;rock.material=rockPaint;}
    if(!grass&&!snow&&!volcanic){const shrubMat=this.material('scrub','#666744');for(let i=0;i<75;i++){const x=Math.sin(i*27.3)*135,z=-40+(i*87.7)%610;if(Math.abs(x)<14)continue;const s=MeshBuilder.CreateCylinder('scrub',{height:1.4,diameterTop:.1,diameterBottom:2,tessellation:3},this.scene);s.position.set(x,.7,z);s.rotation.z=Math.sin(i)*.4;s.material=shrubMat;}}
    makeBase(this.scene,this.sim.mission);
    for(const facility of this.sim.facilities){const ruin=makeFacilityRuin(this.scene,facility);ruin.parent=this.terrainRoot;ruin.setEnabled(!facility.alive);this.facilityRuins.set(facility.id,ruin);}
    for(const shield of this.sim.mission.groundShields??[]){
      const height=Math.min(shield.height,2.4),alongZ=shield.depth>=shield.width,length=alongZ?shield.depth:shield.width,steps=Math.max(2,Math.ceil(length/7));
      const mesh=MeshBuilder.CreateBox(`ground-shield-${shield.id}`,{width:shield.width,height,depth:shield.depth},this.scene);mesh.position.set(shield.x,height/2,shield.z);
      const backdrop=this.material(`ground-shield-${shield.id}`,'#ffae1c',true);backdrop.alpha=.07;backdrop.backFaceCulling=false;backdrop.disableDepthWrite=true;mesh.material=backdrop;mesh.isPickable=false;this.groundShieldMeshes.set(shield.id,mesh);
      const flames=[] as {mesh:Mesh;base:number[];positions:number[];height:number;phase:number}[];
      for(let layer=0;layer<3;layer++){
        const offset=(layer-1)*(alongZ?shield.width:shield.depth)*.35;
        const path=(y:number)=>Array.from({length:steps+1},(_,i)=>{const along=length*(i/steps-.5);return new Vector3(shield.x+(alongZ?offset:along),y,shield.z+(alongZ?along:offset));});
        const flame=MeshBuilder.CreateRibbon(`ground-shield-flame-${shield.id}-${layer}`,{pathArray:[path(.08),path(height)],updatable:true,sideOrientation:Mesh.DOUBLESIDE},this.scene);
        const paint=this.material(`ground-shield-flame-${shield.id}-${layer}`,layer===1?'#ffda38':layer===0?'#ffb51e':'#ff8a13',true);paint.alpha=layer===1?.58:.4;paint.backFaceCulling=false;paint.disableDepthWrite=true;flame.material=paint;flame.isPickable=false;
        const base=Array.from(flame.getVerticesData(VertexBuffer.PositionKind)??[]);flames.push({mesh:flame,base,positions:[...base],height,phase:layer*1.7});
      }
      this.groundShieldFlames.set(shield.id,flames);
    }
    if(this.sim.mines.length){const mineMat=this.material('detected-mine','#ff1818',true);for(const mine of this.sim.mines){const mesh=MeshBuilder.CreateCylinder('detected-mine',{height:.25,diameter:1.3,tessellation:6},this.scene);mesh.position.set(mine.x,.48,mine.z);mesh.material=mineMat;mesh.isVisible=false;this.mineRigs.set(mine.id,mesh);}}
    for(const node of this.scene.transformNodes)if((node.metadata?.facilityId||node.name.startsWith('minefield-'))&&!node.parent)node.parent=this.terrainRoot;
    for(const mesh of this.scene.meshes)if(!before.has(mesh)&&!mesh.parent&&mesh.name!=='storm-cloud-dome')mesh.parent=this.terrainRoot;
  }
  makeMech(u:Unit){
    this.rigs.set(u.id,buildVehicleModel(this.scene,u,(name,hex,glow)=>this.material(name,hex,glow)));
    if(u.spec.category!=='hovercraft')return;
    if(!this.aipShadowPaint){const paint=this.material('aip-ground-shadow','#080808');paint.alpha=.38;paint.disableLighting=true;paint.backFaceCulling=false;paint.emissiveColor=Color3.Black();this.aipShadowPaint=paint;}
    const shadow=new TransformNode(`aip-shadow-${u.id}`,this.scene),shape=VEHICLE_SHAPES[u.kind].hull;
    // The hull is a diamond in plan. Layers stay inside that footprint instead of a wider circle.
    for(const [index,scale] of [1,.72,.45].entries()){
      const mesh=new Mesh(`aip-shadow-layer-${u.id}-${index}`,this.scene),data=new VertexData(),x=shape.w/2*scale,z=shape.d/2*scale,y=index*.006;
      data.positions=[0,y,z,x,y,0,0,y,-z,-x,y,0];data.indices=[0,1,2,0,2,3];data.normals=[0,1,0,0,1,0,0,1,0,0,1,0];
      data.applyToMesh(mesh);mesh.parent=shadow;mesh.material=this.aipShadowPaint;mesh.isPickable=false;
    }
    this.aipShadows.set(u.id,shadow);
  }

  get cockpitBackdropSwayPercent(){
    const unit=this.sim.mounted??this.sim.passenger;
    if(this.mode!==0||this.sim.guidedMissile||this.completionTime!==null||unit?.kind!=='merc-assault'||!unit.alive)return 0;
    const rig=this.rigs.get(unit.id);return rig?Math.sin(rig.phase)*rig.run*.6:0;
  }
  private poseAssaultLegs(kind:Unit['kind'],rig:Rig,phase:number,run:number){applyAssaultLegPose(kind,rig.spiderLegs??[],phase,run);}
  private updateGait(unit:Unit,rig:Rig,dt:number){
    const spec=unit.spec,profile=GAITS[unit.kind],travel=Math.hypot(unit.x-rig.lastX,unit.z-rig.lastZ),before=rig.phase;
    rig.lastX=unit.x;rig.lastZ=unit.z;
    if(dt>0){const speed=unit.alive?travel/dt:0,pace=unit.kind==='union-assault'?Math.min(1,speed/UNION_ASSAULT_FULL_STEP_SPEED):Math.min(1,speed/Math.max(1,spec.speed/3.6));rig.run+=(pace-rig.run)*Math.min(1,dt*12);if(unit.alive)rig.phase+=travel/profile.stride*Math.PI*2;}
    const run=unit.alive?rig.run:0;
    if(unit.spec.category==='hovercraft'){const moving=!unit.hoverDisabled&&Math.abs(unit.speed)>=AIP_HOVER_BOB_SPEED,bob=moving?aipHoverBob(this.sim.time,unit.x):0;rig.root.position.set(unit.x,unit.hoverHeight+bob,unit.z);rig.root.rotation.set(0,unit.yaw,0);return;}
    if(unit.spec.category==='tower'){rig.root.position.set(unit.x,unit.hoverHeight,unit.z);rig.root.rotation.set(0,unit.kind==='darken-rocket-tower'?unit.yaw:0,0);return;}
    if(unit.kind.endsWith('-asv')){rig.root.position.set(unit.x,(unit.alive?0:-.6)+unit.hoverHeight,unit.z);rig.root.rotation.set(0,unit.yaw,unit.alive?0:.3);return;}
    if(unit.kind==='merc-assault'||unit.kind==='scorp-assault'||unit.kind==='union-assault'){rig.root.position.set(unit.x,(unit.alive?0:-1)+unit.hoverHeight,unit.z);rig.root.rotation.set(0,unit.yaw,unit.alive?0:.3);rig.torso.position.x=0;rig.torso.rotation.z=0;this.poseAssaultLegs(unit.kind,rig,rig.phase,run);return;}
    rig.root.position.set(unit.x,(unit.alive?-.55*run+Math.abs(Math.sin(rig.phase))*profile.bounce*(unit.kind==='merc-tactical'?run:Math.sqrt(run)):-1.4)+unit.hoverHeight,unit.z);
    rig.root.rotation.set(unit.alive?profile.lean*run:.5,unit.yaw,unit.alive?Math.sin(rig.phase)*(unit.kind==='merc-tactical'?.055:.025)*run:.4);
    rig.legs.forEach((leg,i)=>{
      const pose=legPose(unit.kind,rig.phase+i*Math.PI,run,leg.position.y+rig.root.position.y,spec.height);
      leg.rotation.x=pose.hip;rig.knees[i].rotation.x=pose.knee;rig.feet[i].rotation.x=pose.ankle;
    });
    if(dt>0&&run>.25&&rig.feet.length>0&&Math.floor(before/Math.PI)!==Math.floor(rig.phase/Math.PI)){
      const foot=rig.feet[Math.floor(rig.phase/Math.PI)%2];foot.computeWorldMatrix(true);const point=foot.getAbsolutePosition();
      for(const side of [-1,1]){const dust=MeshBuilder.CreateSphere('footfall-dust',{diameter:.65+run*.6,segments:4},this.scene);dust.position.set(point.x+side*.25,.2,point.z);dust.material=this.fxMaterial('run-dust','#bbae80');this.addEffect(dust,.55,'smoke',new Vector3(side*.6-Math.sin(unit.yaw)*.8,.7,-Math.cos(unit.yaw)*.8));}
    }
  }
  private updateDamage(unit:Unit,rig:Rig,dt:number){
    for(const part of PARTS){const visual=rig.parts[part],health=unit.parts[part],damage=1-health;visual.flash=Math.max(0,visual.flash-dt*5);
      for(const paint of visual.paint){
        const scorch=Math.pow(Math.max(0,Math.min(1,damage)),.7);
        paint.material.diffuseColor=paint.base.scale(1-scorch*.9);
        paint.material.emissiveColor=Color3.Lerp(paint.glow.scale(1-scorch),new Color3(1,.32,.04),visual.flash*.7);
      }
      // Smoke follows the damaged assembly. A hitbox with no mesh, such as an AIP leg, uses the hull.
      if(unit.alive&&health<.3){visual.smoke+=dt;if(visual.smoke>=.3){visual.smoke%=.3;const anchor=visual.meshes[0]??rig.parts.hull.meshes[0]??rig.root;anchor.computeWorldMatrix(true);const smoke=MeshBuilder.CreateSphere('damage-smoke',{diameter:.55+(1-health)*.6,segments:4},this.scene);smoke.position.copyFrom(anchor.getAbsolutePosition());smoke.material=this.fxMaterial('smoke','#6d6a60');this.addEffect(smoke,1.2,'smoke',new Vector3(.15,1.4,0));}}
      else visual.smoke=0;
    }
  }
  private makeSoldier(id:string,hero=false,faction:Faction='merc'){const rig=buildSoldierModel(this.scene,id,hero,faction,this.sim.mission.playerFaction,(name,hex,glow)=>this.fxMaterial(name,hex,glow));this.soldierRigs.set(id,rig);return rig;}

  private poseSoldier(rig:SoldierRig,x:number,z:number,yaw:number,altitude:number,grounded:boolean,dt:number){
    const dx=Number.isFinite(rig.lastX)?x-rig.lastX:0,dz=Number.isFinite(rig.lastZ)?z-rig.lastZ:0,travel=Math.hypot(dx,dz);
    rig.lastX=x;rig.lastZ=z;
    if(!grounded)rig.run=0;else if(dt>0){rig.run=Math.min(1,travel/dt/4.4);rig.phase+=travel/INFANTRY_GAIT.stride*Math.PI*2;if(travel>.0001)rig.direction=dx*Math.sin(yaw)+dz*Math.cos(yaw)<0?-1:1;}
    const bob=poseSoldierWalk(rig,rig.phase,rig.run,rig.direction);
    rig.root.position.set(x,altitude+bob,z);
  }
  private stanceSoldier(rig:SoldierRig,yaw:number,prone:boolean,kneeling=false){
    rig.root.rotation.set(prone?Math.PI/2:0,yaw,0);
    rig.upper.position.y=kneeling?-.38:0;
    if(prone){rig.root.position.y+=.18;return;}
    if(!kneeling)return;
    rig.legs[0].rotation.x=-1.05;rig.knees[0].rotation.x=1.75;rig.ankles[0].rotation.x=-.7;
    rig.legs[1].rotation.x=.5;rig.knees[1].rotation.x=.85;rig.ankles[1].rotation.x=-.55;
    rig.arms[0].rotation.x=-.3;rig.arms[1].rotation.x=-.3;
  }
  private updateSoldiers(dt:number){
    const sim=this.sim,hero=this.soldierRigs.get('player')??this.makeSoldier('player',true);
    const present=new Set(sim.soldiers.map(soldier=>soldier.id));
    for(const [id,rig] of this.soldierRigs)if(id!=='player'&&!present.has(id)){rig.root.dispose(false,true);this.soldierRigs.delete(id);}
    hero.root.setEnabled(!sim.mounted&&!sim.passenger&&!sim.insideFacility&&(this.mode!==0||this.completionTime!==null));
    this.poseSoldier(hero,sim.human.x,sim.human.z,sim.humanYaw,sim.flight?.altitude??deckAltitude(sim.mission.terrain,sim.human.x,sim.human.z)+(sim.humanHealth<=0?.25:0),!sim.flight&&!sim.prone&&sim.humanHealth>0,dt);
    this.stanceSoldier(hero,sim.humanYaw,sim.prone||sim.humanHealth<=0,sim.kneeling);
    for(const soldier of sim.soldiers){const rig=this.soldierRigs.get(soldier.id)??this.makeSoldier(soldier.id,false,soldier.faction);
      rig.root.setEnabled(!isEmbarked(soldier));this.poseSoldier(rig,soldier.x,soldier.z,soldier.yaw,soldier.flight?.altitude??(soldier.ground??0)+(soldier.alive?0:.25),soldier.alive&&!soldier.prone&&!soldier.flight&&!isEmbarked(soldier),dt);
      this.stanceSoldier(rig,soldier.yaw,!!soldier.prone||!soldier.alive);
    }
  }
  private bloodBurst(position:Point3){
    for(let i=0;i<16;i++){
      const drop=MeshBuilder.CreateSphere('infantry-blood',{diameter:.075+(i%3)*.018,segments:6},this.scene);
      drop.position.set(position.x,Math.max(.7,position.y),position.z);drop.material=this.fxMaterial('infantry-blood','#ac1222');
      const yaw=i*2.39996,speed=.8+(i%5)*.32;
      this.addEffect(drop,.65,'blood',new Vector3(Math.sin(yaw)*speed,1+(i%4)*.4,Math.cos(yaw)*speed));
    }
  }
  private gasCloud(position:Point3){
    for(let i=0;i<8;i++){const cloud=MeshBuilder.CreateSphere('gas-cloud',{diameter:1.2,segments:5},this.scene);cloud.position.set(position.x+Math.sin(i*2.4),position.y,position.z+Math.cos(i*2.4));cloud.material=this.fxMaterial('gas-cloud','#a5bb76');this.addEffect(cloud,1,'smoke',new Vector3(Math.sin(i)*.8,.6,Math.cos(i)*.8));}
  }
  private fxMaterial(name:string,hex:string,glow=false){
    let material=this.fxMaterials.get(name);
    if(!material){material=this.material(name,hex,glow);    if(name==='smoke'||name==='gas-cloud'||name==='run-dust'||name==='gaus-impact-smoke'){material.alpha=.5;material.disableLighting=true;material.emissiveColor=color(hex);}this.fxMaterials.set(name,material);}
    return material;
  }
  private retireVehicle(unit:Unit){if(unit.spec.category==='hovercraft'){this.aipShadows.get(unit.id)?.dispose(false,true);this.aipShadows.delete(unit.id);this.rigs.get(unit.id)?.root.dispose(false,true);this.rigs.delete(unit.id);return;}
    const rig=this.rigs.get(unit.id);if(rig){rig.root.dispose(false,true);this.rigs.delete(unit.id);}
    if(unit.spec.category!=='tower'||this.wreckRigs.has(unit.id))return;
    const root=new TransformNode(`${unit.id}-wreck`,this.scene);root.position.set(unit.x,unit.hoverHeight,unit.z);root.metadata={kind:'facility-wreck',sourceUnitId:unit.id};
    const char=this.fxMaterial('facility-wreck-char','#282b26'),metal=this.fxMaterial('facility-wreck-metal','#4a4d43');
    const chunk=(name:string,w:number,h:number,d:number,x:number,y:number,z:number,material:StandardMaterial)=>{const mesh=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},this.scene);mesh.parent=root;mesh.position.set(x,y,z);mesh.material=material;return mesh;};
    chunk('facility-wreck-base',FACILITY_WRECK.width,.55,FACILITY_WRECK.depth,0,.275,0,char);
    chunk('facility-wreck-column',3.4,1.35,3.4,0,1.225,0,char);
    const roof=MeshBuilder.CreateCylinder('facility-wreck-roof',{height:.28,diameterTop:5.5,diameterBottom:7.8,tessellation:8},this.scene);roof.parent=root;roof.position.set(.2,1.85,.1);roof.rotation.z=.09;roof.material=metal;
    for(const side of [-1,1]){const beam=chunk('facility-wreck-support',.42,1.1,5.8,side*2.4,.9,0,char);beam.rotation.z=side*.3;}
    this.wreckRigs.set(unit.id,root);
  }
  private startDestruction(unit:Unit){
    if(this.destructions.has(unit.id))return;
    const root=new TransformNode(`vehicle-fire-${unit.id}`,this.scene);root.position.set(unit.x,unit.hoverHeight,unit.z);const flames:Mesh[]=[];
    for(let i=0;i<8;i++){
      const flame=MeshBuilder.CreateCylinder('vehicle-flame',{height:1,diameterTop:0,diameterBottom:1,tessellation:5},this.scene);flame.parent=root;flame.rotation.y=i*1.7;flame.material=this.fxMaterial(i%2?'flame-orange':'flame-yellow',i%2?'#ff4810':'#ffc333',true);flame.isPickable=false;flames.push(flame);
    }
    this.destructions.set(unit.id,{age:0,smokeTimer:0,root,flames});this.burst({x:unit.x,y:unit.spec.height*.5,z:unit.z},true);
  }
  private updateDestructions(dt:number){
    for(const [id,fire] of this.destructions){fire.age+=dt;const unit=this.sim.units.find(u=>u.id===id)!;
      if(fire.age>=VEHICLE_DESTRUCTION.engulf)this.retireVehicle(unit);
      const engulf=fire.age<VEHICLE_DESTRUCTION.engulf,fade=Math.max(0,1-Math.max(0,fire.age-VEHICLE_DESTRUCTION.burn)/(VEHICLE_DESTRUCTION.smokeEnd-VEHICLE_DESTRUCTION.burn));
      fire.flames.forEach((flame,i)=>{const pulse=.85+.15*Math.sin(fire.age*17+i*2.4),height=engulf?unit.spec.height*(.8+.3*(i%3)):1+(i%3)*.32,radius=engulf?2.8:.8;flame.position.set(Math.sin(i*2.4)*radius,height*pulse*.5+(!engulf&&unit.spec.category==='tower'?1.6:0),Math.cos(i*2.4)*radius);flame.scaling.set((engulf?2.8:.65)*pulse,height*pulse,(engulf?2.8:.65)*pulse);flame.visibility=fade;});
      if(dt>0&&fire.age<VEHICLE_DESTRUCTION.smokeEnd){fire.smokeTimer+=dt;if(fire.smokeTimer>=.22){fire.smokeTimer%=.22;const smoke=MeshBuilder.CreateSphere('vehicle-fire-smoke',{diameter:engulf?3:1.7,segments:5},this.scene);smoke.position.set(unit.x+Math.sin(fire.age*3)*.6,unit.hoverHeight+(engulf?unit.spec.height*.6:unit.spec.category==='tower'?2.7:1.1),unit.z);smoke.material=this.fxMaterial('smoke','#6d6a60');this.addEffect(smoke,2.5,'smoke',new Vector3(.5,2.2,.15));}}
      if(fire.age>=VEHICLE_DESTRUCTION.clear){fire.root.dispose();this.destructions.delete(id);}
    }
  }
  private dashedGunTrace(from:Vector3,to:Vector3,weapon:string,name='bullet-tracer'){return buildGunTracer(this.scene,from,to,weapon,name,(n,h,g)=>this.fxMaterial(n,h,g));}

  private mesonCockpitJet(owner:string){
    const jet=new Mesh('meson-cockpit-jet',this.scene),data=new VertexData();
    // Camera-local viewmodel: a broad near edge below/left of the reticle, narrowing toward it.
    data.positions=[-.42,-.52,2.6,-.16,-.52,2.6,.05,-.12,14,-.05,-.12,14];data.indices=[0,1,2,0,2,3];data.normals=[0,0,-1,0,0,-1,0,0,-1,0,0,-1];data.applyToMesh(jet);
    const paint=this.fxMaterial('meson-cockpit-jet','#2822b4',true);paint.disableLighting=true;paint.fogEnabled=false;paint.backFaceCulling=false;paint.disableDepthWrite=true;paint.alpha=.76;
    jet.parent=this.camera;jet.material=paint;jet.isPickable=false;jet.metadata={visual:'meson-cockpit-jet',owner};this.addEffect(jet,.18,'beam');
  }
  private gausMaterial(weapon?:string){
    const meson=weapon==='GAUS30',paint=this.fxMaterial(meson?'meson-ultramarine':'gaus-blue',meson?'#2015a6':'#388bff',true);
    if(meson){paint.disableLighting=true;paint.fogEnabled=false;}
    return paint;
  }
  private projectileMachineGun(weapon?:string){return !!weapon&&weapon in this.sim.weapons.guns&&this.sim.weapons.guns[weapon as import('../content/weapons.ts').MachineGun].projectileSpeed!==undefined;}
  private laserBolt(name='laser-bolt',weapon?:string){if(this.projectileMachineGun(weapon))return this.dashedGunTrace(new Vector3(0,0,-4),new Vector3(0,0,.8),weapon!,name);return buildLaserProjectile(this.scene,weapon,name,(n,h,g)=>this.fxMaterial(n,h,g),w=>this.gausMaterial(w));}

  private addEffect(mesh:Mesh,duration:number,kind:Effect['kind'],velocity?:Vector3){
    this.effects.push({mesh,duration,life:duration,kind,velocity});
  }
  private yellowLaserFlash(position:Point3,weapon:string){const tint=diamondLaserColor(weapon),flash=MeshBuilder.CreateSphere(`${weapon.toLowerCase()}-yellow-flash`,{diameter:.45,segments:6},this.scene);flash.position.set(position.x,position.y,position.z);flash.material=this.fxMaterial(laserMaterialName(tint),tint,true);this.addEffect(flash,.12,'flash');}
  private gausFlash(position:Point3,weapon?:string){const flash=MeshBuilder.CreateSphere('gaus-blue-flash',{diameter:.55,segments:6},this.scene);flash.position.set(position.x,position.y,position.z);flash.material=this.gausMaterial(weapon);this.addEffect(flash,.12,'flash');}
  private gausImpactSmoke(position:Point3){
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*2/5,smoke=MeshBuilder.CreateSphere('gaus-blue-smoke',{diameter:1.5,segments:5},this.scene);
      smoke.position.set(position.x+Math.cos(angle)*.45,position.y,position.z+Math.sin(angle)*.45);smoke.material=this.fxMaterial('gaus-impact-smoke','#426de0');
      this.addEffect(smoke,1.1,'smoke',new Vector3(Math.cos(angle)*.45,.8,Math.sin(angle)*.45));
    }
  }
  private burst(position:Point3,large=false){
    const blast=MeshBuilder.CreateSphere('impact-flash',{diameter:1,segments:8},this.scene);
    blast.position.set(position.x,Math.max(.4,position.y),position.z);
    blast.material=this.fxMaterial('fire','#ffad42',true);blast.scaling.setAll(large?3:1.2);
    this.addEffect(blast,large?.7:.35,'blast');
    for(let i=0;i<(large?7:3);i++){
      const smoke=MeshBuilder.CreateSphere('impact-smoke',{diameter:large?3:1.4,segments:5},this.scene);
      smoke.position.set(position.x+Math.sin(i*2.4)*1.5,position.y+.5,position.z+Math.cos(i*2.4)*1.5);
      smoke.material=this.fxMaterial('smoke','#6d6a60');this.addEffect(smoke,large?1.3:.8,'smoke',new Vector3(Math.sin(i),2,Math.cos(i)));
    }
  }
  event(e:GameEvent){
    if(e.type==='ion-lock'&&e.position){const pillar=MeshBuilder.CreateCylinder('ion-lock-column',{height:180,diameter:5,tessellation:12},this.scene);pillar.position.set(e.position.x,90,e.position.z);const paint=this.fxMaterial('ion-lock-red','#ff262c',true);paint.alpha=.55;pillar.material=paint;pillar.isPickable=false;pillar.metadata={ionTargetId:e.unit?.id};this.addEffect(pillar,1,'flash');}
    if(e.type==='board'&&e.facility)this.mode=0;
    if(e.type==='board'&&!e.soldier&&(e.unit===this.sim.mounted||e.unit===this.sim.passenger))this.mode=0;
    if(e.type==='facility-hit'&&e.position){const spark=MeshBuilder.CreateSphere('facility-hit-spark',{diameter:.35,segments:6},this.scene);spark.position.set(e.position.x,e.position.y,e.position.z);spark.material=this.fxMaterial('facility-hit-spark','#ffc458',true);spark.isPickable=false;this.addEffect(spark,.1,'blast');}
    if(e.type==='hit'&&e.unit&&e.part){const visual=this.rigs.get(e.unit.id)?.parts[e.part];if(visual)visual.flash=1;}
    if(e.type==='shot'&&e.from&&e.to){
      const unit=e.unit,rig=unit?this.rigs.get(unit.id):undefined;
      if(rig)rig.recoil=unit?.spec.category==='tower'?0:1;
      if(e.weapon==='GAUS30'&&unit===this.sim.mounted&&(unit?.kind==='merc-meson-tower'||unit?.kind==='darken-meson-tower')&&this.mode===0&&!this.sim.guidedMissile&&this.completionTime===null)this.mesonCockpitJet(unit.id);
      if(unit===this.sim.mounted&&unit?.spec.category!=='tower')this.kick=e.projectileId!==undefined?.09:.035;
      const infantryRifle=e.weapon==='PRIF44',dasy=e.weapon==='DASY',laserSite=e.weapon==='LaserSite';
      if(infantryRifle&&e.projectileId===undefined&&!e.unit&&!e.soldier&&this.mode===0&&!this.sim.mounted){
        const streak=MeshBuilder.CreateTube('prif44-first-person-streak',{path:[new Vector3(.3,-.12,.8),new Vector3(.08,-.03,2)],radius:.015,tessellation:6,cap:Mesh.CAP_ALL},this.scene);
        streak.parent=this.camera;streak.material=this.fxMaterial('prif44-red-tracer','#ff2413',true);streak.isPickable=false;streak.metadata={visual:'prif44-first-person-streak'};this.addEffect(streak,.2,'beam');
      }
      const yaw=unit?.aim??Math.atan2(e.to.x-e.from.x,e.to.z-e.from.z),side=(this.sim.time*12%2)<1?-1:1;
      const lateral=infantryRifle?.3:side*2.3,forward=infantryRifle?.8:2.6;
      const height=infantryRifle?Math.max(.2,(e.from.y??1.6)-.12):unit?unit.spec.height*.6:1.1;
      let from=e.position?new Vector3(e.position.x,e.position.y,e.position.z):new Vector3(e.from.x+Math.cos(yaw)*lateral+Math.sin(yaw)*forward,height,e.from.z-Math.sin(yaw)*lateral+Math.cos(yaw)*forward);
      const machineGun=!!unit&&['FLECH','DASY','zWASP','POPPR'].includes(e.weapon??'');
      if(machineGun&&rig&&!e.position){const index=unit!.spec.weapons.indexOf(e.weapon as import('../content/weapons.ts').VehicleWeapon),part=index%2===0?'leftWeapon':'rightWeapon',barrel=rig.parts[part].meshes.find(mesh=>mesh.name==='barrel');if(barrel){barrel.computeWorldMatrix(true);const tip=barrel.getBoundingInfo().boundingBox.maximum;from=Vector3.TransformCoordinates(new Vector3(0,0,tip.z),barrel.getWorldMatrix());}}
      const flash=MeshBuilder.CreateSphere('muzzle-flash',{diameter:e.weapon==='GAUS30'?.6:e.weapon==='GAUS20'?.25:infantryRifle?(e.soldier?.18:.055):e.projectileId!==undefined?1.2:.7,segments:5},this.scene);
      if(e.weapon==='GAUS30'&&(unit?.kind==='merc-meson-tower'||unit?.kind==='darken-meson-tower'))flash.metadata={mesonMuzzleOwner:unit.id};
      const muzzleTint=e.weapon==='LRIP'?GREEN_LASER:isYellowLaser(e.weapon)?diamondLaserColor(e.weapon):dasy?RED_LASER:laserSite?'#7dff6a':infantryRifle?'#ff3020':'#ffda83';
      flash.position.copyFrom(from);flash.material=(e.weapon==='GAUS30'||e.weapon==='GAUS20')?this.gausMaterial(e.weapon):this.fxMaterial(isYellowLaser(e.weapon)?laserMaterialName(muzzleTint):dasy?'dasy-muzzle':infantryRifle?'rifle-muzzle':'muzzle',muzzleTint,true);this.addEffect(flash,e.weapon==='GAUS30'?.14:.09,'flash');
      if(e.projectileId===undefined){
        const to=new Vector3(e.to.x,e.to.y??(e.unit===this.sim.mounted?4:(this.sim.mounted?4:1.1)),e.to.z),direction=to.subtract(from),length=direction.length();direction.normalize();
        const laser=isLaser(e.weapon??'');
        let beam:Mesh;
        if(laser){beam=this.laserBolt('laser-flash',e.weapon);beam.position.copyFrom(from);}
        else if(laserSite){beam=MeshBuilder.CreateTube('laser-site-beam',{path:[from,to],radius:.045,tessellation:5,cap:Mesh.CAP_ALL},this.scene);beam.material=this.fxMaterial('laser-site','#7dff6a',true);beam.isPickable=false;}
        else if(machineGun){beam=this.dashedGunTrace(from,to,e.weapon!);}
        else if(infantryRifle){beam=MeshBuilder.CreateTube('prif44-red-tracer',{path:[from,from.add(direction.scale(Math.min(6,length)))],radius:.12,tessellation:6,cap:Mesh.CAP_ALL},this.scene);beam.material=this.fxMaterial('prif44-red-tracer','#ff2413',true);beam.isPickable=false;}
        else{const tracer=MeshBuilder.CreateLines('bullet-tracer',{points:[from,from.add(direction.scale(Math.min(5,length)))]},this.scene);tracer.color=color(dasy?'#ff2413':infantryRifle?'#ff3020':'#ff5035');beam=tracer;}
        const tracerSpeed=infantryRifle?INFANTRY_WEAPONS.PRIF44.tracerSpeed:450;
        this.addEffect(beam,laser?.1:laserSite?.12:machineGun?.16:Math.max(.02,length/tracerSpeed),laser||laserSite?'beam':'tracer',laser?direction.scale(this.sim.weapons.lasers[e.weapon as import('../content/weapons.ts').LaserWeapon].speed):machineGun||laserSite?undefined:direction.scale(tracerSpeed));
      }
    }
    if(e.type==='mine'&&e.position)this.burst(e.position,true);
    if(e.type==='impact'&&e.position){if(e.weapon==='GAUS30'){this.gausFlash(e.position,e.weapon);this.gausImpactSmoke(e.position);}else if(e.weapon==='GAUS20')this.gausFlash(e.position,e.weapon);else if(isYellowLaser(e.weapon))this.yellowLaserFlash(e.position,e.weapon);else if(e.weapon==='GASHR')this.gasCloud(e.position);else if(e.weapon!=='EGGER')this.burst(e.position,e.weapon==='ION');}
    if(e.type==='soldier-death'&&e.position&&(!e.soldier||!isEmbarked(e.soldier)))this.bloodBurst(e.position);
    if(e.type==='hit'&&e.unit&&e.unit!==this.sim.mounted){const point=e.position??{x:e.unit.x,y:e.unit.spec.height*.6,z:e.unit.z};if(e.weapon==='GAUS30'||e.weapon==='GAUS20')this.gausFlash(point,e.weapon);else if(isYellowLaser(e.weapon))this.yellowLaserFlash(point,e.weapon);else this.burst(point);}
    if(e.type==='hit'&&e.unit===this.sim.mounted)this.kick=.12;
    if(e.type==='destroy'&&e.unit)this.startDestruction(e.unit);if(e.type==='destroy'&&e.facility&&e.position)this.burst(e.position,true);
  }
  private updateMissiles(dt:number){
    const live=new Set(this.sim.missiles.map(p=>p.id));
    for(const [id,rig] of this.missileRigs)if(!live.has(id)){rig.root.dispose();this.missileRigs.delete(id);}
    for(const missile of this.sim.missiles){
      let rig=this.missileRigs.get(missile.id);
      if(missile.weapon==='PRIF44'){
        if(!rig){const root=new TransformNode(`prif44-projectile-${missile.id}`,this.scene),tracer=MeshBuilder.CreateCylinder('prif44-projectile',{height:.75,diameter:.1,tessellation:6},this.scene);tracer.parent=root;tracer.rotation.x=Math.PI/2;tracer.material=this.fxMaterial('prif44-projectile','#ff2413',true);tracer.isPickable=false;rig={root,flame:tracer,smokeTimer:0};this.missileRigs.set(missile.id,rig);}
        rig.root.position.set(missile.x,missile.y,missile.z);rig.root.lookAt(rig.root.position.add(new Vector3(missile.vx,missile.vy,missile.vz)));
        continue;
      }
      if(isLaser(missile.weapon)||this.projectileMachineGun(missile.weapon)){
        if(!rig){const root=new TransformNode(`laser-${missile.id}`,this.scene),bolt=this.laserBolt('laser-bolt',missile.weapon);bolt.parent=root;rig={root,flame:bolt,smokeTimer:0};this.missileRigs.set(missile.id,rig);}
        rig.root.setEnabled(missile.id!==this.sim.guidedMissile?.id);rig.root.position.set(missile.x,missile.y,missile.z);rig.root.lookAt(rig.root.position.add(new Vector3(missile.vx,missile.vy,missile.vz)));
        if(missile.weapon==='GAUS30'){
          const localCamera=Vector3.TransformCoordinates(this.camera.position,Matrix.Invert(rig.root.computeWorldMatrix(true)));
          // Rotate the ribbon around its flight axis so external views see its face.
          rig.flame.rotation.z=Math.atan2(-localCamera.x,localCamera.y);
          const nearOwnJet=this.mode===0&&this.completionTime===null&&!this.sim.guidedMissile&&(this.sim.mounted?.kind==='merc-meson-tower'||this.sim.mounted?.kind==='darken-meson-tower')&&missile.owner===this.sim.mounted.id&&Vector3.Distance(this.camera.position,rig.root.position)<24;rig.root.setEnabled(!nearOwnJet);
          const distance=Vector3.Distance(this.camera.position,rig.root.position),width=distance*2*Math.tan(this.camera.fov/2)*3/this.engine.getHardwareScalingLevel()/Math.max(1,this.engine.getRenderHeight());
          rig.flame.scaling.x=Math.max(1,width/GAUS30_BEAM_WIDTH);
        }
        continue;
      }
      if(!rig){
        const {root,flame}=buildRocketProjectile(this.scene,missile.weapon,(name,hex,glow)=>this.fxMaterial(name,hex,glow));root.name=`missile-${missile.id}`;
        rig={root,flame,smokeTimer:0};this.missileRigs.set(missile.id,rig);
      }
      rig.root.setEnabled(missile.id!==this.sim.guidedMissile?.id);rig.root.position.set(missile.x,missile.y,missile.z);rig.root.lookAt(rig.root.position.add(new Vector3(missile.vx,missile.vy,missile.vz)));
      rig.flame.scaling.y=.8+.25*Math.sin(this.sim.time*70+missile.id);
      rig.smokeTimer+=dt;
      if(missile.weapon!=='EGGER'&&rig.smokeTimer>=.035){rig.smokeTimer%=.035;const smoke=MeshBuilder.CreateSphere('rocket-smoke',{diameter:missile.weapon==='GASHR'?.5:.9,segments:4},this.scene);smoke.position.copyFrom(rig.root.position);smoke.material=missile.weapon==='GASHR'?this.fxMaterial('gas-cloud','#a5bb76'):this.fxMaterial('smoke','#6d6a60');this.addEffect(smoke,.65,'smoke',new Vector3(0,.7,0));}
    }
  }
  private updateAipShadow(unit:Unit){
    const shadow=this.aipShadows.get(unit.id);if(!shadow)return;
    const shape=VEHICLE_SHAPES[unit.kind].hull,landed=-(unit.spec.height*.6+shape.y-shape.h/2),airborne=unit.hoverHeight>landed+.08;
    shadow.setEnabled(unit.alive&&airborne);if(!unit.alive||!airborne)return;
    const river=terrainRivers(this.sim.mission.terrain).find(r=>riverDistance(r,unit.x,unit.z)<r.width/2-7);
    const groundY=Math.max(deckAltitude(this.sim.mission.terrain,unit.x,unit.z),river?-.7:this.ground?.getHeightAtCoordinates(unit.x,unit.z)??0);
    shadow.position.set(unit.x,groundY+.07,unit.z);shadow.rotation.y=unit.yaw;
  }
  update(dt:number){this.updateMineControlSmoke(dt);const sim=this.sim;this.groundShieldTime+=dt;for(const shield of sim.mission.groundShields??[]){const enabled=sim.facilities.some(f=>f.id===shield.powerPlantId&&f.alive);this.groundShieldMeshes.get(shield.id)?.setEnabled(enabled);for(const flame of this.groundShieldFlames.get(shield.id)??[]){flame.mesh.setEnabled(enabled);if(!enabled||dt<=0)continue;for(let i=0;i<flame.base.length;i+=3){if(flame.base[i+1]<.5)continue;const along=shield.depth>=shield.width?flame.base[i+2]:flame.base[i],phase=along*.31-this.groundShieldTime*3.1+flame.phase,spike=Math.pow(Math.max(0,Math.sin(phase)),2)*.55+Math.pow(Math.max(0,Math.sin(phase*.47+1.4)),2)*.45;flame.positions[i+1]=.12+flame.height*(.32+.62*spike);}flame.mesh.updateVerticesData(VertexBuffer.PositionKind,flame.positions);}}for(const unit of sim.units)if(unit.alive&&!this.rigs.has(unit.id))this.makeMech(unit);for(const river of terrainRivers(sim.mission.terrain))for(const side of [-1,1]){const hinge=this.scene.getTransformNodeByName(river===sim.mission.terrain.river?`bridge-hinge-${side}`:`bridge-hinge-${river.bridgeId}-${side}`);if(hinge){const intro=sim.mission.openingBridgeRaise,raised=sim.raisedBridges.has(river.bridgeId),amount=intro&&intro.bridgeId===river.bridgeId&&raised&&sim.time<intro.duration?sim.time/intro.duration:raised?1:0;hinge.rotation.z=-side*Math.PI*.48*amount;}}for(const facility of sim.facilities){const root=this.scene.getTransformNodeByName(`facility-${facility.id}`);root?.setEnabled(facility.alive&&!(sim.insideFacility===facility&&this.mode===0&&this.completionTime===null));this.facilityRuins.get(facility.id)?.setEnabled(!facility.alive);}const detected=new Set(sim.detectedMines.map(m=>m.id));for(const [id,mesh] of this.mineRigs)mesh.isVisible=detected.has(id);this.updateDestructions(dt);for(const u of sim.units){const rig=this.rigs.get(u.id);if(!rig)continue;if(!u.alive&&!this.destructions.has(u.id)){this.retireVehicle(u);continue;}rig.recoil=Math.max(0,rig.recoil-dt*9);rig.torso.position.z=u.spec.category==='tower'||u.kind==='merc-assault'||u.kind==='scorp-assault'||u.kind==='union-assault'?0:-rig.recoil*.35;rig.torso.rotation.x=u.spec.category==='tower'||u.kind==='merc-assault'||u.kind==='scorp-assault'||u.kind==='union-assault'?0:(u.kind.endsWith('-asv')?-(u===sim.mounted?sim.pitch:u.aimPitch):u.kind==='darken-tactical'&&u.alive?DARKEN_TACTICAL_HUNCH:0)-rig.recoil*.045;this.updateGait(u,rig,dt);this.updateAipShadow(u);rig.torso.rotation.y=(u.kind==='merc-meson-tower'||u.kind==='darken-meson-tower'||u.kind==='scorp-meson-tower'||u.kind==='scorp-popup-turret'||u.kind==='scorp-rocket-tower'||u.kind==='merc-rocket-tower')?u.aim:u.spec.category==='tower'||u.spec.torsoLimit===0?0:u.aim-u.yaw;if(u.kind!=='merc-assault'&&u.kind!=='scorp-assault'&&u.kind!=='union-assault')rig.torso.rotation.z=-rig.root.rotation.z*.65;rig.root.setEnabled(!((u===sim.mounted||u===sim.passenger)&&this.mode===0&&!sim.guidedMissile&&this.completionTime===null));if(rig.cannon){rig.cannon.rotation.x=-(u===sim.mounted?sim.pitch:u.aimPitch);if(u.kind==='union-meson-tower')rig.cannon.rotation.y=u.aim;}this.updateDamage(u,rig,dt);}
    this.updateSoldiers(dt);
    const p=sim.player;const yaw=sim.aim;const height=sim.eyeHeight;
    const guided=sim.guidedMissile;
    this.camera.fov=guided?VISOM_GUIDANCE.fov:1.15;
    if(this.completionTime!==null){
      const carrier=sim.mounted??sim.passenger,viewYaw=sim.yaw+.65+Math.min(this.completionTime,4)*.035,range=24;
      this.camera.fov=1.05;this.camera.position.set(p.x-Math.sin(viewYaw)*range,Math.max(42,(carrier?.spec.height??1.9)*6),p.z-Math.cos(viewYaw)*range);
      this.camera.setTarget(new Vector3(p.x,carrier?carrier.spec.height*.35:1,p.z));
    }
    else if(guided){const direction=new Vector3(guided.vx,guided.vy,guided.vz).normalize();this.camera.position.set(guided.x,guided.y,guided.z);this.camera.setTarget(this.camera.position.add(direction.scale(80)));}
    else if(this.mode===0){const mounted=sim.mounted,hoverBob=mounted?.spec.category==='hovercraft'&&!mounted.hoverDisabled&&Math.abs(mounted.speed)>=AIP_HOVER_BOB_SPEED?aipHoverBob(sim.time,mounted.x):0,gait=mounted?this.rigs.get(mounted.id):null,bob=hoverBob||(gait&&mounted?Math.sin(gait.phase*2)*Math.min(.12,GAITS[mounted.kind].bounce*.5)*Math.sqrt(gait.run):(!sim.passenger&&Math.abs(sim.speed)>1?Math.sin(sim.time*7)*.06:0));this.camera.position.set(p.x,height+bob,p.z);this.camera.setTarget(new Vector3(p.x+Math.sin(yaw)*80,height+bob+Math.tan(sim.pitch)*80,p.z+Math.cos(yaw)*80));}
    else {const carrier=sim.mounted??sim.passenger,fixed=!!carrier,body=sim.yaw,viewYaw=fixed?body:yaw,viewPitch=sim.pitch,rear=carrier&&this.mode===2?sim.mission.rearCamera:undefined,range=(rear?.range??(carrier?(this.mode===1?20:16):(this.mode===1?6:5)))*(this.mode===2?REAR_CAMERA_DISTANCE_SCALE:1),side=this.mode===1?(carrier?15:4):0,altitude=sim.flight?.altitude??(carrier?carrier.hoverHeight:deckAltitude(sim.mission.terrain,p.x,p.z)),lookAhead=rear?.lookAhead??(carrier?(this.mode===1?8:15):(this.mode===1?2:3));this.camera.position.set(p.x-Math.sin(body)*range+Math.cos(body)*side,altitude+(rear?.height??(carrier?10:3)),p.z-Math.cos(body)*range-Math.sin(body)*side);this.camera.setTarget(new Vector3(p.x+Math.sin(viewYaw)*lookAhead,altitude+(rear?.targetHeight??(carrier?4:1.2))+Math.tan(viewPitch)*(carrier?25:8),p.z+Math.cos(viewYaw)*lookAhead));}
    this.kick=Math.max(0,this.kick-dt*.7);if(!guided)this.camera.position.y+=this.kick*Math.sin(sim.time*65);
    this.updateMissiles(dt);
    const waypoint=sim.activeWaypoint;this.waypoint.visibility=waypoint?(sim.reachedWaypoints.has(waypoint.id)?.25:.8):0;if(waypoint)this.waypoint.position.set(waypoint.x,.25,waypoint.z);
    for(const effect of this.effects){
      effect.life-=dt;
      if(effect.mesh.metadata?.ionTargetId){const target=sim.units.find(unit=>unit.id===effect.mesh.metadata.ionTargetId);if(target)effect.mesh.position.set(target.x,90,target.z);}
      if(effect.kind==='blood'&&effect.velocity)effect.velocity.y-=9.8*dt;
      if(effect.velocity)effect.mesh.position.addInPlace(effect.velocity.scale(dt));
      if(effect.kind==='blood'){effect.mesh.position.y=Math.max(.025,effect.mesh.position.y);effect.mesh.visibility=Math.max(0,effect.life/effect.duration);}
      const remaining=Math.max(0,effect.life/effect.duration);
      if(effect.mesh.metadata?.mesonMuzzleOwner)effect.mesh.setEnabled(!(this.mode===0&&!guided&&this.completionTime===null&&sim.mounted?.id===effect.mesh.metadata.mesonMuzzleOwner));
      if(effect.mesh.metadata?.visual==='meson-cockpit-jet'){effect.mesh.setEnabled(this.mode===0&&this.sim.mounted?.id===effect.mesh.metadata.owner&&!guided&&this.completionTime===null);effect.mesh.visibility=Math.min(1,remaining*1.5);}
      if(effect.mesh.metadata?.visual==='prif44-first-person-streak'){effect.mesh.setEnabled(this.mode===0&&!sim.mounted&&!sim.insideFacility);effect.mesh.visibility=Math.min(1,remaining*2);}
      if(effect.kind==='smoke'){effect.mesh.scaling.addInPlace(new Vector3(dt*2,dt*2,dt*2));effect.mesh.visibility=remaining*.7;}
      if(effect.kind==='tracer'&&effect.mesh.metadata?.visual==='dashed-mg-tracer')effect.mesh.visibility=remaining;
      if(effect.kind==='blast'){effect.mesh.scaling.addInPlace(new Vector3(dt*16,dt*16,dt*16));effect.mesh.visibility=remaining;}
      if(effect.life<=0)effect.mesh.dispose();
    }this.effects=this.effects.filter(e=>e.life>0);this.scene.render();
  }
  projectWaypoint(){
    const waypoint=this.sim.activeWaypoint??this.sim.mission.waypoints[0]??{x:0,z:0},point=new Vector3(waypoint.x,2,waypoint.z),width=this.engine.getRenderWidth(),height=this.engine.getRenderHeight();
    const projected=Vector3.Project(point,Matrix.Identity(),this.scene.getTransformMatrix(),this.camera.viewport.toGlobal(width,height));
    const view=Vector3.TransformCoordinates(point,this.camera.getViewMatrix());
    return {x:projected.x/width,y:projected.y/height,visible:view.z>0&&projected.x>0&&projected.x<width&&projected.y>0&&projected.y<height};
  }
  projectTarget(unit:SelectionTarget){
    const altitude=isVehicle(unit)?unit.hoverHeight:isFacility(unit)?0:unit.flight?.altitude??unit.ground??0,objectHeight=isFacility(unit)?unit.height:isVehicle(unit)?unit.spec.height:1.8;
    const point=new Vector3(unit.x,targetHeight(unit),unit.z),width=this.engine.getRenderWidth(),height=this.engine.getRenderHeight();
    const viewport=this.camera.viewport.toGlobal(width,height),matrix=this.scene.getTransformMatrix();
    const projected=Vector3.Project(point,Matrix.Identity(),matrix,viewport);
    const top=Vector3.Project(new Vector3(unit.x,altitude+objectHeight,unit.z),Matrix.Identity(),matrix,viewport);
    const bottom=Vector3.Project(new Vector3(unit.x,altitude,unit.z),Matrix.Identity(),matrix,viewport);
    const view=Vector3.TransformCoordinates(point,this.camera.getViewMatrix());
    return {x:projected.x/width,y:projected.y/height,size:Math.max(.02,Math.abs(top.y-bottom.y)/height),visible:view.z>0&&projected.x>0&&projected.x<width&&projected.y>0&&projected.y<height,side:view.x<0?'left':'right'};
  }
  reset(sim:Simulation){for(const fire of this.mineControlFires.values())fire.root.dispose();this.mineControlFires.clear();this.burnedMineControls.clear();this.completionTime=null;for(const root of this.wreckRigs.values())root.dispose();this.wreckRigs.clear();for(const fire of this.destructions.values())fire.root.dispose();this.destructions.clear();for(const rig of this.soldierRigs.values())rig.root.dispose();this.soldierRigs.clear();for(const rig of this.missileRigs.values())rig.root.dispose();this.missileRigs.clear();this.kick=0;for(const rig of this.rigs.values())rig.root.dispose(false,true);for(const shadow of this.aipShadows.values())shadow.dispose(false,true);this.aipShadows.clear();for(const e of this.effects)e.mesh.dispose();this.effects=[];this.rigs.clear();this.sim=sim;this.terrain();this.waypoint.position.set((sim.mission.waypoints[0]?.x??0),.25,(sim.mission.waypoints[0]?.z??0));for(const u of sim.units)this.makeMech(u);this.mode=initialCameraMode(sim.mission.initialView,!!(sim.mounted??sim.passenger));}
}
