import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js';
import {Vector3} from '@babylonjs/core/Maths/math.vector.js';
import {AIP_HOVER_BOB_SPEED,MINEFIELD_BURN,World} from './renderer.ts';
import {Simulation,makeUnit} from '../simulation/simulation.ts';
import type {FacilityType} from '../simulation/facilities.ts';
import {MISSION} from '../content/mission-1-1.ts';
import {MISSION_3_4} from '../content/missions/mission-3-4.ts';
import {MISSION_1_5} from '../content/missions/mission-1-5.ts';
import {MISSION_2_2} from '../content/missions/mission-2-2.ts';
import {MISSION_2_3} from '../content/missions/mission-2-3.ts';
import {MAP_2_3_POINTS} from '../content/missions/mission-2-3-map.ts';
import {MISSION_4_3} from '../content/missions/mission-4-3.ts';
import {terrainRivers} from '../content/missions/river.ts';
import {MISSION_3_2} from '../content/missions/mission-3-2.ts';
import {MISSION_3_5} from '../content/missions/mission-3-5.ts';
import {MAP_3_5_POINTS} from '../content/missions/mission-3-5-map.ts';
import {MISSION_3_1} from '../content/missions/mission-3-1.ts';
import {MAP_1_4_CLIFFS,MAP_1_4_OPENING_CLIFF} from '../content/missions/mission-1-4-map.ts';
import {MISSION_4_6} from '../content/missions/mission-4-6.ts';
import {VEHICLE_SHAPES} from '../content/vehicle-shapes.ts';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {boulderColor} from './landscape.ts';
import {hologramSvg,infantryHologramSvg,updateHologramPose} from './hologram.ts';
test('4-6 volcanic ridge mesh meets its collision rectangle and uses basalt colour',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation('Easy',MISSION_4_6),world=new World({} as HTMLCanvasElement,sim,engine);
  assert.ok(world.scene.clearColor.r>world.scene.clearColor.b,'the dusk sky is amber');
  assert.ok(world.scene.getTransformNodeByName('bridge-hinge-1'));
  const enemy=sim.units.find(unit=>unit.id==='sheridan-assault')!;
  assert.match(hologramSvg(enemy.kind,enemy.parts,enemy.spec.name,'#ff5247'),/data-role="crew-name"[\s\S]*fill="#ff5247"[\s\S]*シェリダン/);
  assert.match(infantryHologramSvg('シェリダン','#ff5247'),/fill="#ff5247"[\s\S]*シェリダン/);
  const cliff=MISSION_4_6.terrain.cliffs![0]!,mesh=world.scene.getMeshByName(cliff.id)!;
  assert.ok(mesh);
  const positions=mesh.getVerticesData('position')!,corners=new Set<string>();
  for(let i=0;i<positions.length;i+=3)if(positions[i+1]<0)corners.add(`${positions[i]},${positions[i+2]}`);
  assert.deepEqual([...corners].sort(),[
   `${-cliff.width/2},${-cliff.depth/2}`,`${-cliff.width/2},${cliff.depth/2}`,
   `${cliff.width/2},${-cliff.depth/2}`,`${cliff.width/2},${cliff.depth/2}`,
  ].sort());
  assert.equal(mesh.position.x,cliff.x);assert.equal(mesh.position.z,cliff.z);
  const paint=mesh.material as StandardMaterial;
  assert.equal(paint.diffuseTexture?.name,'cliff-strata');
  assert.equal(paint.diffuseColor.toHexString(),'#FFFFFF');
 }finally{engine.dispose();}
});
test('3-1 slope meshes meet the ground on the same rectangle that blocks movement',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation('Easy',MISSION_3_1),world=new World({} as HTMLCanvasElement,sim,engine);
  assert.equal(world.scene.getTransformNodeByName('bridge-hinge-1'),null);
  assert.equal(world.scene.getTransformNodeByName('bridge-hinge--1'),null);
  const cliff=sim.mission.terrain.cliffs![0]!,mesh=world.scene.getMeshByName(cliff.id)!;
  assert.ok(mesh);
  const positions=mesh.getVerticesData('position')!;
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,topInset=false;
  for(let i=0;i<positions.length;i+=3){
   const x=positions[i]!,y=positions[i+1]!,z=positions[i+2]!;
   if(y<0){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
   else if(Math.abs(x)<cliff.width/2-.1||Math.abs(z)<cliff.depth/2-.1)topInset=true;
  }
  assert.ok(Math.abs(maxX-minX-cliff.width)<1e-6&&Math.abs(maxZ-minZ-cliff.depth)<1e-6);
  assert.equal(topInset,true);
  assert.equal(mesh.position.x,cliff.x);assert.equal(mesh.position.z,cliff.z);
  assert.equal(sim.mission.terrain.weather,MISSION_3_2.terrain.weather);
  assert.equal(sim.mission.terrain.biome,MISSION_3_2.terrain.biome);
  assert.equal(sim.mission.terrain.skyPalette,MISSION_3_2.terrain.skyPalette);
  assert.equal(world.scene.getMeshByName('storm-cloud-dome'),null);
  assert.ok(Math.abs(world.scene.clearColor.r-.46)<1e-6&&Math.abs(world.scene.clearColor.g-.66)<1e-6&&Math.abs(world.scene.clearColor.b-.79)<1e-6);
  const boulders=world.scene.meshes.filter(mesh=>mesh.name==='boulder');
  assert.equal(boulders.length,sim.mission.rocks.length);
  for(const [i,rock] of sim.mission.rocks.entries()){
   const mesh=boulders[i]!,paint=mesh.material as StandardMaterial,positions=mesh.getVerticesData('position')!;
   assert.equal(paint.name,'boulder');
   assert.equal(paint.diffuseTexture?.name,'boulder-ochre');
   assert.notEqual(paint.diffuseColor.toHexString().toLowerCase(),'#5f853f');
   assert.equal(mesh.rotation.x,0);assert.equal(mesh.rotation.z,0);assert.equal(mesh.scaling.y,.75);
   let widened=false;
   for(let v=0;v<positions.length;v+=3){
    if(positions[v+1]!>=0)continue;
    const horiz=Math.hypot(positions[v]!,positions[v+2]!);
    if(horiz<1e-3)continue;
    assert.ok(Math.abs(horiz-rock.r)<1e-3,`lower vertex radius ${horiz} for r ${rock.r}`);
    widened=true;
   }
   assert.equal(widened,true);
  }
  for(const seed of [0,31,99])for(let y=0;y<8;y++)for(let x=0;x<8;x++){
   const [r,g,b]=boulderColor(x/8,y/8,seed);
   assert.ok(r>g&&g>b,`${seed},${x},${y} -> ${r},${g},${b}`);
  }
  world.scene.dispose();
 }finally{engine.dispose();}
});
test('3-5 pop-up turrets and their control building render at the configured field positions',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation('Easy',MISSION_3_5),world=new World({} as HTMLCanvasElement,sim,engine);
  const turret=sim.units.find(unit=>unit.id==='popup-turret-1')!,rig=world.rigs.get(turret.id)!;
  assert.ok(rig);
  assert.ok(world.scene.getMeshByName('popup-turret-socket'));
  assert.ok(world.scene.getMeshByName('popup-turret-gun'));
  assert.ok(world.scene.getTransformNodeByName('facility-popup-turret-control'));
  turret.aim=.5;world.update(.05);
  assert.deepEqual([rig.root.position.x,rig.root.position.z],[turret.x,turret.z]);
  assert.equal(rig.torso.rotation.y,.5);
  world.scene.dispose();
 }finally{engine.dispose();}
});
test('4-2 Scorp facilities use their reference silhouettes and remain inside their collision footprints',async()=>{
 const {MISSION_4_2}=await import('../content/missions/mission-4-2.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_4_2),engine);
  const expected=[
   ['ur-kinsk-hq',['scorp-hq-pyramid-roof','scorp-hq-left-wing','scorp-hq-right-block']],
   ['ur-kinsk-power',['scorp-power-raised-pipe','scorp-power-red-panel','scorp-power-center-spine']],
   ['ur-kinsk-shield',['scorp-shield-central-tower','scorp-shield-spire-tip','scorp-shield-wing-brace']],
  ] as const;
  for(const [id,parts] of expected){
   const b=MISSION_4_2.base!.buildings.find(item=>item.id===id)!,root=world.scene.getTransformNodeByName(`facility-${id}`)!;
   assert.equal(root.metadata.facilityId,id);
   const meshes=root.getChildMeshes();
   for(const part of parts)assert.ok(meshes.some(mesh=>mesh.name===part),`${id}: ${part}`);
   for(const mesh of meshes){
    mesh.computeWorldMatrix(true);
    const bounds=mesh.getBoundingInfo().boundingBox;
    assert.ok(bounds.minimumWorld.x>=b.x-b.width/2-.2&&bounds.maximumWorld.x<=b.x+b.width/2+.2,`${id}: ${mesh.name} x`);
    assert.ok(bounds.minimumWorld.z>=b.z-b.depth/2-.2&&bounds.maximumWorld.z<=b.z+b.depth/2+.2,`${id}: ${mesh.name} z`);
   }
  }
  const control=MISSION_4_2.base!.buildings.find(item=>item.id==='bridge-control')!,controlRoot=world.scene.getTransformNodeByName('facility-bridge-control')!;
  assert.equal(controlRoot.metadata.facilityId,'bridge-control');
  const controlMeshes=controlRoot.getChildMeshes();
  assert.equal(controlMeshes.some(mesh=>mesh.name==='scorp-hq-pyramid-roof'||mesh.name.startsWith('bridge-sentry-')),false);
  assert.equal(controlMeshes.some(mesh=>mesh.name==='bridge-control-building-roof'||mesh.name==='minefield-control-roof-equipment'),false);
  for(const part of ['bridge-control-building','bridge-control-cabin','bridge-control-window','bridge-control-antenna','bridge-control-track'])assert.ok(controlMeshes.some(mesh=>mesh.name===part),part);
  assert.equal(controlMeshes.filter(mesh=>mesh.name==='bridge-control-track').length,2);
  const body=controlMeshes.find(mesh=>mesh.name==='bridge-control-building')!;
  assert.equal(body.metadata.facility,'bridge-control');assert.equal(body.metadata.facilityId,'bridge-control');
  const bodyPaint=(body.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor;
  assert.ok(Math.abs(bodyPaint.r-bodyPaint.g)<.08&&Math.abs(bodyPaint.g-bodyPaint.b)<.08&&bodyPaint.r>.4);
  const cabin=controlMeshes.find(mesh=>mesh.name==='bridge-control-cabin')!,windowMesh=controlMeshes.find(mesh=>mesh.name==='bridge-control-window')!,antenna=controlMeshes.find(mesh=>mesh.name==='bridge-control-antenna')!;
  for(const mesh of [cabin,windowMesh,antenna,body])mesh.computeWorldMatrix(true);
  const cabinAt=cabin.getAbsolutePosition(),antennaAt=antenna.getAbsolutePosition();
  assert.ok(Math.abs(cabinAt.z-control.z)>control.depth*.05);
  assert.ok(Math.sign(cabinAt.z-control.z)===Math.sign(antennaAt.z-control.z)&&Math.abs(cabinAt.z-control.z)>Math.abs(antennaAt.z-control.z));
  const windowPaint=(windowMesh.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor,cabinPaint=(cabin.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor;
  assert.ok(windowPaint.r+windowPaint.g+windowPaint.b<cabinPaint.r+cabinPaint.g+cabinPaint.b);
  assert.ok(antenna.getBoundingInfo().boundingBox.maximumWorld.y>body.getBoundingInfo().boundingBox.maximumWorld.y);
  assert.ok(windowMesh.getBoundingInfo().boundingBox.maximumWorld.x>cabin.getBoundingInfo().boundingBox.maximumWorld.x+.04);
  const bodyPositions=body.getVerticesData('position')!,frontX=bodyPositions[3]!,roofY=bodyPositions[5*3+1]!,roofX=bodyPositions[5*3]!,run=frontX-roofX,rise=roofY-bodyPositions[4]!,span=Math.hypot(run,rise),nx=rise/span,ny=run/span;
  const bodyBounds=body.getBoundingInfo().boundingBox;
  assert.ok(bodyBounds.maximum.y>control.height*.7&&bodyBounds.maximum.x-bodyBounds.minimum.x>control.width*.9&&bodyBounds.maximum.z-bodyBounds.minimum.z>control.depth*.9);
  for(const rail of controlMeshes.filter(mesh=>mesh.name==='bridge-control-track')){
   const points=rail.getVerticesData('position')!;
   for(let i=0;i<points.length;i+=3){
    const gap=nx*(points[i]!-frontX)+ny*(points[i+1]!-bodyPositions[4]!);
    assert.ok(gap>.02&&gap<.12,`${rail.name} meets the slope`);
   }
  }
  for(const mesh of controlMeshes){
   mesh.computeWorldMatrix(true);
   const bounds=mesh.getBoundingInfo().boundingBox;
   assert.ok(bounds.minimumWorld.x>=control.x-control.width/2-.2&&bounds.maximumWorld.x<=control.x+control.width/2+.2,`bridge-control: ${mesh.name} x`);
   assert.ok(bounds.minimumWorld.z>=control.z-control.depth/2-.2&&bounds.maximumWorld.z<=control.z+control.depth/2+.2,`bridge-control: ${mesh.name} z`);
   assert.ok(bounds.minimumWorld.y>=-.2&&bounds.maximumWorld.y<=control.height+.2,`bridge-control: ${mesh.name} y`);
  }
  world.scene.dispose();
 }finally{engine.dispose();}
});
test('Darken power plants keep the electro-chemical card silhouette inside the collision box',async()=>{
 const {Scene}=await import('@babylonjs/core/scene.js');
 const {MISSION_1_5}=await import('../content/missions/mission-1-5.ts');
 const {MISSION_2_6}=await import('../content/missions/mission-2-6.ts');
 const {makeBase}=await import('./base.ts');
 const {DARKEN_POWER_ASPECT}=await import('./darken-facilities.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 const lip=(mesh:import('@babylonjs/core/Meshes/mesh.js').Mesh)=>{
  const pos=mesh.getVerticesData('position')!,front=Math.max(...Array.from({length:pos.length/3},(_,i)=>pos[i*3]!));
  const samples=new Map<number,number>();
  for(let i=0;i<pos.length;i+=3)if(pos[i]!>=front-.2){const z=Math.round(pos[i+2]!*20)/20;samples.set(z,Math.max(samples.get(z)??0,pos[i+1]!));}
  return {front,samples};
 };
 const normalAt=(mesh:import('@babylonjs/core/Meshes/mesh.js').Mesh,pick:(y:number,x:number)=>boolean)=>{
  const pos=mesh.getVerticesData('position')!,index=mesh.getIndices()!;
  let best=0,score=-Infinity,normal=new Vector3();
  for(let i=0;i<index.length;i+=3){
   const a=index[i]!*3,b=index[i+1]!*3,c=index[i+2]!*3;
   const ab=new Vector3(pos[b]!-pos[a]!,pos[b+1]!-pos[a+1]!,pos[b+2]!-pos[a+2]!),ac=new Vector3(pos[c]!-pos[a]!,pos[c+1]!-pos[a+1]!,pos[c+2]!-pos[a+2]!);
   const n=Vector3.Cross(ab,ac),y=(pos[a+1]!+pos[b+1]!+pos[c+1]!)/3,x=(pos[a]!+pos[b]!+pos[c]!)/3;
   if(!pick(y,x)||n.lengthSquared()<1e-6)continue;
   const rank=pick(y,x)?y+x:0;if(rank>score){score=rank;best=i;normal=n.normalize();}
  }
  assert.ok(best>=0);return normal;
 };
 try{
  const scene=new Scene(engine);
  makeBase(scene,MISSION_1_5);
  const b=MISSION_1_5.base!.buildings.find(item=>item.id==='darken-power')!;
  const root=scene.getTransformNodeByName('facility-darken-power')!,body=root.getChildMeshes().find(mesh=>mesh.name==='power-plant')!,glow=root.getChildMeshes().find(mesh=>mesh.name==='darken-power-glow')!;
  assert.equal(root.metadata.facilityId,'darken-power');
  assert.equal(body.metadata.facility,'power-plant');
  assert.equal(body.metadata.facilityId,'darken-power');
  assert.ok(body.getVerticesData('color')!.length===body.getTotalVertices()*4);
  const glowPaint=glow.material as StandardMaterial;
  assert.ok(glowPaint.emissiveColor.r>glowPaint.emissiveColor.b&&glowPaint.diffuseColor.g>glowPaint.diffuseColor.b);
  assert.ok(scene.getMeshByName('shield-generator'));
  assert.equal(scene.getMeshByName('scorp-power-raised-pipe'),null);
  const {front,samples}=lip(body);
  const zs=[...samples.keys()].sort((p,q)=>p-q),z0=zs[0]!,z1=zs.at(-1)!,yMax=Math.max(...samples.values());
  assert.ok(Math.abs((z1-z0)/yMax-DARKEN_POWER_ASPECT)<.02,`aspect ${(z1-z0)/yMax}`);
  const xs=body.getVerticesData('position')!;let minX=Infinity;for(let i=0;i<xs.length;i+=3)minX=Math.min(minX,xs[i]!);
  assert.ok(front-minX<(z1-z0)*.3,`relief depth ${front-minX}`);
  const heightAt=(u:number)=>{const z=z0+u*(z1-z0);let best=Infinity,y=0;for(const [sample,height] of samples)if(Math.abs(sample-z)<best){best=Math.abs(sample-z);y=height;}return y/yMax;};
  for(const [u,expected] of [[0,0.03],[0.26,0.51],[0.33,0.17],[0.62,1],[0.74,0.20],[0.89,0.20],[1,0.05]] as const)assert.ok(Math.abs(heightAt(u)-expected)<.04,`${u}: ${heightAt(u)}`);
  assert.ok(heightAt(.27)>heightAt(.89));
  let peakU=0,peakY=0;for(const [z,y] of samples)if(y>peakY){peakY=y;peakU=(z-z0)/(z1-z0);}assert.ok(peakU>.58&&peakU<.66);
  assert.ok(normalAt(body,(_y,x)=>x>front-.3).x>.5);
  const pos=body.getVerticesData('position')!,index=body.getIndices()!;
  let roofY=-Infinity,roof=new Vector3();
  for(let i=0;i<index.length;i+=3){
   const a=index[i]!*3,b=index[i+1]!*3,c=index[i+2]!*3,xs=[pos[a]!,pos[b]!,pos[c]!];
   if(Math.max(...xs)-Math.min(...xs)<.2)continue;
   const ab=new Vector3(pos[b]!-pos[a]!,pos[b+1]!-pos[a+1]!,pos[b+2]!-pos[a+2]!),ac=new Vector3(pos[c]!-pos[a]!,pos[c+1]!-pos[a+1]!,pos[c+2]!-pos[a+2]!);
   const y=(pos[a+1]!+pos[b+1]!+pos[c+1]!)/3,n=Vector3.Cross(ab,ac);
   if(y>roofY&&n.lengthSquared()>1e-6){roofY=y;roof=n.normalize();}
  }
  assert.ok(roof.y>.3,`roof normal ${roof.toString()}`);
  let floor=new Vector3(),floorFound=false;
  for(let i=0;i<index.length;i+=3){
   const a=index[i]!*3,b=index[i+1]!*3,c=index[i+2]!*3,ys=[pos[a+1]!,pos[b+1]!,pos[c+1]!],xs=[pos[a]!,pos[b]!,pos[c]!];
   if(Math.max(...ys)>.05||Math.max(...xs)-Math.min(...xs)<.2)continue;
   const ab=new Vector3(pos[b]!-pos[a]!,pos[b+1]!-pos[a+1]!,pos[b+2]!-pos[a+2]!),ac=new Vector3(pos[c]!-pos[a]!,pos[c+1]!-pos[a+1]!,pos[c+2]!-pos[a+2]!);
   const n=Vector3.Cross(ab,ac);if(n.lengthSquared()<1e-6)continue;floor=n.normalize();floorFound=true;assert.ok(floor.y<-.3,`floor normal ${floor.toString()}`);
  }
  assert.ok(floorFound);
  for(const mesh of root.getChildMeshes()){
   mesh.computeWorldMatrix(true);const box=mesh.getBoundingInfo().boundingBox;
   assert.ok(box.minimumWorld.x>=b.x-b.width/2-.05&&box.maximumWorld.x<=b.x+b.width/2+.05,mesh.name);
   assert.ok(box.minimumWorld.z>=b.z-b.depth/2-.05&&box.maximumWorld.z<=b.z+b.depth/2+.05,mesh.name);
   assert.ok(box.minimumWorld.y>=-.05&&box.maximumWorld.y<=b.height+.05,mesh.name);
  }
  scene.dispose();
  const merc=new Scene(engine);makeBase(merc,MISSION_2_6);
  assert.equal(merc.getMeshByName('darken-power-glow'),null);
  assert.ok(merc.getMeshByName('power-plant'));
  merc.dispose();
 }finally{engine.dispose();}
});
test('3-3 Scorp command and mine control use faction silhouettes and remain inside their collision footprints',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_3_3),engine);
  const expected=[
   ['ul-urit-command',['scorp-hq-pyramid-roof','scorp-hq-left-wing','scorp-hq-right-block']],
   ['ul-urit-mine-control',['scorp-mine-window','scorp-mine-fin','scorp-mine-checker']],
  ] as const;
  for(const [id,parts] of expected){
   const b=MISSION_3_3.base!.buildings.find(item=>item.id===id)!,root=world.scene.getTransformNodeByName(`facility-${id}`)!;
   assert.equal(root.metadata.facilityId,id);
   const meshes=root.getChildMeshes();
   for(const part of parts)assert.ok(meshes.some(mesh=>mesh.name===part),`${id}: ${part}`);
   for(const mesh of meshes){
    mesh.computeWorldMatrix(true);
    const bounds=mesh.getBoundingInfo().boundingBox;
    assert.ok(bounds.minimumWorld.x>=b.x-b.width/2-.2&&bounds.maximumWorld.x<=b.x+b.width/2+.2,`${id}: ${mesh.name} x`);
    assert.ok(bounds.minimumWorld.z>=b.z-b.depth/2-.2&&bounds.maximumWorld.z<=b.z+b.depth/2+.2,`${id}: ${mesh.name} z`);
   }
  }
  assert.equal(world.scene.getMeshByName('command-center-roof-turret'),null);
  assert.equal(world.scene.getMeshByName('minefield-control-roof-equipment'),null);
  world.scene.dispose();
 }finally{engine.dispose();}
});
test('3-5 Sheridan leaves an empty HAWK after his retreat radio',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation('Easy',MISSION_3_5),world=new World({} as HTMLCanvasElement,sim,engine);
  assert.ok(world.rigs.has('sheridan-sentry'));
  sim.mounted!.x=MAP_3_5_POINTS.waypoint1.x;sim.mounted!.z=MAP_3_5_POINTS.waypoint1.z;
  sim.tick(.05,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});
  for(const event of sim.events)world.event(event);
  world.update(.05);
  const sheridan=sim.units.find(unit=>unit.id==='sheridan-sentry')!;
  assert.equal(sheridan.pilot,false);
  assert.equal(world.rigs.has('sheridan-sentry'),true);
  assert.equal(world.rigs.get('sheridan-sentry')!.root.isEnabled(),true);
  world.scene.dispose();
 }finally{engine.dispose();}
});
test('3-5 Sheridan on foot disappears without removing his HAWK',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation('Easy',MISSION_3_5),world=new World({} as HTMLCanvasElement,sim,engine),hawk=sim.units.find(unit=>unit.id==='sheridan-sentry')!;
  const soldier=sim.forceEject(hawk,'boarding')!;world.update(0);assert.ok(world.soldierRigs.has(soldier.id));
  sim.mounted!.x=MAP_3_5_POINTS.waypoint1.x;sim.mounted!.z=MAP_3_5_POINTS.waypoint1.z;sim.tick(.05,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false});
  world.update(.05);
  assert.equal(world.soldierRigs.has(soldier.id),false);
  assert.equal(world.rigs.has(hawk.id),true);assert.equal(hawk.pilot,false);
  world.scene.dispose();
 }finally{engine.dispose();}
});
test('ion lock draws a red column on the marked vehicle for one second',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation('Easy',MISSION_3_5),world=new World({} as HTMLCanvasElement,sim,engine),target=sim.mounted!;
  world.event({type:'ion-lock',unit:target,position:{x:target.x,y:0,z:target.z}});
  const column=world.scene.getMeshByName('ion-lock-column')!;
  assert.ok(column);assert.equal(column.material?.name,'ion-lock-red');
  target.x+=12;world.update(.25);assert.equal(column.position.x,target.x);
  world.update(.76);assert.equal(column.isDisposed(),true);
  world.scene.dispose();
 }finally{engine.dispose();}
});
test('3-2 ground shield display shares its collision footprint and disappears with the power plant',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation('Easy',MISSION_3_2),world=new World({} as HTMLCanvasElement,sim,engine),shield=MISSION_3_2.groundShields![0]!;
  const mesh=world.scene.getMeshByName(`ground-shield-${shield.id}`)!;
  assert.ok(mesh);
  assert.deepEqual([mesh.position.x,mesh.position.z],[shield.x,shield.z]);
  const bounds=mesh.getBoundingInfo().boundingBox;
  assert.ok(Math.abs(bounds.maximum.x-bounds.minimum.x-shield.width)<.01);
  assert.ok(Math.abs(bounds.maximum.z-bounds.minimum.z-shield.depth)<.01);
  assert.ok(bounds.maximum.y<2.5,'the visible shield stays close to the ground');
  assert.equal((mesh.material as StandardMaterial).diffuseColor.toHexString(),'#FFAE1C');
  const flame=world.scene.getMeshByName(`ground-shield-flame-${shield.id}-1`)!;
  assert.ok(flame.isEnabled());
  const before=flame.getVerticesData('position')!;
  world.update(.1);
  assert.notDeepEqual(flame.getVerticesData('position'),before,'the flames keep rising and changing shape');
  assert.equal(world.scene.meshes.filter(item=>item.name==='red-minefield'||item.name==='minefield-red-mark'||item.name==='minefield-border'||item.name==='minefield-warning-post'||item.name==='detected-mine').length,0);
  assert.equal(world.scene.transformNodes.filter(node=>node.name.startsWith('minefield-')).length,0);
  const plant=sim.facilities.find(f=>f.id===shield.powerPlantId)!;
  sim.damageFacility(plant,plant.health,{x:plant.x,y:1,z:plant.z});world.update(0);
  assert.equal(mesh.isEnabled(),false);
  assert.equal(flame.isEnabled(),false);
 }finally{engine.dispose();}
});
test('switching from a minefield mission to 3-2 removes the previous red area',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_3_3),engine);
  assert.ok(world.scene.getMeshByName('red-minefield'));
  world.reset(new Simulation('Easy',MISSION_3_2));world.update(0);
  assert.equal(world.sim.mines.length,0);
  assert.equal(world.scene.getMeshByName('red-minefield'),null);
  assert.equal(world.scene.transformNodes.filter(node=>node.name.startsWith('minefield-')).length,0);
  world.reset(new Simulation('Easy',MISSION_3_4));world.update(0);
  assert.ok(world.scene.getMeshByName('red-minefield'));
  assert.equal(world.scene.getMeshByName('minefield-red-mark'),null);
  world.reset(new Simulation('Easy',MISSION_3_2));world.update(0);
  assert.equal(world.scene.getMeshByName('red-minefield'),null);
  assert.equal(world.scene.getMeshByName('minefield-red-mark'),null);
  assert.equal(world.scene.transformNodes.filter(node=>node.name.startsWith('minefield-')).length,0);
 }finally{engine.dispose();}
});
test('3-4 elevator appears and mine control destruction hides the minefield and emits smoke',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation('Easy',MISSION_3_4),world=new World({} as HTMLCanvasElement,sim,engine);
  const elevator=world.scene.getTransformNodeByName('facility-ur-alr-elevator');
  const minefield=world.scene.getTransformNodeByName('minefield-ur-alr-approach');
  assert.ok(elevator?.getChildMeshes().some(mesh=>mesh.name==='vehicle-elevator-deck'));
  assert.equal(elevator?.isEnabled(),true);
  const pad=sim.facilities.find(facility=>facility.id==='ur-alr-elevator')!;
  sim.damageFacility(pad,pad.health,{x:pad.x,y:3,z:pad.z});
  world.update(.3);
  assert.equal(elevator?.isEnabled(),false);
  assert.equal(world.scene.getTransformNodeByName(`facility-${pad.id}-ruin`)?.isEnabled(),true);
  assert.equal(minefield?.isEnabled(),true);
  assert.ok(minefield?.getChildMeshes().some(mesh=>mesh.name==='red-minefield'));
  assert.equal(minefield?.getChildMeshes().filter(mesh=>mesh.name==='minefield-red-mark').length,0);
  const control=sim.facilities.find(f=>f.id==='ur-alr-mine-control')!;
  sim.damageFacility(control,control.health,{x:control.x,y:3,z:control.z});
  world.update(.3);
  assert.equal(minefield?.isEnabled(),false);
  assert.ok(world.scene.getMeshByName('mine-control-smoke'));
  const mines=sim.mission.minefields!.flatMap(field=>field.controlFacilityId===control.id?field.mines:[]);
  const site=world.scene.meshes.filter(mesh=>mesh.name==='mine-site-smoke');
  assert.equal(site.length,mines.length);
  assert.ok(site.every(mesh=>mines.some(mine=>Math.hypot(mesh.position.x-mine.x,mesh.position.z-mine.z)<2)&&mesh.position.y>3));
  const tongues=world.scene.meshes.filter(mesh=>mesh.name==='mine-site-flame');
  assert.equal(tongues.length,mines.length*MINEFIELD_BURN.flameCount);
  assert.ok(Math.max(...tongues.map(mesh=>mesh.scaling.y))>MINEFIELD_BURN.flameHeight);
  const low=Math.min(...site.map(mesh=>mesh.position.y));
  world.update(.5);
  assert.ok(Math.min(...site.map(mesh=>mesh.position.y))>low+3);
  const fire=world.scene.getTransformNodeByName(`mine-control-fire-${control.id}`);
  assert.equal(fire?.getChildMeshes().filter(mesh=>mesh.name==='mine-control-flame').length,8);
  world.update(1/60);assert.notEqual(fire?.getChildMeshes()[0]?.scaling.y,1);
  assert.equal(world.rigs.has('kylie-td'),false);
  const waypoint=MISSION_3_4.waypoints.find(w=>w.id===2)!;
  sim.mounted!.x=waypoint.x;sim.mounted!.z=waypoint.z;
  sim.tick(1/60,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});
  world.update(1/60);
  assert.ok(world.rigs.has('kylie-td'));
  assert.ok(world.rigs.has('sheridan-asv'));
  world.reset(new Simulation('Easy',MISSION_3_4));
  assert.equal(world.scene.getTransformNodeByName(`mine-control-fire-${control.id}`),null);
  world.scene.dispose();
 }finally{engine.dispose();}
});
test('Darken Sentry has a gold body, blue face, separate green pods and narrow legs',async()=>{
 const {VEHICLE_SHAPES}=await import('../content/vehicles.ts');
 const {hologramSvg}=await import('./hologram.ts');
 const {intersectParts}=await import('../simulation/parts.ts');
 const {darkenSentryCockpitShellSvg}=await import('./darken-sentry-cockpit.ts');
 const cockpitShell=darkenSentryCockpitShellSvg();assert.ok(cockpitShell.includes('assets/cockpits/darken-sentry-hawk.png'));assert.ok(cockpitShell.includes('darken-sentry-metal-mask'));
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation(),unit=makeUnit('darken-reference','darken-sentry',0,40,true);sim.units=[unit];
  const world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get(unit.id)!;
  const pods=rig.root.getChildMeshes().filter(mesh=>mesh.name==='weapon pod');
  const head=rig.root.getChildMeshes().find(mesh=>mesh.name==='cockpit')!;
  const visor=rig.root.getChildMeshes().find(mesh=>mesh.name==='visor')!;
  const hull=rig.root.getChildMeshes().find(mesh=>mesh.name==='hull')!;
  const shape=VEHICLE_SHAPES['darken-sentry'];
  const paint=(mesh:typeof visor)=>(mesh.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor;
  assert.equal(pods.length,2);assert.ok(pods[0].position.x*pods[1].position.x<0);
  assert.ok(pods.every(mesh=>paint(mesh).g>paint(mesh).r&&paint(mesh).g>paint(mesh).b));
  assert.ok(pods.every(mesh=>mesh.getBoundingInfo().boundingBox.extendSize.y>mesh.getBoundingInfo().boundingBox.extendSize.x));
  const midY=(mesh:typeof visor)=>{mesh.computeWorldMatrix(true);const box=mesh.getBoundingInfo().boundingBox;return (box.minimumWorld.y+box.maximumWorld.y)/2;};
  assert.ok(pods.every(mesh=>Math.abs(midY(mesh)-midY(visor))<.7));
  const headHalf=head.getBoundingInfo().boundingBox.extendSize.x;
  assert.ok(pods.every(mesh=>Math.abs(mesh.position.x)-mesh.getBoundingInfo().boundingBox.extendSize.x>headHalf+.15));
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken blue dorsal fin').length,0);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken head spike').length,2);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken hip red').length,2);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken rear plate').length,1);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken rear mark').length,2);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken hip rib').length,4);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken pod port').length,16);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken knee armor').length,2);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='darken foot claw').length,6);
  assert.ok(paint(visor).b>paint(visor).r&&paint(visor).b>paint(visor).g);
  assert.ok(paint(hull).r>paint(hull).b&&paint(hull).g>paint(hull).b);
  const thigh=rig.root.getChildMeshes().find(mesh=>mesh.name==='thigh')!;
  assert.ok(thigh.getBoundingInfo().boundingBox.extendSize.x>.3);
  assert.ok(shape.weapon.h>shape.weapon.w);assert.ok(shape.legX>1);assert.ok(shape.leg&&shape.leg.w>.8);
  const through=(x:number,y:number)=>intersectParts(unit,{x,y,z:unit.z+8},{x,y,z:unit.z-8})?.part;
  assert.equal(through(shape.legX,1.2),'rightLeg');
  assert.equal(through(shape.legX+shape.leg.w/2-.08,1.2),'rightLeg');
  assert.equal(through(shape.legX+shape.leg.w/2+.45,1.2),undefined);
  assert.equal(through(shape.weapon.x,unit.spec.height*.6+shape.weapon.y),'rightWeapon');
  const gap=(shape.weapon.x-shape.weapon.w/2+shape.cockpit.w/2)/2;
  assert.equal(through(gap,unit.spec.height*.6+shape.weapon.y),undefined);
  const hologram=hologramSvg('darken-sentry');
  assert.equal(hologram.includes('M77 9h6v17'),false);
  assert.notEqual(hologram,hologramSvg('merc-sentry'));
  world.update(.016);assert.equal(world.renderError,null);
 }finally{engine.dispose();}
});
test('Scorp Sentry has a blue canopy, hanging arms and white outward feet',async()=>{
 const {scorpSentryCockpitShellSvg}=await import('./scorp-sentry-cockpit.ts');
 const cockpitShell=scorpSentryCockpitShellSvg();assert.ok(cockpitShell.includes('assets/cockpits/scope-sentry-hawk.png'));assert.ok(cockpitShell.includes('scorp-sentry-metal-mask'));assert.equal(cockpitShell.includes('5562'),false);
 const {VEHICLE_SHAPES}=await import('../content/vehicles.ts');
 const {intersectParts}=await import('../simulation/parts.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation(),unit=makeUnit('scorp-reference','scorp-sentry',0,40,true);sim.units=[unit];
  const world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get(unit.id)!,shape=VEHICLE_SHAPES['scorp-sentry'];
  const canopy=rig.root.getChildMeshes().find(mesh=>mesh.name==='cockpit')!;
  const paint=(canopy.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor;
  assert.ok(paint.b>paint.r&&paint.b>paint.g);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='scorp forearm').length,2);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='scorp upper arm').length,2);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='scorp shoulder bridge').length,2);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='pod rim'||mesh.name==='barrel'||mesh.name==='visor'||mesh.name==='hip armor').length,0);
  assert.equal(shape.weapon.x,2);assert.ok(shape.leg&&shape.leg.w<.85);
  canopy.computeWorldMatrix(true);const canopyBox=canopy.getBoundingInfo().boundingBox.extendSize;assert.ok(canopyBox.x>canopyBox.z*2);
  const foot=rig.root.getChildMeshes().find(mesh=>mesh.name==='foot')!;
  const toe=(foot.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor;
  assert.ok(toe.r>.8&&toe.g>.8&&toe.b>.8);
  const through=(x:number,y:number)=>intersectParts(unit,{x,y,z:unit.z+8},{x,y,z:unit.z-8})?.part;
  assert.equal(through(shape.weapon.x,unit.spec.height*.6+shape.weapon.y),'rightWeapon');
  const {SCORP_SENTRY_SPLAY}=await import('../content/vehicles.ts');
  const open=(shape.legHip!- .225)*Math.tan(SCORP_SENTRY_SPLAY),shinX=shape.legX+open*.55,shinY=shape.legHip!-(shape.legHip!-.225)*.55;
  assert.equal(through(shinX,shinY),'rightLeg');assert.equal(through(.2,1.2),undefined);
  world.update(.016);assert.equal(world.renderError,null);
  const bounds=(name:string)=>rig.root.getChildMeshes().filter(mesh=>mesh.name===name).map(mesh=>{mesh.computeWorldMatrix(true);const box=mesh.getBoundingInfo().boundingBox;return {min:box.minimumWorld,max:box.maximumWorld};});
  const overlaps=(a:{min:{x:number;y:number};max:{x:number;y:number}},b:{min:{x:number;y:number};max:{x:number;y:number}})=>a.max.y>=b.min.y-.02&&a.min.y<=b.max.y&&a.max.x>=b.min.x-.02&&a.min.x<=b.max.x;
  const thighs=bounds('thigh'),shins=bounds('shin'),feet=bounds('foot');
  assert.equal(thighs.length,2);assert.equal(shins.length,2);assert.ok(feet.length>=2);
  for(const shin of shins)assert.ok(thighs.some(thigh=>overlaps(shin,thigh)));
  for(const toeBox of feet)assert.ok(shins.some(shin=>overlaps(toeBox,shin))&&toeBox.min.y<.35);
 }finally{engine.dispose();}
});
test('Scorp Assault cockpit uses its reference frame without fixed IFF',async()=>{
 const {scorpAssaultCockpitShellSvg}=await import('./scorp-assault-cockpit.ts');
 const shell=scorpAssaultCockpitShellSvg();
 assert.ok(shell.includes('assets/cockpits/scope-assault-hawk.png'));
 assert.ok(shell.includes('scorp-assault-metal-mask'));
 assert.equal(shell.includes('1574'),false);
});
test('Scorp Assault has six grounded legs and an ejection seat',async()=>{
 const {intersectParts}=await import('../simulation/parts.ts');
 const engine=new NullEngine({renderWidth:960,renderHeight:720,textureSize:512});
 try{
  const sim=new Simulation(),unit=makeUnit('scorp-spider','scorp-assault',0,0,false);sim.units=[unit];sim.human={x:0,z:0};assert.ok(sim.board());
  const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);
  const rig=world.rigs.get(unit.id)!;assert.equal(rig.spiderLegs!.length,6);
  assert.equal(new Set(rig.spiderLegs!.map(leg=>`${leg.side}/${leg.front}`)).size,6);
  assert.ok(rig.spiderLegs!.every(leg=>Math.abs(leg.foot.position.y-.1)<1e-8));
  const middle=intersectParts(unit,{x:-6,y:3,z:0},{x:-2,y:3,z:0});assert.equal(middle?.part,'leftLeg');
  sim.eject('launch');assert.equal(sim.mounted,null);assert.ok(sim.flight);
  assert.equal(world.renderError,null);
 }finally{engine.dispose();}
});
test('Darken Tactical Defense has gold legs, silver shoulder pods and its own hologram',async()=>{
 const {hologramSvg}=await import('./hologram.ts');
 const {DARKEN_TACTICAL_HIP_Z,DARKEN_TACTICAL_HUNCH,pitchDarkenTactical,VEHICLE_SHAPES}=await import('../content/vehicles.ts');
 const {intersectParts}=await import('../simulation/parts.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{const sim=new Simulation(),unit=makeUnit('stalker','darken-tactical',0,40,false);sim.units=[unit];sim.human={x:0,z:40};assert.ok(sim.board());const world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get(unit.id)!;
  const pods=rig.root.getChildMeshes().filter(mesh=>mesh.name==='weapon pod');assert.equal(pods.length,2);assert.ok(pods[0].position.x*pods[1].position.x<0);
  assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='stalker pod red grille').length,6);assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='stalker broad gold foot').length,2);assert.equal(rig.root.getChildMeshes().filter(mesh=>mesh.name==='stalker dark sole').length,2);
  assert.equal(unit.spec.speed,67.5);assert.equal(unit.spec.shield,50);assert.equal(unit.spec.energy,1500);assert.equal(unit.spec.height,7.9);
  assert.notEqual(hologramSvg('darken-tactical'),hologramSvg('merc-tactical'));assert.ok(hologramSvg('darken-tactical').includes('M14 18h36v46H14z'));
  const shape=VEHICLE_SHAPES['darken-tactical'],yokes=rig.root.getChildMeshes().filter(mesh=>mesh.name==='stalker shoulder yoke');
  assert.equal(yokes.length,2);
  for(const yoke of yokes){const extent=yoke.getBoundingInfo().boundingBox.extendSize.x,center=Math.abs(yoke.position.x);assert.ok(center-extent<shape.hull.w/2&&center+extent>shape.weapon.x-shape.weapon.w/2);}
  const pelvis=rig.root.getChildMeshes().find(mesh=>mesh.name==='stalker pelvis bridge')!;assert.ok(pelvis.getBoundingInfo().boundingBox.extendSize.x>shape.legX);
  assert.ok(shape.weapon.x<1.6);assert.equal(shape.weapon.x,shape.legX);
  world.update(.016);assert.ok(Math.abs(rig.torso.rotation.x-DARKEN_TACTICAL_HUNCH)<1e-8);assert.equal(rig.root.rotation.x,0);assert.ok(rig.knees.every(knee=>knee.rotation.x< -1.5));assert.ok(Math.abs(rig.knees[0].rotation.x-rig.knees[1].rotation.x)<1e-6);assert.ok(rig.legs[0].rotation.x>.5);assert.ok(Math.abs(rig.legs[0].rotation.x+rig.knees[0].rotation.x+rig.feet[0].rotation.x)<1e-8);
  for(const foot of rig.feet){foot.computeWorldMatrix(true);const at=foot.getAbsolutePosition();assert.ok(at.z>unit.z+DARKEN_TACTICAL_HIP_Z+.5);assert.ok(Math.abs(at.y-.225)<.05);assert.ok(Math.abs(at.z-rig.feet[0].getAbsolutePosition().z)<1e-4);}
  assert.equal(intersectParts(unit,{x:shape.legX,y:.4,z:unit.z+2.2},{x:shape.legX,y:.4,z:unit.z-.8})?.part,'rightLeg');
  const cockpit=VEHICLE_SHAPES['darken-tactical'].cockpit,head=pitchDarkenTactical(cockpit.y,cockpit.z);assert.equal(intersectParts(unit,{x:0,y:head.y,z:unit.z+head.z+6},{x:0,y:head.y,z:unit.z+head.z-2})?.part,'cockpit');
  world.mode=2;sim.fire(1);for(const event of sim.events)world.event(event);world.update(.016);
  const bolt=world.scene.meshes.find(mesh=>mesh.metadata?.weapon==='HOMP11'&&mesh.metadata.visual==='yellow-laser')!;assert.ok(bolt);
  const paint=bolt.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paint.emissiveColor.r>.9&&paint.emissiveColor.g>.7&&paint.emissiveColor.b<.25);
  const flash=world.scene.getMeshByName('muzzle-flash')!;const muzzle=flash.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(muzzle.emissiveColor.r>.9&&muzzle.emissiveColor.g>.7);
  world.event({type:'impact',weapon:'HOMP11',position:{x:0,y:3,z:20}});assert.ok(world.scene.getMeshByName('homp11-yellow-flash'));
  assert.equal(world.renderError,null);
 }finally{engine.dispose();}
});
test('Merc Assault has four raised spider legs, grounded alternating feet, shared leg hit zones and yellow RUPP beams',async()=>{
 const {intersectParts,buildingClearance}=await import('../simulation/parts.ts');
 const engine=new NullEngine({renderWidth:1000,renderHeight:800,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation(),unit=makeUnit('spider','merc-assault',0,0,false);sim.units=[unit];sim.human={x:0,z:0};assert.ok(sim.board());
  const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);const rig=world.rigs.get(unit.id)!;
  assert.equal(rig.legs.length,0);assert.equal(rig.spiderLegs!.length,4);assert.equal(new Set(rig.spiderLegs!.map(l=>`${l.side}/${l.front}`)).size,4);
  for(const leg of rig.spiderLegs!){assert.ok(leg.upper.position.y>unit.spec.height*.5);assert.ok(Math.abs(leg.foot.position.y-.1)<1e-8);assert.ok(Math.abs(leg.foot.position.x)>4);}
  assert.ok(buildingClearance(unit)>6);
  for(const side of [-1,1])for(const front of [-1,1]){const hit=intersectParts(unit,{x:side*10,y:3,z:front*3.5},{x:side*4.2,y:3,z:front*3.5});assert.equal(hit?.part,side<0?'leftLeg':'rightLeg');}
  unit.z+=.6;world.update(.1);assert.ok(rig.spiderLegs!.some(l=>l.foot.position.y>.1));assert.ok(rig.spiderLegs!.every(l=>l.foot.position.y>=.1));
  world.mode=0;sim.fire(1);for(const event of sim.events)world.event(event);world.update(.01);
  const bolt=world.scene.meshes.find(m=>m.metadata?.weapon==='RUPP'&&m.metadata?.visual==='yellow-laser')!;assert.ok(bolt);
  const paint=bolt.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paint.emissiveColor.r>.9&&paint.emissiveColor.g>.7&&paint.emissiveColor.b<.25);
  world.event({type:'impact',weapon:'RUPP',position:{x:0,y:3,z:20}});assert.ok(world.scene.getMeshByName('rupp-yellow-flash'));
  assert.equal(world.renderError,null);
 }finally{engine.dispose();}
});
test('Union Assault is a quadruped with legs under the chest, guns below the face, and a cockpit shell without the photo instruments',async()=>{
 const {unionAssaultCockpitShellSvg}=await import('./union-assault-cockpit.ts');
 const {hologramSvg}=await import('./hologram.ts');
 const shell=unionAssaultCockpitShellSvg();
 assert.ok(shell.includes('union-assault-hawk.png'));
 assert.ok(shell.includes('maskUnits="userSpaceOnUse"'));
 assert.equal(shell.includes('4337'),false);
 assert.notEqual(hologramSvg('union-assault'),hologramSvg('merc-assault'));
 const engine=new NullEngine({renderWidth:1000,renderHeight:800,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation(),unit=makeUnit('lion','union-assault',0,0,false);sim.units=[unit];sim.human={x:0,z:0};assert.ok(sim.board());
  const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);const rig=world.rigs.get(unit.id)!;
  assert.equal(rig.legs.length,0);assert.equal(rig.spiderLegs!.length,4);
  assert.equal(rig.root.getChildMeshes().some(mesh=>mesh.name==='union-assault-hull'),true);
  assert.equal(rig.root.getChildMeshes().some(mesh=>mesh.name==='assault-low-hull'),false);
  const hips=rig.root.getChildMeshes().filter(mesh=>mesh.name==='union-assault-hip');
  const head=rig.root.getChildMeshes().find(mesh=>mesh.name==='union-assault-cockpit')!,guns=rig.root.getChildMeshes().filter(mesh=>mesh.name==='union-assault-weapon');
  head.computeWorldMatrix(true);const faceBottom=head.getBoundingInfo().boundingBox.minimumWorld.y;
  assert.equal(hips.length,4);assert.equal(guns.length,2);assert.ok(guns.every(gun=>{gun.computeWorldMatrix(true);return gun.getBoundingInfo().boundingBox.maximumWorld.y<faceBottom;}));
  assert.ok(hips.every(hip=>hip.position.y>8.5&&hip.position.y<10.5));
  for(const leg of rig.spiderLegs!){assert.ok(leg.upper.position.y>4&&leg.upper.position.y<8);assert.ok(Math.abs(leg.foot.position.y-.1)<1e-8);assert.ok(Math.abs(leg.foot.position.x)>2.8&&Math.abs(leg.foot.position.x)<5.4);}
  unit.z+=.6;world.update(.1);assert.ok(rig.spiderLegs!.some(leg=>leg.foot.position.y>.1));assert.ok(rig.torso.position.y>8);
  rig.phase=1.2;rig.run=1;world.update(0);
  for(const leg of rig.spiderLegs!)for(const mesh of [leg.upper,leg.lower,leg.foot]){mesh.computeWorldMatrix(true);const width=mesh.getDirection(new Vector3(1,0,0));assert.ok(Math.abs(width.x)>.85,`${mesh.name} rolled sideways`);}
  assert.equal(world.renderError,null);
 }finally{engine.dispose();}
});
test('Merc Assault supports boarding, all four weapon slots, camera changes and ejection',async()=>{
 const {mercAssaultCockpitShellSvg}=await import('./merc-assault-cockpit.ts');
 const {weaponMountCount}=await import('../content/weapons.ts');
 const {hologramSvg}=await import('./hologram.ts');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation(),unit=makeUnit('venom','merc-assault',0,18,false);sim.units=[unit];sim.human={x:0,z:18};
  assert.ok(sim.board());assert.equal(sim.mounted,unit);assert.deepEqual(unit.spec.weapons,['RUPP','zWASP','PUG','VISOM']);
  const world=new World({} as HTMLCanvasElement,sim,engine);world.update(.016);assert.equal(world.renderError,null);assert.equal(world.rigs.get(unit.id)!.root.isEnabled(),false);
  world.mode=1;world.update(.016);assert.ok(world.rigs.get(unit.id)!.root.isEnabled());
  world.mode=0;world.update(.016);assert.equal(world.rigs.get(unit.id)!.root.isEnabled(),false);
  assert.equal(weaponMountCount(unit.kind,'RUPP'),2);assert.notEqual(hologramSvg(unit.kind),hologramSvg('merc-sentry'));
  sim.fire(2);assert.equal(unit.slotAmmo[1],999);assert.equal(unit.slotAmmo[2],20);assert.equal(unit.slotAmmo[3],10);
  const shell=mercAssaultCockpitShellSvg();assert.ok(shell.includes('merc-assault.png'));assert.ok(shell.includes('maskUnits="userSpaceOnUse"'));
  sim.eject();assert.equal(sim.mounted,null);assert.ok(sim.flight);world.mode=2;world.update(.016);assert.equal(world.renderError,null);assert.equal(world.soldierRigs.get('player')!.root.position.y,sim.flight!.altitude);assert.ok(world.camera.position.y>sim.flight!.altitude);
 }finally{engine.dispose();}
});
test('Babylon scene creates real terrain and three rigs; camera switches and retry rebuilds',()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation();const world=new World({} as HTMLCanvasElement,sim,engine);
 assert.equal(world.rigs.size,3);assert.ok(world.scene.meshes.length>150);
 world.update(.016);assert.ok(Math.abs(world.camera.position.y-1.7)<.1);
 sim.human={...MISSION.vehicle};sim.board();world.update(.016);assert.equal(world.rigs.get('union')!.root.isEnabled(),false);
 world.mode=1;world.update(.016);assert.equal(world.rigs.get('union')!.root.isEnabled(),true);assert.equal(world.camera.position.y,10);
 world.mode=2;world.update(.016);assert.equal(world.camera.position.x,sim.player.x);
 world.event({type:'shot',from:sim.player,to:{x:0,z:100},weapon:'FIL-30'});assert.ok(world.effects.length>=2);world.update(.5);assert.equal(world.effects.length,0);
 const before=world.scene.meshes.length;world.reset(new Simulation());world.update(.016);assert.equal(world.scene.meshes.length,before);assert.equal(world.mode,0);
 engine.dispose();
});

