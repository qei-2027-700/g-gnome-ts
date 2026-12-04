import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MISSIONS} from './index.ts';
import {validateMissions} from './validate.ts';
import {MISSION_3_3} from './mission-3-3.ts';
import {MISSION_3_2} from './mission-3-2.ts';
import {MISSION_3_4} from './mission-3-4.ts';
import {MISSION_3_5} from './mission-3-5.ts';
import {MISSION_2_2} from './mission-2-2.ts';
import {MISSION_2_1} from './mission-2-1.ts';
import {MISSION} from './mission-1-1.ts';
import {MISSION_4_5} from './mission-4-5.ts';
import {MISSION_4_3} from './mission-4-3.ts';
import {MISSION_4_6} from './mission-4-6.ts';
import {MISSION_2_3} from './mission-2-3.ts';

test('2-2 reinforcement requires an existing defeated unit and bridge',()=>{
 const mission=structuredClone(MISSION_2_2);
 mission.assaults=[{...mission.assaults![0]!,afterEliminateUnitId:'missing-sentry',stopWhenBridgeRaisedId:'missing-bridge'}];
 const errors=validateMissions([mission]).join('\n');
 assert.ok(errors.includes('missing-sentry'));
 assert.ok(errors.includes('missing-bridge'));
});
test('2-3 can acquire an IFF disguise from its power plant',()=>{
 assert.deepEqual(validateMissions([MISSION_2_3]),[]);
 const mission=structuredClone(MISSION_2_3);
 mission.facilityIffDisguise={...mission.facilityIffDisguise!,facilityId:'merc-latlon'};
 assert.ok(validateMissions([mission]).some(error=>error.includes('missing acquisition facility: merc-latlon')));
 const invalidDuration=structuredClone(MISSION_2_3);
 invalidDuration.assaults![0]!.retaliateOnFacilityHitDuration=0;
 assert.ok(validateMissions([invalidDuration]).some(error=>error.includes('facility retaliation duration')));
 const missingRetaliationFacility=structuredClone(MISSION_2_3);
 missingRetaliationFacility.assaults=[{...missingRetaliationFacility.assaults![0]!,retaliateOnFacilityHitOnly:true},...missingRetaliationFacility.assaults!.slice(1)];
 assert.ok(validateMissions([missingRetaliationFacility]).some(error=>error.includes('no facility trigger')));
});
test('2-3 may require meeting Thane without making him a radio companion',()=>{
 const mission=structuredClone(MISSION_2_3);mission.companions=mission.companions?.filter(member=>member.personId!=='thane');
 assert.deepEqual(validateMissions([mission]),[]);
});
test('waypoint reinforcement triggers validate their waypoint, radius, required unit and spawn group',()=>{
 const mission=structuredClone(MISSION_2_3);
 mission.reinforcementTriggers=[{id:'invalid-wave',waypointId:99,range:0,requiresAliveUnitId:'missing-unit',units:[]}];
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['missing waypoint: 99','range must be positive','needs units','missing unit: missing-unit'])assert.ok(errors.includes(expected),expected);
});
test('2-1 sortie and companion sabotage require existing people, objectives and destinations',()=>{
 const mission=structuredClone(MISSION_2_1);
 mission.objectives=[{id:'missing-sortie',type:'eliminate-sortie',sortieId:'absent',label:{ja:'',en:''}}];
 mission.infantrySorties=[{...mission.infantrySorties![0]!,boardingTargetId:'absent-tower',afterObjectiveIds:['absent-objective']}];
 mission.companionSabotage={...mission.companionSabotage!,personId:'absent-person',facilityId:'absent-facility',range:0};
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['absent','absent-tower','absent-objective','missing companion','missing boardable facility','invalid waypoint, range or hold time'])assert.ok(errors.includes(expected),expected);
});

