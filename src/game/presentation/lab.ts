import {Engine} from '@babylonjs/core/Engines/engine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {ArcRotateCamera} from '@babylonjs/core/Cameras/arcRotateCamera.js';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight.js';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight.js';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color.js';
import {Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {VEHICLES,resolveVehicle,type Faction,type VehicleKind,type VehicleOverride} from '../content/vehicles.ts';
import {LASERS,MACHINE_GUNS,MISSILES,INFANTRY_WEAPONS} from '../content/weapons.ts';
import {MISSIONS,type MissionDefinition} from '../content/missions/index.ts';
import {FACILITY_NAMES,type FacilityType} from '../simulation/facilities.ts';
import {makeUnit} from '../simulation/simulation.ts';
import {makeBase} from './base.ts';
import {buildGunTracer,buildLaserProjectile,buildRocketProjectile,buildSoldierModel,buildVehicleModel,poseHawkWalk,poseSoldierWalk,type SoldierRig} from './renderer.ts';

export type LabCategory='vehicles'|'structures'|'personnel'|'weapons';
export type LabState={category:LabCategory;faction:Faction;index:number};
export type LabItem={id:string;name:string;category:LabCategory;faction:Faction;kind?:VehicleKind;overrides?:VehicleOverride;facilityType?:FacilityType;building?:NonNullable<MissionDefinition['base']>['buildings'][number];weapon?:string};
export const LAB_CATEGORIES:LabCategory[]=['vehicles','structures','personnel','weapons'];
export const LAB_FACTIONS:Faction[]=['darken','union','merc','scorp'];
export const LAB_INITIAL:LabState={category:'vehicles',faction:'darken',index:0};

const consoleReference=new URL('../../../assets/ui/mission-console.png',import.meta.url).href;
const referenceByVehicle:Partial<Record<VehicleKind,string>>={
 'darken-sentry':'docs/reference/vehicles/darken/README.md',
 'darken-tactical':'assets/reference/darken-tactical/darken-td-front-hawk.png',
 'scorp-asv':'docs/reference/vehicles/scope-asv/user-scorp-asv-lab-2026-10-24.png',
 'union-rocket-tower':'docs/reference/vehicles/union-rocket-tower/README.md',
 'union-meson-tower':'docs/reference/vehicles/union-meson-tower/README.md',
 'scorp-rocket-tower':'docs/reference/vehicles/scorp-rocket-tower/README.md',
 'scorp-meson-tower':'docs/reference/vehicles/scorp-meson-tower/README.md',
 'darken-meson-tower':'docs/reference/vehicles/darken-meson-tower/README.md',
 'darken-rocket-tower':'docs/reference/vehicles/darken-rocket-tower/README.md',
 'merc-asv':'docs/reference/vehicles/merc-asv/README.md',
 'merc-rocket-tower':'docs/reference/vehicles/merc-rocket-tower/README.md',
 'scorp-popup-turret':'docs/reference/vehicles/scorp-popup-turret/README.md',
 'union-popup-turret':'docs/reference/vehicles/scorp-popup-turret/README.md',
 'darken-popup-turret':'docs/reference/vehicles/scorp-popup-turret/README.md',
 'merc-popup-turret':'docs/reference/vehicles/scorp-popup-turret/README.md',
 'scorp-sweep-turret':'docs/reference/vehicles/sweep-turret/README.md',
 'union-sweep-turret':'docs/reference/vehicles/sweep-turret/README.md',
 'darken-sweep-turret':'docs/reference/vehicles/sweep-turret/README.md',
 'merc-sweep-turret':'docs/reference/vehicles/sweep-turret/README.md',
};
const repoUrl='https://github.com/qei-2027-700/g-gnome-ts/blob/main/';
const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

const labStructureKind=(kind:VehicleKind)=>VEHICLES[kind].category==='tower';
const labVehicleItem=(kind:VehicleKind,category:LabCategory,faction:Faction):LabItem=>({id:kind,name:VEHICLES[kind].name,category,faction,kind});
function labPaintedTowers(faction:Faction):LabItem[]{
 const seen=new Set<string>(),items:LabItem[]=[];
 for(const mission of MISSIONS)for(const unit of mission.units){
  const chassis=VEHICLES[unit.kind];if(chassis.category!=='tower')continue;
  const paint=unit.overrides;if(!paint?.faction||paint.faction===chassis.faction||paint.faction!==faction)continue;
  const name=paint.name??chassis.name,key=`${unit.kind}:${name}:${paint.color??''}`;if(seen.has(key))continue;seen.add(key);
  const overrides:VehicleOverride={name,faction:paint.faction};if(paint.jp)overrides.jp=paint.jp;if(paint.color)overrides.color=paint.color;
  items.push({id:`${faction}-${unit.kind}-${(paint.color??'field').replace('#','')}`,name,category:'structures',faction,kind:unit.kind,overrides});
 }
 return items;
}
export function labItems(category:LabCategory,faction:Faction):LabItem[]{
 if(category==='vehicles')return (Object.keys(VEHICLES) as VehicleKind[]).filter(kind=>VEHICLES[kind].faction===faction&&!labStructureKind(kind)).map(kind=>labVehicleItem(kind,'vehicles',faction));
 if(category==='structures'){
  const seen=new Set<string>(),items:LabItem[]=[];
  for(const mission of MISSIONS){const base=mission.base;if(!base||(base.faction??'scorp')!==faction)continue;
   for(const building of base.buildings){const facilityType=building.kind??'command';if(seen.has(facilityType))continue;seen.add(facilityType);
    items.push({id:`${faction}-${facilityType}`,name:FACILITY_NAMES[facilityType],category,faction,facilityType,building});
   }
  }
  // Towers and pop-up turrets stay vehicle models. LAB lists them with structures.
  for(const kind of Object.keys(VEHICLES) as VehicleKind[])if(VEHICLES[kind].faction===faction&&labStructureKind(kind))items.push(labVehicleItem(kind,'structures',faction));
  items.push(...labPaintedTowers(faction));
  return items;
 }
 if(category==='personnel')return [{id:`${faction}-soldier`,name:`${faction.toUpperCase()} Infantry`,category,faction}];
 const installed=new Set<string>();
 for(const spec of Object.values(VEHICLES))if(spec.faction===faction)for(const weapon of spec.weapons)installed.add(weapon);
 for(const weapon of Object.keys(INFANTRY_WEAPONS))installed.add(weapon);
 return [...installed].map(weapon=>({id:`${faction}-${weapon}`,name:weapon,category,faction,weapon}));
}

export function labSelection(state:LabState){const items=labItems(state.category,state.faction);return {items,item:items.length?items[((state.index%items.length)+items.length)%items.length]:undefined};}
const LAB_WEAPON_SPEECH:Record<string,{ja:string;en:string}>={
 CETI:{ja:'カウセティ・アンチシールド・ミッドレンジレーザー',en:'Causetti anti-shield midrange laser'},
 'FIL-30':{ja:'フィールド・アイオニゼーション・アンチパーソナルレーザー',en:'Field ionization anti-personnel laser'},
 DASY:{ja:'デイジーメイ',en:'Daisy Mae'},
 GASHR:{ja:'ガスアサルトショックライフル',en:'Gas assault shock rifle'},
 EGGER:{ja:'エッガー',en:'Egger'},
};
const LAB_SOLDIER_SPEECH:Record<Faction,{ja:string;en:string}>={
 union:{ja:'ユニオン兵',en:'Union soldier'},
 darken:{ja:'ダーケン歩兵',en:'Darken infantry'},
 merc:{ja:'ベンディアンメルクじん',en:'Bendian Merc'},
 scorp:{ja:'スコープ戦闘員',en:'Scorp trooper'},
};
export function labCallout(item:LabItem|undefined){
 if(item?.category==='personnel'){const speech=LAB_SOLDIER_SPEECH[item.faction];return {ja:speech.ja,en:speech.en,voice:'young' as const};}
 if(item?.weapon){const speech=LAB_WEAPON_SPEECH[item.weapon];if(speech)return {ja:speech.ja,en:speech.en,voice:'young' as const};return;}
 if(!item?.kind&&item?.category!=='structures')return;
 if(item.kind){const spec=resolveVehicle(item.kind,item.overrides);return {ja:spec.jp,en:spec.name,voice:spec.voice};}
 return {ja:item.name,en:item.name,voice:item.facilityType==='mine-control'?'solemn' as const:'young' as const};
}
export function labAnnouncement(previousId:string|undefined,item:LabItem|undefined,entered:boolean){
 const callout=labCallout(item);
 if(!callout||!entered&&item?.id===previousId)return;
 return callout;
}
export function labMove(state:LabState,step:number):LabState{const count=labItems(state.category,state.faction).length;return {...state,index:count?(state.index+step+count)%count:0};}
const LAB_YAW_RATE=.75,LAB_WALK_RATE=2.4,LAB_WALK_RUN=.72;
// ArcRotate beta is measured from +Y. PI/2 is level; this sits 10 degrees below it and looks slightly up.
const LAB_CAMERA_BETA=Math.PI/2+10*Math.PI/180;
export function labMotion(item:LabItem|undefined){
 if(item?.kind){const spec=resolveVehicle(item.kind);if(spec.category==='tower'||item.category==='structures')return {turn:true,walk:false};return {turn:true,walk:spec.category!=='hovercraft'&&!item.kind.endsWith('-asv')};}
 if(item?.category==='structures')return {turn:true,walk:false};
 if(item?.category==='personnel')return {turn:true,walk:true};
 return {turn:false,walk:false};
}
export function labIdleYaw(seconds:number){return seconds*LAB_YAW_RATE;}
export function hasWeaponPreview(weapon:string){return weapon in LASERS||weapon in MISSILES||weapon in MACHINE_GUNS||weapon==='GASHR'||weapon==='EGGER';}

const line=(label:string,value:string)=>`<p><span>${escape(label)}:</span> ${escape(value)}</p>`;
function details(item:LabItem,locale:'ja'|'en'){
 const ja=locale==='ja',rows:string[]=[];
 if(item.kind){const spec=resolveVehicle(item.kind,item.overrides);
  rows.push(line('Class',spec.category??(item.kind.endsWith('-asv')?'ASV':'HAWC')),line('Max Speed',`${spec.speed} km/h`),line('Shield Strength',String(spec.shield)),line('Energy Reservoir',String(spec.energy)),line('Height',`${spec.height} m`));
  rows.push(`<p class="lab-armament"><span>Armament:</span></p><ul>${spec.weapons.map(weapon=>`<li>${escape(weapon)}</li>`).join('')||'<li>—</li>'}</ul>`);
 }
 else if(item.building){rows.push(line('Type',item.facilityType??'—'),line('Size',`${item.building.width} × ${item.building.depth} × ${item.building.height} m`));}
 else if(item.weapon){const id=item.weapon;const spec=id in LASERS?LASERS[id as keyof typeof LASERS]:id in MACHINE_GUNS?MACHINE_GUNS[id as keyof typeof MACHINE_GUNS]:id in MISSILES?MISSILES[id as keyof typeof MISSILES]:INFANTRY_WEAPONS[id as keyof typeof INFANTRY_WEAPONS];
  if('range'in spec)rows.push(line('Range',`${spec.range} m`));if('damage'in spec)rows.push(line('Damage',String(spec.damage)));
 }
 const source=item.kind?referenceByVehicle[item.kind]??'docs/reference/vehicles/README.md':item.category==='weapons'?'docs/reference/vehicles-and-weapons.md':undefined;
 const status=source?ja?'外観照合: 未完了。リンク先の資料と比較してください。':'Visual comparison: incomplete. Compare with the linked reference.':ja?'外観照合: 未完了。原作画像は未登録です。':'Visual comparison: incomplete. No original image is registered.';
 const note=item.kind?ja?'性能値には未確認の仮値が含まれます。':'Some performance values remain provisional.':item.category==='structures'?ja?'寸法は登場任務の代表例。原作の確定値ではありません。':'Dimensions are from one mission, not confirmed original values.':item.category==='personnel'?ja?'勢力別の共通歩兵モデル':'Shared infantry model for this faction':item.category==='weapons'?hasWeaponPreview(item.weapon!)?ja?'表示中の3Dは発射体です。武器本体の単独モデルは未実装。':'The 3D preview shows a projectile. No standalone weapon model is implemented.':ja?'発射体・武器本体の単独モデルは未実装。':'No standalone projectile or weapon model.':ja?'性能値には未確認の仮値が含まれます。':'Some performance values remain provisional.';
 return `${rows.join('')}<p class="lab-note">${escape(note)}</p><p class="lab-status">${escape(status)}</p>${source?`<a class="lab-reference" href="${repoUrl}${source}" target="_blank" rel="noopener">${ja?'原作資料を開く':'Open reference'}</a>`:`<span class="lab-status">${ja?'原作画像は未登録':'No original image registered'}</span>`}`;
}
const arrow=(direction:'prev'|'next')=>`<svg viewBox="0 0 78 36" aria-hidden="true"><path d="${direction==='prev'?'M34 2 L4 18 L34 34 Z M74 2 L44 18 L74 34 Z':'M4 2 L34 18 L4 34 Z M44 2 L74 18 L44 34 Z'}"/></svg>`;

export function labMarkup(state:LabState,locale:'ja'|'en'){
 const {items,item}=labSelection(state),ja=locale==='ja';
 const preview=item&&(item.category!=='weapons'||item.weapon&&hasWeaponPreview(item.weapon));
 return `<section class="mission-console lab-console" aria-label="LAB" style="--console-reference:url('${consoleReference}')">
 <div class="console-screen"><h1 class="lab-title">${item?escape(item.name):'LAB'}</h1>
 <div class="lab-stage"><div class="lab-visual">${preview?'<canvas id="labCanvas" aria-label="3D model preview"></canvas>':`<p class="lab-empty">${item?ja?'武器本体の単独モデルは未実装':'No standalone weapon model':ja?'該当項目はありません':'No items in this category'}</p>`}</div>
 <div class="lab-information">${item?details(item,locale):''}</div></div>
 <div class="lab-controls"><button class="lab-arrow" data-action="lab-prev" aria-label="${ja?'前の項目':'Previous item'}">${arrow('prev')}</button><span>${items.length?state.index%items.length+1:0} / ${items.length}</span><button class="lab-arrow" data-action="lab-next" aria-label="${ja?'次の項目':'Next item'}">${arrow('next')}</button><button data-action="lab-view:front">${ja?'正面':'FRONT'}</button><button data-action="lab-view:side">${ja?'側面':'SIDE'}</button><button data-action="lab-view:back">${ja?'背面':'BACK'}</button><button data-action="lab-zoom:in" aria-label="${ja?'拡大':'Zoom in'}">+</button><button data-action="lab-zoom:out" aria-label="${ja?'縮小':'Zoom out'}">−</button></div></div>
 <nav class="lab-categories" aria-label="${ja?'分類':'Category'}">${LAB_CATEGORIES.map(category=>`<button data-action="lab-category:${category}" ${state.category===category?'aria-current="true"':''}>${category.toUpperCase()}</button>`).join('')}</nav>
 <nav class="lab-factions" aria-label="${ja?'勢力':'Faction'}">${LAB_FACTIONS.map(faction=>`<button data-action="lab-faction:${faction}" ${state.faction===faction?'aria-current="true"':''}>${faction.toUpperCase()}</button>`).join('')}</nav>
 <div class="console-tabs"><button data-action="briefing">GAME</button><button disabled>NETWORK</button><button aria-current="page">LAB</button><button data-action="settings">OPTIONS</button><button data-action="exitBriefing">EXIT</button></div></section>`;
}

export class LabViewer {
 readonly engine:Engine;readonly scene:Scene;readonly camera:ArcRotateCamera;
 private observer:ResizeObserver;private modelRoot:TransformNode|undefined;private framedSize='';
 private vehicle:ReturnType<typeof buildVehicleModel>|undefined;private soldier:SoldierRig|undefined;private motion={turn:false,walk:false};private kind:VehicleKind|undefined;
 private baseYaw=0;private clock=0;private phase=0;private held=false;private releaseHold=()=>{};
 constructor(private canvas:HTMLCanvasElement,item:LabItem,mission:MissionDefinition){
  this.engine=new Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,limitDeviceRatio:2},true);
  this.scene=new Scene(this.engine);this.scene.clearColor=new Color4(0,0,0,1);
  this.camera=new ArcRotateCamera('lab-camera',Math.PI/4,LAB_CAMERA_BETA,15,new Vector3(0,3,0),this.scene);
  this.camera.lowerBetaLimit=.15;this.camera.upperBetaLimit=Math.PI-.15;this.camera.lowerRadiusLimit=2;this.camera.upperRadiusLimit=120;this.camera.wheelPrecision=35;this.camera.attachControl(canvas,true);
  const ambient=new HemisphericLight('lab-fill',new Vector3(0,1,0),this.scene);ambient.intensity=1.05;
  const key=new DirectionalLight('lab-key',new Vector3(-.6,-1,.55),this.scene);key.intensity=1.4;
  const material=(name:string,hex:string,glow=false)=>{const m=new StandardMaterial(name,this.scene);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(.08,.08,.08);if(glow)m.emissiveColor=m.diffuseColor.clone();return m;};
  let root:TransformNode|undefined;
  this.motion=labMotion(item);this.kind=item.kind;
  if(item.kind){this.vehicle=buildVehicleModel(this.scene,makeUnit('lab-vehicle',item.kind,0,0,false,item.overrides),material);root=this.vehicle.root;}
  else if(item.building){const building={...item.building,x:0,z:0,id:'lab-facility'};makeBase(this.scene,{...mission,base:{name:'LAB',faction:item.faction,x:0,z:0,width:building.width,depth:building.depth,buildings:[building]},minefields:[]});root=this.scene.getTransformNodeByName('facility-lab-facility')??undefined;}
  else if(item.category==='personnel'){this.soldier=buildSoldierModel(this.scene,'lab-soldier',false,item.faction,item.faction,material);root=this.soldier.root;}
  else if(item.weapon){const weapon=item.weapon;root=new TransformNode('lab-projectile',this.scene);
   if(weapon in LASERS){const gaus=(id?:string)=>{const meson=id==='GAUS30',paint=material(meson?'meson-ultramarine':'gaus-blue',meson?'#2015a6':'#388bff',true);if(meson)paint.disableLighting=true;return paint;};buildLaserProjectile(this.scene,weapon,'lab-laser',material,gaus).parent=root;}
   else if(weapon in MACHINE_GUNS)buildGunTracer(this.scene,new Vector3(0,0,-4),new Vector3(0,0,.8),weapon,'lab-tracer',material).parent=root;
   else if(weapon in MISSILES||weapon==='GASHR'||weapon==='EGGER')buildRocketProjectile(this.scene,weapon,material).root.parent=root;
  }
  this.modelRoot=root;this.baseYaw=root?.rotation.y??0;
  const hold=()=>{this.held=true;},release=()=>{this.held=false;};
  canvas.addEventListener('pointerdown',hold);canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('pointerleave',release);
  this.releaseHold=()=>{canvas.removeEventListener('pointerdown',hold);canvas.removeEventListener('pointerup',release);canvas.removeEventListener('pointercancel',release);canvas.removeEventListener('pointerleave',release);};
  this.scene.activeCamera=this.camera;
  this.idle(0);
  this.engine.runRenderLoop(()=>{this.idle(Math.min(.05,this.engine.getDeltaTime()/1000));this.frame();this.scene.render();});this.observer=new ResizeObserver(()=>{this.engine.resize();this.frame();});this.observer.observe(canvas);
 }
 private idle(dt:number){
  if(!this.motion.turn&&!this.motion.walk)return;
  if(!this.held&&dt>0){this.clock+=dt;if(this.motion.walk)this.phase+=dt*LAB_WALK_RATE;if(this.motion.turn&&this.modelRoot)this.modelRoot.rotation.y=this.baseYaw+labIdleYaw(this.clock);}
  if(this.motion.walk&&this.vehicle&&this.kind)poseHawkWalk(this.vehicle,this.kind,this.phase,LAB_WALK_RUN);
  if(this.motion.walk&&this.soldier)this.soldier.root.position.y=poseSoldierWalk(this.soldier,this.phase,LAB_WALK_RUN);
 }
 private frame(){
  const root=this.modelRoot,width=this.canvas.clientWidth,height=this.canvas.clientHeight,key=`${width}x${height}`;
  if(!root||width<2||height<2||key===this.framedSize)return;
  this.framedSize=key;root.computeWorldMatrix(true);
  const bounds=root.getHierarchyBoundingVectors(true),pivot=root.getAbsolutePosition(),y=(bounds.min.y+bounds.max.y)*.5;
  let reach=0;for(const x of [bounds.min.x,bounds.max.x])for(const yy of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])reach=Math.max(reach,Math.hypot(x-pivot.x,yy-y,z-pivot.z));
  const sphere=Math.max(reach,.5),half=Math.tan(this.camera.fov*.5),limit=Math.min(half,half*width/height),radius=sphere/limit*1.15;
  this.camera.target.set(pivot.x,y,pivot.z);this.camera.radius=radius;this.camera.lowerRadiusLimit=Math.max(1,radius*.28);this.camera.upperRadiusLimit=Math.max(20,radius*5);
 }
 view(angle:'front'|'side'|'back'){this.camera.alpha=angle==='front'?Math.PI/2:angle==='side'?0:-Math.PI/2;this.camera.beta=LAB_CAMERA_BETA;}
 zoom(direction:'in'|'out'){this.camera.radius=Math.max(this.camera.lowerRadiusLimit!,Math.min(this.camera.upperRadiusLimit!,this.camera.radius*(direction==='in'?.8:1.25)));}
 dispose(){this.releaseHold();this.observer.disconnect();this.camera.detachControl();this.scene.dispose();this.engine.dispose();}
}