test('rocket meshes move with simulation, effects freeze on pause and reset frees them',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine),baseline=world.scene.meshes.length;
 sim.human={...MISSION.vehicle};sim.board();const enemy=sim.units[1];enemy.x=0;enemy.z=130;enemy.cooldown=999;
 const missile=sim.fireMissile(enemy,'CHUM');world.event(sim.events.find(e=>e.projectileId===missile.id)!);world.update(.04);
 assert.equal(world.missileRigs.size,1);assert.ok(world.scene.getMeshByName('rocket-exhaust'));assert.ok(world.scene.getMeshByName('rocket-smoke'));assert.ok(world.rigs.get(enemy.id)!.recoil>0);
 const root=world.missileRigs.get(missile.id)!.root,z=root.position.z;
 sim.tick(.05,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});world.update(.05);assert.ok(root.position.z<z);
 const position=root.position.clone(),life=world.effects[0].life;world.update(0);assert.ok(root.position.equals(position));assert.equal(world.effects[0].life,life);
 world.reset(new Simulation());assert.equal(world.missileRigs.size,0);assert.equal(world.effects.length,0);assert.equal(world.scene.meshes.length,baseline);engine.dispose();
});

test('terrain reaches the draw stage and target projection follows all camera views',async()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);let draws=0;
 world.scene.getMeshByName('valley')!.onBeforeDrawObservable.add(()=>draws++);
 world.update(.016);await world.scene.whenReadyAsync();world.update(.016);
 assert.ok(world.scene.getActiveMeshes().length>20);assert.ok(draws>0);assert.equal(world.renderError,null);
 sim.human={...MISSION.vehicle};sim.board();const target=sim.units[1];target.x=0;target.z=100;
 for(const mode of [0,1,2]){world.mode=mode;world.update(.016);const p=world.projectTarget(target);assert.ok(p.visible);assert.ok(p.x>0&&p.x<1&&p.y>0&&p.y<1);}
 world.mode=0;sim.mounted!.aim=Math.PI;world.update(.016);assert.equal(world.projectTarget(target).visible,false);
 sim.mounted!.aim=0;sim.pitch=.3;world.update(.016);assert.ok(world.camera.rotation.x<0);engine.dispose();
});

