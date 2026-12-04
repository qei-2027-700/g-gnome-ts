import type {MissionDefinition,Spawn} from './types.ts';
import {VEHICLES} from '../vehicles.ts';
import {riverFrameAtZ} from './river.ts';

// Validate authoring references before constructing a simulation or a briefing.
export function validateMissions(missions:readonly MissionDefinition[]):string[]{
 const errors:string[]=[],catalog=new Set<string>();
 for(const mission of missions){
  const fail=(message:string)=>errors.push(`${mission.id}: ${message}`);
  if(catalog.has(mission.id))fail('duplicate mission ID');catalog.add(mission.id);
  if(mission.footWeapons?.egger&&mission.footSecondaryWeapon==='EGGER')fail('foot EGGER cannot occupy slot 2 and slot 3');
  if(mission.footWeapons?.egger&&(!Number.isInteger(mission.footWeapons.egger.ammo)||mission.footWeapons.egger.ammo<1))fail('foot EGGER ammo must be a positive integer');
  const unique=(values:readonly (string|number)[],label:string)=>{const seen=new Set<string|number>();for(const value of values){if(seen.has(value))fail(`duplicate ${label}: ${value}`);seen.add(value);}return seen;};
  if(mission.footWeapons?.laserSite){const site=mission.footWeapons.laserSite;if(!Number.isFinite(site.range)||site.range<=0)fail('laser site range must be positive');if(!site.facilityIds.length)fail('laser site has no facilities');unique(site.facilityIds,'laser site facility ID');for(const id of site.facilityIds)if(!mission.base?.buildings.some(building=>building.id===id))fail(`laser site references missing facility: ${id}`);}
  if(mission.mountedLaserSite){const site=mission.mountedLaserSite;if(!Number.isFinite(site.range)||site.range<=0)fail('mounted laser site range must be positive');if(!site.facilityIds.length)fail('mounted laser site has no facilities');unique(site.facilityIds,'mounted laser site facility ID');for(const id of site.facilityIds)if(!mission.base?.buildings.some(building=>building.id===id))fail(`mounted laser site references missing facility: ${id}`);}
  const allUnits=[...mission.units,...(mission.rendezvous?.units??[]),...(mission.bridgeEncounter?.units??[]),...(mission.reinforcementTriggers??[]).flatMap(trigger=>trigger.units)];
  const units=unique(allUnits.map(u=>u.id),'unit ID');
  const conditionalUnits=new Set(mission.units.filter(unit=>unit.difficulties).map(unit=>unit.id));
  for(const unit of mission.units)if(unit.difficulties){
   if(!unit.difficulties.length||new Set(unit.difficulties).size!==unit.difficulties.length||unit.difficulties.some(difficulty=>!['Easy','Medium','Hard'].includes(difficulty)))fail(`unit ${unit.id} has invalid difficulties`);
   if(unit.personId)fail(`difficulty-limited unit has a crew reference: ${unit.id}`);
  }
  for(const unit of mission.units)if(unit.kindsByDifficulty)for(const [difficulty,kind] of Object.entries(unit.kindsByDifficulty)){
   if(!['Easy','Medium','Hard'].includes(difficulty)||!Object.hasOwn(VEHICLES,kind))fail(`unit ${unit.id} has invalid difficulty vehicle: ${difficulty} / ${kind}`);
  }
  for(const unit of mission.rendezvous?.units??[])if(unit.difficulties)fail(`rendezvous unit cannot be difficulty-limited: ${unit.id}`);
  for(const unit of mission.bridgeEncounter?.units??[])if(unit.difficulties)fail(`bridge encounter unit cannot be difficulty-limited: ${unit.id}`);
  for(const unit of mission.reinforcementTriggers?.flatMap(trigger=>trigger.units)??[])if(unit.difficulties)fail(`reinforcement unit cannot be difficulty-limited: ${unit.id}`);
  const waypoints=unique(mission.waypoints.map(w=>w.id),'waypoint ID');
  unique(mission.objectives.map(o=>o.id),'objective ID');
  unique((mission.reinforcementTriggers??[]).map(trigger=>trigger.id),'reinforcement trigger ID');
  for(const trigger of mission.reinforcementTriggers??[]){
   if(!waypoints.has(trigger.waypointId))fail(`reinforcement trigger references missing waypoint: ${trigger.waypointId}`);
   if(!Number.isFinite(trigger.range)||trigger.range<=0)fail(`reinforcement trigger ${trigger.id} range must be positive`);
   if(!trigger.units.length)fail(`reinforcement trigger ${trigger.id} needs units`);
   if(trigger.radioId&&!mission.radioTriggers?.some(cue=>cue.id===trigger.radioId&&cue.event==='scripted'))fail(`reinforcement trigger ${trigger.id} references missing scripted radio: ${trigger.radioId}`);
  }
  const people=unique([...allUnits.flatMap(u=>u.personId?[u.personId]:[]),...(mission.personnel??[]).map(p=>p.personId)],'person ID');
  if(mission.rendezvous){const meeting=mission.rendezvous;if(!waypoints.has(meeting.waypointId))fail(`rendezvous references missing waypoint: ${meeting.waypointId}`);if(!meeting.units.length)fail('rendezvous needs units');for(const unit of meeting.units)if(!unit.personId||!mission.companions?.some(member=>member.personId===unit.personId&&member.unitId===unit.id))fail(`rendezvous unit lacks matching companion: ${unit.id}`);if(meeting.radioId&&!mission.radioTriggers?.some(trigger=>trigger.id===meeting.radioId&&trigger.event==='scripted'))fail(`rendezvous radio references missing scripted trigger: ${meeting.radioId}`);}
  if(mission.bridgeEncounter){const encounter=mission.bridgeEncounter;if(![mission.terrain.river,...mission.terrain.rivers??[]].some(river=>river?.bridgeId===encounter.bridgeId))fail(`bridge encounter references missing bridge: ${encounter.bridgeId}`);if(!encounter.units.length)fail('bridge encounter needs units');}
  if(mission.vehicleElevator){const e=mission.vehicleElevator;if(![e.x,e.z,e.width,e.depth].every(Number.isFinite)||e.width<=0||e.depth<=0)fail('invalid vehicle elevator');
   if(e.launch){const launch=e.launch;if(!mission.base?.buildings.some(building=>building.id===launch.facilityId&&building.kind==='vehicle-elevator'))fail(`vehicle launch references missing elevator: ${launch.facilityId}`);if(!Number.isFinite(launch.interval)||launch.interval<=0)fail('vehicle launch interval must be positive');if(!Number.isInteger(launch.limit)||launch.limit<1)fail('vehicle launch limit must be a positive integer');if(!/^[0-7]{4}$/.test(launch.iff))fail('vehicle launch has invalid IFF');if(![launch.exit.x,launch.exit.z,launch.yaw??0].every(Number.isFinite))fail('vehicle launch exit is not finite');}}
  const designatorEquipped=(unit:Spawn)=>!!(unit.overrides?.weapons?.includes('LaserSite')||!unit.overrides?.weapons&&mission.vehicleOverrides?.[unit.kind]?.weapons?.includes('LaserSite'));
  if(allUnits.some(designatorEquipped)&&!mission.mountedLaserSite)fail('LaserSite equipment needs a mounted laser site');
  if(mission.shieldProtectionRadius!==undefined&&(!Number.isFinite(mission.shieldProtectionRadius)||mission.shieldProtectionRadius<=0))fail('invalid shield protection radius');
  const unitRef=(id:string,label:string)=>{if(!units.has(id))fail(`${label} references missing unit: ${id}`);else if(conditionalUnits.has(id))fail(`${label} references difficulty-limited unit: ${id}`);};
  for(const trigger of mission.reinforcementTriggers??[])if(trigger.requiresAliveUnitId){unitRef(trigger.requiresAliveUnitId,`reinforcement trigger ${trigger.id}`);if(!mission.units.some(unit=>unit.id===trigger.requiresAliveUnitId))fail(`reinforcement trigger ${trigger.id} requires a unit present at mission start: ${trigger.requiresAliveUnitId}`);}
  unitRef(mission.assignedUnitId,'assignedUnitId');
  if(mission.startMountedUnitId)unitRef(mission.startMountedUnitId,'startMountedUnitId');
  if(mission.bgm?.afterEliminate){const cue=mission.bgm.afterEliminate;if(!cue.unitIds.length)fail('BGM afterEliminate has no units');unique(cue.unitIds,'BGM afterEliminate unit ID');for(const id of cue.unitIds)unitRef(id,'BGM afterEliminate');}
  if(mission.bgm?.afterAssault){const cue=mission.bgm.afterAssault;if(!cue.unitIds.length)fail('BGM afterAssault has no units');unitRef(cue.boardUnitId,'BGM afterAssault');unique(cue.unitIds,'BGM afterAssault unit ID');for(const id of cue.unitIds){unitRef(id,'BGM afterAssault');if(!mission.assaults?.some(assault=>assault.unitId===id))fail(`BGM afterAssault has no assault: ${id}`);}}
  if(mission.bgm?.afterRadio&&!mission.radioTriggers?.some(trigger=>trigger.id===mission.bgm?.afterRadio?.radioId))fail(`BGM afterRadio references missing radio: ${mission.bgm.afterRadio.radioId}`);
  if(mission.bgm?.beforeIonLock){const cue=mission.bgm.beforeIonLock;if(!mission.ionStrike)fail('BGM beforeIonLock needs an ion strike');else if(!Number.isFinite(cue.lead)||cue.lead<0||cue.lead>mission.ionStrike.delay)fail('BGM beforeIonLock lead must fit the ion delay');}
  if(mission.bgm?.afterBridge&&![mission.terrain.river,...mission.terrain.rivers??[]].some(river=>river?.bridgeId===mission.bgm?.afterBridge?.bridgeId))fail(`BGM afterBridge references missing bridge: ${mission.bgm.afterBridge.bridgeId}`);
  if(mission.bgm?.afterWaypoint&&!waypoints.has(mission.bgm.afterWaypoint.waypointId))fail(`BGM afterWaypoint references missing waypoint: ${mission.bgm.afterWaypoint.waypointId}`);
  const targets=new Set([...units,...(mission.base?.buildings??[]).map((b,i)=>b.id??`facility-${b.kind??'command'}-${i}`)]);
  if(mission.facilityIffDisguise){const disguise=mission.facilityIffDisguise;
   if(!mission.base?.buildings.some(b=>b.id===disguise.facilityId&&(b.kind==='bridge-control'||b.kind==='power-plant')))fail(`IFF disguise references missing acquisition facility: ${disguise.facilityId}`);
   if(!/^[0-7]{4}$/.test(disguise.enemyIff)||!/^[0-7]{4}$/.test(disguise.footIff))fail('IFF disguise has invalid code');
   if(!disguise.vehicleIds.length)fail('IFF disguise has no vehicles');
   unique(disguise.vehicleIds,'IFF disguise vehicle ID');for(const id of disguise.vehicleIds)unitRef(id,'IFF disguise');
  }
  const targetRef=(id:string,label:string)=>{if(!targets.has(id))fail(`${label} references missing target: ${id}`);else if(conditionalUnits.has(id))fail(`${label} references difficulty-limited unit: ${id}`);};
  for(const unit of allUnits)if(unit.powerSourceId){const source=mission.base?.buildings.find(b=>b.id===unit.powerSourceId);if(!source||source.kind!=='power-plant')fail(`unit ${unit.id} references missing power plant: ${unit.powerSourceId}`);}
  for(const unit of allUnits)if(unit.controlFacilityId){const source=mission.base?.buildings.find(b=>b.id===unit.controlFacilityId);if(!source||source.kind!=='popup-turret-control')fail(`unit ${unit.id} references missing turret control: ${unit.controlFacilityId}`);}
  for(const person of mission.personnel??[]){if(person.facilityId){if(!mission.base?.buildings.some(b=>b.id===person.facilityId))fail(`person ${person.personId} references missing facility: ${person.facilityId}`);}if(person.boardingTargetId)unitRef(person.boardingTargetId,`person ${person.personId}`);if(person.facilityId&&person.boardingTargetId)fail(`person ${person.personId} has conflicting locations`);if(person.follow&&(person.facilityId||person.boardingTargetId))fail(`person ${person.personId} cannot follow from another location`);if(person.follow&&(person.faction||person.iff))fail(`person ${person.personId} cannot follow from another faction`);if(person.iff!==undefined&&person.iff==='')fail(`person ${person.personId} has an empty IFF`);}
  for(const id of mission.autoPassengerOnBoard??[])unitRef(id,'auto passenger');
  unique(mission.respawningUnits??[],'respawning unit ID');
  for(const id of mission.respawningUnits??[])unitRef(id,'respawning unit');
  if(mission.respawnDelay!==undefined&&(!Number.isFinite(mission.respawnDelay)||mission.respawnDelay<0))fail('respawn delay must be nonnegative');
  unique(mission.autoPassengerOnBoard??[],'auto passenger unit ID');
  if(mission.passengerIff){const rule=mission.passengerIff;unitRef(rule.unitId,'passenger IFF');if(!/^[0-7]{4}$/.test(rule.iff))fail('passenger IFF has invalid code');}
  if(mission.vehicleClaim){const claim=mission.vehicleClaim;if(!['union','merc','darken','scorp'].includes(claim.faction))fail('vehicle claim has invalid faction');if(!Number.isFinite(claim.range)||claim.range<=0)fail('vehicle claim range must be positive');if(!claim.unitIds.length)fail('vehicle claim has no units');unique(claim.unitIds,'vehicle claim unit');for(const id of claim.unitIds)unitRef(id,'vehicle claim');}
  for(const assault of mission.assaults??[]){unitRef(assault.unitId,'assault');targetRef(assault.targetId,'assault');if(!Number.isFinite(assault.startAt)||assault.startAt<0)fail('assault startAt must be nonnegative');if(assault.engageRange!==undefined&&(!Number.isFinite(assault.engageRange)||assault.engageRange<=0))fail('assault engageRange must be positive');if(assault.afterEliminateUnitId){unitRef(assault.afterEliminateUnitId,'assault trigger');if(assault.afterEliminateUnitId===assault.unitId)fail('assault cannot trigger itself');}if(assault.unlessEliminatedUnitId){unitRef(assault.unlessEliminatedUnitId,'assault suppressor');if(assault.unlessEliminatedUnitId===assault.unitId)fail('assault cannot suppress itself');}if(assault.retaliateOnFacilityHitId&&!mission.base?.buildings.some(building=>building.id===assault.retaliateOnFacilityHitId))fail(`assault references missing retaliation facility: ${assault.retaliateOnFacilityHitId}`);if(assault.retaliateOnFacilityHitOnly&&!assault.retaliateOnFacilityHitId)fail(`assault ${assault.unitId} only retaliates when a facility is hit but has no facility trigger`);if(assault.retaliateOnFacilityHitDuration!==undefined&&(!assault.retaliateOnFacilityHitId||!Number.isFinite(assault.retaliateOnFacilityHitDuration)||assault.retaliateOnFacilityHitDuration<=0))fail('assault facility retaliation duration needs a facility trigger and positive duration');if(assault.stopWhenBridgeRaisedId&&![mission.terrain.river,...mission.terrain.rivers??[]].some(r=>r?.bridgeId===assault.stopWhenBridgeRaisedId))fail(`assault references missing bridge: ${assault.stopWhenBridgeRaisedId}`);}
  for(const assault of mission.assaults??[])if(assault.retaliateAfterHits!==undefined&&(!Number.isInteger(assault.retaliateAfterHits)||assault.retaliateAfterHits<1))fail(`assault retaliation hit count must be a positive integer: ${assault.unitId}`);
  for(const assault of mission.assaults??[])if(assault.retreatAt!==undefined||assault.retreatToRange!==undefined){
   const at=assault.retreatAt??NaN,range=assault.retreatToRange??NaN;
   if(!Number.isFinite(at)||at<=assault.startAt||!Number.isFinite(range)||range<=0)fail(`assault retreat needs a time after its start and a positive range: ${assault.unitId}`);
  }
  for(const assault of mission.assaults??[]){
   if(assault.engageUnitIds){unique(assault.engageUnitIds,`assault engage unit ${assault.unitId}`);for(const id of assault.engageUnitIds)unitRef(id,'assault engage');}
   if(assault.rally&&![assault.rally.x,assault.rally.z].every(Number.isFinite))fail(`assault rally is invalid: ${assault.unitId}`);
   if(!!assault.advanceTo!==!!assault.advanceAfterUnitIds?.length)fail(`assault advance needs units and a point: ${assault.unitId}`);
   if(assault.advanceTo&&![assault.advanceTo.x,assault.advanceTo.z].every(Number.isFinite))fail(`assault advance point is invalid: ${assault.unitId}`);
   if(assault.advanceAfterUnitIds){unique(assault.advanceAfterUnitIds,`assault advance unit ${assault.unitId}`);for(const id of assault.advanceAfterUnitIds){unitRef(id,'assault advance');if(id===assault.unitId)fail(`assault cannot advance after itself: ${assault.unitId}`);}}
  }
  unique((mission.unitRoutes??[]).map(route=>route.unitId),'unit route ID');
  for(const route of mission.unitRoutes??[]){unitRef(route.unitId,'unit route');if(route.personId&&!mission.companions?.some(member=>member.personId===route.personId&&member.unitId===route.unitId))fail(`unit route ${route.unitId} has invalid companion`);if(![route.x,route.z,route.startAt,...(route.via??[]).flatMap(point=>[point.x,point.z]),...(route.attackPositions??[]).flatMap(point=>[point.x,point.z])].every(Number.isFinite)||route.startAt<0)fail('unit route has invalid coordinates or startAt');if(route.attackPositions?.length!==undefined&&route.attackPositions.length!==route.attackTargetIds?.length)fail(`unit route ${route.unitId} has unmatched attack positions`);for(const id of route.attackTargetIds??[])targetRef(id,'unit route');}
  unique((mission.groundShields??[]).map(shield=>shield.id),'ground shield ID');
  for(const shield of mission.groundShields??[]){if(!mission.base?.buildings.some(b=>b.id===shield.powerPlantId&&b.kind==='power-plant'))fail(`ground shield ${shield.id} references missing power plant`);if(![shield.x,shield.z,shield.width,shield.depth,shield.height].every(Number.isFinite)||shield.width<=0||shield.depth<=0||shield.height<=0)fail(`ground shield ${shield.id} has invalid dimensions`);}
  for(const supply of mission.supplies??[]){if(!waypoints.has(supply.waypointId))fail(`supply references missing waypoint: ${supply.waypointId}`);if(supply.kind==='shield-doubler'&&(!Number.isFinite(supply.duration)||supply.duration<=0))fail('shield doubler duration must be positive');}
  unique((mission.supplies??[]).map(s=>s.waypointId),'supply waypoint ID');
  if(mission.airSupport){unitRef(mission.airSupport.unitId,'air support');if(mission.units.find(u=>u.id===mission.airSupport?.unitId)?.pilot!==false)fail('air support unit must start unoccupied');}
  unique((mission.assaults??[]).map(a=>a.unitId),'assault unit ID');
  for(const objective of mission.objectives){
   if((objective.type==='raise-bridge'||objective.type==='lower-bridge')&&![mission.terrain.river,...mission.terrain.rivers??[]].some(r=>r?.bridgeId===objective.bridgeId))fail(`objective ${objective.id} references missing bridge: ${objective.bridgeId}`);
   if(objective.type==='defend'&&objective.untilBridgeId&&mission.terrain.river?.bridgeId!==objective.untilBridgeId)fail(`objective ${objective.id} references missing bridge: ${objective.untilBridgeId}`);
   if(objective.type==='board-unit')unitRef(objective.unitId,`objective ${objective.id}`);
   if(objective.type==='board-facility'&&!mission.base?.buildings.some(b=>b.id===objective.facilityId))fail(`objective ${objective.id} references missing facility: ${objective.facilityId}`);
   if(objective.type==='board-player'&&!people.has(objective.personId))fail(`objective ${objective.id} references missing person: ${objective.personId}`);
   if(objective.type==='defend'){if(objective.requiredKills!==undefined&&(!Number.isInteger(objective.requiredKills)||objective.requiredKills<1||objective.requiredKills>objective.attackerIds.length))fail(`objective ${objective.id} has invalid requiredKills`);if(!objective.targetIds.length||!objective.attackerIds.length)fail(`objective ${objective.id} has no defense targets or attackers`);for(const id of objective.targetIds)targetRef(id,`objective ${objective.id}`);for(const id of objective.attackerIds)unitRef(id,`objective ${objective.id}`);}
   if(objective.type==='reach'&&!waypoints.has(objective.waypointId))fail(`objective ${objective.id} references missing waypoint: ${objective.waypointId}`);
   if(objective.type==='meet-person'){
    const person=mission.personnel?.find(candidate=>candidate.personId===objective.personId);
    if(!person||person.facilityId||person.boardingTargetId)fail(`objective ${objective.id} references missing infantry person: ${objective.personId}`);
    if(!Number.isFinite(objective.range)||objective.range<=0)fail(`objective ${objective.id} has invalid meeting range`);
   }
   if(objective.type==='eliminate'){if(!objective.unitIds.length)fail(`objective ${objective.id} has no targets`);for(const id of objective.unitIds)unitRef(id,`objective ${objective.id}`);}
   if(objective.type==='eliminate-sortie'&&!mission.infantrySorties?.some(sortie=>sortie.id===objective.sortieId))fail(`objective ${objective.id} references missing infantry sortie: ${objective.sortieId}`);
   if(objective.type==='eliminate-count'){if(!Number.isInteger(objective.requiredKills)||objective.requiredKills<1||objective.requiredKills>objective.unitIds.length)fail(`objective ${objective.id} has invalid requiredKills`);for(const id of objective.unitIds)unitRef(id,`objective ${objective.id}`);}
   if(objective.type==='neutralize'){
    if(!objective.unitIds.length&&!objective.facilityIds.length&&!objective.loweredBridgeId)fail(`objective ${objective.id} has no targets`);
    for(const id of objective.unitIds)unitRef(id,`objective ${objective.id}`);
    for(const id of objective.facilityIds)if(!mission.base?.buildings.some(b=>b.id===id))fail(`objective ${objective.id} references missing facility: ${id}`);
    if(objective.loweredBridgeId&&![mission.terrain.river,...mission.terrain.rivers??[]].some(r=>r?.bridgeId===objective.loweredBridgeId))fail(`objective ${objective.id} references missing bridge: ${objective.loweredBridgeId}`);
   }
   if(objective.type==='escort-facility'){
    if(!people.has(objective.personId)||!mission.companions?.some(c=>c.personId===objective.personId))fail(`objective ${objective.id} references missing companion: ${objective.personId}`);
    if(!mission.base?.buildings.some(b=>b.id===objective.facilityId))fail(`objective ${objective.id} references missing facility: ${objective.facilityId}`);
    if(!Number.isFinite(objective.radius)||objective.radius<=0)fail(`objective ${objective.id} has invalid radius`);
    for(const id of objective.afterObjectiveIds)if(id===objective.id||!mission.objectives.some(o=>o.id===id))fail(`objective ${objective.id} references missing prerequisite: ${id}`);
   }
   if(objective.type==='destroy-facility'||objective.type==='destroy-facility-casualty'){if(!objective.facilityIds.length)fail(`objective ${objective.id} has no facilities`);for(const id of objective.facilityIds)if(!mission.base?.buildings.some(b=>b.id===id))fail(`objective ${objective.id} references missing facility: ${id}`);if(objective.type==='destroy-facility-casualty'&&(!people.has(objective.personId)||!mission.companions?.some(c=>c.personId===objective.personId)))fail(`objective ${objective.id} references missing companion: ${objective.personId}`);}
   if(objective.type==='mark-facility-casualty'){if(!mission.base?.buildings.some(b=>b.id===objective.facilityId))fail(`objective ${objective.id} references missing facility: ${objective.facilityId}`);if(!people.has(objective.personId)||!mission.companions?.some(c=>c.personId===objective.personId))fail(`objective ${objective.id} references missing companion: ${objective.personId}`);if(!Number.isFinite(objective.range)||objective.range<=0||!Number.isFinite(objective.holdSeconds)||objective.holdSeconds<=0)fail(`objective ${objective.id} has invalid mark range or time`);}
   if(objective.type==='set-iff'&&!/^[0-7]{4}$/.test(objective.iff))fail(`objective ${objective.id} has invalid IFF`);
   if(objective.type==='lure'){
    unitRef(objective.unitId,`objective ${objective.id}`);
    if(!mission.lures?.some(l=>l.unitId===objective.unitId))fail(`objective ${objective.id} has no lure definition`);
   }
   if(objective.type==='board-faction'){
    if(!objective.personIds.length)fail(`objective ${objective.id} has no people`);
    for(const id of objective.personIds)if(!people.has(id))fail(`objective ${objective.id} references missing person: ${id}`);
   }
  }
  for(const pickup of mission.pickups??[]){if(!people.has(pickup.personId))fail(`pickup references missing person: ${pickup.personId}`);targetRef(pickup.facilityId,'pickup');for(const id of pickup.attackerIds)unitRef(id,'pickup');if(!Number.isInteger(pickup.requiredKills)||pickup.requiredKills<1||pickup.requiredKills>pickup.attackerIds.length)fail('pickup has invalid requiredKills');}
  for(const id of mission.garrison??[])unitRef(id,'garrison');
  unique(mission.respawningUnits??[],'respawning unit ID');
  for(const id of mission.respawningUnits??[]){unitRef(id,'respawning unit');if(mission.units.find(unit=>unit.id===id)?.pilot!==true)fail(`respawning unit must start piloted: ${id}`);}
  for(const b of mission.base?.buildings??[])if(b.bridgeId&&(b.kind!=='bridge-control'||![mission.terrain.river,...mission.terrain.rivers??[]].some(r=>r?.bridgeId===b.bridgeId)))fail(`facility ${b.id} references missing bridge: ${b.bridgeId}`);
  const companions=mission.companions??[];
  unique(companions.map(c=>c.personId),'companion person ID');unique(companions.map(c=>c.key),'companion key');
  if(mission.passengerIff&&!companions.length)fail('passenger IFF needs companions');
  for(const companion of companions){
   if(companion.unitId){unitRef(companion.unitId,`companion ${companion.personId}`);if(allUnits.find(u=>u.id===companion.unitId)?.personId!==companion.personId&&!mission.personnel?.some(p=>p.personId===companion.personId&&p.boardingTargetId===companion.unitId))fail(`companion ${companion.personId} does not match its unit person ID`);}
   else if(companion.facilityId){targetRef(companion.facilityId,`companion ${companion.personId}`);if(!mission.personnel?.some(p=>p.personId===companion.personId&&p.facilityId===companion.facilityId))fail(`companion ${companion.personId} has no facility occupant`);}
   else if(!mission.personnel?.some(p=>p.personId===companion.personId&&!p.facilityId&&!p.boardingTargetId))fail(`companion ${companion.personId} has no starting location`);
  }
  for(const lure of mission.lures??[]){unitRef(lure.unitId,'lure');if(!Number.isInteger(lure.hits)||lure.hits<1)fail('lure hits must be a positive integer');}
  unique((mission.infantrySorties??[]).map(s=>s.id),'infantry sortie ID');
  for(const sortie of mission.infantrySorties??[]){if(!mission.base?.buildings.some(b=>b.id===sortie.facilityId))fail(`infantry sortie ${sortie.id} references missing facility: ${sortie.facilityId}`);if(!Number.isInteger(sortie.count)||sortie.count<1||!Number.isFinite(sortie.delay)||sortie.delay<0||!Number.isFinite(sortie.interval)||sortie.interval<=0||!Number.isFinite(sortie.range)||sortie.range<=0)fail(`infantry sortie ${sortie.id} has invalid count or timing`);if(sortie.boardingTargetId)unitRef(sortie.boardingTargetId,`infantry sortie ${sortie.id}`);for(const id of sortie.afterObjectiveIds??[])if(!mission.objectives.some(objective=>objective.id===id))fail(`infantry sortie ${sortie.id} references missing objective: ${id}`);}
  if(mission.companionSabotage){const rule=mission.companionSabotage;if(!people.has(rule.personId)||!mission.companions?.some(member=>member.personId===rule.personId))fail('companion sabotage references missing companion');if(!mission.base?.buildings.some(building=>building.id===rule.facilityId&&building.boardable!==false))fail('companion sabotage references missing boardable facility');if(!waypoints.has(rule.afterWaypointId)||!Number.isFinite(rule.range)||rule.range<=0||!Number.isFinite(rule.holdSeconds)||rule.holdSeconds<=0)fail('companion sabotage has invalid waypoint, range or hold time');for(const id of rule.afterObjectiveIds)if(!mission.objectives.some(objective=>objective.id===id))fail(`companion sabotage references missing objective: ${id}`);}
  unique((mission.radioTriggers??[]).map(r=>r.id),'radio trigger ID');
  for(const trigger of mission.radioTriggers??[]){
   if(!people.has(trigger.speakerId))fail(`radio trigger ${trigger.id} references missing speaker: ${trigger.speakerId}`);
   if((trigger.event==='time'||trigger.event==='time-if-unit-unoccupied')&&(!Number.isFinite(trigger.at)||trigger.at<0))fail(`radio trigger ${trigger.id} has invalid time`);
   if(trigger.event==='time-if-unit-unoccupied')unitRef(trigger.unitId,`radio trigger ${trigger.id}`);
   if(trigger.event==='encounter'){
    if(!Number.isFinite(trigger.at)||trigger.at<0||!Number.isFinite(trigger.range)||trigger.range<=0)fail(`radio trigger ${trigger.id} has invalid encounter timing or range`);
    if(!trigger.unitIds.length||!trigger.enemyUnitIds.length)fail(`radio trigger ${trigger.id} needs encounter units`);
    for(const id of [...trigger.unitIds,...trigger.enemyUnitIds])unitRef(id,`radio trigger ${trigger.id}`);
   }
   if(trigger.event==='near-units'){
    if(!Number.isFinite(trigger.range)||trigger.range<=0||!trigger.unitIds.length)fail(`radio trigger ${trigger.id} has invalid near-units range`);
    for(const id of trigger.unitIds)unitRef(id,`radio trigger ${trigger.id}`);
   }
   if(trigger.event==='iff'&&(!/^[0-7]{4}$/.test(trigger.iff)||(!!trigger.unitId&&!units.has(trigger.unitId))))fail(`radio trigger ${trigger.id} has invalid IFF or unit`);
   if(trigger.event==='iff'&&trigger.unitId&&conditionalUnits.has(trigger.unitId))fail(`radio trigger ${trigger.id} references difficulty-limited unit: ${trigger.unitId}`);
   if(trigger.event==='player-hit'){if(!trigger.unitIds.length)fail(`radio trigger ${trigger.id} has no units`);for(const id of trigger.unitIds)unitRef(id,`radio trigger ${trigger.id}`);}
  }
  if(mission.ionStrike){const strike=mission.ionStrike;
   if(!mission.base?.buildings.some(b=>b.id===strike.facilityId))fail(`ion strike references missing facility: ${strike.facilityId}`);
   unitRef(strike.retreatUnitId,'ion strike retreat');
   for(const id of strike.retreatOnDestroyedUnitIds??[])unitRef(id,'ion strike destroyed-unit retreat');
   if(![strike.retreatRange,strike.delay,strike.safeRadius].every(value=>Number.isFinite(value)&&value>0))fail('ion strike needs positive range, delay and safe radius');
   for(const id of [strike.retreatRadioId,...strike.warningRadioIds])if(!mission.radioTriggers?.some(cue=>cue.id===id&&cue.event==='scripted'))fail(`ion strike references missing scripted radio: ${id}`);
   if(!mission.objectives.some(o=>o.type==='survive-ion-strike'))fail('ion strike needs a survival objective');
  }
  if(mission.objectives.some(o=>o.type==='survive-ion-strike')&&!mission.ionStrike)fail('ion survival objective needs ion strike configuration');
  if(mission.completionDelay!==undefined&&(!Number.isFinite(mission.completionDelay)||mission.completionDelay<0))fail('completion delay must be nonnegative');
  if(mission.completionSequence){const sequence=mission.completionSequence;
   if(!mission.radioTriggers?.some(r=>r.id===sequence.radioId&&r.event==='completion'))fail('completion sequence references missing radio trigger');
   if(!Number.isFinite(sequence.delay)||sequence.delay<0)fail('completion sequence has invalid delay');
   if(sequence.whenFacilityDestroyedId&&!mission.base?.buildings.some(b=>b.id===sequence.whenFacilityDestroyedId))fail(`completion sequence references missing facility: ${sequence.whenFacilityDestroyedId}`);
   if(sequence.casualty){if(!mission.companions?.some(c=>c.personId===sequence.casualty?.personId))fail(`completion sequence references missing companion: ${sequence.casualty.personId}`);if(!Number.isFinite(sequence.casualty.after)||sequence.casualty.after<0||sequence.casualty.after>=sequence.delay)fail('completion sequence has invalid casualty time');}
  }
  unique([...allUnits.map(u=>u.id),...(mission.base?.buildings??[]).flatMap(b=>b.id?[b.id]:[])],'selection ID');
  unique((mission.minefields??[]).map(f=>f.id),'minefield ID');
  unique((mission.minefields??[]).flatMap(f=>f.mines.map(m=>m.id)),'mine ID');
  for(const field of mission.minefields??[])if(field.controlFacilityId&&!mission.base?.buildings.some(b=>b.id===field.controlFacilityId&&b.kind==='mine-control'))fail(`minefield ${field.id} references missing mine control: ${field.controlFacilityId}`);
  unique((mission.terrain.cliffs??[]).map(c=>c.id),'cliff ID');
  if(mission.completionEnabled!==false&&!mission.objectives.length)fail('enabled mission has no objectives');
  if(!Number.isFinite(mission.terrain.halfWidth)||mission.terrain.halfWidth<=0||!Number.isFinite(mission.terrain.minZ)||!Number.isFinite(mission.terrain.maxZ)||mission.terrain.minZ>=mission.terrain.maxZ)fail('invalid terrain bounds');
  const finitePoint=(point:{x:number;z:number},label:string)=>{if(!Number.isFinite(point.x)||!Number.isFinite(point.z))fail(`${label} has non-finite coordinates`);};
  finitePoint(mission.player,'player');for(const unit of allUnits)finitePoint(unit,`unit ${unit.id}`);
  if(mission.initialYaw!==undefined&&!Number.isFinite(mission.initialYaw))fail('initialYaw must be finite');
  const rivers=[...(mission.terrain.river?[mission.terrain.river]:[]),...(mission.terrain.rivers??[])];unique(rivers.map(r=>r.bridgeId),'bridge ID');
  for(const id of mission.initialRaisedBridges??[])if(!rivers.some(r=>r.bridgeId===id))fail(`initial raised bridge is missing: ${id}`);
  if(mission.openingBridgeRaise){const intro=mission.openingBridgeRaise;if(!rivers.some(r=>r.bridgeId===intro.bridgeId))fail(`opening bridge raise is missing: ${intro.bridgeId}`);if(!(intro.duration>0))fail('opening bridge raise needs a positive duration');}
  if(mission.bridgeEscape){const rule=mission.bridgeEscape;unitRef(rule.unitId,'bridge escape');if(!rivers.some(r=>r.bridgeId===rule.bridgeId&&r.bridgeWidth>0))fail(`bridge escape references missing bridge: ${rule.bridgeId}`);finitePoint(rule.approach,'bridge escape approach');finitePoint(rule.exit,'bridge escape exit');if(!(rule.lowerRange>0)||!(rule.loseDelay>0))fail('bridge escape needs positive distances and delay');}
  for(const river of rivers)if(river.path){if(river.path.length<2)fail('river path needs at least two points');for(const [i,point] of river.path.entries()){finitePoint(point,`river path point ${i+1}`);if(Math.abs(point.x)>mission.terrain.halfWidth||point.z<mission.terrain.minZ||point.z>mission.terrain.maxZ)fail(`river path point ${i+1} is outside terrain bounds`);}if(river.bridgeWidth>0&&river.path.length>1){const bridge=riverFrameAtZ(river,river.bridgeZ);if(Math.hypot(bridge.x-river.x,bridge.z-river.bridgeZ)>river.width/2)fail(`bridge ${river.bridgeId} anchor is away from its river`);}}
  for(const waypoint of mission.waypoints){finitePoint(waypoint,`waypoint ${waypoint.id}`);if(!(waypoint.radius>0))fail(`waypoint ${waypoint.id} needs a positive radius`);}
  for(const image of [mission.briefingPresentation?.mapPreview,mission.briefingPresentation?.vehiclePreview])if(image){
   if(!image.src||!(image.width>0)||!(image.height>0)||!/^[-\d.]+\s+[-\d.]+\s+[\d.]+\s+[\d.]+$/.test(image.viewBox))fail('invalid briefing preview image');
   const projection=image.mapProjection;
   if(projection){const values=[projection.pixelOrigin.x,projection.pixelOrigin.y,projection.worldOrigin.x,projection.worldOrigin.z,projection.pixelPerWorldX.x,projection.pixelPerWorldX.y,projection.pixelPerWorldZ.x,projection.pixelPerWorldZ.y];if(!values.every(Number.isFinite)||Math.abs(projection.pixelPerWorldX.x*projection.pixelPerWorldZ.y-projection.pixelPerWorldX.y*projection.pixelPerWorldZ.x)<1e-9)fail('invalid briefing map projection');}
  }
 }
 return errors;
}