test('ion strike requires valid targets, radio cues and positive timing',()=>{
 const mission=structuredClone(MISSION_3_5);
 mission.ionStrike={...mission.ionStrike!,facilityId:'missing-laboratory',retreatUnitId:'missing-ally',retreatOnDestroyedUnitIds:['missing-kylie'],warningRadioIds:['missing-radio'],delay:0,safeRadius:0};
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['missing-laboratory','missing-ally','missing-kylie','missing-radio','positive range, delay and safe radius'])assert.ok(errors.includes(expected),expected);
});
test('beforeIonLock requires an ion strike and a lead inside its delay',()=>{
 const late=structuredClone(MISSION_3_5);late.bgm={...late.bgm!,beforeIonLock:{lead:late.ionStrike!.delay+1,trackId:'bgm-defeated'}};
 assert.ok(validateMissions([late]).join('\n').includes('beforeIonLock lead'));
 const bare=structuredClone(MISSION_3_3);bare.bgm={...bare.bgm!,beforeIonLock:{lead:2,trackId:'bgm-defeated'}};
 assert.ok(validateMissions([bare]).join('\n').includes('beforeIonLock needs an ion strike'));
});
test('pop-up turrets require their control facility',()=>{
 const mission=structuredClone(MISSION_3_5);
 mission.units=mission.units.map(unit=>unit.id==='popup-turret-1'?{...unit,controlFacilityId:'missing-control'}:unit);
 assert.ok(validateMissions([mission]).join('\n').includes('missing turret control: missing-control'));
});