test('waypoint one projects toward the destination and follows camera pitch',()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);world.update(.016);const p=world.projectWaypoint();assert.ok(p.visible);assert.ok(Math.abs(p.x-.5)<.01);
 sim.pitch=.2;world.update(.016);assert.ok(world.projectWaypoint().y>p.y);sim.humanYaw=Math.PI;world.update(.016);assert.equal(world.projectWaypoint().visible,false);engine.dispose();
});

test('infantry has rear and diagonal views, a visible avatar and a camera that follows ejection',()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);world.update(.016);assert.equal(world.soldierRigs.get('player')!.root.isEnabled(),false);
 world.mode=2;world.update(.016);assert.equal(world.soldierRigs.get('player')!.root.isEnabled(),true);assert.equal(world.camera.position.x,sim.human.x);assert.ok(world.camera.position.z<sim.human.z);
 world.mode=1;world.update(.016);assert.ok(world.camera.position.x>sim.human.x);
 sim.human={...MISSION.vehicle};sim.board();sim.eject();world.mode=0;world.update(.016);assert.ok(world.camera.position.y>6);
 const soldier=sim.forceEject(sim.units[1])!;world.update(.016);assert.ok(world.soldierRigs.has(soldier.id));assert.equal(world.soldierRigs.get(soldier.id)!.root.position.y,soldier.flight?.altitude??0);
 assert.equal(world.waypoint.visibility,0);sim.cycleWaypoint();world.update(.016);assert.ok(world.waypoint.visibility>0);sim.cycleWaypoint();world.update(.016);assert.equal(world.waypoint.visibility,0);
 engine.dispose();
});


test('3D damage is local, persists after hit flash, emits smoke only from damaged parts and resets cleanly',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);sim.human={...MISSION.vehicle};sim.board();world.mode=1;world.update(.016);
 for(const unit of [sim.mounted!,sim.units[1]]){
  const rig=world.rigs.get(unit.id)!,left=rig.parts.leftLeg.paint[0],right=rig.parts.rightLeg.paint[0];
  const leftColor=left.material.diffuseColor.clone(),rightColor=right.material.diffuseColor.clone();assert.notEqual(left.material,right.material);
  unit.shield=0;sim.damage(unit,unit.kind==='union-sentry'?30:20,'leftLeg');world.event(sim.events.at(-1)!);world.update(.016);
  assert.ok(!left.material.diffuseColor.equals(leftColor));assert.ok(right.material.diffuseColor.equals(rightColor));assert.ok(left.material.emissiveColor.r>0);assert.equal(right.material.emissiveColor.r,0);
  world.update(.3);assert.equal(rig.parts.leftLeg.flash,0);assert.ok(!left.material.diffuseColor.equals(leftColor));assert.ok(world.effects.some(e=>e.mesh.name==='damage-smoke'));
  const count=world.effects.length;world.update(0);assert.equal(world.effects.length,count);
  unit.parts.leftLeg=.4;world.update(0);const scorched=left.material.diffuseColor.clone();assert.ok(scorched.r<leftColor.r&&scorched.g<leftColor.g&&scorched.b<leftColor.b);assert.equal(left.material.emissiveColor.r,0);
  unit.parts.leftLeg=.15;world.update(0);assert.ok(left.material.diffuseColor.r<scorched.r&&left.material.diffuseColor.g<scorched.g&&left.material.diffuseColor.b<scorched.b);assert.equal(left.material.emissiveColor.r,0);assert.equal(left.material.emissiveColor.g,0);assert.ok(right.material.diffuseColor.equals(rightColor));
 }
 const materialCount=world.scene.materials.length;world.reset(new Simulation());world.update(.016);assert.equal(world.scene.materials.length,materialCount);world.reset(new Simulation());world.update(.016);assert.equal(world.scene.materials.length,materialCount);
 const fresh=world.rigs.get('union')!.parts.leftLeg.paint[0];assert.ok(fresh.material.diffuseColor.equals(fresh.base));assert.equal(world.effects.length,0);engine.dispose();
});

test('damage smoke from a meshless part anchors to the hull',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation(),popup=makeUnit('popup','scorp-popup-turret',0,20,false),aip=makeUnit('aip','union-aip',30,20,false);
  sim.units=[popup,aip];const world=new World({} as HTMLCanvasElement,sim,engine);
  for(const unit of [popup,aip]){const rig=world.rigs.get(unit.id)!;assert.equal(rig.parts.leftLeg.meshes.length,0);assert.ok(rig.parts.hull.meshes.length>0);unit.parts.leftLeg=.1;}
  world.update(.3);assert.equal(world.effects.filter(effect=>effect.mesh.name==='damage-smoke').length,2);
  for(const unit of [popup,aip]){
   const hull=world.rigs.get(unit.id)!.parts.hull.meshes[0]!;hull.computeWorldMatrix(true);const origin=hull.getAbsolutePosition();
   const smoke=world.effects.find(effect=>effect.mesh.name==='damage-smoke'&&Math.hypot(effect.mesh.position.x-origin.x,effect.mesh.position.z-origin.z)<1);
   assert.ok(smoke);assert.ok(Math.abs(smoke.mesh.position.x-origin.x-.15*.3)<.05);assert.ok(Math.abs(smoke.mesh.position.y-origin.y-1.4*.3)<.05);assert.ok(Math.abs(smoke.mesh.position.z-origin.z)<.05);
  }
 }finally{engine.dispose();}
});

test('running follows actual travel, articulates knees, adds footfall dust and pauses without drifting',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine),unit=sim.units[1],rig=world.rigs.get(unit.id)!;
 world.update(.016);assert.equal(rig.phase,0);
 for(let i=0;i<12;i++){unit.z+=1;world.update(.05);}assert.ok(rig.run>.8);assert.ok(rig.phase>Math.PI*2);assert.ok(rig.root.rotation.x>0);assert.ok(rig.knees.some(k=>k.rotation.x>.3));assert.ok(world.effects.some(e=>e.mesh.name==='footfall-dust'));
 const phase=rig.phase,pose=rig.legs.map(l=>l.rotation.x),dust=world.effects.map(e=>e.life);world.update(0);assert.equal(rig.phase,phase);assert.deepEqual(rig.legs.map(l=>l.rotation.x),pose);assert.deepEqual(world.effects.map(e=>e.life),dust);
 for(let i=0;i<25;i++)world.update(.05);assert.equal(rig.phase,phase);assert.ok(rig.run<.001);assert.equal(world.effects.filter(e=>e.mesh.name==='footfall-dust').length,0);engine.dispose();
});

test('boarding and driving a Merc Cruiser does not require articulated feet',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation(),cruiser=makeUnit('cruiser','merc-cruiser',0,0,false);sim.units=[cruiser];sim.human={x:0,z:0};
  const world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get(cruiser.id)!;assert.ok(sim.board());assert.equal(rig.feet.length,0);
  for(let i=0;i<120;i++){sim.tick(.05,{forward:true,back:false,left:false,right:false,boost:true,stop:false,fire1:false,fire2:false});world.update(.05);}
  assert.ok(sim.speed>0);assert.ok(rig.run>.25);assert.equal(world.renderError,null);
 }finally{engine.dispose();}
});

test('both Merc HAWCs bob vertically while moving, including the tactical low-speed walk',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);
 for(const unit of sim.units.slice(1)){const rig=world.rigs.get(unit.id)!,samples:number[]=[];const speed=unit.kind==='merc-tactical'?3.6:20;
  for(let i=0;i<180;i++){unit.z+=speed/60;world.update(1/60);if(i>60)samples.push(rig.root.position.y);}
  assert.ok(Math.max(...samples)-Math.min(...samples)>.09,unit.kind);assert.ok(rig.root.position.y<.1);
 }
 engine.dispose();
});

test('mission switches rebuild terrain and resolved vehicle models, reset all projectiles, and retain stable resource counts',async()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const a=new Simulation();const world=new World({} as HTMLCanvasElement,a,engine);
 const definition=structuredClone(a.mission);definition.id='test-other';definition.units=[{id:'other',kind:'merc-sentry',x:40,z:20,pilot:false,overrides:{height:8,color:'#cc7722'}}];definition.assignedUnitId='other';definition.player={x:40,z:20};definition.rocks=[];definition.terrain.ridgeHeight=60;definition.terrain.biome='grassland';definition.waypoints=[{id:7,x:80,z:300,radius:5}];
 const b=new Simulation('Easy',definition);world.reset(b);world.update(0);assert.equal(world.rigs.size,1);assert.ok(world.rigs.has('other'));assert.equal(world.waypoint.position.x,80);assert.equal(world.waypoint.position.z,300);assert.equal(world.scene.meshes.some(m=>m.name==='boulder'),false);assert.ok(world.scene.getMaterialByName('grass'));assert.equal(world.scene.meshes.some(m=>m.name==='mesa'||m.name==='scrub'),false);
 b.cycleWaypoint();world.update(0);assert.equal(world.waypoint.visibility,.8);b.reachedWaypoints.add(7);world.update(0);assert.equal(world.waypoint.visibility,.25);
 b.board();b.fire(1);world.event(b.events.find(e=>e.type==='shot')!);world.update(.01);assert.ok(world.scene.getMeshByName('laser-bolt'));assert.equal(world.scene.meshes.some(m=>m.name==='rocket-smoke'),false);
 const meshCount=world.scene.meshes.length;world.reset(new Simulation('Easy',definition));world.update(0);const resetCount=world.scene.meshes.length;assert.ok(resetCount<meshCount);assert.equal(world.missileRigs.size,0);
 const materialCount=world.scene.materials.length;world.reset(new Simulation('Easy',definition));world.update(0);assert.equal(world.scene.meshes.length,resetCount);assert.equal(world.scene.materials.length,materialCount);
 world.reset(new Simulation());world.update(0);assert.equal(world.rigs.size,3);assert.ok(world.scene.getMeshByName('boulder'));assert.ok(world.scene.getMeshByName('mesa'));assert.equal(world.scene.getMaterialByName('grass'),null);engine.dispose();
});

test('VISOM camera follows the missile, hides its nose and restores the previous vehicle view',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);sim.fire(2);const missile=sim.guidedMissile!;world.event(sim.events.find(e=>e.type==='shot')!);world.update(0);
 assert.equal(world.mode,2);assert.equal(world.camera.fov,.85);assert.equal(world.camera.position.x,missile.x);assert.equal(world.camera.position.y,missile.y);assert.equal(world.camera.position.z,missile.z);assert.equal(world.missileRigs.get(missile.id)!.root.isEnabled(),false);
 sim.releaseGuidance();world.update(0);assert.equal(world.mode,2);assert.equal(world.camera.fov,1.15);assert.ok(world.camera.position.z<sim.player.z);assert.equal(world.missileRigs.get(missile.id)!.root.isEnabled(),true);
 world.reset(new Simulation('Easy',MISSION_3_3));world.update(0);assert.equal(world.missileRigs.size,0);assert.equal(world.camera.fov,1.15);engine.dispose();
});
test('ASVs use tracks with matching damage regions and remain on the ground while moving',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const {intersectParts}=await import('../simulation/parts.ts');const {VEHICLE_SHAPES}=await import('../content/vehicle-shapes.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,sim,engine);
 for(const unit of sim.units.filter(u=>u.kind.endsWith('-asv'))){const rig=world.rigs.get(unit.id)!,shape=VEHICLE_SHAPES[unit.kind];assert.ok('track' in shape);if(!('track' in shape))continue;
  const x=unit.x+shape.legX,y=shape.track.y;assert.equal(intersectParts(unit,{x,y,z:unit.z+10},{x,y,z:unit.z-10})?.part,'rightLeg');
  for(let i=0;i<20;i++){unit.z+=.5;world.update(.02);assert.equal(rig.root.position.y,0);assert.ok(rig.legs.every(track=>track.rotation.x===0));}
  unit.parts.rightLeg=.4;world.update(0);assert.ok(rig.parts.rightLeg.paint[0].material.diffuseColor.r<rig.parts.rightLeg.paint[0].base.r);assert.equal(rig.parts.rightLeg.paint[0].material.emissiveColor.r,0);assert.ok(rig.parts.leftLeg.paint[0].material.diffuseColor.equals(rig.parts.leftLeg.paint[0].base));
 }
 assert.equal(world.effects.some(e=>e.mesh.name==='footfall-dust'),false);engine.dispose();
});

test('infantry rifle fires one red shot from a fixed right-hand muzzle in every heading',()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);
 for(const yaw of [0,Math.PI/2,Math.PI])for(const time of [0,.1,.2]){
  sim.time=time;const before=world.effects.length;
  world.event({type:'shot',weapon:'PRIF44',from:{x:0,y:1.7,z:0},to:{x:Math.sin(yaw)*100,y:1.7,z:Math.cos(yaw)*100}});
  const effects=world.effects.slice(before);assert.equal(effects.length,3);assert.ok(effects.some(e=>e.mesh.metadata?.visual==='prif44-first-person-streak'&&e.mesh.parent===world.camera));
  const flashes=effects.filter(e=>e.kind==='flash');assert.equal(flashes.length,1);
  const flash=flashes[0].mesh,material=flash.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
  assert.ok(Math.abs(flash.position.x-(Math.cos(yaw)*.3+Math.sin(yaw)*.8))<1e-8);
  assert.ok(Math.abs(flash.position.z-(-Math.sin(yaw)*.3+Math.cos(yaw)*.8))<1e-8);
  assert.ok(material.emissiveColor.r>material.emissiveColor.g*4);
  const trace=effects.find(e=>e.kind==='tracer')!,tracer=trace.mesh,red=tracer.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
  assert.ok(red.emissiveColor.r>red.emissiveColor.g*4);assert.ok(tracer.getTotalVertices()>20);assert.ok(Math.abs(trace.velocity!.length()-160)<1e-8);assert.ok(trace.duration>.6);assert.ok(flash.position.y>1.5);
 }
 engine.dispose();
});

test('PRIF44 projectile is rendered as a moving tracer after the shot event',()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);
 sim.fire(1);const shot=sim.events.find(e=>e.type==='shot'&&e.weapon==='PRIF44')!;
 assert.ok(shot.projectileId);world.event(shot);world.update(0);
 const projectile=sim.missiles.find(m=>m.id===shot.projectileId)!;
 const rig=world.missileRigs.get(projectile.id);
 assert.ok(rig);assert.equal(rig.root.position.x,projectile.x);assert.equal(rig.root.position.y,projectile.y);assert.equal(rig.root.position.z,projectile.z);
 assert.equal(world.scene.getMeshByName('prif44-projectile'),rig.flame);
 engine.dispose();
});

test('Merc Tactical Defense has white armor, blue shin panels and a dark unlit upper cabin',()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('merc-1')!;
 const material=(part:'hull'|'cockpit'|'leftLeg',name:string)=>(rig.parts[part].meshes.find(m=>m.name===name)!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial);
 const armor=material('hull','hull'),cabin=material('cockpit','cockpit'),blue=material('leftLeg','shin blue armor');
 assert.ok(armor.diffuseColor.r>.8&&armor.diffuseColor.g>.8&&armor.diffuseColor.b>.8);
 assert.ok(cabin.diffuseColor.r<.15&&cabin.diffuseColor.g<.15&&cabin.diffuseColor.b<.15);assert.equal(cabin.emissiveColor.r,0);
 assert.ok(blue.diffuseColor.b>blue.diffuseColor.r&&blue.diffuseColor.g>blue.diffuseColor.r);
 const pod=rig.parts.rightWeapon.meshes.find(m=>m.name==='weapon pod')!,waist=rig.parts.hull.meshes.find(m=>m.name==='hull')!;
 assert.ok(pod.position.y>waist.position.y+2);engine.dispose();
});

test('Darken ASV flares from a narrow gold roof onto separated tracks',async()=>{
 const {intersectParts}=await import('../simulation/parts.ts');
 const engine=new NullEngine({renderWidth:960,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),unit=makeUnit('boulder','darken-asv',0,0,false);sim.units=[unit];
 const world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('boulder')!;
 assert.equal(unit.spec.height,3.8);assert.equal(unit.spec.speed,68);assert.equal(unit.spec.shield,35);assert.equal(unit.spec.energy,1300);assert.deepEqual(unit.spec.weapons,['CHUM','DASY']);assert.equal(unit.ammunition.CHUM,30);assert.equal(unit.ammunition.DASY,400);
 const hull=rig.parts.hull.meshes.find(m=>m.name==='darken asv hull')!;hull.computeWorldMatrix(true);
 const bounds=hull.getBoundingInfo().boundingBox;
 assert.ok(bounds.maximumWorld.y>3.7&&bounds.maximumWorld.y<4);
 const hullWidth=bounds.maximumWorld.x-bounds.minimumWorld.x;
 assert.ok(hullWidth>3.4&&hullWidth<3.9);
 const gold=hull.material as StandardMaterial;
 assert.ok(gold.diffuseColor.r>.65&&gold.diffuseColor.g>.45&&gold.diffuseColor.r>gold.diffuseColor.b*1.5);
 const left=rig.parts.leftLeg.meshes.find(m=>m.name==='track-belt')!,right=rig.parts.rightLeg.meshes.find(m=>m.name==='track-belt')!;
 left.computeWorldMatrix(true);right.computeWorldMatrix(true);
 const leftBox=left.getBoundingInfo().boundingBox,rightBox=right.getBoundingInfo().boundingBox;
 assert.ok(rightBox.minimumWorld.x-leftBox.maximumWorld.x>1.4);
 assert.ok(leftBox.minimumWorld.y<.12);
 assert.ok(leftBox.maximumWorld.y>1.95);
 assert.ok(rightBox.maximumWorld.x-leftBox.minimumWorld.x>4.3);
 assert.ok(rightBox.maximumWorld.x-leftBox.minimumWorld.x>hullWidth+.4);
 const skirt=rig.parts.hull.meshes.find(m=>m.name==='darken asv skirt')!;skirt.computeWorldMatrix(true);
 const skirtBox=skirt.getBoundingInfo().boundingBox;
 assert.ok(skirtBox.maximumWorld.x-skirtBox.minimumWorld.x<rightBox.minimumWorld.x-leftBox.maximumWorld.x);
 assert.equal(rig.parts.hull.meshes.some(m=>m.name==='rear engine grille'||m.name==='weathered shoulder rail'),false);
 assert.ok(rig.parts.cockpit.meshes.some(m=>m.name==='darken asv slit'));
 assert.equal(rig.parts.leftWeapon.meshes.filter(m=>m.name==='barrel').length,1);
 const shape=VEHICLE_SHAPES['darken-asv'];
 assert.equal(intersectParts(unit,{x:shape.legX,y:.8,z:8},{x:shape.legX,y:.8,z:-8})?.part,'rightLeg');
 assert.equal(intersectParts(unit,{x:0,y:3.6,z:8},{x:0,y:3.6,z:-8})?.part,'cockpit');
 assert.equal(intersectParts(unit,{x:0,y:1.3,z:8},{x:0,y:1.3,z:-8})?.part,'hull');
 engine.dispose();
});

test('Scorp ASV has a raised sloped body, broad separated treads and green/ochre detailing',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('scorp-asv')!;
 const body=rig.parts.hull.meshes.find(m=>m.name==='hull')!;body.computeWorldMatrix(true);
 assert.ok(body.getBoundingInfo().boundingBox.minimumWorld.y>1.2);
 const left=rig.parts.leftLeg.meshes.find(m=>m.name==='track-belt')!,right=rig.parts.rightLeg.meshes.find(m=>m.name==='track-belt')!;
 left.computeWorldMatrix(true);right.computeWorldMatrix(true);
 assert.ok(right.getBoundingInfo().boundingBox.minimumWorld.x-left.getBoundingInfo().boundingBox.maximumWorld.x>2);
 assert.equal(rig.parts.leftLeg.meshes.filter(m=>m.name==='front tread cleat').length,9);
 const green=rig.parts.cockpit.meshes.find(m=>m.name==='cockpit')!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
 const ochre=rig.parts.leftLeg.meshes.find(m=>m.name==='ochre tread rail')!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
 assert.ok(green.diffuseColor.g>green.diffuseColor.r*2);assert.ok(ochre.diffuseColor.r>ochre.diffuseColor.b);
 engine.dispose();
});

test('3-3 storm valley has cloud dome, textured grass and rocky mountains; mission switch restores daylight without leaks',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_3_3),engine);
 const cloud=world.scene.getMeshByName('storm-cloud-dome')!;assert.ok(cloud);assert.equal(cloud.applyFog,false);assert.equal(cloud.parent,null);world.camera.position.set(1450,12,400);assert.equal(cloud.computeWorldMatrix(true,world.camera).getTranslation().x,1450);assert.ok(world.scene.getMaterialByName('grass')?.getActiveTextures().length);assert.equal(world.scene.meshes.filter(m=>m.name==='rocky-mountain').length,24+(MISSION_3_3.terrain.peaks?.length??0));assert.equal(world.scene.getLightByName('sun')!.intensity,.48);
 assert.ok(world.sim.radioMembers.every(m=>m.unit!.z>world.sim.player.z&&m.available));const counts=[world.scene.meshes.length,world.scene.materials.length,world.scene.textures.length];world.reset(new Simulation('Easy',MISSION_3_3));assert.deepEqual([world.scene.meshes.length,world.scene.materials.length,world.scene.textures.length],counts);
 world.reset(new Simulation());assert.equal(world.scene.getMeshByName('storm-cloud-dome'),null);assert.equal(world.scene.getMeshByName('rocky-mountain'),null);assert.equal(world.scene.getLightByName('sun')!.intensity,1.1);assert.equal(world.scene.fogEnd,680);engine.dispose();
});

