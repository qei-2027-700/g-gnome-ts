import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {Scene} from '@babylonjs/core/scene.js';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import {Color3} from '@babylonjs/core/Maths/math.color.js';
import {Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {VEHICLES} from '../content/vehicles.ts';
import {makeUnit} from '../simulation/simulation.ts';
import {LAB_INITIAL,LAB_FACTIONS,labAnnouncement,labCallout,labIdleYaw,labItems,labMotion,labMove,labSelection,labMarkup,hasWeaponPreview} from './lab.ts';
import {resolveVehicle} from '../content/vehicles.ts';
import {MISSIONS} from '../content/missions/index.ts';
import {makeBase} from './base.ts';
import {buildVehicleModel,buildSoldierModel,buildLaserProjectile,buildRocketProjectile,buildGunTracer,poseHawkWalk,poseSoldierWalk} from './renderer.ts';

test('LAB lists every defined chassis, including those absent from the selected mission',()=>{
 const vehicleKinds=LAB_FACTIONS.flatMap(faction=>labItems('vehicles',faction).map(item=>item.kind!));
 const structureChassis=LAB_FACTIONS.flatMap(faction=>labItems('structures',faction).flatMap(item=>item.kind?[item.kind]:[]));
 const towers=(Object.keys(VEHICLES) as (keyof typeof VEHICLES)[]).filter(kind=>VEHICLES[kind].category==='tower');
 assert.deepEqual(new Set([...vehicleKinds,...structureChassis]),new Set(Object.keys(VEHICLES)));
 assert.equal(new Set(vehicleKinds).size,vehicleKinds.length);
 assert.deepEqual(new Set(structureChassis),new Set(towers));
 assert.ok(vehicleKinds.every(kind=>VEHICLES[kind].category!=='tower'));
 assert.ok(labItems('structures','scorp').some(item=>item.kind==='scorp-popup-turret'));
 assert.ok(labItems('structures','merc').some(item=>item.kind==='merc-meson-tower'));
 assert.ok(labItems('structures','union').some(item=>item.kind==='union-rocket-tower')&&labItems('structures','union').some(item=>item.kind==='union-meson-tower'));
 const darkenRocket=labItems('structures','darken').find(item=>item.name==='Darken Rocket Tower');
 const darkenMeson=labItems('structures','darken').find(item=>item.kind==='darken-meson-tower');
 const mercRocket=labItems('structures','merc').find(item=>item.name==='Merc Rocket Tower');
 const mesonFactions=(Object.keys(VEHICLES) as (keyof typeof VEHICLES)[]).filter(kind=>kind.endsWith('-meson-tower')).map(kind=>VEHICLES[kind].faction).sort();
 assert.deepEqual(mesonFactions,['darken','merc','scorp','union']);
 assert.equal(darkenRocket?.kind,'darken-rocket-tower');assert.equal(darkenRocket?.overrides,undefined);
 assert.equal(darkenMeson?.name,'Darken Meson Guard Tower');assert.equal(darkenMeson?.overrides,undefined);
 assert.equal(labItems('structures','merc').filter(item=>item.name==='Merc Rocket Tower').length,1);
 assert.equal(mercRocket?.kind,'merc-rocket-tower');assert.equal(mercRocket?.overrides,undefined);assert.equal(mercRocket&&resolveVehicle(mercRocket.kind).color,'#727c8c');
 assert.equal(labItems('vehicles','darken').some(item=>item.name==='Darken Rocket Tower'),false);
 assert.equal(labItems('structures','scorp').filter(item=>item.kind==='scorp-rocket-tower').length,1);
 assert.ok(labItems('weapons','merc').some(item=>item.weapon==='GAUS30'));
 const state={...LAB_INITIAL,index:labItems('vehicles','darken').length-1};
 assert.equal(labMove(state,1).index,0);
 assert.equal(labSelection({...state,index:-1}).item?.id,labItems('vehicles','darken').at(-1)?.id);
 const markup=labMarkup({...LAB_INITIAL,faction:'union'},'ja');
 assert.ok(markup.includes('data-action="lab-category:structures"'));
 const monitor=markup.match(/<div class="console-screen">([\s\S]*)<\/div>\s*<nav class="lab-categories"/);
 assert.ok(monitor,'monitor content is wrapped by the console glass');
 const glass=monitor?.[1]??'';
 assert.match(glass,/class="lab-title"/);
 assert.match(glass,/id="labCanvas"|class="lab-empty"/);
 assert.match(glass,/class="lab-controls"/);
 assert.doesNotMatch(glass,/data-action="lab-category:/);
 assert.doesNotMatch(glass,/data-action="lab-faction:/);
 assert.match(markup,/class="console-tabs"[\s\S]*aria-current="page">LAB/);
 for(const category of ['vehicles','structures','personnel','weapons'] as const)for(const faction of LAB_FACTIONS){
  const items=labItems(category,faction);for(let index=0;index<items.length;index++)assert.ok(labMarkup({category,faction,index},'en').includes(items[index].name));
 }
});

test('LAB announces a vehicle or building only when the selection changes, using the boarding voice',()=>{
 const sentry=labItems('vehicles','darken').find(item=>item.kind==='darken-sentry')!;
 const spec=resolveVehicle('darken-sentry');
 assert.deepEqual(labCallout(sentry),{ja:spec.jp,en:spec.name,voice:spec.voice});
 assert.equal(labAnnouncement(sentry.id,sentry,false),undefined);
 assert.deepEqual(labAnnouncement(sentry.id,sentry,true),labCallout(sentry));
 const next=labItems('vehicles','darken').find(item=>item.id!==sentry.id)!;
 assert.deepEqual(labAnnouncement(sentry.id,next,false),labCallout(next));
 const building=labItems('structures','scorp').find(item=>item.facilityType==='command')??labItems('structures','scorp')[0];
 assert.equal(labCallout(building)?.ja,building.name);
 assert.equal(labCallout(building)?.voice,building.facilityType==='mine-control'?'solemn':'young');
 assert.equal(labCallout(labItems('personnel','union')[0])?.ja,'ユニオン兵');
 assert.equal(labCallout(labItems('personnel','darken')[0])?.ja,'ダーケン歩兵');
 assert.equal(labCallout(labItems('personnel','merc')[0])?.ja,'ベンディアンメルクじん');
 assert.equal(labCallout(labItems('personnel','scorp')[0])?.ja,'スコープ戦闘員');
 assert.equal(labCallout(labItems('weapons','scorp').find(item=>item.weapon==='CETI'))?.ja,'カウセティ・アンチシールド・ミッドレンジレーザー');
 assert.equal(labCallout(labItems('weapons','union').find(item=>item.weapon==='FIL-30'))?.ja,'フィールド・アイオニゼーション・アンチパーソナルレーザー');
 assert.equal(labCallout(labItems('weapons','darken').find(item=>item.weapon==='DASY'))?.ja,'デイジーメイ');
 assert.equal(labCallout(labItems('weapons','union').find(item=>item.weapon==='GASHR'))?.ja,'ガスアサルトショックライフル');
 assert.equal(labCallout(labItems('weapons','union').find(item=>item.weapon==='EGGER'))?.ja,'エッガー');
 assert.equal(labCallout(labItems('weapons','union').find(item=>item.weapon==='RUPP')),undefined);
 assert.equal(labCallout(labItems('vehicles','union').find(item=>item.kind==='union-sentry'))?.ja,'ユニオン軍 セントリー ホーク');
 assert.equal(labCallout(labItems('vehicles','darken').find(item=>item.kind==='darken-asv'))?.ja,'ダーケン軍 アーマードサポートビークル');
 assert.equal(labCallout(labItems('vehicles','union').find(item=>item.kind==='union-aip'))?.ja,'ユニオン軍 エアボーンインサージェンスプラットフォーム');
 assert.equal(labCallout(labItems('vehicles','merc').find(item=>item.kind==='merc-aip'))?.ja,'メルク軍 エアボーンインサージェンスプラットフォーム');
 assert.equal(labCallout(labItems('vehicles','scorp').find(item=>item.kind==='scorp-aip'))?.ja,'スコープ軍 エアボーンインサージェンスプラットフォーム');
 assert.deepEqual(labMotion(labItems('vehicles','darken').find(item=>item.kind==='darken-sentry')),{turn:true,walk:true});
 assert.deepEqual(labMotion(labItems('vehicles','union').find(item=>item.kind==='union-assault')),{turn:true,walk:true});
 assert.deepEqual(labMotion(labItems('vehicles','darken').find(item=>item.kind==='darken-asv')),{turn:true,walk:false});
 assert.deepEqual(labMotion(labItems('vehicles','union').find(item=>item.kind==='union-aip')),{turn:true,walk:false});
 assert.deepEqual(labMotion(labItems('vehicles','merc').find(item=>item.kind==='merc-aip')),{turn:true,walk:false});
 assert.deepEqual(labMotion(labItems('vehicles','scorp').find(item=>item.kind==='scorp-asv')),{turn:true,walk:false});
 assert.deepEqual(labMotion(labItems('structures','merc').find(item=>item.kind==='merc-meson-tower')),{turn:true,walk:false});
 assert.deepEqual(labMotion(labItems('structures','scorp').find(item=>item.kind==='scorp-popup-turret')),{turn:true,walk:false});
 assert.equal(labCallout(labItems('structures','darken').find(item=>item.name==='Darken Rocket Tower'))?.ja,'ダーケン軍 ロケットタワー');
 assert.equal(labCallout(labItems('structures','merc').find(item=>item.name==='Merc Rocket Tower'))?.ja,'メルク軍 ロケットタワー');
 assert.equal(labCallout(labItems('vehicles','merc').find(item=>item.kind==='merc-asv'))?.ja,'メルク軍 アーマードサポートビークル');
 assert.deepEqual(labMotion(labItems('structures','scorp').find(item=>item.building)),{turn:true,walk:false});
 for(const faction of LAB_FACTIONS)assert.deepEqual(labMotion(labItems('personnel',faction)[0]),{turn:true,walk:true});
 assert.deepEqual(labMotion(labItems('weapons','darken')[0]),{turn:false,walk:false});
 assert.equal(labIdleYaw(0),0);
 const step=labIdleYaw(1);
 assert.equal(step,.75);
 assert.ok(Math.abs(labIdleYaw(2)-step*2)<1e-9);
 assert.ok(labIdleYaw(Math.PI*2/step)>=Math.PI*2-1e-6);
});

test('LAB facility previews yaw around the exhibit root',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:16});
 const mission=MISSIONS[0];
 const buildings=LAB_FACTIONS.flatMap(faction=>labItems('structures',faction).filter(item=>item.building));
 assert.ok(buildings.length>0);
 for(const item of buildings){
  const scene=new Scene(engine);
  const building={...item.building!,x:0,z:0,id:'lab-facility'};
  makeBase(scene,{...mission,base:{name:'LAB',faction:item.faction,x:0,z:0,width:building.width,depth:building.depth,buildings:[building]},minefields:[]});
  const root=scene.getTransformNodeByName('facility-lab-facility');
  assert.ok(root,item.id);
  const child=root.getChildMeshes(false)[0];
  assert.ok(child,`${item.id} mesh`);
  child.computeWorldMatrix(true);
  const before=child.getBoundingInfo().boundingBox.vectorsWorld[0]!.clone();
  root.rotation.y=labIdleYaw(1);
  child.computeWorldMatrix(true);
  const after=child.getBoundingInfo().boundingBox.vectorsWorld[0]!;
  assert.ok(Math.hypot(after.x-before.x,after.z-before.z)>.05,`${item.id} yaw`);
  scene.dispose();
 }
 engine.dispose();
});