test('every registered mission has valid identities, references and completion data',()=>{
 assert.deepEqual(validateMissions(MISSIONS),[]);
});
test('a bridge anchor must stay on its river path',()=>{
 const mission=structuredClone(MISSION_3_4);
 mission.terrain.river={...mission.terrain.river!,x:mission.terrain.river!.x+200};
 assert.ok(validateMissions([mission]).some(error=>error.includes('bridge ur-alr-bridge anchor is away from its river')));
});
test('4-3 bridge encounter needs an existing bridge and unique units',()=>{
 const absent=structuredClone(MISSION_4_3);absent.bridgeEncounter={...absent.bridgeEncounter!,bridgeId:'missing-bridge'};
 assert.ok(validateMissions([absent]).join('\n').includes('bridge encounter references missing bridge'));
 const duplicate=structuredClone(MISSION_4_3);duplicate.bridgeEncounter={...duplicate.bridgeEncounter!,units:[duplicate.units[0]!]};
 assert.ok(validateMissions([duplicate]).join('\n').includes('duplicate unit ID'));
});
test('4-6 difficulty vehicle must resolve to a registered kind',()=>{
 const mission=structuredClone(MISSION_4_6);
 mission.units=mission.units.map(unit=>unit.id==='player-hawk'?{...unit,kindsByDifficulty:{Hard:'missing-hawk' as never}}:unit);
 assert.ok(validateMissions([mission]).some(error=>error.includes('invalid difficulty vehicle: Hard / missing-hawk')));
});
test('4-6 completion delay must be finite and nonnegative',()=>{
 const mission=structuredClone(MISSION_4_6);
 mission.completionDelay=-1;
 assert.ok(validateMissions([mission]).some(error=>error.includes('completion delay must be nonnegative')));
});
test('4-5 completion sequence requires an existing facility, companion and casualty time before victory',()=>{
 const mission=structuredClone(MISSION_4_5);
 mission.completionSequence={...mission.completionSequence!,whenFacilityDestroyedId:'missing-lab',casualty:{personId:'missing-person',after:5}};
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['missing-lab','missing-person','invalid casualty time'])assert.ok(errors.includes(expected),expected);
});
test('2-6 rejects impossible AIP counts, invalid retreats and missing conditional radio towers',async()=>{
 const {MISSION_2_6}=await import('./mission-2-6.ts');const mission=structuredClone(MISSION_2_6);
 mission.objectives=[{id:'impossible',type:'eliminate-count',unitIds:['merc-aip-north'],requiredKills:9,label:{ja:'試験',en:'Test'}}];
 mission.assaults=[{...mission.assaults![0]!,retreatAt:1,retreatToRange:0}];
 mission.radioTriggers=[{id:'missing',event:'time-if-unit-unoccupied',at:1,unitId:'missing-tower',speakerId:'kylie',vehicleKind:'merc-meson-tower',line:{ja:'試験',en:'Test'}}];
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['invalid requiredKills','retreat needs a time','missing-tower'])assert.ok(errors.includes(expected),expected);
});
test('3-2 scripted routes and encounter radio require valid units and timing',()=>{
 const mission=structuredClone(MISSION_3_2);
 mission.unitRoutes=[{unitId:'missing-route-unit',x:NaN,z:0,startAt:-1}];
 mission.radioTriggers=[{id:'bad-encounter',event:'encounter',at:-1,range:0,unitIds:['missing-ally'],enemyUnitIds:[],speakerId:'thane',vehicleKind:'union-aip',line:{ja:'',en:''}}];
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['missing-route-unit','unit route has invalid','missing-ally','needs encounter units','invalid encounter timing'])assert.ok(errors.includes(expected),expected);
});
test('3-2 companion facility routes validate their pilot, target and firing positions',()=>{
 const mission=structuredClone(MISSION_3_2),route=mission.unitRoutes![1]!;
 mission.unitRoutes=[{...route,personId:'missing-pilot',attackTargetIds:['missing-facility'],attackPositions:[]}];
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['invalid companion','missing-facility','unmatched attack positions'])assert.ok(errors.includes(expected),expected);
});
test('facility IFF disguise requires a bridge control, valid codes and existing vehicles',()=>{
 const mission=structuredClone(MISSION_3_4);
 mission.facilityIffDisguise={facilityId:'missing-control',enemyIff:'9999',footIff:'4033',vehicleIds:['missing-unit']};
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['missing-control','invalid code','missing-unit'])assert.ok(errors.includes(expected),expected);
});
test('3-4 waypoint arrivals and controlled mines reference existing people and facilities',()=>{
 const mission=structuredClone(MISSION_3_4);
 mission.rendezvous={waypointId:999,radioId:'missing-radio',units:[{...MISSION_3_4.rendezvous!.units[0]!,personId:'missing-person'}]};
 mission.minefields![0]!.controlFacilityId='missing-mine-control';
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['missing waypoint','matching companion','missing-radio','missing-mine-control'])assert.ok(errors.includes(expected),expected);
});
test('registered missions do not start units or personnel inside mountain peaks',()=>{
 for(const mission of MISSIONS)for(const [index,peak] of (mission.terrain.peaks??[]).entries())for(const actor of [...mission.units,...(mission.bridgeEncounter?.units??[]),...(mission.personnel??[])]){
  const radius=Math.hypot((actor.x-peak.x)/(peak.width/2+5),(actor.z-peak.z)/(peak.depth/2+5));
  assert.ok(radius>=1,`${mission.id} peak ${index} encloses ${'id' in actor?actor.id:actor.personId}`);
 }
});
test('catalog validation reports broken references and duplicate identities together',()=>{
 const mission=structuredClone(MISSION_3_3);
 mission.units=[...mission.units,mission.units[0]];
 mission.assignedUnitId='missing-assigned';mission.startMountedUnitId='missing-start';
 mission.objectives=[...mission.objectives,{id:'bad-waypoint',type:'reach',waypointId:999,label:{ja:'test',en:'test'}},{id:'bad-unit',type:'eliminate',unitIds:['missing-enemy'],label:{ja:'test',en:'test'}}];
 mission.companions=[{...mission.companions![0],personId:'missing-person'}];
 const errors=validateMissions([mission,mission]).join('\n');
 for(const expected of ['duplicate mission ID','duplicate unit ID','missing-assigned','missing-start','missing waypoint: 999','missing-enemy','missing-person'])assert.ok(errors.includes(expected),expected);
});
test('invalid authoring data cannot silently create an unfinishable mission',()=>{
 const mission=structuredClone(MISSION_3_3);
 mission.objectives=[{id:'board',type:'board-faction',faction:'scorp',personIds:['unknown'],label:{ja:'test',en:'test'}},{id:'meeting',type:'meet-person',personId:'unknown',range:0,label:{ja:'test',en:'test'}},{id:'lure',type:'lure',unitId:'unknown',label:{ja:'test',en:'test'}}];
 mission.lures=[{unitId:'unknown',weapon:'VISOM',hits:0}];
 mission.terrain.minZ=mission.terrain.maxZ;mission.units[0].x=NaN;mission.initialYaw=NaN;
 const errors=validateMissions([mission]).join('\n');
 for(const expected of ['missing person: unknown','missing infantry person: unknown','invalid meeting range','missing unit: unknown','positive integer','terrain bounds','non-finite coordinates','initialYaw must be finite'])assert.ok(errors.includes(expected),expected);
 mission.objectives=[];assert.ok(validateMissions([mission]).some(e=>e.includes('no objectives')));
 mission.completionEnabled=false;assert.ok(!validateMissions([mission]).some(e=>e.includes('no objectives')));
});