test('a Scorp pilot escaping a destroyed vehicle is rendered as a green combatant',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation('Easy',MISSION_3_3),unit=sim.units.find(u=>u.kind==='scorp-asv')!;unit.shield=0;sim.damage(unit,9999);
 const world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);const rig=world.soldierRigs.get(sim.soldiers[0].id)!;
 assert.equal(rig.root.metadata.faction,'scorp');assert.equal(rig.root.metadata.kind,'scorp-combatant');
 const skin=rig.root.getChildMeshes().find(m=>m.name==='soldier-head')!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
 assert.ok(skin.diffuseColor.g>skin.diffuseColor.r*1.5&&skin.diffuseColor.g>skin.diffuseColor.b*1.5);assert.ok(rig.root.position.y>0);engine.dispose();
});
test('3-5 allies leave Scorp machines in Union white while enemy pilots remain green',()=>{
 const sim=new Simulation('Easy',MISSION_3_5);
 const allies=['kylie-aip','thane-td','sheridan-sentry'].map(id=>sim.forceEject(sim.units.find(unit=>unit.id===id)!,'boarding')!);
 const enemy=sim.forceEject(sim.units.find(unit=>unit.id==='approach-td')!,'boarding')!;
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);
  for(const soldier of allies){
   assert.equal(soldier.faction,'union');
   const rig=world.soldierRigs.get(soldier.id)!;
   assert.equal(rig.root.metadata.faction,'union');
   const body=rig.root.getChildMeshes().find(mesh=>mesh.name==='soldier-body')!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
   assert.ok(body.diffuseColor.r>.9&&body.diffuseColor.g>.9&&body.diffuseColor.b>.9);
  }
  assert.equal(enemy.faction,'scorp');
  assert.equal(world.soldierRigs.get(enemy.id)!.root.metadata.faction,'scorp');
  sim.eject('ground');sim.flight=null;
  const captured=sim.units.find(unit=>unit.id==='approach-td')!;
  sim.human={x:captured.x,z:captured.z};assert.equal(sim.board(),true);assert.equal(sim.mounted,captured);
  sim.eject('ground');world.mode=2;world.update(0);
  const player=world.soldierRigs.get('player')!;
  assert.equal(player.root.metadata.faction,'union');
  const playerBody=player.root.getChildMeshes().find(mesh=>mesh.name==='soldier-body')!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
  assert.ok(playerBody.diffuseColor.r>.9&&playerBody.diffuseColor.g>.9&&playerBody.diffuseColor.b>.9);
  world.scene.dispose();
 }finally{engine.dispose();}
});


test('CETI fires paired camera-facing green lasers with white cores, without long beam or rocket smoke',()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),s=new Simulation();s.units=[makeUnit('own','scorp-sentry',0,18,false)];s.human={x:0,z:18};s.board();s.fire(1);const world=new World({} as HTMLCanvasElement,s,engine);world.update(0);
 const bolt=world.scene.getMeshByName('laser-bolt')!;assert.ok(bolt);assert.equal(bolt.billboardMode,7);const vertices=bolt.getVerticesData('position')!;const material=world.scene.getMaterialByName('laser-green')! as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(material.emissiveColor.g>.9&&material.emissiveColor.r<.2);assert.equal(world.scene.meshes.filter(m=>m.name==='laser-bolt').length,2);assert.equal(world.scene.meshes.filter(m=>m.name==='laser-white-core').length,2);assert.ok(Math.max(...vertices.filter((_,i)=>i%3===2))-Math.min(...vertices.filter((_,i)=>i%3===2))<.01);assert.equal(world.scene.getMeshByName('laser-beam'),null);assert.equal(world.scene.getMeshByName('rocket-smoke'),null);engine.dispose();
});

test('destroyed vehicle burns, disappears, leaves a small fire and smoke, then clears; pause and retry are clean',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),s=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,s,engine),ally=s.units.find(u=>u.personId==='kylie')!;
 s.damage(ally,9999);for(const e of s.events)world.event(e);world.update(.1);assert.ok(world.destructions.has(ally.id));assert.ok(world.rigs.has(ally.id));assert.ok(world.scene.getMeshByName('vehicle-flame'));assert.ok(world.soldierRigs.size>0);
 const age=world.destructions.get(ally.id)!.age;world.update(0);assert.equal(world.destructions.get(ally.id)!.age,age);
 for(let i=0;i<60;i++)world.update(1/60);assert.equal(world.rigs.has(ally.id),false);assert.equal(world.scene.getTransformNodeByName(ally.id),null);assert.ok(world.scene.getMeshByName('vehicle-fire-smoke'));assert.ok(world.destructions.get(ally.id)!.flames.every(f=>f.scaling.y<2));
 for(let i=0;i<18*60;i++)world.update(1/60);assert.equal(world.destructions.size,0);assert.equal(world.scene.getMeshByName('vehicle-flame'),null);assert.equal(world.scene.getMeshByName('vehicle-fire-smoke'),null);assert.equal(world.effects.length,0);
 world.reset(new Simulation('Easy',MISSION_3_3));assert.ok(world.rigs.has(ally.id));assert.equal(world.destructions.size,0);assert.equal(world.soldierRigs.size,0);engine.dispose();
});

test('external ASV camera keeps its position and horizontal bearing while following elevation; passenger bodies hide',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});const sim=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(.016);
 const rig=world.rigs.get(sim.mounted!.id)!,camera=world.camera.position.clone(),view=world.camera.getTarget().clone();const hull=rig.root.getChildMeshes().find(m=>m.name==='hull')!,hullMatrix=hull.computeWorldMatrix(true).clone();
 sim.aimBy(.45);sim.lookBy(-.25);world.update(.016);
 assert.ok(rig.torso.rotation.y>0);assert.ok(rig.torso.rotation.x>0);assert.ok(world.camera.position.equals(camera));assert.ok(world.camera.getTarget().y<view.y);assert.ok(hull.computeWorldMatrix(true).equals(hullMatrix));
 const soldier=sim.forceEject(sim.units[1],'destruction')!;soldier.passengerOf=sim.mounted!.id;world.update(.016);assert.equal(world.soldierRigs.get(soldier.id)!.root.isEnabled(),false);soldier.passengerOf=undefined;world.update(.016);assert.equal(world.soldierRigs.get(soldier.id)!.root.isEnabled(),true);engine.dispose();
});

test('Ul-Urit base and red minefield render, detector exposes only nearby live mines, and 1-1 removes them',async()=>{const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts'),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),s=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,s,engine);world.update(0);assert.equal(world.scene.getMeshByName('ul-urit-base-pad'),null);assert.equal(world.scene.getMeshByName('base-hangar-door'),null);assert.equal(world.scene.getMeshByName('base-perimeter-wall'),null);assert.ok(world.scene.getMeshByName('command-center'));assert.ok(world.scene.getMeshByName('minefield-control'));assert.equal(world.scene.meshes.filter(m=>m.name==='tower-column').length,2);assert.ok(world.scene.getMeshByName('red-minefield'));assert.ok(world.scene.meshes.filter(m=>m.name==='detected-mine').every(m=>!m.isVisible));
 s.eject('ground');const detector=s.units.find(u=>u.id==='scorp-asv')!;detector.pilot=false;s.human={x:detector.x,z:detector.z};assert.ok(s.board());detector.x=-500;detector.z=0;world.update(0);assert.ok(world.scene.meshes.some(m=>m.name==='detected-mine'&&m.isVisible));const approach=world.scene.getTransformNodeByName('minefield-base-approach');assert.equal(approach?.isEnabled(),true);const control=s.facilities.find(f=>f.id==='ul-urit-mine-control')!;s.damageFacility(control,control.health,{x:control.x,y:3,z:control.z});world.update(.3);assert.equal(approach?.isEnabled(),false);const site=world.scene.meshes.filter(m=>m.name==='mine-site-smoke');assert.equal(site.length,MINEFIELD_BURN.sitesPerTick);assert.ok(site.every(mesh=>mesh.position.y>3&&MISSION_3_3.minefields![0]!.mines.some(mine=>Math.hypot(mesh.position.x-mine.x,mesh.position.z-mine.z)<2)));assert.ok(world.scene.meshes.filter(m=>m.name==='mine-site-flame').length===MISSION_3_3.minefields![0]!.mines.length*MINEFIELD_BURN.flameCount);world.reset(new Simulation());world.update(0);assert.equal(world.scene.getMeshByName('red-minefield'),null);assert.equal(world.scene.getMeshByName('command-center'),null);assert.equal(world.scene.getMeshByName('minefield-control'),null);engine.dispose();});

test('external HAWC camera position stays fixed while vertical view follows pitch in rear and diagonal views',async()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);
 sim.human={...MISSION.vehicle};sim.board();
 for(const mode of [1,2]){world.mode=mode;world.update(.016);const camera=world.camera.position.clone(),view=world.camera.getTarget().clone(),yaw=sim.yaw;
  sim.aimBy(.2);sim.lookBy(-.15);world.update(.016);
  assert.equal(sim.yaw,yaw);assert.equal(sim.aim,sim.yaw);assert.ok(world.camera.position.equals(camera));assert.ok(world.camera.getTarget().y<view.y);
 }
 engine.dispose();
});

test('C rear view follows chassis steering from directly behind while upper-body relative bearing stays fixed',async()=>{
 const {readInput}=await import('../input.ts'),{defaults}=await import('../settings.ts'),{toggleCamera}=await import('./camera-mode.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);
 sim.human={...MISSION.vehicle};sim.board();world.mode=toggleCamera(world.mode,'rear');world.update(0);const rig=world.rigs.get(sim.mounted!.id)!;
 for(let i=0;i<60;i++){sim.tick(1/60,readInput(defaults(),new Set(['KeyW','ArrowRight']),false,true));world.update(1/60);}
 assert.ok(rig.root.rotation.y>0);assert.equal(rig.root.rotation.y,sim.mounted!.yaw);assert.ok(Math.abs(rig.torso.rotation.y)<1e-9);assert.ok(sim.player.x>0);assert.ok(Math.abs(world.camera.position.x-(sim.player.x-Math.sin(sim.yaw)*24))<1e-9);assert.ok(Math.abs(world.camera.position.z-(sim.player.z-Math.cos(sim.yaw)*24))<1e-9);
 engine.dispose();
});

test('C rear view stays directly behind the walking player while turning and advancing',async()=>{
 const {readInput}=await import('../input.ts'),{defaults}=await import('../settings.ts'),{toggleCamera}=await import('./camera-mode.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);world.mode=toggleCamera(world.mode,'rear');
 for(let i=0;i<30;i++){sim.tick(1/60,readInput(defaults(),new Set(['KeyW','ArrowRight'])));world.update(1/60);
  assert.ok(Math.abs(world.camera.position.x-(sim.player.x-Math.sin(sim.yaw)*7.5))<1e-9);assert.ok(Math.abs(world.camera.position.z-(sim.player.z-Math.cos(sim.yaw)*7.5))<1e-9);
 }
 assert.ok(sim.humanYaw>0);engine.dispose();
});

test('C rear view scales mission-specific distance without changing its height or target offset',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);
 const altitude=sim.mounted!.hoverHeight;
 assert.ok(Math.abs(Math.hypot(world.camera.position.x-sim.player.x,world.camera.position.z-sim.player.z)-36)<1e-9);
 assert.equal(world.camera.position.y,altitude+11);assert.equal(world.camera.getTarget().y,altitude+10);engine.dispose();
});

test('selected-vehicle boarding hides only the identified driver body, then F6 restores the same rendered person',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const sim=new Simulation('Easy',MISSION_3_3);sim.mission.rocks=[];sim.units[1].x=0;sim.units[1].z=10;const carrier=makeUnit('capture-visual','scorp-sentry',0,25,false);sim.units.push(carrier);
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);sim.selected=carrier.id;assert.equal(sim.sendAllyOrder('kylie','board').accepted.length,1);world.update(0);
 const person=sim.soldiers.find(s=>s.personId==='kylie')!,rig=world.soldierRigs.get(person.id)!;assert.equal(rig.root.isEnabled(),true);
 for(let i=0;i<240;i++)sim.tick(1/60,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});world.update(0);
 assert.equal(person.driverOf,carrier.id);assert.equal(rig.root.isEnabled(),false);assert.equal(world.rigs.get(carrier.id)!.root.isEnabled(),true);
 sim.sendAllyOrder('kylie','disembark');world.update(0);assert.equal(world.soldierRigs.get(person.id),rig);assert.equal(rig.root.isEnabled(),true);assert.equal(sim.soldiers.filter(s=>s.personId==='kylie').length,1);engine.dispose();
});

test('rocket tower reference model has a green faceted body, metal canopy, ochre bands and fixed flared supports',async()=>{
 const {SCORP_TOWER_PALETTE}=await import('../content/vehicles.ts');const sim=new Simulation();sim.units=[makeUnit('tower-reference','scorp-rocket-tower',0,20)];
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('tower-reference')!;world.update(0);
 const meshes=rig.root.getChildMeshes(),column=meshes.find(m=>m.name==='tower-column')!,canopy=meshes.find(m=>m.name==='tower-metal-canopy')!;assert.ok(column&&canopy);assert.equal(meshes.filter(m=>m.name==='tower-support-strut').length,4);assert.equal(meshes.filter(m=>m.name==='tower-footing').length,4);assert.equal(meshes.filter(m=>m.name==='tower-rocket-port').length,8);assert.equal(meshes.filter(m=>m.name==='tower-round-sensor-face').length,1);assert.equal(meshes.filter(m=>m.name==='rocket-launcher').length,0);
 assert.equal(rig.parts.hull.paint.find(p=>p.base.toHexString()===SCORP_TOWER_PALETTE.green.toUpperCase())?.base.toHexString(),SCORP_TOWER_PALETTE.green.toUpperCase());
 const before=column.computeWorldMatrix(true).clone();sim.units[0].yaw=1.2;sim.units[0].aim=2;rig.recoil=1;world.update(.01);assert.ok(column.computeWorldMatrix(true).equals(before));assert.equal(rig.root.rotation.y,0);assert.equal(rig.torso.rotation.y,0);assert.equal(rig.torso.rotation.x,0);
 sim.units[0].parts.leftLeg=.4;world.update(0);assert.ok(rig.parts.leftLeg.paint.every(p=>p.material.diffuseColor.r<p.base.r&&p.material.diffuseColor.g<p.base.g&&p.material.diffuseColor.b<p.base.b));assert.ok(rig.parts.rightLeg.paint.some(p=>p.material.diffuseColor.toHexString()===SCORP_TOWER_PALETTE.metal.toUpperCase()));
 engine.dispose();
});

test('Merc rocket tower has its own flared pedestal, blue head and rotating eight-port rack',async()=>{
 const {MERC_ROCKET_TOWER_PALETTE}=await import('../content/vehicles.ts');
 const {MERC_ROCKET_TOWER_PORTS}=await import('../content/vehicle-shapes.ts');
 const {hologramSvg}=await import('./hologram.ts');
 const sim=new Simulation();sim.units=[makeUnit('merc-rocket-reference','merc-rocket-tower',0,20)];
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('merc-rocket-reference')!;world.update(0);
 const meshes=rig.root.getChildMeshes(),pedestal=meshes.find(mesh=>mesh.name==='merc-rocket-pedestal')!,bowl=meshes.find(mesh=>mesh.name==='merc-rocket-bowl')!;
 const ports=meshes.filter(mesh=>mesh.name==='merc-rocket-port');
 assert.ok(pedestal&&bowl);assert.equal(ports.length,8);assert.equal(meshes.filter(mesh=>mesh.name==='merc-rocket-port-rim').length,8);
 assert.equal(meshes.some(mesh=>['tower-column','tower-support-strut','tower-metal-canopy','tower-rocket-port'].includes(mesh.name)),false);
 assert.equal(pedestal.material instanceof StandardMaterial?pedestal.material.diffuseColor.toHexString():null,MERC_ROCKET_TOWER_PALETTE.metal.toUpperCase());
 assert.equal(bowl.material instanceof StandardMaterial?bowl.material.diffuseColor.toHexString():null,MERC_ROCKET_TOWER_PALETTE.navy.toUpperCase());
 for(const [index,point] of MERC_ROCKET_TOWER_PORTS.entries()){
  const port=ports[index]!;assert.equal(port.position.x,point.x);assert.equal(port.position.y,point.y-sim.units[0]!.spec.height*.6);
  assert.equal(port.position.z,point.z+.035);assert.equal(port.metadata.bodyPart,point.x<0?'leftWeapon':'rightWeapon');
 }
 const pedestalBefore=pedestal.computeWorldMatrix(true).clone(),bowlBefore=bowl.computeWorldMatrix(true).clone();
 sim.units[0]!.aim=.7;world.update(.01);
 assert.equal(rig.root.rotation.y,0);assert.equal(rig.torso.rotation.y,.7);assert.ok(pedestal.computeWorldMatrix(true).equals(pedestalBefore));assert.ok(!bowl.computeWorldMatrix(true).equals(bowlBefore));
 assert.notEqual(hologramSvg('merc-rocket-tower'),hologramSvg('scorp-rocket-tower'));
 engine.dispose();
});

test('darken rocket tower is a gold flared tower whose port block faces the placed yaw',async()=>{
 const {DARKEN_ROCKET_PALETTE}=await import('../content/vehicles.ts');const {hologramSvg}=await import('./hologram.ts');
 const sim=new Simulation();sim.units=[makeUnit('darken-rocket-reference','darken-rocket-tower',0,20)];
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('darken-rocket-reference')!;world.update(0);
 const meshes=rig.root.getChildMeshes(),cap=meshes.find(m=>m.name==='darken-rocket-cap')!;
 assert.ok(cap);assert.equal(meshes.filter(m=>m.name==='darken-rocket-port').length,9);assert.equal(meshes.some(m=>m.name==='tower-column'||m.name==='tower-support-strut'||m.name==='tower-metal-canopy'),false);
 assert.equal(rig.parts.hull.paint.find(p=>p.base.toHexString()===DARKEN_ROCKET_PALETTE.gold.toUpperCase())?.base.toHexString(),DARKEN_ROCKET_PALETTE.gold.toUpperCase());
 sim.units[0].aim=2;world.update(0);assert.equal(rig.root.rotation.y,0);assert.equal(rig.torso.rotation.y,0);
 const before=cap.computeWorldMatrix(true).clone();sim.units[0].yaw=.7;world.update(0);assert.equal(rig.root.rotation.y,.7);assert.equal(rig.torso.rotation.y,0);assert.equal(cap.computeWorldMatrix(true).equals(before),false);
 assert.notEqual(hologramSvg('darken-rocket-tower'),hologramSvg('scorp-rocket-tower'));
 engine.dispose();
});

test('reused Merc ASV, pop-up and sweep meshes keep the donor silhouettes',async()=>{
 const {hologramSvg}=await import('./hologram.ts');
 const sim=new Simulation();
 sim.units=[
  makeUnit('merc-asv','merc-asv',0,0),
  makeUnit('union-popup','union-popup-turret',40,0),
  makeUnit('union-sweep','union-sweep-turret',60,0),
 ];
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:256,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);
  const meshes=(id:string)=>world.rigs.get(id)!.root.getChildMeshes();
  assert.ok(meshes('merc-asv').some(mesh=>mesh.name==='track-belt'));
  assert.equal(meshes('merc-asv').some(mesh=>mesh.name.startsWith('darken asv')),false);
  assert.equal(meshes('union-popup').filter(mesh=>mesh.name==='popup-turret-gun').length,1);
  assert.equal(meshes('union-sweep').filter(mesh=>mesh.name==='popup-turret-gun').length,2);
  assert.equal(meshes('union-sweep').some(mesh=>mesh.name==='tower-column'),false);
  assert.equal(hologramSvg('union-popup-turret'),hologramSvg('scorp-popup-turret'));
  assert.notEqual(hologramSvg('union-sweep-turret'),hologramSvg('scorp-popup-turret'));
 }finally{engine.dispose();}
});

test('Scorp rocket tower cockpit uses its reference frame with live instrument wells',async()=>{
 const {scorpRocketTowerCockpitShellSvg}=await import('./scorp-rocket-tower-cockpit.ts');const shell=scorpRocketTowerCockpitShellSvg();
 assert.ok(shell.includes('assets/cockpits/scorp-rocket-tower.png'));assert.ok(shell.includes('scorp-rocket-tower-metal-mask'));assert.equal(shell.includes('0127'),false);
});

test('Union rocket tower uses a separate square tower model and cockpit frame',async()=>{
 const {unionRocketTowerCockpitShellSvg}=await import('./union-rocket-tower-cockpit.ts');
 const shell=unionRocketTowerCockpitShellSvg();assert.ok(shell.includes('assets/cockpits/union-rocket-tower.png'));assert.ok(shell.includes('union-rocket-tower-metal-mask'));
 const sim=new Simulation();sim.units=[makeUnit('union-rocket-reference','union-rocket-tower',0,20)];
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('union-rocket-reference')!;
 const meshes=rig.root.getChildMeshes();assert.ok(meshes.some(mesh=>mesh.name==='union-tower-head'));assert.equal(meshes.filter(mesh=>mesh.name==='union-tower-window').length,3);assert.equal(meshes.filter(mesh=>mesh.name==='union-tower-rack').length,2);assert.equal(meshes.some(mesh=>mesh.name==='tower-column'),false);
 engine.dispose();
});

test('Union meson guard tower keeps the square Union tower and swaps the racks for a roof cannon',async()=>{
 const {hologramSvg}=await import('./hologram.ts');
 const sim=new Simulation();sim.units=[makeUnit('union-meson-reference','union-meson-tower',0,20)];
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('union-meson-reference')!;
 const meshes=rig.root.getChildMeshes();
 assert.ok(meshes.some(mesh=>mesh.name==='union-tower-head'));
 assert.equal(meshes.filter(mesh=>mesh.name==='union-tower-window').length,3);
 assert.equal(meshes.filter(mesh=>mesh.name==='union-tower-rack').length,0);
 assert.equal(meshes.some(mesh=>mesh.name==='union-tower-antenna'),false);
 assert.equal(meshes.some(mesh=>mesh.name==='scorp-meson-column'),false);
 assert.ok(meshes.some(mesh=>mesh.name==='union-meson-mid'));
 assert.ok(meshes.some(mesh=>mesh.name==='union-meson-cannon'));
 assert.equal(rig.cannon?.parent,rig.torso);
 sim.units[0].aim=1.1;sim.units[0].aimPitch=.2;world.update(0);
 assert.equal(rig.root.rotation.y,0);assert.equal(rig.torso.rotation.y,0);
 assert.ok(Math.abs((rig.cannon?.rotation.y??0)-1.1)<1e-8);assert.ok(Math.abs((rig.cannon?.rotation.x??0)+.2)<1e-8);
 assert.notEqual(hologramSvg('union-meson-tower'),hologramSvg('union-rocket-tower'));
 assert.notEqual(hologramSvg('union-meson-tower'),hologramSvg('scorp-meson-tower'));
 engine.dispose();
});

test('each meson guard tower reads as one cannon without a shared barrel',async()=>{
 const {hologramSvg}=await import('./hologram.ts');
 const kinds=['merc-meson-tower','darken-meson-tower','scorp-meson-tower','union-meson-tower'] as const;
 const barrelName={'merc-meson-tower':'meson-cannon','darken-meson-tower':'meson-cannon','scorp-meson-tower':'scorp-meson-cannon','union-meson-tower':'union-meson-cannon'} as const;
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation();sim.units=kinds.map(kind=>makeUnit(kind,kind,0,20));
 const world=new World({} as HTMLCanvasElement,sim,engine);
 const length=new Map<string,number>();
 for(const kind of kinds){
  const rig=world.rigs.get(kind)!,barrels=rig.root.getChildMeshes().filter(mesh=>mesh.name===barrelName[kind]);
  assert.equal(barrels.length,1);
  const size=barrels[0]!.getBoundingInfo().boundingBox.extendSize;
  assert.ok(size.z*2>size.x*2,kind);
  length.set(kind,size.z*2);
  sim.units.find(unit=>unit.id===kind)!.aim=.8;world.update(0);
  if(kind==='union-meson-tower'){assert.equal(rig.torso.rotation.y,0);assert.ok(Math.abs((rig.cannon?.rotation.y??0)-.8)<1e-8);}
  else assert.ok(Math.abs(rig.torso.rotation.y-.8)<1e-8);
 }
 assert.ok(length.get('scorp-meson-tower')!==length.get('merc-meson-tower'));
 assert.ok(length.get('merc-meson-tower')!==length.get('union-meson-tower'));
 assert.equal(length.get('darken-meson-tower'),length.get('merc-meson-tower'));
 assert.notEqual(hologramSvg('scorp-meson-tower'),hologramSvg('union-meson-tower'));
 assert.notEqual(hologramSvg('merc-meson-tower'),hologramSvg('union-meson-tower'));
 engine.dispose();
});

test('3-3 always initializes inside the ASV on launch, retry and return from another mission',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_3_3),engine);
 const check=()=>{world.update(0);const own=world.sim.mounted!;assert.equal(world.mode,0);assert.equal(world.rigs.get(own.id)!.root.isEnabled(),false);assert.equal(world.camera.position.x,own.x);assert.equal(world.camera.position.z,own.z);assert.ok(world.sim.radioMembers.every(m=>m.unit!.z>own.z));};
 check();world.mode=0;world.reset(new Simulation('Easy',MISSION_3_3));check();world.mode=1;world.reset(new Simulation());assert.equal(world.mode,0);world.reset(new Simulation('Easy',MISSION_3_3));check();engine.dispose();
});


test('mission 3-3 rear view leaves visible ground beneath the vehicle while following chassis turns',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const {Vector3,Matrix}=await import('@babylonjs/core/Maths/math.vector.js');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,sim,engine);
 world.mode=2;for(const yaw of [0,.7,Math.PI]){
  sim.mounted!.yaw=yaw;world.update(0);world.camera.getViewMatrix(true);world.camera.getProjectionMatrix(true);
  const bottom=Vector3.Project(new Vector3(sim.player.x,0,sim.player.z),Matrix.Identity(),world.camera.getTransformationMatrix(),world.camera.viewport.toGlobal(1280,720));
  assert.ok(bottom.y<720*.9,`vehicle ground projects to ${bottom.y}`);assert.ok(bottom.y>720*.55);
  assert.ok(Math.abs(world.camera.position.x-(sim.player.x-Math.sin(yaw)*30))<1e-8);
 }
 engine.dispose();
});