test('LAB uses the same vehicle and soldier mesh builders as the battlefield',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});const scene=new Scene(engine);
 const material=(name:string,hex:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);return m;};
 for(const kind of ['darken-sentry','darken-tactical','scorp-asv'] as const){
  const root=buildVehicleModel(scene,makeUnit(`lab-${kind}`,kind,0,0,false),material).root;
  assert.ok(root.getChildMeshes().length>10,kind);root.dispose(false,true);
 }
 for(const kind of ['scorp-assault','merc-assault','union-assault'] as const){
  const rig=buildVehicleModel(scene,makeUnit(`lab-${kind}`,kind,0,0,false),material);
  assert.ok((rig.spiderLegs?.length??0)>=4,kind);
  for(const leg of rig.spiderLegs??[]){
   assert.ok(Math.abs(leg.foot.position.y-.1)<1e-6,`${kind} foot`);
   assert.ok(Math.hypot(leg.foot.position.x,leg.foot.position.z)>2,`${kind} stance`);
   assert.ok(leg.upper.scaling.y>1,`${kind} thigh`);
  }
  rig.root.dispose(false,true);
 }
 for(const kind of ['union-sentry','merc-assault','scorp-assault','union-assault'] as const){
  const rig=buildVehicleModel(scene,makeUnit(`walk-${kind}`,kind,0,0,false),material);
  poseHawkWalk(rig,kind,0,.72);const first=kind.endsWith('assault')?rig.spiderLegs![0].foot.position.z:rig.legs[0].rotation.x;
  poseHawkWalk(rig,kind,1.4,.72);const later=kind.endsWith('assault')?rig.spiderLegs![0].foot.position.z:rig.legs[0].rotation.x;
  assert.notEqual(first,later,`${kind} walks`);
  if(!kind.endsWith('assault'))assert.ok(Math.abs(rig.root.rotation.z)>.001,`${kind} leans into the step`);
  rig.root.dispose(false,true);
 }
 const cruiser=buildVehicleModel(scene,makeUnit('walk-cruiser','merc-cruiser',0,0,false),material);
 poseHawkWalk(cruiser,'merc-cruiser',1,.72);assert.equal(cruiser.legs.length,0);cruiser.root.dispose(false,true);
 const soldier=buildSoldierModel(scene,'lab-scorp',false,'scorp','scorp',material);
 assert.ok(soldier.root.getChildMeshes().length>5);
 poseSoldierWalk(soldier,0,.72);const planted=soldier.legs[0].rotation.x;
 poseSoldierWalk(soldier,1.4,.72);
 assert.notEqual(planted,soldier.legs[0].rotation.x);
 assert.equal(soldier.root.rotation.y,0);
 soldier.root.dispose(false,true);scene.dispose();engine.dispose();
});

test('LAB projectile previews share battlefield geometry and keep absent models explicit',()=>{
 const engine=new NullEngine({renderWidth:640,renderHeight:480});const scene=new Scene(engine);
 const material=(name:string,hex:string)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(hex);return m;};
 assert.equal(hasWeaponPreview('PRIF44'),false);assert.equal(hasWeaponPreview('CHUM'),true);
 const laser=buildLaserProjectile(scene,'RUPP','lab-rup',material,()=>material('gaus','#388bff'));
 assert.equal(laser.metadata?.visual,'yellow-laser');
 const rocket=buildRocketProjectile(scene,'CHUM',material);assert.ok(rocket.root.getChildMeshes().some(m=>m.name==='missile-fin'));
 const tracer=buildGunTracer(scene,new Vector3(0,0,-4),new Vector3(0,0,.8),'FLECH','lab-tracer',material);
 assert.equal(tracer.metadata?.visual,'dashed-mg-tracer');scene.dispose();engine.dispose();
});