test('defense authoring rejects absent protected targets, attackers, power sources and invalid assault schedules',async()=>{
 const {MISSION_2_6}=await import('./mission-2-6.ts');const def=structuredClone(MISSION_2_6);def.objectives=[{id:'guard',type:'defend',targetIds:['absent-citadel'],attackerIds:['absent-raider'],label:{ja:'防衛',en:'Defend'}}];def.units=[{...def.units[0],powerSourceId:'absent-plant'},...def.units.slice(1)];def.assaults=[{unitId:'absent-raider',targetId:'absent-citadel',startAt:-1}];
 const errors=validateMissions([def]).join('\n');for(const expected of ['absent-citadel','absent-raider','absent-plant','startAt'])assert.ok(errors.includes(expected));
});

test('infantry sorties reject a missing source facility and invalid timing',()=>{
 const mission=structuredClone(MISSION_3_3);mission.infantrySorties=[{id:'bad-sortie',facilityId:'missing-room',vehicleKind:'scorp-asv',range:0,count:0,delay:-1,interval:0}];const errors=validateMissions([mission]).join('\n');assert.ok(errors.includes('missing-room'));assert.ok(errors.includes('invalid count or timing'));
});

test('1-4 board-facility requires a facility that exists',async()=>{
 const {MISSION_1_4}=await import('./mission-1-4.ts');const mission=structuredClone(MISSION_1_4);
 mission.objectives=[{id:'enter',type:'board-facility',facilityId:'missing-latlon',label:{ja:'入る',en:'Enter'}}];
 assert.ok(validateMissions([mission]).some(error=>error.includes('missing-latlon')));
});

test('4-2 occupation and garrison references are validated',async()=>{
 const {MISSION_4_2}=await import('./mission-4-2.ts');const mission=structuredClone(MISSION_4_2);mission.garrison=['missing-guard'];mission.objectives=[{id:'board',type:'board-unit',unitId:'missing-tower',label:{ja:'搭乗',en:'Board'}}];
 const errors=validateMissions([mission]).join('\n');assert.ok(errors.includes('missing-guard'));assert.ok(errors.includes('missing-tower'));
});

test('4-2 respawn timing and unit references are validated',async()=>{
 const {MISSION_4_2}=await import('./mission-4-2.ts');const mission=structuredClone(MISSION_4_2);
 mission.respawnDelay=-1;mission.respawningUnits=['missing-guard'];
 const errors=validateMissions([mission]).join('\n');assert.ok(errors.includes('respawn delay'));assert.ok(errors.includes('missing-guard'));
});

test('river paths need multiple finite points inside the mission bounds',async()=>{
 const {MISSION_4_2}=await import('./mission-4-2.ts');const mission=structuredClone(MISSION_4_2);
 mission.terrain.river!.path=[{x:0,z:0}];assert.ok(validateMissions([mission]).some(error=>error.includes('river path needs at least two points')));
 mission.terrain.river!.path=[{x:0,z:0},{x:mission.terrain.halfWidth+1,z:0}];assert.ok(validateMissions([mission]).some(error=>error.includes('river path point 2 is outside terrain bounds')));
});