test('up/down arrows tilt first-person and external cameras without moving; release holds and center restores',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts'),{readInput}=await import('../input.ts'),{defaults}=await import('../settings.ts');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,sim,engine),settings=defaults();
 const tick=(key?:string)=>{sim.tick(1/60,readInput(settings,new Set(key?[key]:[]),false,world.mode!==0));world.update(0);};
 for(const mode of [0,1,2]){world.mode=mode;tick('Space');tick();const initial=world.camera.getTarget().clone(),position={x:sim.player.x,z:sim.player.z};
  for(let i=0;i<20;i++)tick('ArrowUp');assert.ok(world.camera.getTarget().y>initial.y);assert.deepEqual({x:sim.player.x,z:sim.player.z},position);assert.equal(sim.throttle,0);const pitch=sim.pitch;tick();assert.equal(sim.pitch,pitch);
  for(let i=0;i<40;i++)tick('ArrowDown');assert.ok(world.camera.getTarget().y<initial.y);tick('Space');assert.equal(sim.pitch,0);assert.ok(Math.abs(world.camera.getTarget().y-initial.y)<1e-6);assert.deepEqual({x:sim.player.x,z:sim.player.z},position);
 }
 engine.dispose();
});

test('launch-view Union ASV and Sheridan Rampage render distinct rear, armor and weapon silhouettes',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const {VEHICLES}=await import('../content/vehicles.ts');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),s=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,s,engine);world.update(0);
 const sheridan=world.rigs.get('sheridan')!,asv=world.rigs.get('player-asv')!;
 assert.ok(sheridan.root.getChildMeshes().some(m=>m.name==='rampage low cockpit'));assert.ok(sheridan.root.getChildMeshes().some(m=>m.name==='rampage cockpit support'));
 assert.equal(sheridan.root.getChildMeshes().filter(m=>m.name==='rampage side cannon').length,2);assert.equal(sheridan.root.getChildMeshes().filter(m=>m.name==='rampage rear red vent core').length,2);
 assert.ok(asv.root.getChildMeshes().some(m=>m.name==='rear observation slit'));assert.ok(asv.root.getChildMeshes().some(m=>m.name==='engine grille slat'));
 assert.notEqual(VEHICLES['union-tactical'].height,VEHICLES['union-sentry'].height);assert.ok(VEHICLES['union-tactical'].weapons.includes('P2MEC'));
 assert.ok(world.scene.getMeshByName('start-left-cliff'));assert.equal(sheridan.root.rotation.y,s.units.find(u=>u.id==='sheridan')!.yaw);engine.dispose();
});

test('selected command facility has a building hologram, projects onto the HUD, and shares its scene bounds',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const {facilityHologramSvg}=await import('./facility-hologram.ts');const {missionMap}=await import('./mission-map.ts');
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),s=new Simulation('Easy',MISSION_3_3),command=s.facilities.find(f=>f.facilityType==='command')!;
 s.mounted!.x=-700;s.mounted!.z=command.z;s.mounted!.yaw=-Math.PI/2;s.mounted!.aim=-Math.PI/2;s.pitch=s.targetElevation(command);s.selected=command.id;
 const world=new World({} as HTMLCanvasElement,s,engine);world.mode=0;world.update(0);assert.ok(world.projectTarget(command).visible);
 const root=world.scene.getTransformNodeByName(`facility-${command.id}`)!;assert.equal(root.position.x,command.x);assert.equal(root.position.z,command.z);
 const mesh=root.getChildMeshes().find(item=>item.name==='command-center')!;assert.equal(mesh.metadata.facilityId,command.id);
 assert.ok(root.getChildMeshes().some(item=>item.name==='scorp-hq-pyramid-roof'));assert.equal(world.scene.getMeshByName('command-center-roof-turret'),null);
 assert.ok(facilityHologramSvg('command').includes('司令部ホログラム'));assert.ok(missionMap(s,'ja').includes('司令部ホログラム'));engine.dispose();
});

test('every facility kind has a named hologram label',async()=>{
 const {FACILITY_NAMES}=await import('../simulation/facilities.ts');const {facilityHologramSvg}=await import('./facility-hologram.ts');
 for(const [kind,name] of Object.entries(FACILITY_NAMES))assert.ok(facilityHologramSvg(kind as FacilityType).includes(`${name}ホログラム`),kind);
});

test('player and Scorp infantry keep a smooth eight-head silhouette with longer legs, a compact torso and grounded boots',async()=>{
 const {SOLDIER_PROPORTIONS}=await import('./renderer.ts');const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const sim=new Simulation(),enemy=makeUnit('scorp-person','scorp-asv',30,0,true);sim.units.push(enemy);const person=sim.forceEject(enemy,'destruction')!,world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);
 for(const id of ['player',person.id]){const rig=world.soldierRigs.get(id)!,meshes=rig.root.getChildMeshes();meshes.forEach(mesh=>mesh.computeWorldMatrix(true));const head=meshes.find(m=>m.name==='soldier-head')!,headSize=head.getBoundingInfo().boundingBox.extendSizeWorld.y*2;
  const top=Math.max(...meshes.map(m=>m.getBoundingInfo().boundingBox.maximumWorld.y)),bottom=Math.min(...meshes.map(m=>m.getBoundingInfo().boundingBox.minimumWorld.y));assert.ok(Math.abs((top-bottom)/headSize-8)<1e-5);assert.ok(Math.abs(top-bottom-SOLDIER_PROPORTIONS.height)<1e-5);assert.ok(Math.abs(bottom-rig.root.position.y)<1e-5);assert.ok(rig.legs.every(leg=>leg.position.y>SOLDIER_PROPORTIONS.height/2));assert.ok(head.getTotalVertices()>100);
  const body=meshes.find(m=>m.name==='soldier-body')!,pelvis=meshes.find(m=>m.name==='soldier-pelvis')!;
  const bodyBounds=body.getBoundingInfo().boundingBox,pelvisBounds=pelvis.getBoundingInfo().boundingBox;
  assert.ok(bodyBounds.maximumWorld.y-bodyBounds.minimumWorld.y<3*headSize);
  assert.ok(Math.abs(bodyBounds.minimumWorld.y-pelvisBounds.maximumWorld.y)<.02);
  assert.equal((head.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseTexture,null);
 }
 const scorpRig=world.soldierRigs.get(person.id)!;assert.ok(scorpRig.root.getChildMeshes().some(m=>m.name==='scorp-chest-emblem'));assert.ok(scorpRig.root.getChildMeshes().some(m=>m.name==='scorp-claw'));
 engine.dispose();
});
test('destroyed fixed tower leaves a permanent wreck after flames expire while normal wrecks vanish, and retry clears it',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation('Easy',MISSION_3_3),world=new World({} as HTMLCanvasElement,sim,engine),tower=sim.units.find(u=>u.kind==='scorp-rocket-tower')!,vehicle=sim.units[1];
 sim.damage(tower,9999);sim.damage(vehicle,9999);for(const event of sim.events)world.event(event);world.update(.1);assert.ok(world.destructions.has(tower.id));assert.ok(world.scene.getMeshByName('vehicle-flame'));world.update(1);
 assert.equal(world.rigs.has(tower.id),false);assert.ok(world.wreckRigs.has(tower.id));assert.ok(world.destructions.get(tower.id)!.flames.some(flame=>flame.position.y+flame.scaling.y*.5>2.4));assert.equal(world.wreckRigs.has(vehicle.id),false);const wreck=world.wreckRigs.get(tower.id)!;assert.equal(wreck.metadata.sourceUnitId,tower.id);world.update(20);assert.equal(world.destructions.size,0);assert.equal(world.wreckRigs.get(tower.id),wreck);assert.ok(world.scene.getMeshByName('facility-wreck-base'));
 world.reset(new Simulation('Easy',MISSION_3_3));assert.equal(world.wreckRigs.size,0);assert.equal(world.scene.getMeshByName('facility-wreck-base'),null);assert.ok(world.rigs.has(tower.id));engine.dispose();
});

test('Merc snowfield renders snow and solid right-hand terrain; switching missions clears snow resources',async()=>{
 const {MISSION_2_4}=await import('../content/missions/mission-2-4.ts');const sim=new Simulation('Easy',MISSION_2_4),engine=new NullEngine({renderWidth:1200,renderHeight:800,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);world.update(.016);
 assert.equal(world.mode,0);assert.ok(world.scene.getMaterialByName('snow')?.getActiveTextures().length);assert.ok(world.scene.getMaterialByName('snow-mountain'));assert.ok(world.scene.getMeshByName('snow-right-wall'));assert.equal(world.scene.getMeshByName('scrub'),null);assert.equal(world.scene.getMeshByName('valley-shrub'),null);
 const u=sim.mounted!;sim.move(u,Math.PI/2,145);assert.ok(u.x<89);sim.move(u,0,40);assert.ok(Math.abs(u.z-40)<1e-8);
 const count=world.scene.meshes.length;world.reset(new Simulation('Easy',MISSION_2_4));world.update(.016);assert.equal(world.scene.meshes.length,count);
 world.reset(new Simulation());world.update(.016);assert.equal(world.scene.getMeshByName('snow-right-wall'),null);assert.equal(world.scene.getMaterialByName('snow'),null);assert.ok(world.scene.getMaterialByName('sand'));engine.dispose();
});

test('DASY is a red machine gun and RAID is a slender red laser for either side',async()=>{
 const {MISSION_2_4}=await import('../content/missions/mission-2-4.ts');const {LinesMesh}=await import('@babylonjs/core/Meshes/linesMesh.js');const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation('Easy',MISSION_2_4),world=new World({} as HTMLCanvasElement,sim,engine);
 const own=sim.mounted!,enemy=makeUnit('enemy','merc-tactical',30,50,true,{weapons:['RAID']});sim.units.push(enemy);
 for(const unit of [own,enemy]){world.event({type:'shot',unit,from:{x:unit.x,z:unit.z},to:{x:unit.x,z:unit.z+80},weapon:'DASY'});const effect=world.effects.filter(e=>e.mesh.name==='bullet-tracer').at(-1)!,tracer=effect.mesh,paintTracer=tracer.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paintTracer.emissiveColor.r>.9&&paintTracer.emissiveColor.g<.2);assert.equal(tracer.metadata.visual,'dashed-mg-tracer');assert.ok(tracer.metadata.segments>1);assert.equal(effect.duration,.16);assert.equal(effect.velocity,undefined);const flash=world.effects.filter(e=>e.mesh.name==='muzzle-flash').at(-1)!.mesh;const paint=flash.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paint.emissiveColor.r>.9&&paint.emissiveColor.g<.2);}
 for(const unit of [own,enemy]){sim.mounted=unit;unit.cooldown=0;sim.fire(unit===own?3:1);assert.equal(sim.missiles.at(-1)?.weapon,'RAID');assert.equal(sim.missiles.at(-1)?.owner,unit.id);world.update(.016);const bolt=world.scene.meshes.filter(m=>m.metadata?.weapon==='RAID').at(-1)!;assert.ok(bolt);assert.equal(bolt.billboardMode,0);const bounds=bolt.getBoundingInfo().boundingBox.extendSize;assert.ok(bounds.y/Math.max(bounds.x,bounds.z)>10);assert.ok(!bolt.getClassName().includes('Lines'));}
 assert.ok(!world.scene.meshes.some(m=>m.name==='missile-body'));engine.dispose();
});

test('Merc RAID starts below the cockpit at its chin muzzle and charge recovers after firing',async()=>{
 const {MISSION_2_4}=await import('../content/missions/mission-2-4.ts');const sim=new Simulation('Easy',MISSION_2_4),u=sim.mounted!,engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);
 u.yaw=Math.PI/2;u.aim=Math.PI/2;sim.tick(.016,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false,fire3:true});const shot=sim.events.find(e=>e.type==='shot'&&e.weapon==='RAID')!;assert.ok(shot?.position);assert.ok(shot.position.y<sim.eyeHeight-1);assert.ok(shot.position.x>u.x+2);assert.ok(Math.abs(shot.position.z-u.z)<1e-6);assert.ok(u.laserCharge<.1);
 world.update(.016);const barrel=world.scene.getMeshByName('raid chin barrel')!;barrel.computeWorldMatrix(true);assert.equal(barrel.metadata.bodyPart,'hull');assert.ok(barrel.getAbsolutePosition().y<sim.eyeHeight-1);
 for(let i=0;i<120;i++)sim.tick(1/60,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});assert.equal(u.laserCharge,1);engine.dispose();
});

test('player boarding from either external view enters cockpit; ally boarding does not change the player view',async()=>{
 const {toggleCamera}=await import('./camera-mode.ts');
 for(const external of [1,2]){
  const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);
  world.mode=external;sim.human={...MISSION.vehicle};assert.ok(sim.board());for(const event of sim.events)world.event(event);world.update(0);assert.equal(world.mode,0);assert.equal(world.rigs.get(sim.mounted!.id)!.root.isEnabled(),false);
  world.mode=toggleCamera(world.mode,'rear');assert.equal(world.mode,2);const enemy=sim.units[1],soldier=sim.forceEject(enemy)!;world.event({type:'board',unit:enemy,soldier});assert.equal(world.mode,2);engine.dispose();
 }
});
test('passenger boarding enters first person and mounted mission starts override external defaults',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts'),{unionTacticalCockpitShellSvg}=await import('./union-tactical-cockpit.ts');
 const def=structuredClone(MISSION_3_3);def.initialView='external-diagonal';const sim=new Simulation('Easy',def),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);
 assert.equal(world.mode,0);sim.eject('ground');const carrier=sim.units.find(u=>u.kind==='scorp-asv')!;sim.mission.friendlyFactions=['union','scorp'];carrier.iff=sim.iff;sim.units=[carrier];sim.human={x:carrier.x,z:carrier.z};world.mode=1;sim.events=[];assert.ok(sim.board());assert.equal(sim.passenger,carrier);for(const event of sim.events)world.event(event);world.update(0);assert.equal(world.mode,0);assert.equal(world.rigs.get(carrier.id)!.root.isEnabled(),false);
 const shell=unionTacticalCockpitShellSvg();assert.ok(shell.includes('assets/cockpits/union-tactical-reference.png'));assert.ok(shell.includes('tactical-metal-mask'));assert.ok(shell.includes('tactical-holo-grid'));engine.dispose();
});

test('projectile machine guns draw a thin moving red line for both player and AI',()=>{
 for(const {weapon,chassis,remaining} of [{weapon:'TCREAP',chassis:'union-asv',remaining:299},{weapon:'3cREAP',chassis:'union-aip',remaining:219},{weapon:'zWASP',chassis:'scorp-tactical',remaining:999}] as const)for(const ai of [false,true]){
  const sim=new Simulation(),unit=makeUnit('reap',chassis,0,ai?40:0,ai,{weapons:[weapon],faction:ai?'scorp':'union'});sim.units=[unit];sim.human={x:0,z:ai?0:-5};unit.yaw=unit.aim=ai?Math.PI:0;unit.spec.speed=0;
  const energy=unit.energy;if(ai){unit.alert=true;sim.tick(.01,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});}else{sim.human={x:0,z:0};sim.board();sim.fire(1);}
  const projectile=sim.missiles.find(p=>p.weapon===weapon)!;assert.ok(projectile,`${weapon} ${ai?'AI':'player'}`);assert.equal(unit.energy,energy);assert.equal(unit.ammunition[weapon],remaining);
  const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);
  const bolt=world.scene.meshes.find(m=>m.metadata?.weapon===weapon)!;assert.ok(bolt);assert.equal(bolt.getClassName(),'Mesh');assert.equal(bolt.billboardMode,0);assert.equal(bolt.metadata.visual,'dashed-mg-tracer');assert.ok(bolt.metadata.segments>1);assert.equal(world.scene.getMeshByName('laser-white-core'),null);assert.equal(world.scene.getMeshByName('rocket-smoke'),null);engine.dispose();
 }
});

test('tower survivor remains enabled and above ground outside the rendered wreck after landing',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const def=structuredClone(MISSION_3_3);def.units=[{id:'own',kind:'union-asv',x:0,z:0,pilot:false},{id:'tower',kind:'scorp-rocket-tower',x:0,z:65,pilot:true}];def.assignedUnitId='own';def.startMountedUnitId='own';def.companions=[];def.minefields=[];def.base=undefined;def.rocks=[];def.terrain.cliffs=[];
 const sim=new Simulation('Easy',def),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);sim.damage(sim.units[1],9999);for(const e of sim.events)world.event(e);sim.events=[];
 for(let i=0;i<200;i++)sim.tick(1/60,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});world.update(3.34);const soldier=sim.soldiers[0],rig=world.soldierRigs.get(soldier.id)!;
 assert.equal(soldier.flight,null);assert.equal(rig.root.isEnabled(),true);assert.equal(rig.root.position.y,0);assert.ok(Math.abs(rig.root.position.x)>6);assert.ok(world.wreckRigs.has('tower'));engine.dispose();
});

test('a deck lifts the rocket tower onto its top and is not a shot obstacle',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');
 const def=structuredClone(MISSION_3_3);
 def.units=[{id:'own',kind:'union-assault',x:0,z:0,pilot:true},{id:'tower',kind:'scorp-rocket-tower',x:0,z:0,pilot:true}];
 def.assignedUnitId='own';def.startMountedUnitId='own';def.companions=[];def.objectives=[];def.completionEnabled=false;def.base=undefined;def.rocks=[];def.minefields=[];def.terrain.peaks=[];def.terrain.biome='volcanic';
 def.terrain.cliffs=[{id:'deck',x:0,z:0,width:40,depth:40,height:36,surface:'deck'}];
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation('Easy',def),world=new World({} as HTMLCanvasElement,sim,engine);
  const tower=sim.units.find(unit=>unit.id==='tower')!,deck=world.scene.getMeshByName('deck')!,paint=deck.material as StandardMaterial,ground=world.scene.getMaterialByName('volcanic-ground') as StandardMaterial;
  assert.equal(tower.hoverHeight,36);assert.equal(sim.mounted!.hoverHeight,36);
  assert.equal(sim.terrainObstacles.some(obstacle=>'surface' in obstacle&&obstacle.surface==='deck'),false);
  world.update(0);
  assert.equal(deck.position.y,18);assert.equal(deck.metadata?.terrainDeck,'deck');assert.equal(paint.name,'map-deck');
  assert.ok(ground.diffuseTexture);assert.equal(paint.diffuseTexture,ground.diffuseTexture);
  assert.equal(world.rigs.get('tower')!.root.position.y,36);assert.equal(world.rigs.get('own')!.root.position.y,36);
  sim.mounted!.x=80;sim.tick(1/60,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});world.update(0);
  assert.equal(sim.mounted!.hoverHeight,0);assert.equal(world.rigs.get('own')!.root.position.y,0);
  assert.equal(tower.hoverHeight,36);assert.equal(world.rigs.get('tower')!.root.position.y,36);
 }finally{engine.dispose();}
});

test('Union Sentry has a low central cabin and high M-shaped shoulders with matching fixed hit regions',async()=>{
 const {VEHICLE_SHAPES}=await import('../content/vehicle-shapes.ts'),{intersectParts}=await import('../simulation/parts.ts');
 const s=new Simulation(),u=s.units[0],shape=VEHICLE_SHAPES['union-sentry'];
 s.units=[u];const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,s,engine);
 world.update(0);const rig=world.rigs.get(u.id)!,cabin=rig.parts.cockpit.meshes.find(m=>m.name==='cockpit')!,pod=rig.parts.rightLeg.meshes.find(m=>m.name==='prowler shoulder armor')!;
 cabin.computeWorldMatrix(true);pod.computeWorldMatrix(true);
 assert.ok(pod.getAbsolutePosition().y>cabin.getAbsolutePosition().y+1.5);const gun=rig.parts.rightWeapon.meshes.find(m=>m.name==='barrel')!;gun.computeWorldMatrix(true);assert.ok(gun.getAbsolutePosition().y<cabin.getAbsolutePosition().y-shape.cockpit.h/2);
 assert.equal(world.scene.getMeshByName('shoulder bridge'),null);
 assert.equal(rig.parts.hull.meshes.filter(m=>m.name==='prowler diagonal brace').length,2);
 const y=shape.upperLeg.y,x=u.x+shape.legX;
 assert.equal(intersectParts(u,{x,y,z:u.z+10},{x,y,z:u.z-10})?.part,'rightLeg');
 u.aim=Math.PI/2;world.update(0);assert.equal(rig.torso.rotation.y,0);
 assert.equal(intersectParts(u,{x,y,z:u.z+10},{x,y,z:u.z-10})?.part,'rightLeg');
 s.human={x:u.x,z:u.z};s.board();assert.ok(s.eyeHeight<cabin.getAbsolutePosition().y+shape.cockpit.h/2);engine.dispose();
});

test('Union infantry wears white from helmet to boots and death produces temporary red blood instead of a blast',()=>{
 const sim=new Simulation();sim.units=[];const soldier=sim.forceEject(makeUnit('white','union-sentry',0,25,true))!;soldier.flight=null;
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);
 const merc=sim.forceEject(makeUnit('merc','merc-sentry',4,25,true))!;merc.flight=null;world.update(0);const mercRig=world.soldierRigs.get(merc.id)!;const mercFace=(mercRig.root.getChildMeshes().find(m=>m.name==='soldier-head')!.material as any).diffuseColor;assert.ok(mercFace.b<.7&&mercFace.r>mercFace.b);
 const rig=world.soldierRigs.get(soldier.id)!;
 for(const name of ['soldier-helmet','soldier-head','soldier-body','soldier-hand','soldier-boot']){const mesh=rig.root.getChildMeshes().find(m=>m.name===name)!;const color=(mesh.material as any).diffuseColor;assert.ok(color.r>.85&&color.g>.85&&color.b>.85,name);}
 const visor=rig.root.getChildMeshes().find(m=>m.name==='soldier-visor')!;assert.ok((visor.material as any).diffuseColor.r<.2);assert.ok(rig.root.getChildMeshes().some(m=>m.name==='union-chest-stripe'));
 world.event({type:'soldier-death',soldier,position:{x:soldier.x,y:1,z:soldier.z}});const blood=world.scene.meshes.filter(m=>m.name==='infantry-blood');assert.equal(blood.length,16);assert.equal(world.scene.meshes.filter(m=>m.name==='blast').length,0);
 const red=(blood[0].material as any).diffuseColor;assert.ok(red.r>red.g*4);world.update(.7);assert.ok(blood.every(m=>m.isDisposed()));engine.dispose();
});

test('infantry has articulated knees and runs only when its actual position changes, preserving the pose while paused',()=>{
 const sim=new Simulation();sim.units=[];sim.mission.base=undefined;sim.mission.rocks=[];sim.mission.terrain.cliffs=[];sim.human={x:0,z:0};
 const person=sim.forceEject(makeUnit('standing','merc-sentry',5,5,true))!;person.flight=null;person.alert=true;
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);
 const hero=world.soldierRigs.get('player')!,npc=world.soldierRigs.get(person.id)!;assert.equal(hero.knees.length,2);assert.equal(hero.ankles[0].parent,hero.knees[0]);assert.equal(hero.knees[0].parent,hero.legs[0]);
 sim.human.z+=.4;world.update(.1);assert.ok(hero.knees.some(k=>k.rotation.x>.5));assert.ok(hero.arms.some(a=>Math.abs(a.rotation.x)>.1));assert.ok(hero.upper.rotation.x>0);assert.ok(npc.knees.every(k=>k.rotation.x===0));
 const pose=hero.knees.map(k=>k.rotation.x);world.update(0);assert.deepEqual(hero.knees.map(k=>k.rotation.x),pose);world.update(.1);assert.ok(hero.knees.every(k=>k.rotation.x===0));assert.equal(hero.upper.rotation.x,0);
 person.z+=.35;world.update(.1);assert.ok(npc.knees.some(k=>k.rotation.x>.5));
 sim.toggleKneeling();world.update(.1);assert.equal(hero.upper.position.y,-.38);assert.ok(hero.knees[0].rotation.x>1.5);assert.equal(hero.root.rotation.x,0);
 sim.toggleProne();person.prone=true;world.update(.1);assert.equal(hero.root.rotation.x,Math.PI/2);assert.equal(npc.root.rotation.x,Math.PI/2);assert.equal(hero.upper.position.y,0);
 engine.dispose();
});
test('Union Tactical slender legs leave a narrower hit region with higher hips while other Tactical chassis retain their proportions',async()=>{
 const {intersectParts}=await import('../simulation/parts.ts'),{VEHICLE_SHAPES}=await import('../content/vehicle-shapes.ts');const u=makeUnit('slender','union-tactical',0,0,false),shape=VEHICLE_SHAPES['union-tactical'];
 assert.equal(intersectParts(u,{x:shape.legX,y:1,z:4},{x:shape.legX,y:1,z:-4})?.part,'rightLeg');assert.equal(intersectParts(u,{x:shape.legX+.72,y:1,z:4},{x:shape.legX+.72,y:1,z:-4}),null);
 assert.equal(intersectParts(u,{x:shape.legX,y:4,z:4},{x:shape.legX,y:4,z:-4})?.part,'rightLeg');assert.ok(!('legScale' in VEHICLE_SHAPES['merc-tactical']));assert.ok(!('legScale' in VEHICLE_SHAPES['scorp-tactical']));
});

test('FIL-30 is a slender red projectile like RAID, with no diamond or billboard for player and AI units',()=>{
 const sim=new Simulation(),own=sim.units[0],enemy=makeUnit('fil-enemy','union-sentry',30,60,true);sim.units=[own,enemy];sim.human={x:own.x,z:own.z};sim.board();
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);
 for(const unit of [own,enemy]){sim.mounted=unit;unit.cooldown=0;sim.fire(2);world.update(0);const bolt=world.scene.meshes.filter(m=>m.metadata?.weapon==='FIL-30').at(-1)!;assert.ok(bolt);assert.equal(bolt.metadata.visual,'slender-laser');assert.equal(bolt.billboardMode,0);const bounds=bolt.getBoundingInfo().boundingBox.extendSize;assert.ok(bounds.y>bounds.x*10);assert.ok(world.scene.getMeshByName('slender-laser-core'));}
 assert.equal(world.scene.getMeshByName('laser-white-core'),null);engine.dispose();
});

test('Merc ground infantry use blue, white, black and gray for enemy pilots and the Merc player independently of IFF',async()=>{
 const {MISSION_2_4}=await import('../content/missions/mission-2-4.ts'),{MERC_INFANTRY_PALETTE}=await import('../content/infantry.ts');
 const sim=new Simulation('Easy',MISSION_2_4);sim.eject('ground');const enemy=makeUnit('merc-palette','merc-sentry',8,0,true);enemy.iff='2620';sim.units.push(enemy);const pilot=sim.forceEject(enemy)!;
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);
 for(const id of ['player',pilot.id]){const rig=world.soldierRigs.get(id)!;assert.equal(rig.root.metadata.faction,'merc');const meshes=rig.root.getChildMeshes();
  const tint=(name:string)=>(meshes.find(m=>m.name===name)!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor.toHexString().toLowerCase();
  assert.equal(tint('soldier-body'),MERC_INFANTRY_PALETTE.blue);assert.equal(tint('merc-white-chest'),MERC_INFANTRY_PALETTE.white);assert.equal(tint('soldier-boot'),MERC_INFANTRY_PALETTE.boot);assert.equal(tint('soldier-belt'),MERC_INFANTRY_PALETTE.gray);assert.equal(tint('soldier-head'),MERC_INFANTRY_PALETTE.face);assert.equal(tint('merc-shin-chevron'),MERC_INFANTRY_PALETTE.chevron);assert.equal(tint('soldier-hand'),MERC_INFANTRY_PALETTE.black);
 }
 assert.equal(pilot.flight,null);engine.dispose();
});


test('EGGER has no gas cloud or explosion and keeps cabin deaths hidden',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 const def=structuredClone(MISSION);def.footSecondaryWeapon='EGGER';def.completionEnabled=false;def.rocks=[];
 const sim=new Simulation('Easy',def);sim.units=[makeUnit('cabin','union-asv',0,40,true)];sim.iff=sim.units[0].iff;sim.human={x:0,z:0};sim.pitch=Math.atan2(2-sim.eyeHeight,40);sim.fire(2);
 const world=new World({} as HTMLCanvasElement,sim,engine);for(const event of sim.events)world.event(event);sim.events=[];world.update(.05);assert.equal(world.missileRigs.size,1);assert.equal(world.scene.getMeshByName('rocket-smoke'),null);
 for(let frame=0;frame<60;frame++){sim.tick(1/60,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});for(const event of sim.events)world.event(event);sim.events=[];world.update(1/60);}
 const person=sim.soldiers[0];assert.equal(person.alive,false);assert.equal(world.soldierRigs.get(person.id)!.root.isEnabled(),false);assert.equal(world.scene.getMeshByName('gas-cloud'),null);assert.equal(world.effects.length,0);engine.dispose();
});

test('mission completion shows a high diagonal camera and the player rig, overriding cockpit aim; reset restores normal view',()=>{
 for(const mounted of [false,true]){
  const sim=new Simulation();if(mounted){sim.human={...sim.units[0]};sim.board();}sim.pitch=-1;const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);world.mode=0;world.completionTime=0;world.update(0);
  const p=sim.player,camera=world.camera.position,look=world.camera.getTarget(),horizontal=Math.hypot(camera.x-p.x,camera.z-p.z);assert.ok(camera.y-look.y>horizontal*1.5);assert.ok(Math.abs(camera.x-p.x)>5);assert.ok(Math.abs(camera.z-p.z)>5);assert.ok(Math.abs(look.x-p.x)<1e-4&&Math.abs(look.z-p.z)<1e-4);
  assert.equal(mounted?world.rigs.get(sim.mounted!.id)!.root.isEnabled():world.soldierRigs.get('player')!.root.isEnabled(),true);const initial=camera.clone();world.completionTime=3;world.update(.02);assert.ok(!world.camera.position.equals(initial));world.reset(new Simulation());assert.equal(world.completionTime,null);engine.dispose();
 }
});


test('entering a building hides its exterior and the player, resets to first person and exits outside',async()=>{
 const {MISSION_3_3}=await import('../content/missions/mission-3-3.ts');const sim=new Simulation('Easy',MISSION_3_3),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);
 sim.eject('ground');const command=sim.facilities.find(f=>f.facilityType==='command')!,root=world.scene.getTransformNodeByName(`facility-${command.id}`)!;assert.ok(root.getChildMeshes().length>0);assert.ok(root.parent);
 sim.human={x:command.x+command.width/2+1,z:command.z};assert.ok(sim.board());world.mode=2;world.event(sim.events.at(-1)!);assert.equal(world.mode,0);world.update(0);assert.equal(root.isEnabled(),false);assert.equal(world.soldierRigs.get('player')!.root.isEnabled(),false);assert.equal(world.camera.position.y,sim.eyeHeight);
 sim.eject();world.update(0);assert.equal(root.isEnabled(),true);assert.ok(sim.human.x>command.x+command.width/2+4);assert.equal(sim.flight,null);assert.equal(world.camera.position.y,1.7);
 world.reset(new Simulation());assert.equal(world.scene.getTransformNodeByName(`facility-${command.id}`),null);engine.dispose();
});


test('machine guns remain red and dashed in cockpit view, stop at the hit point, and fade without moving through cover',()=>{
 for(const [kind,weapon] of [['union-sentry','FLECH'],['merc-tactical','DASY'],['scorp-asv','zWASP']] as const){
  const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation(),unit=makeUnit('own',kind,0,18,false,{weapons:[weapon]});sim.units=[unit];sim.human={x:0,z:18};sim.board();const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=0;world.update(0);
  world.event({type:'shot',unit,weapon,from:{x:0,y:4,z:20},to:{x:0,y:sim.eyeHeight,z:60}});
  const effect=world.effects.find(e=>e.mesh.metadata?.visual==='dashed-mg-tracer')!,mesh=effect.mesh;assert.ok(mesh);assert.ok(mesh.getVerticesData('position')!.every((n,i)=>i%3!==2||n<=60.04));assert.equal(effect.velocity,undefined);const paint=mesh.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.equal(paint.disableLighting,true);assert.equal(paint.fogEnabled,false);assert.ok(paint.emissiveColor.r>.9);const position=mesh.position.clone();world.update(.1);assert.ok(mesh.isEnabled());assert.ok(mesh.visibility>0);assert.ok(mesh.position.equals(position));world.update(.07);assert.ok(mesh.isDisposed());engine.dispose();
 }
});

test('Scorp Tactical twin RAID models share the simulated under-cockpit muzzle locations',()=>{
 const engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation(),u=makeUnit('own','scorp-tactical',0,18,false);sim.units=[u];sim.human={x:0,z:18};sim.board();const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);sim.fire(1);
 const barrels=world.scene.meshes.filter(m=>m.name==='scorp raid chin barrel');assert.equal(barrels.length,2);for(const barrel of barrels){barrel.computeWorldMatrix(true);const bounds=barrel.getBoundingInfo().boundingBox;assert.ok(sim.missiles.some(bolt=>Math.abs(bolt.x-bounds.centerWorld.x)<1e-5&&Math.abs(bolt.y-bounds.centerWorld.y)<1e-5&&Math.abs(bolt.z-bounds.maximumWorld.z)<1e-5));}engine.dispose();
});

test('Scorp Tactical has low paired arms, a small head and a connected rear shell',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),sim=new Simulation(),u=makeUnit('td','scorp-tactical',0,18,false);sim.units=[u];const world=new World({} as HTMLCanvasElement,sim,engine),rig=world.rigs.get('td')!,meshes=rig.root.getChildMeshes();
 const head=meshes.find(m=>m.name==='td silver head')!,arms=meshes.filter(m=>m.name==='td upper arm'),backs=meshes.filter(m=>m.name==='td rear ochre plate');
 assert.ok(head&&head.metadata.bodyPart==='cockpit');assert.equal(arms.length,2);assert.equal(backs.length,1);assert.ok(arms.every(m=>m.metadata.bodyPart==='leftWeapon'||m.metadata.bodyPart==='rightWeapon'));assert.ok(arms.every(m=>m.position.y<head.position.y));assert.equal(meshes.filter(m=>m.name==='shoulder blue cap').length,0);
 assert.equal(meshes.filter(m=>m.name==='td blue chest').length,1);assert.equal(meshes.filter(m=>m.name==='td white claw').length,4);
 world.update(.016);assert.ok(rig.knees.every(knee=>knee.rotation.x<-.5));assert.equal(u.spec.torsoLimit,0);assert.equal(rig.torso.rotation.y,0);
 engine.dispose();
});

test('Scorp Tactical cockpit uses its photographed frame with live IFF and radar openings',async()=>{
 const {scorpTacticalCockpitShellSvg}=await import('./scorp-tactical-cockpit.ts');
 const shell=scorpTacticalCockpitShellSvg();
 assert.ok(shell.includes('assets/cockpits/scorp-td-hawk.png'));
 assert.ok(shell.includes('scorp-tactical-metal-mask'));
 assert.ok(!shell.includes('4033'));
});

test('Scorp Tactical and rocket tower holograms keep their distinct silhouettes and per-part damage colors',async()=>{
 const {hologramSvg}=await import('./hologram.ts');
 const td=hologramSvg('scorp-tactical');
 const tower=hologramSvg('scorp-rocket-tower');
 assert.notEqual(td,tower);
 assert.notEqual(td,hologramSvg('union-tactical'));
 assert.ok(td.includes('fill-opacity=".26"'));
 assert.ok(tower.includes('fill-opacity=".26"'));
 const damaged=hologramSvg('scorp-rocket-tower',{hull:1,cockpit:1,leftWeapon:.5,rightWeapon:1,leftLeg:1,rightLeg:.1});
 assert.match(damaged,/<path data-part="leftWeapon"[^>]*fill="#ffe000"/);
 assert.match(damaged,/<path data-part="rightLeg"[^>]*fill="#ff0000"/);
});

test('vehicle holograms snapshot turning at target selection and cockpit entry',async()=>{
 const {hologramSvg,HologramPoseSnapshots,updateHologramPose}=await import('./hologram.ts');
 const markup=hologramSvg('union-tactical');
 assert.ok(markup.includes('data-hologram-chassis'));assert.ok(markup.includes('data-hologram-torso'));
 const pose=()=>{
  const groups=new Map<string,Map<string,string>>(),root={querySelector(selector:string){return {setAttribute(name:string,value:string){if(!groups.has(selector))groups.set(selector,new Map());groups.get(selector)!.set(name,value);}};}} as unknown as ParentNode;
  return {root,get:(section:string)=>groups.get(`[data-hologram-${section}]`)?.get('transform')};
 };
 const own=makeUnit('own','union-tactical',0,0,true),target=makeUnit('target','darken-tactical',0,50,true),other=makeUnit('other','darken-tactical',0,60,true),selfHolo=pose(),targetHolo=pose(),snapshots=new HologramPoseSnapshots();
 own.yaw=.4;own.aim=.8;target.yaw=-.5;target.aim=.1;
 assert.deepEqual(snapshots.capture(target,own,true),{targetChanged:true,selfChanged:true});
 updateHologramPose(selfHolo.root,snapshots.self!.yaw,snapshots.self!.aim);updateHologramPose(targetHolo.root,snapshots.target!.yaw,snapshots.target!.aim);
 const initialSelf=selfHolo.get('chassis'),initialTarget=targetHolo.get('chassis'),initialTurret=targetHolo.get('torso');
 assert.notEqual(selfHolo.get('torso'),initialSelf);assert.notEqual(targetHolo.get('torso'),initialTarget);
 own.yaw=1.1;own.aim=1.4;target.yaw=.7;target.aim=1.2;
 assert.deepEqual(snapshots.capture(target,own,true),{targetChanged:true,selfChanged:true});
 assert.deepEqual(snapshots.self,{yaw:1.1,aim:1.4});assert.deepEqual(snapshots.target,{yaw:.7,aim:1.2});
 assert.deepEqual(snapshots.capture(target,own,true),{targetChanged:false,selfChanged:false});
 other.yaw=.9;other.aim=1.3;
 assert.deepEqual(snapshots.capture(other,own,true),{targetChanged:true,selfChanged:false});
 updateHologramPose(targetHolo.root,snapshots.target!.yaw,snapshots.target!.aim);
 assert.equal(targetHolo.get('chassis'),initialTarget);assert.equal(selfHolo.get('chassis'),initialSelf);assert.notEqual(targetHolo.get('torso'),initialTurret);
 snapshots.capture(other,own,false);assert.equal(snapshots.self,null);
 own.yaw=-.8;own.aim=-.4;other.yaw=-1;other.aim=-.6;
 assert.deepEqual(snapshots.capture(other,own,true),{targetChanged:true,selfChanged:true});
 updateHologramPose(selfHolo.root,snapshots.self!.yaw,snapshots.self!.aim);updateHologramPose(targetHolo.root,snapshots.target!.yaw,snapshots.target!.aim);
 assert.equal(selfHolo.get('chassis'),initialSelf);assert.deepEqual(snapshots.target,{yaw:-1,aim:-.6});
});

test('AIP and ASV keep their hull forward while only the gun assembly turns',()=>{
 const groups=new Map<string,string>();
 const holo={querySelector(selector:string){return {setAttribute(_name:string,value:string){groups.set(selector,value);}};}} as unknown as ParentNode;
 updateHologramPose(holo,.4,1.2);
 const chassis=groups.get('[data-hologram-chassis]'),turret=groups.get('[data-hologram-turret]');
 updateHologramPose(holo,1.4,2.2);
 assert.equal(groups.get('[data-hologram-chassis]'),chassis);
 assert.equal(groups.get('[data-hologram-turret]'),turret);
 updateHologramPose(holo,1.4,2.5);
 assert.notEqual(groups.get('[data-hologram-turret]'),turret);
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const sim=new Simulation(),kinds=['union-aip','merc-aip','scorp-asv','darken-asv'] as const;
  sim.units=kinds.map((kind,index)=>makeUnit(kind,kind,index*20,0,false));
  const world=new World({} as HTMLCanvasElement,sim,engine);
  for(const unit of sim.units){
   unit.yaw=.4;unit.aim=1.2;world.update(0);
   const rig=world.rigs.get(unit.id)!;
   const hull=rig.parts.hull.meshes.find(mesh=>mesh.name==='hull'||mesh.name==='union-center-hull'||mesh.name==='aip-diamond-platform'||mesh.name==='darken asv hull')!;
   const gun=rig.parts.leftWeapon.meshes.find(mesh=>mesh.name==='weapon pod'||mesh.name==='aip-gun'||mesh.name==='union-weapon-housing')!;
   assert.ok(hull&&gun,unit.kind);
   assert.equal(hull.parent?.name,'vehicle-body',unit.kind);
   assert.equal(gun.parent,rig.torso,unit.kind);
   assert.ok(Math.abs(rig.torso.rotation.y-.8)<1e-8,unit.kind);
   assert.equal((hull.parent as TransformNode).rotation.y,0,unit.kind);
   const svg=hologramSvg(unit.kind);
   assert.match(svg,/data-hologram-chassis>[\s\S]*data-part="hull"[\s\S]*data-part="cockpit"/);
   assert.match(svg,/data-hologram-turret>[\s\S]*data-part="leftWeapon"/);
  }
 }finally{engine.dispose();}
});

test('Merc Meson tower has a fixed pedestal, rotating head and one cannon; reset restores the defense scene',async()=>{
 const {MISSION_2_6}=await import('../content/missions/mission-2-6.ts');const sim=new Simulation('Easy',MISSION_2_6),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);
 sim.human={x:-80,z:210};sim.board();world.mode=1;sim.aimBy(.6);world.update(.016);const rig=world.rigs.get('defense-tower')!;assert.equal(rig.root.rotation.y,0);assert.ok(Math.abs(rig.torso.rotation.y-.6)<1e-8);assert.equal(rig.torso.getChildMeshes().filter(m=>m.name==='meson-cannon').length,1);assert.ok(world.scene.getMeshByName('meson-pedestal'));
 world.reset(new Simulation('Easy',MISSION_2_6));world.update(.016);assert.equal(world.mode,0);assert.equal(world.rigs.get('defense-tower')!.root.isEnabled(),true);engine.dispose();
});


test('GAUS30 renders a wider blue laser and blue impact smoke without an explosion',async()=>{
 const {MISSION_2_6}=await import('../content/missions/mission-2-6.ts');const sim=new Simulation('Easy',MISSION_2_6),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine);sim.human={x:-80,z:210};sim.board();sim.fire(1);for(const e of sim.events)world.event(e);world.update(.01);
 const bolt=world.scene.meshes.find(m=>m.metadata?.visual==='blue-laser')!;assert.ok(bolt);const paint=bolt.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paint.emissiveColor.b>paint.emissiveColor.r);assert.ok(world.missileRigs.get(sim.missiles[0].id)!.root.name.startsWith('laser-'));
 const size=bolt.getBoundingInfo().boundingBox.extendSize;assert.ok(size.x*2>=1.5);assert.ok(size.z/size.x>15);assert.ok(size.x/size.y>30);assert.equal(bolt.metadata.shape,'thin-plate');assert.equal(paint.emissiveColor.toHexString(),'#2015A6');assert.equal(world.scene.getMeshByName('muzzle-flash')!.material,paint);assert.ok(paint.emissiveColor.b>paint.emissiveColor.g*3);assert.ok(paint.emissiveColor.b>paint.emissiveColor.r*5);assert.equal(paint.disableLighting,true);assert.equal(paint.fogEnabled,false);assert.equal(world.scene.getMeshByName('meson-blue-core'),null);
 sim.missiles[0].z+=300;world.update(0);assert.ok(bolt.scaling.x>1);assert.equal(bolt.scaling.y,1);assert.equal(bolt.scaling.z,1);
 const before=world.scene.meshes.filter(m=>m.name==='impact-flash'||m.name==='impact-smoke').length;world.event({type:'impact',weapon:'GAUS30',position:{x:0,y:2,z:100}});assert.equal(world.scene.meshes.filter(m=>m.name==='impact-flash'||m.name==='impact-smoke').length,before);assert.equal(world.scene.meshes.filter(m=>m.name==='gaus-blue-smoke').length,5);const smokeMaterial=world.scene.getMeshByName('gaus-blue-smoke')!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(smokeMaterial.diffuseColor.b>smokeMaterial.diffuseColor.r);assert.equal(smokeMaterial.alpha,.5);assert.equal(world.scene.getMeshByName('gaus-blue-flash')!.material,paint);engine.dispose();
});


test('every hovering AIP casts a ground shadow that follows it and disappears after landing',()=>{
 const sim=new Simulation(),kinds=['union-aip','merc-aip','darken-aip','scorp-aip'] as const;
 sim.units=kinds.map((kind,i)=>makeUnit(`shadow-${kind}`,kind,i*20,20,true,{speed:0,ai:{detection:0}}));
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512}),world=new World({} as HTMLCanvasElement,sim,engine);
 try{
  world.update(0);
  for(const unit of sim.units){
   const shadow=world.aipShadows.get(unit.id)!;
   assert.ok(shadow&&shadow.isEnabled(),unit.kind);
   assert.equal(shadow.getChildMeshes().length,3);
   const outer=shadow.getChildMeshes().find(mesh=>mesh.name.endsWith('-0'))!;
   assert.equal(outer.getTotalVertices(),4);
   outer.computeWorldMatrix(true);
   const bounds=outer.getBoundingInfo().boundingBox,hull=VEHICLE_SHAPES[unit.kind].hull;
   assert.ok(Math.abs(bounds.maximumWorld.x-bounds.minimumWorld.x-hull.w)<.05,`${unit.kind} shadow width`);
   assert.ok(Math.abs(bounds.maximumWorld.z-bounds.minimumWorld.z-hull.d)<.05,`${unit.kind} shadow depth`);
   assert.equal(shadow.scaling.x,1);assert.equal(shadow.scaling.z,1);
   const paint=outer.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
   assert.ok(paint.diffuseColor.r<.05&&paint.diffuseColor.g<.05&&paint.diffuseColor.b<.05);
   assert.equal(shadow.position.x,unit.x);assert.equal(shadow.position.z,unit.z);
   assert.ok(shadow.position.y<world.rigs.get(unit.id)!.root.position.y,unit.kind);
   const rig=world.rigs.get(unit.id)!;rig.root.computeWorldMatrix(true);
   const lowest=()=>Math.min(...rig.root.getChildMeshes().map(mesh=>{mesh.computeWorldMatrix(true);return mesh.getBoundingInfo().boundingBox.minimumWorld.y;}));
   assert.ok(lowest()>2,`${unit.kind} cruise clearance ${lowest()}`);
   unit.x+=5;world.update(0);assert.equal(shadow.position.x,unit.x);
   const shape=VEHICLE_SHAPES[unit.kind].hull;unit.hoverHeight=-(unit.spec.height*.6+shape.y-shape.h/2);world.update(0);assert.equal(shadow.isEnabled(),false);
   assert.ok(Math.abs(lowest())<.05,`${unit.kind} landed tip ${lowest()}`);
  }
 }finally{engine.dispose();}
});

test('Merc Razor is a green diamond hovering close to the ground and shakes up and down quickly only above airflow speed',async()=>{
 const {MISSION_2_6}=await import('../content/missions/mission-2-6.ts');const sim=new Simulation('Easy',MISSION_2_6),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4}),world=new World({} as HTMLCanvasElement,sim,engine),aip=sim.units.find(u=>u.kind==='merc-aip')!;world.update(0);const rig=world.rigs.get(aip.id)!,base=rig.root.position.y;assert.ok(base>0&&base<2);
 const platform=world.scene.getMeshByName('aip-diamond-platform')!,paint=platform.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paint.diffuseColor.g>paint.diffuseColor.r&&paint.diffuseColor.g>paint.diffuseColor.b);assert.ok(platform.getTotalVertices()>0);const hullSize=platform.getBoundingInfo().boundingBox.extendSize;assert.ok(Math.abs(hullSize.x-3)<1e-6);assert.ok(Math.abs(hullSize.z-2.5)<1e-6);assert.equal(platform.getTotalVertices(),24);const canopy=world.scene.getMeshByName('aip-cockpit')!;assert.equal(canopy.metadata.bodyPart,'cockpit');
 aip.speed=AIP_HOVER_BOB_SPEED-.2;sim.time=.25;world.update(.01);assert.equal(rig.root.position.y,base);
 aip.speed=20;sim.time=.5;world.update(.01);const up=rig.root.position.y;sim.time=1.5;world.update(.01);assert.ok(Math.abs(up-rig.root.position.y)>.1);assert.ok(Math.abs(rig.root.position.y-base)<.42);
 let low=Infinity,high=-Infinity;for(let step=0;step<=8;step++){sim.time=step*.05;world.update(.01);const y=rig.root.position.y;low=Math.min(low,y);high=Math.max(high,y);}
 assert.ok(high-low>.3,`moving AIP shake span ${high-low}`);
 aip.speed=0;world.update(0);assert.equal(rig.root.position.y,base);engine.dispose();
});


test('Meson reference cockpit keeps only its frame while live tower instruments survive boarding and camera changes',async()=>{
 const {mesonCockpitShellSvg}=await import('./meson-cockpit.ts');
 const {MISSION_2_6}=await import('../content/missions/mission-2-6.ts');
 const sim=new Simulation('Easy',MISSION_2_6),engine=new NullEngine({renderWidth:1280,renderHeight:720,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  sim.human={x:-80,z:210};assert.ok(sim.board());assert.equal(sim.mounted!.kind,'merc-meson-tower');
  const world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);assert.equal(world.rigs.get(sim.mounted!.id)!.root.isEnabled(),false);
  world.mode=2;world.update(0);assert.equal(world.rigs.get(sim.mounted!.id)!.root.isEnabled(),true);world.mode=0;world.update(0);assert.equal(world.rigs.get(sim.mounted!.id)!.root.isEnabled(),false);
  const shell=mesonCockpitShellSvg();assert.ok(shell.includes('merc-mison-guard-tower.png'));assert.ok(shell.includes('viewBox="0 0 1650 952"'));assert.ok(shell.includes('maskUnits="userSpaceOnUse"'));assert.ok(shell.includes('fill="black"'));
  sim.eject('ground');world.update(0);assert.equal(sim.mounted,null);assert.equal(world.renderError,null);
 }finally{engine.dispose();}
});

test('2-6 renders the blue Merc pyramid fortress, a power plant and a named Latlon array to the right of the towers',async()=>{
 const {MISSION_2_6}=await import('../content/missions/mission-2-6.ts');const {facilityHologramSvg}=await import('./facility-hologram.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_2_6),engine);world.update(0);
  const fortress=world.scene.getMeshByName('citadel-pyramid')!,plant=world.scene.getMeshByName('power-plant')!,comm=world.scene.getMeshByName('latlon-comm-array')!;
  assert.ok(fortress.position.z>plant.position.z&&plant.position.z>comm.position.z);
  assert.ok(fortress.getBoundingInfo().boundingBox.extendSizeWorld.x>0);
  assert.equal((fortress.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor.toHexString(),'#334F9B');
  assert.ok(world.scene.getMeshByName('latlon-transmitter-band'));assert.ok(facilityHologramSvg('comm-array').includes('Latlon通信基地'));
 }finally{engine.dispose();}
});

test('Z diagonal view frames the subject farther away and more from the side while rear view stays behind',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation(),world=new World({} as HTMLCanvasElement,sim,engine);
  for(const mounted of [false,true]){
   if(mounted){const unit=sim.units[0];unit.pilot=false;sim.human={x:unit.x,z:unit.z};assert.ok(sim.board());}
   for(const yaw of [0,.8]){
    if(sim.mounted)sim.mounted.yaw=sim.mounted.aim=yaw;else sim.humanYaw=yaw;
    world.mode=2;world.update(0);const rear=world.camera.position.clone(),position={...sim.player};
    world.mode=1;world.update(0);const diagonal=world.camera.position,dx=diagonal.x-position.x,dz=diagonal.z-position.z;
    const behind=-(dx*Math.sin(yaw)+dz*Math.cos(yaw)),side=dx*Math.cos(yaw)-dz*Math.sin(yaw);
    assert.ok(Math.hypot(dx,dz)>Math.hypot(rear.x-position.x,rear.z-position.z)*1.1);
    assert.ok(side/behind>.65,'view should show more of the subject side');assert.equal(diagonal.y,rear.y);
    assert.ok(Math.abs((rear.x-position.x)*Math.cos(yaw)-(rear.z-position.z)*Math.sin(yaw))<1e-8);
   }
  }
 }finally{engine.dispose();}
});