test('elimination BGM rejects an empty roster, duplicate IDs and absent enemies',()=>{
 const mission=structuredClone(MISSION_3_3);mission.bgm!.afterEliminate={unitIds:[],trackId:'next'};assert.ok(validateMissions([mission]).some(e=>e.includes('BGM afterEliminate has no units')));
 mission.bgm!.afterEliminate.unitIds=['missing','missing'];const errors=validateMissions([mission]).join('\n');assert.ok(errors.includes('duplicate BGM afterEliminate unit ID'));assert.ok(errors.includes('BGM afterEliminate references missing unit: missing'));
 mission.bgm!.afterEliminate=undefined;mission.bgm!.afterAssault={boardUnitId:'missing',unitIds:[],trackId:'bgm-union-march'};assert.ok(validateMissions([mission]).some(e=>e.includes('BGM afterAssault has no units')));
 mission.bgm!.afterAssault={boardUnitId:'missing',unitIds:['missing','missing'],trackId:'bgm-union-march'};const assaultErrors=validateMissions([mission]).join('\n');assert.ok(assaultErrors.includes('duplicate BGM afterAssault unit ID'));assert.ok(assaultErrors.includes('BGM afterAssault references missing unit: missing'));assert.ok(assaultErrors.includes('BGM afterAssault has no assault: missing'));
 mission.bgm!.afterAssault=undefined;mission.bgm!.afterRadio={radioId:'missing-radio',trackId:'bgm-credits'};assert.ok(validateMissions([mission]).some(e=>e.includes('BGM afterRadio references missing radio: missing-radio')));
 mission.bgm!.afterRadio=undefined;mission.bgm!.afterBridge={bridgeId:'missing-bridge',trackId:'bgm-merc-region'};assert.ok(validateMissions([mission]).some(e=>e.includes('BGM afterBridge references missing bridge: missing-bridge')));
 mission.bgm!.afterBridge=undefined;mission.bgm!.afterWaypoint={waypointId:99,trackId:'bgm-infiltrating-darken-territory'};assert.ok(validateMissions([mission]).some(e=>e.includes('BGM afterWaypoint references missing waypoint: 99')));
});

test('catalog validation always reports an assigned unit reference absent from the mission',()=>{
 for(let index=0;index<64;index++){
  const mission=structuredClone(MISSION_3_3);mission.assignedUnitId=`missing-unit-${index}`;
  assert.ok(validateMissions([mission]).length>0,mission.assignedUnitId);
 }
});

test('difficulty-limited reinforcements cannot be required by mission progress',()=>{
 const mission=structuredClone(MISSION);
 mission.units=[...mission.units,{id:'hard-extra',kind:'merc-sentry',x:40,z:180,pilot:true,difficulties:['Hard']}];
 assert.deepEqual(validateMissions([mission]),[]);
 mission.objectives=[...mission.objectives,{id:'extra-target',type:'eliminate',unitIds:['hard-extra'],label:{ja:'追加機を倒す',en:'Destroy extra unit'}}];
 assert.ok(validateMissions([mission]).some(error=>error.includes('objective extra-target references difficulty-limited unit: hard-extra')));
 mission.objectives=mission.objectives.slice(0,-1);mission.units=[...mission.units.slice(0,-1),{...mission.units.at(-1)!,difficulties:[]}];
 assert.ok(validateMissions([mission]).some(error=>error.includes('invalid difficulties')));
});

test('Codex content rules document all three content-addition templates',async()=>{
 const {readFile}=await import('node:fs/promises');
 const rules=await readFile(new URL('../../../../docs/technical/codex-rules.md',import.meta.url),'utf8');
 for(const section of ['機体追加のプロンプトテンプレート','ミッション追加のプロンプトテンプレート','既存ミッションのマップ拡張テンプレート'])assert.ok(rules.includes(section),section);
});