test('Meson shots have no tower or camera recoil and the ribbon faces rear and diagonal cameras',async()=>{
 const {Vector3}=await import('@babylonjs/core/Maths/math.vector.js');
 const {MISSION_2_6}=await import('../content/missions/mission-2-6.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  for(const mode of [0,1,2]){
   const sim=new Simulation('Easy',MISSION_2_6);sim.human={x:-80,z:210};assert.ok(sim.board());sim.events=[];sim.time=.17;
   const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=mode;world.update(0);
   const tower=sim.mounted!,rig=world.rigs.get(tower.id)!,camera=world.camera.position.clone(),body=rig.root.position.clone(),cannon=rig.cannon!.position.clone();
   sim.fire(1);assert.ok(sim.events.some(e=>e.type==='shot'));for(const event of sim.events)world.event(event);world.update(0);
   assert.equal(rig.recoil,0);assert.ok(world.camera.position.equals(camera));assert.ok(rig.root.position.equals(body));assert.ok(rig.cannon!.position.equals(cannon));assert.equal(rig.torso.position.z,0);assert.equal(rig.torso.rotation.x,0);
   const missile=sim.missiles.find(m=>m.weapon==='GAUS30')!;assert.ok(missile);missile.z+=300;world.update(0);
   const laser=world.missileRigs.get(missile.id)!,bolt=laser.flame,normal=Vector3.TransformNormal(Vector3.Up(),bolt.computeWorldMatrix(true)).normalize(),axis=new Vector3(missile.vx,missile.vy,missile.vz).normalize();
   const view=world.camera.position.subtract(laser.root.position),side=view.subtract(axis.scale(Vector3.Dot(view,axis))).normalize();
   assert.ok(Math.abs(Vector3.Dot(normal,side))>.999,'the wide face must remain visible from each camera');
   const distance=Vector3.Distance(world.camera.position,laser.root.position),pixelWidth=1.5*bolt.scaling.x/(distance*2*Math.tan(world.camera.fov/2))*engine.getRenderHeight();assert.ok(pixelWidth>=3-1e-8);
   world.scene.dispose();
  }
 }finally{engine.dispose();}
});

test('Merc AIP TAR12 renders yellow bolts, muzzle and impact for player and AI',()=>{
 for(const ai of [false,true]){
  const s=new Simulation(),aip=makeUnit('aip','merc-aip',0,0,ai);s.units=[aip];s.human=ai?{x:0,z:70}:{x:0,z:0};s.mission.base=undefined;s.mission.rocks=[];s.mission.terrain.cliffs=[];s.mission.completionEnabled=false;if(!ai)assert.ok(s.board());
  const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
  try{
   const world=new World({} as HTMLCanvasElement,s,engine);if(ai){aip.iff='enemy';aip.alert=true;aip.attackCycle=2;s.tick(.016,{forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:false,fire2:false});}else s.fire(1);
   assert.ok(s.events.some(e=>e.type==='shot'&&e.weapon==='TAR12'));for(const event of s.events)world.event(event);world.update(0);
   const yellow=(mesh:import('@babylonjs/core/Meshes/abstractMesh.js').AbstractMesh)=>{const c=(mesh.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).emissiveColor;assert.ok(c.r>.9&&c.g>.8&&c.b<.25);};
   const bolt=world.scene.meshes.find(m=>m.metadata?.weapon==='TAR12'&&m.metadata.visual==='yellow-laser')!;assert.ok(bolt);yellow(bolt);yellow(world.scene.getMeshByName('muzzle-flash')!);
   const before=world.scene.meshes.filter(m=>m.name==='impact-flash').length;world.event({type:'impact',weapon:'TAR12',position:{x:0,y:2,z:50}});yellow(world.scene.getMeshByName('tar12-yellow-flash')!);assert.equal(world.scene.meshes.filter(m=>m.name==='impact-flash').length,before);
  }finally{engine.dispose();}
 }
});

test('Merc Meson photo model has a navy bowl over a weathered flared base, red markings and a shared cannon muzzle',()=>{
 const s=new Simulation(),u=makeUnit('photo-tower','merc-meson-tower',0,0,false);s.units=[u];s.human={x:0,z:0};s.mission.base=undefined;s.mission.rocks=[];s.mission.terrain.cliffs=[];s.mission.completionEnabled=false;assert.ok(s.board());
 const engine=new NullEngine({renderWidth:1000,renderHeight:800,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,s,engine);world.mode=2;world.update(0);const head=world.scene.getMeshByName('meson-head')!,base=world.scene.getMeshByName('meson-pedestal')!,positions=head.getVerticesData('position')!;
  let upper=0,lower=0;for(let i=0;i<positions.length;i+=3){const radius=Math.hypot(positions[i],positions[i+2]);if(positions[i+1]>1.9)upper=Math.max(upper,radius);if(positions[i+1]<-1.9)lower=Math.max(lower,radius);}assert.ok(upper>lower*2);
  const paint=head.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paint.diffuseColor.b>paint.diffuseColor.r*2);assert.ok(paint.diffuseTexture);assert.equal(base.metadata.bodyPart,'hull');assert.equal(world.scene.meshes.filter(m=>m.name==='meson-pedestal-red-mark').length,2);assert.equal(world.scene.getMeshByName('meson-roof-cap')!.metadata.bodyPart,'cockpit');
  for(const [yaw,pitch] of [[0,0],[Math.PI/2,.3]] as const){u.aim=yaw;s.pitch=pitch;u.cooldown=0;u.laserCharge=1;world.update(0);s.events=[];s.fire(1);const shot=s.events.find(e=>e.type==='shot'&&e.weapon==='GAUS30')!;assert.ok(shot);const muzzle=world.scene.getMeshByName('meson-muzzle')!;muzzle.computeWorldMatrix(true);const center=muzzle.getAbsolutePosition();assert.ok(Math.hypot(shot.from!.x-center.x,shot.from!.y!-center.y,shot.from!.z-center.z)<1e-5);}
 }finally{engine.dispose();}
});

test('4-2 renders grassland under amber skies, a dedicated rotating Scorp Meson cannon and the right rocket tower',async()=>{
 const {MISSION_4_2}=await import('../content/missions/mission-4-2.ts');const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{const s=new Simulation('Easy',MISSION_4_2),world=new World({} as HTMLCanvasElement,s,engine);world.update(0);
 assert.ok(world.scene.getMeshByName('scorp-meson-column'));assert.ok(world.scene.getMeshByName('scorp-meson-brace'));assert.ok(world.scene.getMeshByName('scorp-meson-cannon'));assert.ok(world.scene.getMeshByName('scorp-meson-gun-socket'));assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='scorp-meson-roof-rim').length,16);assert.ok(world.scene.getMeshByName('tower-launch-panel'));assert.ok(world.scene.clearColor.r>world.scene.clearColor.b);assert.ok(world.scene.getMaterialByName('grass'));
 const mountains=world.scene.meshes.filter(mesh=>mesh.name==='rocky-mountain');assert.ok(mountains.length>=s.mission.terrain.peaks!.length);assert.equal(world.scene.getMeshByName('urkinsk-back-left-cliff'),null);
 const ridge=mountains.at(-1)!.getVerticesData('position')!;assert.ok(Math.max(...Array.from(ridge).filter((_,i)=>i%3===1))>50);assert.ok(Math.min(...Array.from(ridge).filter((_,i)=>i%3===1))<0);
 const tower=s.units.find(u=>u.id==='scorp-meson')!;tower.aim=.7;world.update(0);assert.equal(world.rigs.get(tower.id)!.torso.rotation.y,.7);assert.equal(world.rigs.get(tower.id)!.root.rotation.y,0);
 const {scorpMesonCockpitShellSvg}=await import('./scorp-meson-cockpit.ts');const shell=scorpMesonCockpitShellSvg();assert.ok(shell.includes('scorp-meson-tower-shell'));assert.ok(shell.includes('assets/cockpits/scorp-meson-tower.png'));assert.equal(shell.includes('0127'),false);
 }finally{engine.dispose();}
});

test('Scorp Rocket Tower turns only its roof and eight front launch ports',()=>{
 const sim=new Simulation(),tower=makeUnit('turning-rocket','scorp-rocket-tower',0,0,false);sim.units=[tower];sim.mounted=null;
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;world.update(0);
  const ports=world.scene.meshes.filter(mesh=>mesh.name==='tower-rocket-port');assert.equal(ports.length,8);
  const port=ports[0]!,column=world.scene.getMeshByName('tower-column')!,support=world.scene.getMeshByName('tower-support-strut')!;
  const fixed=['tower-upper-housing','tower-ochre-rim','tower-face-armor','tower-launch-panel'].map(name=>world.scene.getMeshByName(name)!);
  const fixedPose=fixed.map(mesh=>{mesh.computeWorldMatrix(true);return {position:mesh.getAbsolutePosition().clone(),forward:mesh.getDirection(Vector3.Forward()).clone()};});
  port.computeWorldMatrix(true);column.computeWorldMatrix(true);support.computeWorldMatrix(true);
  const before=port.getAbsolutePosition().clone(),base=column.getAbsolutePosition().clone(),leg=support.getAbsolutePosition().clone();
  assert.ok(port.getDirection(Vector3.Up()).z>.99);
  tower.aim=Math.PI/2;world.update(0);port.computeWorldMatrix(true);column.computeWorldMatrix(true);support.computeWorldMatrix(true);
  const after=port.getAbsolutePosition();assert.equal(world.rigs.get(tower.id)!.torso.rotation.y,Math.PI/2);
  assert.ok(Math.abs(after.x-before.z)<1e-5&&Math.abs(after.z+before.x)<1e-5);
  assert.ok(port.getDirection(Vector3.Up()).x>.99);
  assert.ok(Vector3.Distance(column.getAbsolutePosition(),base)<1e-5);
  assert.ok(Vector3.Distance(support.getAbsolutePosition(),leg)<1e-5);
  for(const [index,mesh] of fixed.entries()){mesh.computeWorldMatrix(true);assert.ok(Vector3.Distance(mesh.getAbsolutePosition(),fixedPose[index]!.position)<1e-5);assert.ok(Vector3.Distance(mesh.getDirection(Vector3.Forward()),fixedPose[index]!.forward)<1e-5);}
 }finally{engine.dispose();}
});

test('Scorp Rocket Tower missiles start at each rotating launch port',()=>{
 const sim=new Simulation(),tower=makeUnit('rocket-muzzles','scorp-rocket-tower',0,0,false);sim.units=[tower];sim.mounted=null;
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;
  const ports=world.scene.meshes.filter(mesh=>mesh.name==='tower-rocket-port');assert.equal(ports.length,8);
  for(const yaw of [0,Math.PI/2]){
   tower.aim=yaw;world.update(0);
   for(const [index,port] of ports.entries()){
    const missile=sim.fireMissile(tower,index%2===0?'SREM':'UNKPA');port.computeWorldMatrix(true);
    const muzzle=port.getAbsolutePosition();assert.ok(Vector3.Distance(new Vector3(missile.x,missile.y,missile.z),muzzle)<1e-5);
    const shot=sim.events.at(-1)!;assert.equal(shot.type,'shot');assert.deepEqual(shot.from,{x:missile.x,y:missile.y,z:missile.z});
   }
  }
 }finally{engine.dispose();}
});

test('a thin cliff is the same box from both width edges and shares one texture',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation();sim.units=[];sim.mission.base=undefined;sim.mission.rocks=[];
  sim.mission.terrain={...sim.mission.terrain,ridgeStyle:'rocky',biome:'desert',peaks:[],cliffs:[{id:'thin-cliff',x:40,z:30,width:21,depth:80,height:100},{id:'second-cliff',x:-80,z:30,width:21,depth:40,height:60},{id:'sloped-cliff',x:0,z:120,width:60,depth:80,height:75,surface:'slope'}]};
  const world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);
  const mesh=world.scene.getMeshByName('thin-cliff')!,other=world.scene.getMeshByName('second-cliff')!;
  assert.equal(mesh.metadata.terrainObstacle,'thin-cliff');assert.equal(mesh.material,other.material);
  mesh.computeWorldMatrix(true);const bounds=mesh.getBoundingInfo().boundingBox,min=bounds.minimumWorld,max=bounds.maximumWorld;
  assert.ok(Math.abs(min.x-(40-10.5))<1e-3&&Math.abs(max.x-(40+10.5))<1e-3);
  assert.ok(Math.abs(min.y)<1e-3&&Math.abs(max.y-100)<1e-3);
  assert.ok(Math.abs(min.z-(30-40))<1e-3&&Math.abs(max.z-(30+40))<1e-3);
  const positions=mesh.getVerticesData('position')!;let minX=Infinity,maxX=-Infinity;
  for(let i=0;i<positions.length;i+=3){minX=Math.min(minX,positions[i]);maxX=Math.max(maxX,positions[i]);}
  const span=(edge:number)=>{let lo=Infinity,hi=-Infinity;for(let i=0;i<positions.length;i+=3)if(Math.abs(positions[i]-edge)<.05){lo=Math.min(lo,positions[i+1]);hi=Math.max(hi,positions[i+1]);}return hi-lo;};
  assert.ok(Math.abs(span(minX)-100)<1e-3);assert.ok(Math.abs(span(maxX)-100)<1e-3);
  const slope=world.scene.getMeshByName('sloped-cliff')!;slope.computeWorldMatrix(true);
  const bottom=slope.getVerticesData('position')!,corners=new Set<string>();
  for(let i=0;i<bottom.length;i+=3)if(bottom[i+1]<0)corners.add(`${bottom[i]},${bottom[i+2]}`);
  assert.deepEqual([...corners].sort(),['-30,-40','-30,40','30,-40','30,40']);
  const slopeBounds=slope.getBoundingInfo().boundingBox;
  assert.equal(slopeBounds.minimumWorld.x,-30);assert.equal(slopeBounds.maximumWorld.x,30);
  assert.equal(slopeBounds.minimumWorld.z,80);assert.equal(slopeBounds.maximumWorld.z,160);
  const walker={x:-60,z:120};sim.move(walker,Math.PI/2,100);
  assert.ok(walker.x<=-32&&walker.x>-40,'movement stops at the rendered slope edge');
  const ridge=world.scene.meshes.find(item=>item.name==='rocky-mountain')! as import('@babylonjs/core/Meshes/mesh.js').Mesh;
  const ridgePaint=ridge.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;
  assert.equal(ridgePaint.backFaceCulling,false);
  for(const mountain of world.scene.meshes.filter(item=>item.name==='rocky-mountain')){
   mountain.computeWorldMatrix(true);const {minimumWorld:a,maximumWorld:b}=mountain.getBoundingInfo().boundingBox;
   assert.ok(b.x<=-sim.mission.terrain.halfWidth||a.x>=sim.mission.terrain.halfWidth||a.z>=sim.mission.terrain.maxZ||b.z<=sim.mission.terrain.minZ,'decorative mountain remains outside the playable field');
  }
 }finally{engine.dispose();}
});

test('a traced 1-4 ridge is the same box on the ground as its collision rectangle',()=>{
 const cliff=MAP_1_4_CLIFFS.find(item=>item.id===MAP_1_4_OPENING_CLIFF)!;
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation();sim.units=[];sim.mission.base=undefined;sim.mission.rocks=[];
  sim.mission.terrain={...sim.mission.terrain,ridgeStyle:'rocky',biome:'desert',peaks:[],cliffs:[cliff]};
  const world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);
  const mesh=world.scene.getMeshByName(cliff.id)!;mesh.computeWorldMatrix(true);
  const bounds=mesh.getBoundingInfo().boundingBox;
  assert.ok(Math.abs(bounds.minimumWorld.x-(cliff.x-cliff.width/2))<1e-3&&Math.abs(bounds.maximumWorld.x-(cliff.x+cliff.width/2))<1e-3);
  assert.ok(Math.abs(bounds.minimumWorld.y)<1e-3&&Math.abs(bounds.maximumWorld.y-cliff.height)<1e-3);
  assert.ok(Math.abs(bounds.minimumWorld.z-(cliff.z-cliff.depth/2))<1e-3&&Math.abs(bounds.maximumWorld.z-(cliff.z+cliff.depth/2))<1e-3);
 }finally{engine.dispose();}
});

test('Union AIP has its distinct cockpit shell, wide wings and paired rotors',async()=>{
 const {unionAipCockpitShellSvg}=await import('./union-aip-cockpit.ts');
 const {hologramSvg}=await import('./hologram.ts');
 const shell=unionAipCockpitShellSvg();assert.ok(shell.includes('assets/cockpits/union-aip.png'));assert.ok(shell.includes('union-aip-metal-mask'));assert.equal(shell.includes('4044'),false);
 assert.notEqual(hologramSvg('union-aip'),hologramSvg('merc-aip'));
 const sim=new Simulation(),unit=makeUnit('union-aip-preview','union-aip',0,0,false);sim.units=[unit];sim.human={x:0,z:0};assert.ok(sim.board());
 const engine=new NullEngine({renderWidth:1142,renderHeight:858,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{const world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='aip-rear-nozzle').length,2);assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='union-front-rotor').length,2);assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='union-wing-front-white').length,2);assert.equal(world.scene.getMeshByName('union-front-window')?.metadata.bodyPart,'cockpit');assert.equal(world.scene.getMeshByName('aip-diamond-platform'),null);assert.equal(world.rigs.get(unit.id)!.torso.position.y,unit.spec.height*.6);}finally{engine.dispose();}
});

test('Scorp Assault LRIP fires two green lasers from its paired muzzles',async()=>{
 const {VEHICLE_SHAPES}=await import('../content/vehicles.ts');
 const sim=new Simulation(),unit=makeUnit('assault-lrip','scorp-assault',0,0,false);sim.units=[unit];sim.human={x:0,z:0};assert.ok(sim.board());
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,sim,engine),mount=VEHICLE_SHAPES['scorp-assault'].weapon;
  const energy=unit.energy;sim.fire(2);
  const shots=sim.events.filter(event=>event.type==='shot'&&event.weapon==='LRIP');
  assert.equal(shots.length,2);assert.equal(sim.missiles.filter(missile=>missile.weapon==='LRIP').length,2);
  assert.deepEqual(shots.map(shot=>shot.from.x).sort((a,b)=>a-b),[-mount.x,mount.x]);
  assert.ok(shots.every(shot=>Math.abs(shot.from.z-(mount.z+mount.d/2+.16))<1e-8));
  assert.equal(energy-unit.energy,sim.weapons.lasers.LRIP.energy);
  world.update(.01);const bolts=world.scene.meshes.filter(mesh=>mesh.name==='laser-bolt'&&mesh.metadata?.weapon==='LRIP');assert.equal(bolts.length,2);
  assert.ok(bolts.every(bolt=>bolt.metadata.visual==='green-laser'));
  const paint=bolts[0].material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paint.emissiveColor.g>paint.emissiveColor.r);
 }finally{engine.dispose();}
});

test('3-2 grass and rock slopes use the supplied landscape palette',async()=>{
 const {MISSION_3_2}=await import('../content/missions/mission-3-2.ts');
 const sim=new Simulation('Easy',MISSION_3_2),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{const world=new World({} as HTMLCanvasElement,sim,engine);const ground=world.scene.getMeshByName('valley')!,slope=world.scene.getMeshByName('3-2-slope-1')!;
  assert.ok((ground.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseTexture);
  assert.ok((slope.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseTexture);
 }finally{engine.dispose();}
});

test('Merc Meson GAUS emits an ultramarine viewmodel jet from the lower left toward the reticle without changing its projectile',async()=>{
 const {Vector3}=await import('@babylonjs/core/Maths/math.vector.js');const s=new Simulation(),u=makeUnit('own','merc-meson-tower',0,0,false);s.units=[u];s.human={x:0,z:0};assert.ok(s.board());const engine=new NullEngine({renderWidth:1000,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,s,engine);world.update(0);s.fire(1);const projectile={...s.missiles[0]};for(const event of s.events)world.event(event);world.update(.01);const jet=world.scene.getMeshByName('meson-cockpit-jet')!;assert.ok(jet);assert.equal(jet.parent,world.camera);assert.equal(s.missiles.length,1);assert.deepEqual(s.missiles[0],projectile);assert.equal(world.scene.getMeshByName('muzzle-flash')!.isEnabled(),false);assert.equal(world.missileRigs.get(projectile.id)!.root.isEnabled(),false);
  jet.computeWorldMatrix(true);const viewport=world.camera.viewport.toGlobal(1000,600),project=(v:InstanceType<typeof Vector3>)=>Vector3.Project(v,jet.getWorldMatrix(),world.scene.getTransformMatrix(),viewport);const near=project(new Vector3(-.29,-.52,2.6)),far=project(new Vector3(0,-.12,14));assert.ok(near.x<500&&near.y>350);assert.ok(Math.abs(far.x-500)<15&&Math.abs(far.y-300)<15);
  const paint=jet.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial;assert.ok(paint.emissiveColor.b>paint.emissiveColor.r*3);assert.ok(paint.alpha<1);assert.equal(paint.fogEnabled,false);
  world.mode=2;world.update(0);assert.equal(jet.isEnabled(),false);assert.equal(world.scene.getMeshByName('muzzle-flash')!.isEnabled(),true);assert.equal(world.missileRigs.get(projectile.id)!.root.isEnabled(),true);world.update(.2);assert.equal(jet.isDisposed(),true);world.event(s.events.find(e=>e.type==='shot')!);assert.equal(world.scene.getMeshByName('meson-cockpit-jet'),null);
 }finally{engine.dispose();}
});

test('Merc Assault keeps its chassis level while its spider legs swing sideways and rise, then settle when stopped',async()=>{
 const {Vector3}=await import('@babylonjs/core/Maths/math.vector.js');const {VEHICLE_SHAPES}=await import('../content/vehicle-shapes.ts');
 const sim=new Simulation(),unit=makeUnit('sway-spider','merc-assault',0,0,false);sim.units=[unit];const engine=new NullEngine({renderWidth:1000,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=2;const rig=world.rigs.get(unit.id)!,shape=VEHICLE_SHAPES['merc-assault'].spider;let minFoot=Infinity,maxFoot=0,maxLift=0;
  for(let i=0;i<120;i++){
   unit.z+=unit.spec.speed/3.6*.04;world.update(.04);assert.equal(rig.torso.position.x,0);assert.equal(rig.torso.rotation.z,0);assert.equal(rig.torso.rotation.x,0);assert.equal(rig.root.position.y,0);
   assert.equal(rig.root.rotation.z,0);assert.equal(rig.root.position.x,unit.x);
   for(const leg of rig.spiderLegs!){
    maxLift=Math.max(maxLift,leg.foot.position.y-.1);minFoot=Math.min(minFoot,Math.abs(leg.foot.position.x));maxFoot=Math.max(maxFoot,Math.abs(leg.foot.position.x));leg.foot.computeWorldMatrix(true);assert.ok(leg.foot.getAbsolutePosition().y>=.1-1e-7);
    leg.upper.computeWorldMatrix(true);rig.torso.computeWorldMatrix(true);const joint=Vector3.TransformCoordinates(new Vector3(0,-.5,0),leg.upper.getWorldMatrix()),socket=Vector3.TransformCoordinates(new Vector3(leg.side*shape.hipX,shape.hipY-rig.torso.position.y,leg.front*shape.hipZ),rig.torso.getWorldMatrix());assert.ok(Vector3.Distance(joint,socket)<1e-4,`hip joint separation: ${Vector3.Distance(joint,socket)}`);
   }
  }
  assert.ok(maxFoot-minFoot>.9);assert.ok(maxLift>.8);rig.recoil=1;world.update(0);assert.equal(rig.torso.rotation.x,0);assert.equal(rig.torso.position.z,0);
  for(let i=0;i<120;i++)world.update(.04);
  assert.ok(Math.abs(rig.torso.position.x)<1e-8);assert.ok(Math.abs(rig.torso.rotation.z)<1e-8);assert.ok(rig.spiderLegs!.every(l=>Math.abs(l.foot.position.y-.1)<1e-8));
 }finally{engine.dispose();}
});


test('Merc Assault window scenery sways gently with its gait, freezes on pause and clears outside its cockpit',()=>{
 const sim=new Simulation(),unit=makeUnit('cockpit-sway','merc-assault',0,0,false);sim.units=[unit];sim.human={x:0,z:0};assert.ok(sim.board());const engine=new NullEngine({renderWidth:1000,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,sim,engine);world.mode=0;world.update(0);assert.equal(world.cockpitBackdropSwayPercent,0);const rig=world.rigs.get(unit.id)!;
  rig.phase=Math.PI/2;rig.run=1;world.update(0);const right=world.cockpitBackdropSwayPercent;assert.ok(right>.4&&right<1);world.update(0);assert.equal(world.cockpitBackdropSwayPercent,right);
  rig.phase=-Math.PI/2;world.update(0);assert.equal(world.cockpitBackdropSwayPercent,-right);world.mode=2;assert.equal(world.cockpitBackdropSwayPercent,0);world.mode=0;world.completionTime=0;assert.equal(world.cockpitBackdropSwayPercent,0);world.completionTime=null;
  const aim=sim.aim,pitch=sim.pitch;for(let i=0;i<120;i++)world.update(.04);assert.ok(Math.abs(world.cockpitBackdropSwayPercent)<1e-8);assert.equal(sim.aim,aim);assert.equal(sim.pitch,pitch);
  sim.mounted=null;assert.equal(world.cockpitBackdropSwayPercent,0);unit.kind='merc-sentry';sim.mounted=unit;assert.equal(world.cockpitBackdropSwayPercent,0);
 }finally{engine.dispose();}
});

test('curved 4-2 river has a recessed bed and oriented bridge leaves',async()=>{
 const {MISSION_4_2}=await import('../content/missions/mission-4-2.ts');const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{const s=new Simulation('Easy',MISSION_4_2),world=new World({} as HTMLCanvasElement,s,engine);world.update(0);const water=world.scene.getMeshByName('river-water')!,ground=world.scene.getMeshByName('valley')!;assert.ok(water);assert.ok((water.getVerticesData('position')?.length??0)>0);const groundVertices=ground.getVerticesData('position')!;let lowest=Infinity;for(let i=1;i<groundVertices.length;i+=3)lowest=Math.min(lowest,groundVertices[i]!);assert.ok(lowest<-1);assert.ok(Math.abs(world.scene.getTransformNodeByName('bridge-hinge-1')!.rotation.y)>.1);assert.equal(Math.abs(world.scene.getTransformNodeByName('bridge-hinge-1')!.rotation.z),0);
 const lowered=world.scene.getMeshByName('bridge-leaf-slab')!;lowered.computeWorldMatrix(true);const deckTop=lowered.getBoundingInfo().boundingBox.maximumWorld.y;assert.ok(deckTop>0&&deckTop<.45,`lowered deck top ${deckTop}`);
 for(const point of [s.mission.terrain.river!.path![0]!,s.mission.terrain.river!.path![7]!,s.mission.terrain.river!.path!.at(-1)!]){
  let nearest=Infinity,bed=Infinity;
  for(let i=0;i<groundVertices.length;i+=3){const distance=Math.hypot(groundVertices[i]!-point.x,groundVertices[i+2]!+ground.position.z-point.z);if(distance<nearest){nearest=distance;bed=groundVertices[i+1]!;}}
  assert.ok(nearest<40&&bed<-.7,`water must be above the river bed at (${point.x}, ${point.z}), nearest=${nearest}, bed=${bed}`);
 }
 const control=s.facilities.find(f=>f.id==='bridge-control')!;s.human={x:control.x-control.width/2-1,z:control.z};assert.ok(s.board());world.update(0);assert.equal(world.scene.getTransformNodeByName('facility-bridge-control')!.isEnabled(),false);
 assert.ok(s.raiseBridge());world.completionTime=0;world.update(0);assert.ok(Math.abs(world.scene.getTransformNodeByName('bridge-hinge-1')!.rotation.z)>1.4);assert.ok(world.scene.getTransformNodeByName('bridge-hinge--1')!.rotation.z>1.4);assert.equal(world.scene.getTransformNodeByName('facility-bridge-control')!.isEnabled(),true);
 const slab=world.scene.getMeshByName('bridge-leaf-slab')!;assert.ok(slab.getBoundingInfo().boundingBox.extendSize.y>.7);assert.equal(world.scene.getMeshByName('bridge-rail'),null);
 const rail=world.scene.getMeshByName('bridge-leaf-rail')!;assert.ok(rail.position.y>slab.position.y+slab.getBoundingInfo().boundingBox.extendSize.y);
 assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='bridge-leaf-corner-post').length,8);assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='bridge-leaf-rail').length,4);
 const colorOf=(name:string)=>(world.scene.getMeshByName(name)!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor;
 const red=colorOf('bridge-leaf-red'),blue=colorOf('bridge-leaf-blue');assert.ok(red.r>red.g&&red.r>red.b);assert.ok(blue.b>blue.r);assert.ok(world.scene.getMeshByName('bridge-leaf-slot'));
 assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='bridge-leaf-red').length,8);assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='bridge-leaf-blue').length,4);
 const {bridgeControlMarkup}=await import('./bridge-control.ts');assert.ok(bridgeControlMarkup().includes('id="bridgeSwitch"'));assert.ok(bridgeControlMarkup().includes('bridge-control-building'));
 }finally{engine.dispose();}
});

test('4-3 renders four lava channels and four bridge decks',async()=>{
 const {MISSION_4_3}=await import('../content/missions/mission-4-3.ts');const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{const sim=new Simulation('Easy',MISSION_4_3),world=new World({} as HTMLCanvasElement,sim,engine);world.update(0);
  assert.equal(MISSION_4_3.terrain.biome,'volcanic');assert.equal(world.scene.getMaterialByName('volcanic-ground')?.getActiveTextures()[0]?.name,'mottled-volcanic-ground');assert.ok(world.scene.getMaterialByName('basalt-mountain'));assert.equal(world.scene.meshes.some(mesh=>mesh.name==='scrub'),false);
  const ground=world.scene.getMeshByName('valley')!;ground.computeWorldMatrix(true);
  const bounds=ground.getBoundingInfo().boundingBox;
  assert.ok(bounds.maximumWorld.z>=MISSION_4_3.terrain.maxZ&&bounds.minimumWorld.z<=MISSION_4_3.terrain.minZ);
  assert.ok(bounds.maximumWorld.x>=MISSION_4_3.terrain.halfWidth&&bounds.minimumWorld.x<=-MISSION_4_3.terrain.halfWidth);
  assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='rocky-mountain').length,24+MISSION_4_3.terrain.peaks!.length);
  const lava=world.scene.meshes.filter(mesh=>mesh.name==='river-water');assert.equal(lava.length,4);
  assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='river-junction').length,4);
  for(const mesh of lava){const color=(mesh.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor;assert.ok(color.r>color.b);}
  for(const river of MISSION_4_3.terrain.rivers!)for(const side of [-1,1])assert.ok(world.scene.getTransformNodeByName(`bridge-hinge-${river.bridgeId}-${side}`));
  const field=world.scene.getTransformNodeByName('minefield-east-minefield');
  assert.equal(field?.isEnabled(),true);assert.ok(field?.getChildMeshes().some(mesh=>mesh.name==='red-minefield'));
  const control=sim.facilities.find(f=>f.id==='minefield-control')!;
  sim.damageFacility(control,control.health,{x:control.x,y:3,z:control.z});
  world.update(.3);
  assert.equal(field?.isEnabled(),false);
  const site=world.scene.meshes.filter(mesh=>mesh.name==='mine-site-smoke');
  assert.equal(site.length,MISSION_4_3.minefields![0]!.mines.length);
  assert.ok(site.every(mesh=>mesh.position.y>3&&MISSION_4_3.minefields![0]!.mines.some(mine=>Math.hypot(mesh.position.x-mine.x,mesh.position.z-mine.z)<2)));
  assert.ok(Math.max(...world.scene.meshes.filter(mesh=>mesh.name==='mine-site-flame').map(mesh=>mesh.scaling.y))>MINEFIELD_BURN.flameHeight);
 }finally{engine.dispose();}
});
test('4-4 renders one lava ribbon and one bridge deck',async()=>{
 const {MISSION_4_4}=await import('../content/missions/mission-4-4.ts');const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_4_4),engine);world.update(0);
  const lava=world.scene.meshes.filter(mesh=>mesh.name==='river-water');assert.equal(lava.length,1);
  const color=(lava[0]!.material as import('@babylonjs/core/Materials/standardMaterial.js').StandardMaterial).diffuseColor;assert.ok(color.r>color.b);
  for(const side of [-1,1])assert.ok(world.scene.getTransformNodeByName(`bridge-hinge-delivery-bridge-${side}`));
  assert.equal(world.scene.transformNodes.filter(node=>node.name.startsWith('bridge-hinge-')).length,2);
  assert.equal(MISSION_4_4.terrain.biome,'volcanic');
  assert.equal(MISSION_4_4.terrain.skyPalette,'amber');
  assert.equal(MISSION_4_4.terrain.skyColor,undefined);
  assert.ok(Math.abs(world.scene.clearColor.r-.78)<1e-6&&Math.abs(world.scene.clearColor.g-.48)<1e-6&&Math.abs(world.scene.clearColor.b-.12)<1e-6);
  assert.ok(world.scene.getMaterialByName('basalt-mountain'));
  assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='rocky-mountain').length,24+MISSION_4_4.terrain.peaks!.length);
 }finally{engine.dispose();}
});
test('4-5 draws its dense ridges as one mesh and keeps every ellipse',async()=>{
 const {MISSION_4_5}=await import('../content/missions/mission-4-5.ts');
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_4_5),engine);
  const peaks=MISSION_4_5.terrain.peaks!,half=MISSION_4_5.terrain.halfWidth,minZ=MISSION_4_5.terrain.minZ,maxZ=MISSION_4_5.terrain.maxZ;
  assert.ok(peaks.length>80);
  assert.equal(MISSION_4_5.terrain.skyColor,'#bc8664');
  assert.equal(MISSION_4_5.terrain.skyPalette,undefined);
  assert.ok(Math.abs(world.scene.clearColor.r-0xbc/255)<1e-6&&Math.abs(world.scene.clearColor.g-0x86/255)<1e-6&&Math.abs(world.scene.clearColor.b-0x64/255)<1e-6);
  const mountains=world.scene.meshes.filter(mesh=>mesh.name==='rocky-mountain');
  assert.equal(mountains.length,25);
  const outside=(mesh:typeof mountains[number])=>{mesh.computeWorldMatrix(true);const {minimumWorld:a,maximumWorld:b}=mesh.getBoundingInfo().boundingBox;return b.x<=-half||a.x>=half||a.z>=maxZ||b.z<=minZ;};
  const field=mountains.filter(mesh=>!outside(mesh));
  assert.equal(field.length,1);
  const mesh=field[0]!;
  assert.equal(mesh.isPickable,false);
  assert.equal(mesh.material,world.scene.getMaterialByName('basalt-mountain'));
  assert.ok(mesh.getTotalVertices()<40000);
  const peak=peaks[0]!,positions=mesh.getVerticesData('position')!;
  let near=false;
  for(let i=0;i<positions.length;i+=3)if(Math.hypot(positions[i]!-peak.x,positions[i+2]!-peak.z)<Math.max(peak.width,peak.depth)/2&&positions[i+1]!>20)near=true;
  assert.ok(near,'a ridge ellipse still has a raised mesh');
 }finally{engine.dispose();}
});
test('4-3 current-position marker uses the briefing image landmarks',async()=>{
 const {MISSION_4_3}=await import('../content/missions/mission-4-3.ts');
 const {MAP_4_3_POINTS,MAP_4_3_SOURCE}=await import('../content/missions/mission-4-3-map.ts');
 const {projectMapImagePoint}=await import('./mission-map.ts');
 const image=MISSION_4_3.briefingPresentation!.mapPreview!;
 assert.ok(existsSync(new URL(image.src)),'4-3 briefing map asset exists');
 assert.equal(image.viewBox,`${MAP_4_3_SOURCE.x} ${MAP_4_3_SOURCE.y} ${MAP_4_3_SOURCE.width} ${MAP_4_3_SOURCE.height}`);
 for(const [point,pixel] of [[MAP_4_3_POINTS.start,[220,100]],[MAP_4_3_POINTS.waypoint1,[307,230]],[MAP_4_3_POINTS.waypoint2,[68,250]],[MAP_4_3_POINTS.waypoint3,[316,385]]] as const){
  const projected=projectMapImagePoint(image,point)!;
  assert.ok(Math.abs(projected.x-(pixel[0]-MAP_4_3_SOURCE.x)/MAP_4_3_SOURCE.width)<1e-9);
  assert.ok(Math.abs(projected.y-(pixel[1]-MAP_4_3_SOURCE.y)/MAP_4_3_SOURCE.height)<1e-9);
 }
});
test('4-3 mission map keeps its reference image visible while canvas loading is pending',async()=>{
 const {MISSION_4_3}=await import('../content/missions/mission-4-3.ts');
 const {drawMissionMap}=await import('./mission-map.ts');
 const originalImage=globalThis.Image;
 class PendingImage {complete=false;naturalWidth=0;src='';onload:(()=>void)|null=null;onerror:(()=>void)|null=null;}
 const operations:string[]=[],context={clearRect:()=>operations.push('clear'),beginPath:()=>{},arc:()=>{},fill:()=>{},stroke:()=>{},fillText:()=>{}};
 const canvas={width:600,height:600,clientWidth:800,clientHeight:800,style:{backgroundImage:'',backgroundSize:'',backgroundPosition:'',backgroundRepeat:''},getContext:()=>context} as unknown as HTMLCanvasElement;
 try{
  Object.defineProperty(globalThis,'Image',{configurable:true,value:PendingImage});
  drawMissionMap(new Simulation('Easy',MISSION_4_3),canvas);
  assert.match(canvas.style.backgroundImage,/4-3map\.png/);
  assert.ok(canvas.style.backgroundSize.length>0);
  assert.ok(operations.includes('clear'));
 }finally{Object.defineProperty(globalThis,'Image',{configurable:true,value:originalImage});}
});

test('facility hits flash and destroyed buildings leave persistent burned ruins',()=>{
 const mission=structuredClone(MISSION);mission.units=[];mission.assignedUnitId=undefined;mission.startMountedUnitId=undefined;mission.objectives=[];mission.waypoints=[];mission.base={name:'facility-damage',x:0,z:30,width:20,depth:20,buildings:[{id:'test-building',kind:'command',x:0,z:30,width:20,depth:20,height:10,health:100}]};
 const sim=new Simulation('Easy',mission),engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const world=new World({} as HTMLCanvasElement,sim,engine),facility=sim.facilities[0]!,root=world.scene.getTransformNodeByName('facility-test-building')!,ruin=world.facilityRuins.get(facility.id)!;
  assert.equal(ruin.isEnabled(),false);
  const position={x:facility.x,y:facility.height*.5,z:facility.z};sim.damageFacility(facility,25,position);world.event(sim.events.at(-1)!);
  assert.equal(sim.events.at(-1)?.type,'facility-hit');assert.equal(facility.health,75);assert.ok(world.scene.getMeshByName('facility-hit-spark'));
  sim.selected=facility.id;assert.equal(sim.targetState?.armor,.75);
  sim.damageFacility(facility,100,position);world.event(sim.events.at(-1)!);world.update(0);
  assert.equal(facility.alive,false);assert.equal(root.isEnabled(),false);assert.equal(ruin.isEnabled(),true);assert.equal(ruin.position.x,facility.x);assert.equal(ruin.position.z,facility.z);assert.ok(ruin.getChildMeshes().length>=6);assert.ok(ruin.getChildMeshes().every(mesh=>!mesh.isPickable));assert.ok(world.scene.meshes.some(mesh=>mesh.name==='impact-flash'));
  world.update(1);assert.equal(ruin.isEnabled(),true);
  world.reset(new Simulation('Easy',mission));assert.equal(world.facilityRuins.get(facility.id)?.isEnabled(),false);
 }finally{engine.dispose();}
});

test('infantry target holograms show the selected person name and escape markup',async()=>{
 const {infantryHologramSvg}=await import('./hologram.ts');const kylie=infantryHologramSvg('キリー'),thane=infantryHologramSvg('ターン');assert.ok(kylie.includes('data-role="person-name"'));assert.ok(kylie.includes('キリー'));assert.ok(!thane.includes('キリー'));assert.ok(thane.includes('ターン'));const escaped=infantryHologramSvg('<ally & "friend">');assert.ok(!escaped.includes('<ally'));assert.ok(escaped.includes('&lt;ally &amp; &quot;friend&quot;&gt;'));
});

test('3-4 terrain renders both blocked color regions and projects the player onto the cropped original map',async()=>{
 const {MISSION_3_4}=await import('../content/missions/mission-3-4.ts');
 const {MAP_3_4_POINTS,MAP_3_4_SOURCE}=await import('../content/missions/mission-3-4-map.ts');
 const {projectMapImagePoint}=await import('./mission-map.ts');
 const preview=MISSION_3_4.briefingPresentation!.mapPreview!;
 const point=projectMapImagePoint(preview,MAP_3_4_POINTS.bridge)!;
 assert.ok(Math.abs(point.x-(141-MAP_3_4_SOURCE.x)/MAP_3_4_SOURCE.width)<1e-9);
 assert.ok(Math.abs(point.y-(193-MAP_3_4_SOURCE.y)/MAP_3_4_SOURCE.height)<1e-9);
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation('Easy',MISSION_3_4),world=new World({} as HTMLCanvasElement,sim,engine);
  assert.ok(world.scene.getMeshByName('river-water'));
  assert.ok(world.scene.meshes.some(mesh=>mesh.name.startsWith('3-4-slope-')));
  assert.ok(world.scene.meshes.some(mesh=>mesh.name.startsWith('3-4-plateau-')));
  assert.equal(world.scene.meshes.filter(mesh=>mesh.name.startsWith('3-4-slope-')||mesh.name.startsWith('3-4-plateau-')).length,MISSION_3_4.terrain.cliffs!.length);
  assert.ok(world.scene.getMaterialByName('map-slope'));
  assert.ok(world.scene.getMaterialByName('map-plateau'));
  world.update(0);
  assert.ok(Math.abs(world.scene.getTransformNodeByName('bridge-hinge-1')!.rotation.z)<1e-6);
  assert.ok(Math.abs(world.scene.getTransformNodeByName('bridge-hinge--1')!.rotation.z)<1e-6);
  sim.time=MISSION_3_4.openingBridgeRaise!.duration/2;world.update(0);
  const mid=Math.abs(world.scene.getTransformNodeByName('bridge-hinge-1')!.rotation.z);
  assert.ok(mid>.6&&mid<1,'the opening bridge is halfway up');
  sim.time=MISSION_3_4.openingBridgeRaise!.duration;world.update(0);
  assert.ok(Math.abs(world.scene.getTransformNodeByName('bridge-hinge-1')!.rotation.z)>1.4);
  sim.raisedBridges.delete('ur-alr-bridge');world.update(0);
  assert.ok(Math.abs(world.scene.getTransformNodeByName('bridge-hinge-1')!.rotation.z)<1e-6);
 }finally{engine.dispose();}
});

test('switching missions keeps only the current mission bridges',()=>{
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512});
 try{
  const world=new World({} as HTMLCanvasElement,new Simulation('Easy',MISSION_3_1),engine);
  for(const mission of [MISSION_3_4,MISSION_3_4,MISSION_4_3,MISSION_2_2,MISSION_1_5,MISSION_3_1,MISSION_3_4]){
   world.reset(new Simulation('Easy',mission));
   const expected=terrainRivers(mission.terrain).filter(river=>river.bridgeWidth>0).length*2;
   const hinges=world.scene.transformNodes.filter(node=>node.name.startsWith('bridge-hinge-'));
   const root=world.scene.getTransformNodeByName('mission-terrain');
   assert.equal(hinges.length,expected,`${mission.id}: bridge hinges`);
   assert.equal(world.scene.transformNodes.filter(node=>node.name==='bridge-leaf').length,expected,`${mission.id}: bridge leaves`);
   assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='bridge-leaf-slab').length,expected,`${mission.id}: bridge decks`);
   assert.ok(hinges.every(node=>node.parent===root),`${mission.id}: bridges belong to the current terrain`);
  }
 }finally{engine.dispose();}
});

test('2-2 projects the original map and renders two rivers in a snowfield',async()=>{
 const {MISSION_2_2}=await import('../content/missions/mission-2-2.ts');
 const {MAP_2_2_POINTS}=await import('../content/missions/mission-2-2-map.ts');
 const {projectMapImagePoint,missionMapObjectives}=await import('./mission-map.ts');
 const preview=MISSION_2_2.briefingPresentation!.mapPreview!;
 const start=projectMapImagePoint(preview,MAP_2_2_POINTS.player)!,target=projectMapImagePoint(preview,MAP_2_2_POINTS.latlon)!;
 assert.ok(Math.abs(start.x-289/355)<1e-9&&Math.abs(start.y-128/355)<1e-9);
 assert.ok(Math.abs(target.x-23/355)<1e-9&&Math.abs(target.y-126/355)<1e-9);
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation('Easy',MISSION_2_2),world=new World({} as HTMLCanvasElement,sim,engine);
  assert.equal(sim.mission.terrain.biome,'snow');
  assert.equal(sim.mission.terrain.rivers?.length,1);
  assert.equal(world.scene.meshes.filter(mesh=>mesh.name==='river-water').length,2);
  assert.ok(world.scene.getMeshByName('2-2-slope-1'));
  assert.ok(world.scene.getMaterialByName('snow'));
  assert.ok(missionMapObjectives(sim,'ja').includes('MercのLatlon通信基地を破壊'));
 }finally{engine.dispose();}
});

test('2-3 projects its map and renders sunny snow with ridge meshes on their blocked footprints',async()=>{
 const {projectMapImagePoint}=await import('./mission-map.ts');
 const preview=MISSION_2_3.briefingPresentation!.mapPreview!,start=projectMapImagePoint(preview,MAP_2_3_POINTS.start)!;
 assert.ok(Math.abs(start.x-(245-18)/404)<1e-9&&Math.abs(start.y-(88-35)/409)<1e-9);
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation('Easy',MISSION_2_3),world=new World({} as HTMLCanvasElement,sim,engine);
  assert.ok(world.scene.getMaterialByName('snow')?.getActiveTextures().length);
  assert.equal(world.scene.getMeshByName('storm-cloud-dome'),null);
  assert.equal(world.scene.getLightByName('sun')!.intensity,1.1);
  assert.equal(world.scene.meshes.filter(mesh=>mesh.name.startsWith('2-3-ridge-')).length,MISSION_2_3.terrain.cliffs!.length);
  for(const cliff of [MISSION_2_3.terrain.cliffs![0]!,MISSION_2_3.terrain.cliffs!.at(-1)!]){
   const mesh=world.scene.getMeshByName(cliff.id)!,vertices=mesh.getVerticesData('position')!;
   const bottom=new Set<string>();
   for(let i=0;i<vertices.length;i+=3)if(vertices[i+1]!<0)bottom.add(`${vertices[i]},${vertices[i+2]}`);
   assert.deepEqual([...bottom].sort(),[
    `${-cliff.width/2},${-cliff.depth/2}`,`${-cliff.width/2},${cliff.depth/2}`,
    `${cliff.width/2},${-cliff.depth/2}`,`${cliff.width/2},${cliff.depth/2}`,
   ].sort());
   assert.equal(mesh.position.x,cliff.x);assert.equal(mesh.position.z,cliff.z);
  }
 }finally{engine.dispose();}
});

test('volcano buildings share one cone and stay closed',()=>{
 const mission=structuredClone(MISSION);
 mission.base={name:'volcano fixture',faction:'union',x:0,z:0,width:80,depth:80,buildings:[
  {id:'cone',kind:'volcano',x:30,z:40,width:18,depth:18,height:14},
  {id:'cone-b',kind:'volcano',name:'Second Cone',x:-24,z:10,width:10,depth:12,height:8,yaw:Math.PI/2,boardable:true},
 ]};
 const engine=new NullEngine({renderWidth:800,renderHeight:600,textureSize:512,deterministicLockstep:true,lockstepMaxSteps:4});
 try{
  const sim=new Simulation('Easy',mission),world=new World({} as HTMLCanvasElement,sim,engine);
  const first=sim.facilities.find(f=>f.id==='cone')!,second=sim.facilities.find(f=>f.id==='cone-b')!;
  assert.equal(first.facilityType,'volcano');assert.equal(first.name,'火山');assert.equal(first.boardable,false);assert.equal(first.health,200);
  assert.equal(second.name,'Second Cone');assert.equal(second.boardable,false);
  const root=world.scene.getTransformNodeByName('facility-cone')!,other=world.scene.getTransformNodeByName('facility-cone-b')!;
  assert.equal(root.position.x,30);assert.equal(root.position.z,40);assert.equal(root.metadata.facilityId,'cone');
  const cone=world.scene.getMeshByName('volcano-cone')!,again=world.scene.getMeshByName('volcano-cone-b')!;
  assert.equal(cone.metadata.facility,'volcano');assert.equal(cone.material,again.material);
  assert.equal(cone.material,world.scene.getMaterialByName('volcano-rock'));
  const rock=cone.material as StandardMaterial,lava=world.scene.getMaterialByName('volcano-lava') as StandardMaterial;
  assert.ok(Math.abs(rock.diffuseColor.r-0x3b/255)<1e-6&&Math.abs(rock.diffuseColor.g-0x37/255)<1e-6&&Math.abs(rock.diffuseColor.b-0x2d/255)<1e-6);
  assert.ok(Math.abs(lava.emissiveColor.r-0xaa/255)<1e-6&&Math.abs(lava.emissiveColor.g-0x4d/255)<1e-6&&Math.abs(lava.emissiveColor.b-0x2d/255)<1e-6);
  assert.equal(lava.disableLighting,true);
  cone.computeWorldMatrix(true);
  const span=cone.getBoundingInfo().boundingBox.extendSizeWorld.y*2;
  assert.ok(Math.abs(span-14)<.6,`cone height ${span}`);
  const vent=world.scene.getMeshByName('volcano-vent-cone')!,turned=world.scene.getMeshByName('volcano-vent-cone-b')!;
  vent.computeWorldMatrix(true);turned.computeWorldMatrix(true);
  assert.ok(vent.getAbsolutePosition().z>root.position.z);
  assert.ok(turned.getAbsolutePosition().x>other.position.x);
  assert.equal(root.getChildMeshes().some(mesh=>mesh.name==='command-center'),false);
 }finally{engine.dispose();}
});
