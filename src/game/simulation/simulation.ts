import {MANUAL_AIM,manualAimFor,keyboardAimScale,isHawc,canFlyAcrossRiver,aiTurnStep,aiAimTurnStep,accelerateSpeed,infantryVelocity} from './movement.ts';
export {accelerateSpeed} from './movement.ts';
import {makeFacilities,isFacility,facilityDistance,facilityExit,entryAllowed,type Facility} from './facilities.ts';
export {isFacility} from './facilities.ts';
import {VEHICLE_SHAPES,FACILITY_WRECK,MERC_TACTICAL_RAID_MUZZLE,SCORP_TACTICAL_RAID_MUZZLES,SCORP_ROCKET_TOWER_PORTS,MERC_ROCKET_TOWER_PORTS,DARKEN_ROCKET_TOWER_PORTS} from '../content/vehicle-shapes.ts';
import {allyRoute} from './ally-navigation.ts';
import {sweptCircle,crossesBuilding,buildingContact,buildingMotionContact,rotatedBuildingMotionContact,circleMotionContact,peakFootprint,peakMotionContact,peakSegmentContact,somePeakNearSegment,rockSegmentContact,deckAltitude,ROCK_COVER_MARGIN} from './battlefield.ts';
import {riverFrameAtZ,riverStripBoxes,terrainRivers} from '../content/missions/river.ts';
import {followPosition,type AllyOrder,type AllyCommand,type RadioRecipient,type RadioFailure,type OrderResult} from './ally-orders.ts';
import {INFANTRY_LASER_SITE,INFANTRY_WEAPONS} from '../content/weapons.ts';
import {INFANTRY_MOVEMENT,infantryTopSpeed,INFANTRY_HIT_RADIUS,PRONE_HIT_RADIUS,INFANTRY_AI_AIM_TOLERANCE,INFANTRY_AUTO_BOARD_DELAY,INFANTRY_AUTO_BOARD_RANGE,BOARDING_DISTANCE,launchFlight,isEmbarked,type Flight,type Soldier} from './infantry.ts';
import {PARTS,PART_DAMAGE_THRESHOLDS,freshParts,applyPartDamage,intersectParts,mobilityMultiplier,sweptVehicleContact,vehicleContactFraction,vehicleRadius,buildingClearance,mercAipUpperTurret,type BodyPart,type PartState} from './parts.ts';
import {DEFAULT_MISSION,type MissionDefinition} from '../content/missions/index.ts';
import type {River,Spawn} from '../content/missions/types.ts';
import {pitchDarkenTactical,resolveVehicle,MESON_TOWER_DOWN_PITCH_LIMIT,type Faction,type VehicleKind,type VehicleOverride,type VehicleSpec} from '../content/vehicles.ts';
import {resolveWeapons,allowsLaserHoldFire,isDesignator,HELD_TRIGGER_INTERVAL,MISSILE_HOMING,AI_MISSILE_ACCURACY,ROCKET_TOWER_STILL_SPEED,weaponMountCount,type VehicleWeapon,type LaserWeapon,type MachineGun,type MissileWeapon,VISOM_GUIDANCE} from '../content/weapons.ts';
import {steerMissile,homeMissile} from './guided-flight.ts';
import {isLaser,isMissile,laserRange,laserDamage} from './weapons.ts';
import {type Difficulty} from '../settings.ts';
export type Vec = {x:number;z:number};
type MovementObstacle=Vec&{width:number;depth:number;yaw?:number;barrierId?:string};
export type Unit = Vec & {id:string;hoverHeight:number;hoverDisabled:boolean;passengers:string[];iff:string;kind:VehicleKind;spec:VehicleSpec;personId?:string;order:AllyOrder|null;aggressorId:string|null;aggressorUntil:number;ammunition:Partial<Record<VehicleWeapon,number>>;readonly slotAmmo:(number|undefined)[];yaw:number;aim:number;aimPitch:number;speed:number;shield:number;armor:number;energy:number;ammo:number;laserCharge:number;pilot:boolean;alive:boolean;cooldown:number;slotCooldown:number[];alert:boolean;phase:number;lastHit:number;attackCycle:number;lureHits:number;lured:boolean;parts:PartState};
export type CombatTarget=Unit|Soldier;
export type SelectionTarget=CombatTarget|Facility;
export const isVehicle=(target:SelectionTarget):target is Unit=>'spec' in target;
const singleSeatHawk=(kind:VehicleKind)=>kind.endsWith('-tactical')||kind.endsWith('-sentry');
export const targetHeight=(target:SelectionTarget)=>isFacility(target)?target.height*.5:isVehicle(target)?target.hoverHeight+target.spec.height*.55:(target.flight?.altitude??target.ground??0)+(target.prone?.45:1);
export const targetName=(target:SelectionTarget,companions:MissionDefinition['companions']=[],locale:'ja'|'en'='ja',personNames:MissionDefinition['personNames']={})=>{
 if(isFacility(target))return target.name;if(isVehicle(target))return target.spec.name;
 const member=companions?.find(person=>person.personId===target.personId);if(member)return member.name[locale];
 if(target.personId&&personNames?.[target.personId])return personNames[target.personId][locale];
 return target.faction==='scorp'?(locale==='ja'?'スコープ戦闘員':'Scorp combatant'):(locale==='ja'?'歩兵':'Infantry');
};
export type Input = {forward:boolean;back:boolean;left:boolean;right:boolean;boost:boolean;stop:boolean;fire1:boolean;fire2:boolean;fire3?:boolean;fire4?:boolean;lookUp?:boolean;lookDown?:boolean;center?:boolean;swivel?:boolean};
export type Point3 = Vec & {y:number};
export type Missile = Point3 & {id:number;owner:string;weapon:MissileWeapon|'GASHR'|'EGGER'|'PRIF44'|LaserWeapon|MachineGun;playerOwned?:boolean;homingScale?:number;homingTargetId?:string;aiGuidance?:{point:Point3;offset:Point3;refreshAt:number};vx:number;vy:number;vz:number;damage:number;infantryDamage?:number;facilityDamage?:number;radius:number;life:number;fresh?:boolean};
export type GameEvent = {type:'supply'|'air-support'|'ion-lock'|'bridge-raised'|'enemy-detected'|'enemy-engaged'|'minefield-found'|'occupied-contact'|'vehicle-contact'|'barrier-contact'|'mission-radio'|'mine'|'ally-order'|'ally-order-complete'|'lured'|'guidance-end'|'pilot-eject'|'soldier-hit'|'soldier-death'|'stop'|'center'|'target-select'|'laser-ready'|'foot-ready'|'target'|'impact'|'board'|'shot'|'hit'|'facility-hit'|'destroy'|'waypoint'|'win'|'lose'|'boost'|'eject'|'warning';text?:string;minefieldId?:string;faction?:Faction;radioId?:string;otherUnitId?:string;unit?:Unit;from?:Vec&{y?:number};to?:Vec&{y?:number};weapon?:string;projectileId?:number;position?:Point3;part?:BodyPart;soldier?:Soldier;facility?:Facility;launch?:boolean;ejection?:'gas'|'destruction';command?:AllyCommand;recipients?:string[];targetId?:string};
export const AGGRO_LOCK_SECONDS=3;
export const BARRIER_CONTACT_DAMAGE=5;
// Unmeasured seconds a same-IFF hit is answered in place. The unit does not chase, and detection stays unchanged.
export const CONFUSED_RETALIATION_SECONDS=2;
// Provisional seconds after a vehicle AI picks a new target before it may fire. Not a measured original delay.
export const AI_TARGET_SETTLE=2.5;
// Hard AI may trade laser reach (or GAUS30 damage) for cadence after its first fully charged shot.
export const HARD_AI_RAPID_MIN_CHARGE=.5;
export const HARD_AI_RAPID_RANGE_FRACTION=.35;
// Once an assault rally is this close, the unit fights its target instead of holding on the point. Prototype metres.
export const ASSAULT_RALLY_ARRIVE=36;
export const CROSSHAIR_SELECTION={range:800,horizontalAngle:12*Math.PI/180,verticalAngle:8*Math.PI/180};
export const distance=(a:Vec,b:Vec)=>Math.hypot(a.x-b.x,a.z-b.z);
export const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
// AI cadence. Frame decay writes this map directly. Assigning cooldown <= 0 also clears slot locks.
const aiCooldown=new WeakMap<Unit,number>();
function decayCooldowns(unit:Unit,dt:number){
  aiCooldown.set(unit,Math.max(0,(aiCooldown.get(unit)??0)-dt));
  for(let i=0;i<unit.slotCooldown.length;i++)unit.slotCooldown[i]=Math.max(0,unit.slotCooldown[i]-dt);
}
export function makeUnit(id:string,kind:VehicleKind,x:number,z:number,pilot=true,overrides?:VehicleOverride):Unit {
 const spec=resolveVehicle(kind,overrides),ammunition={...spec.initialAmmo};
 const slotAmmo=spec.weapons.map((weapon,index)=>{
   const total=spec.initialAmmo[weapon];if(total===undefined)return undefined;
   const slots=spec.weapons.filter(w=>w===weapon).length,ordinal=spec.weapons.slice(0,index).filter(w=>w===weapon).length;
   return Math.floor(total/slots)+(ordinal<total%slots?1:0);
 });
 // Legacy weapon totals are views of the slot stores, including legacy writes.
 for(const weapon of new Set(spec.weapons)){if(!(weapon in ammunition))continue;
   const indices=spec.weapons.flatMap((w,i)=>w===weapon?[i]:[]);
   Object.defineProperty(ammunition,weapon,{enumerable:true,configurable:true,
     get:()=>indices.reduce((sum,i)=>sum+(slotAmmo[i]??0),0),
     set:(value:number)=>{const total=Math.max(0,Math.floor(value));indices.forEach((i,n)=>slotAmmo[i]=Math.floor(total/indices.length)+(n<total%indices.length?1:0));}});
 }
 const firstAmmo=spec.weapons.find(w=>w in ammunition),slotCooldown=[0,0,0,0];
 return {id,hoverHeight:spec.hoverHeight??0,hoverDisabled:false,passengers:[],iff:DEFAULT_MISSION.factionCodes[spec.faction]??spec.faction,kind,spec,order:null,aggressorId:null,aggressorUntil:0,ammunition,slotAmmo,x,z,yaw:0,aim:0,aimPitch:0,speed:0,shield:spec.shield,armor:spec.armor,energy:spec.energy,
 get ammo(){return firstAmmo?this.ammunition[firstAmmo]??0:0;},set ammo(value:number){if(firstAmmo)this.ammunition[firstAmmo]=value;},
 laserCharge:1,pilot,alive:true,get cooldown(){return aiCooldown.get(this)??0;},set cooldown(value:number){aiCooldown.set(this,value);if(value<=0)slotCooldown.fill(0);},slotCooldown,alert:false,phase:0,lastHit:-100,attackCycle:0,lureHits:0,lured:false,parts:freshParts()};
}
export class Simulation {
  soldiers:Soldier[]=[];flight:Flight|null=null;gashrAmmo:number=INFANTRY_WEAPONS.GASHR.ammo;eggerAmmo:number=INFANTRY_WEAPONS.EGGER.ammo;laserSiteCooldown=0;footCooldown={PRIF44:0,GASHR:0,EGGER:0};
  missiles:Missile[]=[];guidedMissileId:number|null=null;private nextMissileId=1;private rocketPortIndex=new WeakMap<Unit,number>();private laserRechargePending=new WeakSet<Unit>();private aiLaserFired=new WeakSet<Unit>();private footRechargePending=new Set<'PRIF44'|'GASHR'|'EGGER'>();
  time=0; difficulty:Difficulty; playerGashrVulnerable:boolean; status:'running'|'won'|'lost'='running';lossReason:'bridge-escaped'|null=null;
  human:Vec; humanHealth=100; humanYaw=0;pitch=0;prone=false;kneeling=false;
  toggleProne(){if(this.mounted||this.passenger||this.insideFacility||this.flight||this.humanHealth<=0)return;this.prone=!this.prone;this.kneeling=false;this.throttle=0;}
  toggleKneeling(){if(this.mounted||this.passenger||this.insideFacility||this.flight||this.humanHealth<=0)return;this.kneeling=!this.kneeling;this.prone=false;this.throttle=0;}
  units:Unit[]; mounted:Unit|null=null;insideFacility:Facility|null=null;passenger:Unit|null=null; private playerIff:string='';
  private facilityIffAcquired=false;
  private rendezvousDone=false;
  private handledReinforcementTriggers=new Set<string>();
  private bridgeEncounterTouched=false;
  private bridgeEncounterDone=false;
  private completedEscorts=new Set<string>();
  private scriptedCasualties=new Set<string>();
  private markHold=new Map<string,number>();
  private completedMarks=new Set<string>();
  private sabotageStartedAt:number|null=null;
  get iff(){return this.playerIff;}
  set iff(value:string){this.playerIff=value;if(this.mounted)this.mounted.iff=value;} throttle=0;speed=0; waypoint=false;
  changeIff(value:string){if(this.passenger)return false;if(!/^[0-7]{4}$/.test(value))return false;this.iff=value;this.playIffRadios();return true;}
  resetIff(){this.iff=this.mission.initialIff;}
  selectedWaypoint:number|null=null;selected:string|null=null; tracking=false; events:GameEvent[]=[]; private playerDetectionAnnounced=new Set<string>();private occupiedContacts=new Map<string,number>();private warningLevel=0;private pendingDamageWarning:Unit|null=null;private stopHeld=false;private centerHeld=false;private yawKeyHeld=0;private pitchKeyHeld=0;private yawKeySign=0;private pitchKeySign=0;private fireHeld=[false,false,false,false];private fireRepeatAt=[0,0,0,0];private fireReleaseRequired=[false,false,false,false];private fireActor:string|undefined;
  mines:{id:string;x:number;z:number;radius:number;spent:boolean}[]=[];
  facilities:Facility[];readonly mission:MissionDefinition;readonly weapons:ReturnType<typeof resolveWeapons>;reachedWaypoints=new Set<number>();
  usedSupplies=new Set<number>();airSupportUsed=0;private shieldDoublerUntil=new Map<string,number>();private aiFocus=new Map<string,{id:string;readyAt:number}>();private confusedReturnFire=new WeakSet<CombatTarget>();
  private assaultHitCounts=new Map<string,number>();
  private pendingRespawns=new Map<string,number>();
  private spawnVehicle(spawn:Spawn){const spec=resolveVehicle(spawn.kind,this.mission.vehicleOverrides?.[spawn.kind],spawn.overrides);return Object.assign(makeUnit(spawn.id,spawn.kind,spawn.x,spawn.z,spawn.pilot,spec),{yaw:spawn.yaw??0,aim:spawn.yaw??0,personId:spawn.personId,iff:spawn.iff??this.mission.factionCodes[spec.faction]??spec.faction});}
  private respawnVehicle(unit:Unit){
    const spawn=this.mission.units.find(candidate=>candidate.id===unit.id),index=this.units.indexOf(unit);
    if(!spawn||index<0)return;
    this.pendingRespawns.delete(unit.id);
    this.units[index]=this.spawnVehicle(spawn);
    this.aiFocus.delete(unit.id);
    this.deckUnder.delete(unit.id);
    this.applyDeckAltitude();
    this.emit({type:'impact',position:{x:unit.x,y:unit.spec.height*.5,z:unit.z}});
  }
  private scheduleRespawn(unit:Unit){
    const delay=this.mission.respawnDelay??0;
    if(delay<=0){this.respawnVehicle(unit);return;}
    this.pendingRespawns.set(unit.id,this.time+delay);
    this.emit({type:'destroy',unit});
  }
  constructor(difficulty:Difficulty='Easy',mission:MissionDefinition=DEFAULT_MISSION,options:{playerGashrVulnerable?:boolean}={}){
    this.difficulty=difficulty;this.playerGashrVulnerable=options.playerGashrVulnerable===true;this.mission=structuredClone(mission);this.mission.units=this.mission.units.filter(spawn=>!spawn.difficulties||spawn.difficulties.includes(difficulty)).map(spawn=>spawn.kindsByDifficulty?.[difficulty]?{...spawn,kind:spawn.kindsByDifficulty[difficulty]??spawn.kind}:spawn);this.weapons=resolveWeapons(mission.weaponOverrides);
    if(this.mission.footWeapons?.egger)this.eggerAmmo=this.mission.footWeapons.egger.ammo;
    for(const id of mission.initialRaisedBridges??[])this.raisedBridges.add(id);
    this.human={...mission.player};this.humanYaw=mission.initialYaw??0;this.iff=mission.initialIff;this.facilities=makeFacilities(this.mission.base,mission.factionCodes[mission.base?.faction??'scorp']??mission.base?.faction??'scorp');
    this.mines=(mission.minefields??[]).flatMap(field=>field.mines.map(mine=>({...mine,radius:field.triggerRadius,spent:false})));
    this.units=this.mission.units.map(spawn=>this.spawnVehicle(spawn));
    for(const person of mission.personnel??[]){const facility=this.facilities.find(f=>f.id===person.facilityId);this.soldiers.push({id:`person-${person.personId}`,personId:person.personId,sourceVehicle:person.boardingTargetId??person.facilityId??person.personId,insideFacility:person.facilityId,boardingTarget:person.boardingTargetId,boardingRole:person.boardingTargetId?'pilot':undefined,order:person.follow?{kind:'follow'}:undefined,iff:person.iff??this.iff,faction:person.faction??mission.playerFaction,x:facility?.x??person.x,z:facility?.z??person.z,yaw:person.follow?this.humanYaw:0,health:100,alive:true,alert:false,cooldown:0,flight:null,aggressorId:null,aggressorUntil:0});}
    if(mission.startMountedUnitId){const unit=this.units.find(u=>u.id===mission.startMountedUnitId);if(!unit||!unit.alive)throw new Error('Invalid mounted start');this.mounted=unit;this.boardedUnits.add(unit.id);unit.iff=this.iff;unit.pilot=true;this.human={x:unit.x,z:unit.z};this.syncWarningLevel(unit);this.applyBoardingOrders(unit);}
    this.applyDeckAltitude();
  }
  private applyBoardingOrders(unit:Unit){
    if(this.mission.autoFollowOnBoard?.includes(unit.kind))this.sendAllyOrder('all','follow',{followPlayer:true,excludeUnitId:unit.id});
    if(this.mounted===unit&&this.mission.autoPassengerOnBoard?.includes(unit.id)){const selected=this.selected;this.selected=unit.id;this.sendAllyOrder('all','board');this.selected=selected;}
    if(this.mounted!==unit)return;
    for(const cue of this.mission.radioTriggers??[])if(cue.event==='board'&&cue.vehicleKind===unit.kind&&!this.playedMissionRadio.has(cue.id)&&this.radioSpeakerAlive(cue.speakerId)){this.playedMissionRadio.add(cue.id);this.emit({type:'mission-radio',radioId:cue.id});}
    this.playIffRadios();
  }
  private radioSpeakerAlive(personId:string){return this.units.some(u=>u.alive&&u.pilot&&u.personId===personId)||this.soldiers.some(s=>s.alive&&s.personId===personId);}

  private playedMissionRadio=new Set<string>();
  private hoverYaw=new Map<string,number>();
  private deckUnder=new Map<string,number>();
  private passengerIffApplied=false;
  private ionRetreated=false;private ionStartedAt:number|null=null;private ionLockAt:number|null=null;private ionImpactAt:number|null=null;private ionImpactSurvived=false;private ionTargetUnitId:string|null=null;
  private suspendedUnitRoutes=new Set<string>();
  private scriptedRadio(id:string,required=false){const cue=this.mission.radioTriggers?.find(item=>item.id===id&&item.event==='scripted');if(cue&&(required||this.radioSpeakerAlive(cue.speakerId)))this.emit({type:'mission-radio',radioId:id});}
  private playIffRadios(){
    for(const cue of this.mission.radioTriggers??[]){
      if(cue.event!=='iff'||this.playedMissionRadio.has(cue.id)||this.iff!==cue.iff||(!!cue.unitId&&this.mounted?.id!==cue.unitId)||!this.radioSpeakerAlive(cue.speakerId))continue;
      this.playedMissionRadio.add(cue.id);this.emit({type:'mission-radio',radioId:cue.id});
    }
  }
  private applyPassengerIff(unit:Unit){
    const rule=this.mission.passengerIff;
    if(!rule||this.passengerIffApplied||this.mounted?.id!==rule.unitId||unit.id!==rule.unitId)return;
    const companions=this.mission.companions??[];
    if(!companions.length||!companions.every(member=>this.soldiers.some(soldier=>soldier.alive&&soldier.personId===member.personId&&soldier.passengerOf===unit.id)))return;
    if(this.iff===rule.iff){this.passengerIffApplied=true;this.playIffRadios();return;}
    if(this.changeIff(rule.iff))this.passengerIffApplied=true;
  }
  private notePlayerStrike(unit:Unit){
    this.beginBridgeCombat(unit);
    for(const cue of this.mission.radioTriggers??[]){
      if(cue.event!=='player-hit'||this.playedMissionRadio.has(cue.id)||!cue.unitIds.includes(unit.id)||!this.radioSpeakerAlive(cue.speakerId))continue;
      this.playedMissionRadio.add(cue.id);this.emit({type:'mission-radio',radioId:cue.id});
    }
  }
  private beginBridgeCombat(unit:Unit){
    if(unit.id!==this.mission.bridgeEscape?.unitId||this.bridgeCombatStarted)return;
    this.bridgeCombatStarted=true;unit.alert=true;this.emit({type:'enemy-engaged',unit});
  }
  private retreatIonAlly(){
    const strike=this.mission.ionStrike;if(!strike||this.ionRetreated)return;
    this.ionRetreated=true;this.scriptedRadio(strike.retreatRadioId);
    const personId=this.mission.companions?.find(member=>member.unitId===strike.retreatUnitId)?.personId??this.units.find(unit=>unit.id===strike.retreatUnitId)?.personId;
    if(personId)this.retreatCompanion(personId);
  }
  private retreatCompanion(personId:string){
    for(const soldier of this.soldiers.filter(item=>item.personId===personId)){
      if(soldier.passengerOf){const carrier=this.units.find(unit=>unit.id===soldier.passengerOf);if(carrier)carrier.passengers=carrier.passengers.filter(id=>id!==soldier.id);}
      this.cancelBoarding(soldier);
    }
    this.soldiers=this.soldiers.filter(soldier=>soldier.personId!==personId);
    for(const unit of this.units)if(unit.personId===personId){
      if(unit.pilot){unit.pilot=false;unit.order=null;unit.speed=0;unit.alert=false;unit.aggressorId=null;unit.aggressorUntil=0;}
      delete unit.personId;
    }
  }
  private retreatDestroyedCompanion(unit:Unit){
    if(!this.mission.ionStrike?.retreatOnDestroyedUnitIds?.includes(unit.id))return;
    const personId=this.mission.companions?.find(member=>member.unitId===unit.id)?.personId??unit.personId;
    if(personId)this.retreatCompanion(personId);
  }
  private tickIonStrike(){
    const strike=this.mission.ionStrike;if(!strike)return;
    const facility=this.facilities.find(item=>item.id===strike.facilityId);
    if(!this.ionRetreated&&facility&&distance(this.player,facility)<strike.retreatRange)this.retreatIonAlly();
    if(this.ionStartedAt===null||this.ionImpactAt!==null)return;
    const target=this.units.find(unit=>unit.id===this.ionTargetUnitId);
    if(this.ionLockAt===null){
      if(this.time-this.ionStartedAt+1e-8<strike.delay)return;
      this.ionLockAt=this.time;
      if(target)this.emit({type:'ion-lock',unit:target,position:{x:target.x,y:0,z:target.z}});
      return;
    }
    if(this.time-this.ionLockAt+1e-8<1)return;
    this.ionImpactAt=this.time;
    this.ionImpactSurvived=!this.mounted&&!this.passenger&&!this.insideFacility&&this.humanHealth>0&&!!target&&distance(this.human,target)>=strike.safeRadius;
    if(target){this.emit({type:'impact',weapon:'ION',position:{x:target.x,y:2,z:target.z}});if(target.alive)this.damage(target,99999,'hull',{x:target.x,y:2,z:target.z});}
  }
  private tickMissionRadio(){
    const carrier=this.mounted??this.passenger,base=this.mission.base;
    for(const cue of this.mission.radioTriggers??[]){
      if(cue.event==='board'||cue.event==='completion'||cue.event==='scripted'||cue.event==='iff'||cue.event==='player-hit'||this.playedMissionRadio.has(cue.id))continue;
      if(cue.event!=='time'&&cue.event!=='time-if-unit-unoccupied'&&cue.event!=='encounter'&&cue.event!=='near-units'&&carrier?.kind!==cue.vehicleKind)continue;
      if(cue.event==='time'&&this.time+1e-8<cue.at)continue;
      if(cue.event==='time-if-unit-unoccupied'){
        if(this.time+1e-8<cue.at)continue;
        if(this.units.some(unit=>unit.id===cue.unitId&&unit.pilot)){this.playedMissionRadio.add(cue.id);continue;}
      }
      if(cue.event==='near-units'&&!cue.unitIds.some(id=>{const unit=this.units.find(item=>item.id===id&&item.alive);return !!unit&&distance(this.player,unit)<=cue.range;}))continue;
      if(cue.event==='encounter'&&(this.time<cue.at||!cue.unitIds.some(id=>{
        const ally=this.units.find(unit=>unit.id===id&&unit.alive&&unit.pilot);
        return ally&&cue.enemyUnitIds.some(enemyId=>{const enemy=this.units.find(unit=>unit.id===enemyId&&unit.alive&&unit.pilot);return enemy&&distance(ally,enemy)<=cue.range;});
      })))continue;
      if((cue.event===undefined||cue.event==='near-base')&&(!base||distance(this.player,base)>cue.range))continue;
      const alive=this.radioSpeakerAlive(cue.speakerId);
      if(!alive)continue;this.playedMissionRadio.add(cue.id);this.emit({type:'mission-radio',radioId:cue.id});
    }
  }
  private tickRendezvous(){
    const meeting=this.mission.rendezvous;
    if(!meeting||this.rendezvousDone||!this.reachedWaypoints.has(meeting.waypointId))return;
    this.rendezvousDone=true;
    for(const spawn of meeting.units){const member=this.spawnVehicle(spawn);if(!this.mission.unitRoutes?.some(route=>route.unitId===spawn.id))member.order={kind:'follow'};this.units.push(member);}
    this.emit({type:'mission-radio',text:'rendezvous',...(meeting.radioId?{radioId:meeting.radioId}:{})});
  }
  private tickReinforcementTriggers(){
    for(const trigger of this.mission.reinforcementTriggers??[]){
     if(this.handledReinforcementTriggers.has(trigger.id))continue;
     const waypoint=this.mission.waypoints.find(candidate=>candidate.id===trigger.waypointId);
     if(!waypoint||distance(this.player,waypoint)>trigger.range)continue;
     this.handledReinforcementTriggers.add(trigger.id);
     if(trigger.requiresAliveUnitId&&!this.units.some(unit=>unit.id===trigger.requiresAliveUnitId&&unit.alive))continue;
     for(const spawn of trigger.units)this.units.push(this.spawnVehicle(spawn));
     if(trigger.radioId)this.scriptedRadio(trigger.radioId);
    }
  }
  private tickBridgeEncounter(){
    const encounter=this.mission.bridgeEncounter;
    if(!encounter||this.bridgeEncounterDone)return;
    if(this.raisedBridges.has(encounter.bridgeId)){this.bridgeEncounterTouched=false;return;}
    const river=terrainRivers(this.mission.terrain).find(item=>item.bridgeId===encounter.bridgeId);
    if(!river)return;
    const frame=riverFrameAtZ(river,river.bridgeZ),nx=frame.tz,nz=-frame.tx;
    const side=(point:Vec)=>(point.x-frame.x)*nx+(point.z-frame.z)*nz;
    const spawnSide=Math.sign(side(this.mission.player)),across=side(this.player),along=(this.player.x-frame.x)*frame.tx+(this.player.z-frame.z)*frame.tz;
    if(!spawnSide||Math.abs(along)>river.bridgeWidth/2+8){this.bridgeEncounterTouched=false;return;}
    if(Math.sign(across)===spawnSide&&Math.abs(across)>river.width/2){this.bridgeEncounterTouched=false;return;}
    if(Math.abs(across)<=river.width/2)this.bridgeEncounterTouched=true;
    if(!this.bridgeEncounterTouched||Math.sign(across)!==-spawnSide||Math.abs(across)<=river.width/2)return;
    this.bridgeEncounterDone=true;
    for(const spawn of encounter.units)this.units.push(this.spawnVehicle(spawn));
  }
  private sortieProgress=new Map<string,{nextAt:number;emerged:number}>();
  private launchProgress=new Map<string,{nextAt:number;seq:number}>();
  private tickVehicleLaunches(){
    const launch=this.mission.vehicleElevator?.launch;if(!launch)return;
    const facility=this.facilities.find(item=>item.id===launch.facilityId);if(!facility?.alive)return;
    let progress=this.launchProgress.get(launch.facilityId);
    if(!progress){progress={nextAt:this.time+launch.interval,seq:0};this.launchProgress.set(launch.facilityId,progress);}
    if(this.time+1e-8<progress.nextAt)return;
    progress.nextAt=this.time+launch.interval;
    const prefix=`launch-${launch.facilityId}-`;
    if(this.units.filter(unit=>unit.alive&&unit.id.startsWith(prefix)).length>=launch.limit)return;
    progress.seq++;
    this.units.push(this.spawnVehicle({id:`${prefix}${progress.seq}`,kind:launch.kind,x:facility.x+launch.exit.x,z:facility.z+launch.exit.z,yaw:launch.yaw??0,pilot:true,iff:launch.iff}));
  }
  private towerCrewProgress=new Map<string,number>();
  private tickTowerCrewArrivals(){
    for(const cue of this.mission.towerCrewArrivals??[]){
      const tower=this.units.find(unit=>unit.id===cue.towerId);
      if(!tower?.alive||tower.pilot||!this.mission.base)continue;
      let readyAt=this.towerCrewProgress.get(cue.id);
      if(readyAt===undefined){if(distance(this.player,this.mission.base)>cue.range)continue;readyAt=this.time+cue.delay;this.towerCrewProgress.set(cue.id,readyAt);}
      if(this.time+1e-8<readyAt)continue;
      this.towerCrewProgress.set(cue.id,Infinity);
      this.soldiers.push({id:`tower-crew-${cue.id}`,sourceVehicle:tower.id,boardingTarget:tower.id,boardingRole:'pilot',automaticBoarding:true,iff:tower.iff,faction:tower.spec.faction,...cue.spawn,yaw:Math.atan2(tower.x-cue.spawn.x,tower.z-cue.spawn.z),health:35,alive:true,alert:false,cooldown:0,flight:null,aggressorId:null,aggressorUntil:0});
    }
  }
  private tickInfantrySorties(){
    for(const cue of this.mission.infantrySorties??[]){
      const facility=this.facilities.find(f=>f.id===cue.facilityId);if(!facility?.alive)continue;
      let progress=this.sortieProgress.get(cue.id);
      if(!progress){if(this.mounted?.kind!==cue.vehicleKind||!this.mission.base||distance(this.player,this.mission.base)>cue.range||cue.afterObjectiveIds?.some(id=>!this.objectiveStates.find(o=>o.id===id)?.done))continue;progress={nextAt:this.time+cue.delay,emerged:0};this.sortieProgress.set(cue.id,progress);}
      if(progress.emerged>=cue.count||this.time+1e-8<progress.nextAt)continue;
      progress.emerged++;progress.nextAt=this.time+cue.interval;
      const exit=facilityExit(facility),slot=progress.emerged-1;exit.x+=Math.floor(slot/3)*3;exit.z+=(slot%3-1)*3;this.soldiers.push({id:`sortie-${cue.id}-${progress.emerged}`,sourceVehicle:facility.id,iff:facility.iff,faction:facility.faction,...exit,yaw:Math.PI/2,health:35,alive:true,alert:false,cooldown:0,flight:null,aggressorId:null,aggressorUntil:0,destinationUnitId:cue.boardingTargetId,nonCombatant:cue.nonCombatant});
    }
  }
  private tickCompanionSabotage(dt:number){
    const rule=this.mission.companionSabotage;if(!rule||!this.reachedWaypoints.has(rule.afterWaypointId)||rule.afterObjectiveIds.some(id=>!this.objectiveStates.find(o=>o.id===id)?.done))return;
    const facility=this.facilities.find(item=>item.id===rule.facilityId&&item.alive),soldier=this.soldiers.find(item=>item.personId===rule.personId&&item.alive);
    if(!facility||!soldier)return;
    if(soldier.driverOf){const unit=this.units.find(item=>item.id===soldier.driverOf&&item.alive);if(!unit||distance(unit,facility)>rule.range)return;this.forceEject(unit,'boarding');}
    if(soldier.passengerOf)this.exitPassenger(soldier,false);
    soldier.order=null;
    if(soldier.insideFacility===facility.id){
      if(this.sabotageStartedAt!==null&&this.time-this.sabotageStartedAt>=rule.holdSeconds){soldier.insideFacility=undefined;Object.assign(soldier,facilityExit(facility));this.damageFacility(facility,facility.health,{x:facility.x,y:facility.height*.5,z:facility.z});}
      return;
    }
    if(distance(soldier,facility)>Math.max(facility.width,facility.depth)*.6){this.approachPerson(soldier,facility,dt,Math.max(facility.width,facility.depth)*.5);return;}
    soldier.insideFacility=facility.id;soldier.x=facility.x;soldier.z=facility.z;this.sabotageStartedAt=this.time;this.emit({type:'board',facility,soldier});
  }
  private tickSortieOccupation(){
    for(const sortie of this.mission.infantrySorties??[]){
      if(!sortie.boardingTargetId||!this.mission.objectives.some(objective=>objective.type==='eliminate-sortie'&&objective.sortieId===sortie.id))continue;
      if(!this.soldiers.some(soldier=>soldier.alive&&soldier.id.startsWith(`sortie-${sortie.id}-`)&&soldier.driverOf===sortie.boardingTargetId))continue;
      this.status='lost';this.lossReason='tower-occupied';this.releaseGuidance('tower-occupied');this.emit({type:'lose',text:'tower-occupied'});return;
    }
  }
  get terrainObstacles(){const buildings=(this.mission.base?.buildings??[]).map((b,i)=>this.facilities.find(f=>f.id===(b.id??`facility-${b.kind??'command'}-${i}`))??b).filter(b=>!isFacility(b)||b.alive);return [...buildings,...(this.mission.terrain.cliffs??[]).filter(cliff=>cliff.surface!=='deck'),...this.units.filter(u=>!u.alive&&u.spec.category==='tower').map(u=>({x:u.x,z:u.z,...FACILITY_WRECK}))];}
  private announcedMinefields=new Set<string>();
  private tickMinefieldWarnings(){
    const liveMines=new Set(this.mines.filter(m=>!m.spent).map(m=>m.id));
    for(const field of this.mission.minefields??[]){
      if(field.warningRange===undefined||this.announcedMinefields.has(field.id)||!field.mines.some(m=>liveMines.has(m.id)))continue;
      if(field.warningVehicle&&(this.mounted??this.passenger)?.kind!==field.warningVehicle)continue;
      const dx=Math.max(0,Math.abs(this.player.x-field.x)-field.width/2),dz=Math.max(0,Math.abs(this.player.z-field.z)-field.depth/2);
      if(Math.hypot(dx,dz)>field.warningRange)continue;
      this.announcedMinefields.add(field.id);this.emit({type:'minefield-found',minefieldId:field.id});
    }
  }
  get detectedMines(){const range=this.mounted?.spec.mineDetectorRange??0;return range?this.mines.filter(m=>!m.spent&&distance(m,this.player)<=range):[];}
  private tickMines(previousHuman:Vec,previousUnits:Map<string,Vec>){
    for(const mine of this.mines){if(mine.spent)continue;
      const unit=this.units.find(u=>u.alive&&u===this.mounted&&u.spec.category!=='tower'&&!(u.spec.category==='hovercraft'&&u.hoverHeight>0)&&sweptCircle(previousUnits.get(u.id)??u,u,mine,mine.radius+3));
      const human=!this.mounted&&!this.passenger&&!this.insideFacility&&!this.flight&&sweptCircle(previousHuman,this.human,mine,mine.radius+.4);
      // NPCs never trigger mines; immunity follows the controller, not IFF or vehicle origin.
      if(!unit&&!human)continue;mine.spent=true;this.emit({type:'mine',position:{x:mine.x,y:.3,z:mine.z}});
      if(unit){unit.pilot=false;this.damage(unit,99999);}
      if(human)this.damage(null,this.humanHealth);
    }
  }
  companionCrew(unit:Unit){
    if(!unit.alive)return [];
    return (this.mission.companions??[]).filter(member=>{
      const person=this.soldiers.find(s=>s.personId===member.personId);
      if(person&&(!person.alive||person.health<=0))return false;
      return unit.pilot&&unit.personId===member.personId||!!person&&person.passengerOf===unit.id&&unit.passengers.includes(person.id);
    });
  }
  readonly raisedBridges=new Set<string>();
  private riverBoxes(river:River):MovementObstacle[]{
    if(river.path)return riverStripBoxes(river,this.raisedBridges.has(river.bridgeId));
    const start=river.z-river.length/2,end=river.z+river.length/2;
    const spans=this.raisedBridges.has(river.bridgeId)?[[start,end]]:[[start,Math.min(end,river.bridgeZ-river.bridgeWidth/2)],[Math.max(start,river.bridgeZ+river.bridgeWidth/2),end]];
    return spans.filter(([a,b])=>b>a).map(([a,b])=>({x:river.x,z:(a+b)/2,width:river.width,depth:b-a}));
  }
  private get riverObstacles():MovementObstacle[]{return terrainRivers(this.mission.terrain).flatMap(river=>this.riverBoxes(river));}
  private groundShieldObstacles(unit?:Unit):MovementObstacle[]{
    if(unit?.kind.endsWith('-aip'))return [];
    return (this.mission.groundShields??[]).filter(shield=>this.facilities.some(f=>f.id===shield.powerPlantId&&f.alive)).map(({id,x,z,width,depth})=>({x,z,width,depth,barrierId:id}));
  }
  private movementObstacles(unit?:Unit):MovementObstacle[]{
    const terrain=this.terrainObstacles.map(({x,z,width,depth})=>({x,z,width,depth}));
    return canFlyAcrossRiver(unit?.kind)?[...terrain,...this.groundShieldObstacles(unit)]:[...terrain,...this.riverObstacles,...this.groundShieldObstacles(unit)];
  }
  private navigationObstacles(unit?:Unit){
    const obstacles:MovementObstacle[]=this.terrainObstacles.map(({x,z,width,depth})=>({x,z,width,depth}));
    for(const peak of this.mission.terrain.peaks??[]){const size=peakFootprint(peak);obstacles.push({x:peak.x,z:peak.z,width:size.x*2,depth:size.z*2});}
    if(!canFlyAcrossRiver(unit?.kind)){
      for(const river of terrainRivers(this.mission.terrain))obstacles.push(...this.riverBoxes(river));
    }
    return [...obstacles,...this.groundShieldObstacles(unit)];
  }
  private obstacleMotionContact(from:Vec,to:Vec,obstacle:MovementObstacle,padding=0){
    if(typeof obstacle.yaw!=='number')return buildingMotionContact(from,to,obstacle,padding);
    return rotatedBuildingMotionContact(from,to,{...obstacle,yaw:obstacle.yaw},padding);
  }

  private boardedUnits=new Set<string>();
  private boardedFacilities=new Set<string>();
  private metPersonObjectives=new Set<string>();
  private securedDefenses=new Set<string>();
  private completionStartedAt:number|null=null;
  private personRoutes=new Map<string,{until:number;goal:Vec;route:Vec[]}>();
  private approachPerson(soldier:Soldier,goal:Vec,dt:number,stop=0){
    const allied=soldier.iff===this.iff||!!soldier.personId&&this.mission.companions?.some(member=>member.personId===soldier.personId),walk=allied?INFANTRY_MOVEMENT.allyWalk:INFANTRY_MOVEMENT.walk;
    if(distance(soldier,goal)<=stop){this.moveInfantry(soldier,soldier.yaw,0,dt);return;}
    let route=this.personRoutes.get(soldier.id);if(!route||this.time>=route.until||distance(route.goal,goal)>4){const path=allyRoute(soldier,goal,this.mission.terrain,[...this.mission.rocks.map(r=>({...r,r:r.r+2.3})),...this.units.filter(u=>u.alive&&u!==goal).map(u=>({...u,r:vehicleRadius(u.kind)+.65}))],this.navigationObstacles().map(b=>({...b,width:b.width+4.6,depth:b.depth+4.6})))??[];route={until:this.time+.8,goal:{...goal},route:path};this.personRoutes.set(soldier.id,route);}
    while(route.route.length>1&&distance(soldier,route.route[0])<1)route.route.shift();const next=route.route[0]??goal;soldier.yaw=Math.atan2(next.x-soldier.x,next.z-soldier.z);this.moveInfantry(soldier,soldier.yaw,Math.min(walk,distance(soldier,next)/dt),dt);
  }
  private tickPickups(){for(const pickup of this.mission.pickups??[]){const soldier=this.soldiers.find(s=>s.personId===pickup.personId);if(!soldier?.alive||soldier.order!==undefined)continue;if(soldier.insideFacility){if(pickup.attackerIds.filter(id=>this.eliminated(id)).length<pickup.requiredKills)continue;const facility=this.facilities.find(f=>f.id===pickup.facilityId&&f.alive);if(!facility)continue;this.emit({type:'mission-radio',radioId:`pickup-${pickup.personId}`,text:'pickup-ready'});soldier.insideFacility=undefined;Object.assign(soldier,facilityExit(facility));}
    if(soldier.passengerOf||soldier.driverOf)continue;const carrier=this.mounted;if(soldier.boardingTarget!==carrier?.id)this.cancelBoarding(soldier);if(carrier&&this.canReserve(carrier,soldier.iff,soldier.id)){soldier.boardingTarget=carrier.id;soldier.boardingRole='passenger';}
  }}
  get missionMusicUnits(){const deadCrews=new Set(this.soldiers.filter(soldier=>!soldier.alive).map(soldier=>soldier.originVehicleId??soldier.sourceVehicle));return this.units.map(unit=>({id:unit.id,alive:unit.alive,defeated:this.eliminated(unit.id),crewDead:deadCrews.has(unit.id)||!unit.alive&&!unit.pilot&&unit.spec.ejectionSeat===false}));}
  get missionMusicAssaultReady(){
    const cue=this.mission.bgm?.afterAssault;if(!cue||this.mounted?.id!==cue.boardUnitId)return false;
    return cue.unitIds.every(id=>{const assault=this.mission.assaults?.find(item=>item.unitId===id),unit=this.units.find(item=>item.id===id);return !!assault&&!!unit&&this.assaultBegun(assault,unit);});
  }
  get missionMusicWaypointReached(){const cue=this.mission.bgm?.afterWaypoint;return !!cue&&this.reachedWaypoints.has(cue.waypointId);}
  get missionMusicBridgeCrossed(){
    const cue=this.mission.bgm?.afterBridge;if(!cue)return false;
    const river=terrainRivers(this.mission.terrain).find(item=>item.bridgeId===cue.bridgeId);if(!river)return false;
    const frame=riverFrameAtZ(river,river.bridgeZ),nx=frame.tz,nz=-frame.tx,side=(point:Vec)=>(point.x-frame.x)*nx+(point.z-frame.z)*nz,spawn=Math.sign(side(this.mission.player));
    if(!spawn)return false;
    const actor=this.player,across=side(actor),along=(actor.x-frame.x)*frame.tx+(actor.z-frame.z)*frame.tz;
    return Math.sign(across)===-spawn&&Math.abs(across)>river.width/2&&Math.abs(along)<=river.bridgeWidth/2+8;
  }
  get missionMusicPassengerRide(){const unit=this.passenger;return !!unit?.alive&&unit.pilot&&(isHawc(unit.kind)||unit.kind==='scorp-asv');}
  get ionAnnouncementAt(){const strike=this.mission.ionStrike;if(!strike||this.ionStartedAt===null)return null;return this.ionStartedAt+strike.delay;}
  private eliminated(id:string){const unit=this.units.find(u=>u.id===id);return !!unit&&(!unit.alive||this.soldiers.some(s=>s.sourceVehicle===id&&!s.alive));}
  private facilityIntegrity(f:Facility){const initial=this.mission.base?.buildings.find((b,i)=>(b.id??`facility-${b.kind??'command'}-${i}`)===f.id)?.health??200;return f.health/initial;}
  private laserEnergyCost(unit:Unit,weapon:LaserWeapon){return unit.spec.powerSupply==='external'?0:this.weapons.lasers[weapon].energy;}
  unitPowered(unit:Unit){const spawn=this.mission.units.find(s=>s.id===unit.id);return (!spawn?.powerSourceId||this.facilities.some(f=>f.id===spawn.powerSourceId&&f.alive))&&(!spawn?.controlFacilityId||this.facilities.some(f=>f.id===spawn.controlFacilityId&&f.alive));}
  get objectiveStates(){return this.mission.objectives.map(objective=>{
    if(objective.type==='eliminate-sortie'){const sortie=this.mission.infantrySorties?.find(item=>item.id===objective.sortieId),total=sortie?.count??0,current=this.soldiers.filter(s=>s.id.startsWith(`sortie-${objective.sortieId}-`)&&!s.alive).length;return {...objective,current,total,done:total>0&&current>=total};}
    if(objective.type==='survive-ion-strike'){const done=this.ionImpactAt!==null&&this.ionImpactSurvived;return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='escort-facility'){const done=this.completedEscorts.has(objective.id);return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='neutralize'){const current=objective.unitIds.filter(id=>this.eliminated(id)).length+objective.facilityIds.filter(id=>this.facilities.some(f=>f.id===id&&!f.alive)).length+Number(!!objective.loweredBridgeId&&!this.raisedBridges.has(objective.loweredBridgeId)),total=objective.unitIds.length+objective.facilityIds.length+Number(!!objective.loweredBridgeId);return {...objective,current,total,done:total>0&&current===total};}
    if(objective.type==='raise-bridge'){const done=this.raisedBridges.has(objective.bridgeId);return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='lower-bridge'){const done=!this.raisedBridges.has(objective.bridgeId);return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='set-iff'){const done=this.iff===objective.iff;return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='destroy-facility'||objective.type==='destroy-facility-casualty'){const current=objective.facilityIds.filter(id=>this.facilities.some(f=>f.id===id&&!f.alive)).length,total=objective.facilityIds.length;return {...objective,current,total,done:current===total};}
    if(objective.type==='mark-facility-casualty'){const done=this.completedMarks.has(objective.id),held=this.markHold.get(objective.id)??0;return {...objective,current:done?objective.holdSeconds:Math.min(objective.holdSeconds,Math.floor(held)),total:objective.holdSeconds,done};}
    if(objective.type==='board-unit'){const done=this.boardedUnits.has(objective.unitId);return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='board-facility'){const done=this.boardedFacilities.has(objective.facilityId);return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='board-player'){const person=this.soldiers.find(s=>s.personId===objective.personId),done=!!person?.alive&&!!this.mounted&&person.passengerOf===this.mounted.id;return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='defend'){const targets=objective.targetIds.map(id=>this.selectionTargets.find(t=>t.id===id&&t.alive));const integrity=Math.min(...targets.map(t=>!t?0:isFacility(t)?this.facilityIntegrity(t):isVehicle(t)?t.armor/t.spec.armor:t.health/35));const total=objective.untilBridgeId?1:objective.requiredKills??objective.attackerIds.length,current=objective.untilBridgeId?Number(this.raisedBridges.has(objective.untilBridgeId)):Math.min(total,objective.attackerIds.filter(id=>this.eliminated(id)).length);return {...objective,current,total,integrity,done:this.securedDefenses.has(objective.id)||total>0&&current===total&&objective.targetIds.every(id=>this.selectionTargets.some(t=>t.id===id&&t.alive))};}
    if(objective.type==='eliminate-count'){const current=Math.min(objective.requiredKills,objective.unitIds.filter(id=>this.eliminated(id)).length);return {...objective,current,total:objective.requiredKills,done:current===objective.requiredKills};}
    if(objective.type==='meet-person'){const done=this.metPersonObjectives.has(objective.id);return {...objective,current:Number(done),total:1,done};}
    if(objective.type==='board-faction'){
      const current=objective.personIds.filter(id=>this.units.some(u=>u.spec.faction===objective.faction&&u.pilot&&u.personId===id&&this.companionCrew(u).some(member=>member.personId===id))).length,total=objective.personIds.length;
      return {...objective,current,total,done:total>0&&current===total};
    }
    const lure=this.mission.lures?.find(rule=>objective.type==='lure'&&rule.unitId===objective.unitId),unit=objective.type==='lure'?this.units.find(u=>u.id===objective.unitId):undefined;
    if(objective.type==='eliminate'){
      const current=objective.unitIds.filter(id=>{const target=this.units.find(u=>u.id===id);if(!target)return false;const crew=this.soldiers.filter(s=>(s.originVehicleId??s.sourceVehicle)===id);return objective.crewMustDie?!target.alive&&crew.length>0&&crew.every(s=>!s.alive):!target.alive||crew.some(s=>!s.alive);}).length,total=objective.unitIds.length;
      return {...objective,current,total,done:total>0&&current===total};
    }
    if(objective.type==='reach'){const current=Number(this.reachedWaypoints.has(objective.waypointId));return {...objective,current,total:1,done:current===1};}
    const current=Math.min(lure?.hits??0,unit?.lureHits??0),total=lure?.hits??0;return {...objective,current,total,done:total>0&&current===total};
  });}
  get radioMembers(){return (this.mission.companions??[]).filter(member=>member.radioEnabled!==false).map(member=>{
    const soldier=this.soldiers.find(s=>s.personId===member.personId&&(!s.driverOf||!s.alive));
    const unit=this.units.find(u=>u.personId===member.personId&&u.pilot&&u!==this.mounted);const actor=soldier??unit??this.units.find(u=>u.id===member.unitId);
    let reason:RadioFailure|undefined;
    if(!actor)reason=this.units.some(u=>u.id===member.unitId)?'unoccupied':'missing';else if(!actor.alive)reason='dead';else if(!isVehicle(actor)&&actor.insideFacility)reason='busy';else if(actor===this.mounted)reason='player';else if(isVehicle(actor)&&!actor.pilot)reason='unoccupied';
    return {...member,unit,soldier,reason,available:reason===undefined};
  });}
  private recipientsFor(recipient:RadioRecipient){return this.radioMembers.filter(member=>recipient==='all'?member.includeInAllCommands!==false:member.personId===recipient);}
  private validAttackTarget(target:SelectionTarget|null|undefined,ordered=false){
    if(!target?.alive||target===this.mounted||target===this.passenger)return false;
    if(!ordered)return !isFacility(target)&&(!isVehicle(target)||target.pilot)&&this.isHostile(target);
    if(target.id===this.mission.assignedUnitId)return false;
    if('personId' in target&&this.mission.companions?.some(member=>member.personId===target.personId)&&(target.iff===this.iff||this.facilityIffAcquired))return false;
    const faction=isFacility(target)?target.faction:isVehicle(target)?target.spec.faction:target.faction;
    return this.isHostile(target)||faction!==this.mission.playerFaction;
  }
  adoptsPlayerIff(target:SelectionTarget|null=this.target){return !!target?.alive&&'personId' in target&&!!target.personId&&!!this.mission.companions?.some(member=>member.personId===target.personId)&&target.iff!==this.iff;}
  // F1 copies the player's code when a mismatched companion is locked, or when no attackable enemy is locked and a chosen companion still has another code.
  iffCommand(recipient:RadioRecipient){
    const target=this.target;
    if(this.adoptsPlayerIff()&&target&&'personId' in target&&this.recipientsFor(recipient).some(member=>member.personId===target.personId))return true;
    if(this.validAttackTarget(this.target,true))return false;
    return this.recipientsFor(recipient).some(member=>{
      if(!member.available)return false;
      const code=member.unit?.iff??member.soldier?.iff;
      return !!code&&code!==this.iff;
    });
  }
  private applyPlayerIff(recipient:RadioRecipient):OrderResult{
    const result:OrderResult={accepted:[],rejected:[]};
    for(const member of this.recipientsFor(recipient)){
      if(!member.available||(!member.unit&&!member.soldier)){result.rejected.push({personId:member.personId,reason:member.reason??'missing'});continue;}
      if(member.unit)member.unit.iff=this.iff;
      const soldier=member.soldier??this.soldiers.find(s=>s.alive&&s.personId===member.personId);
      if(soldier){soldier.iff=this.iff;const ride=this.units.find(u=>u.id===(soldier.driverOf??soldier.passengerOf));if(ride)ride.iff=this.iff;}
      result.accepted.push(member.unitId??member.facilityId??member.personId);
    }
    if(!result.accepted.length){result.error='unavailable';return result;}
    this.emit({type:'ally-order',command:'use-my-iff',recipients:[...result.accepted]});return result;
  }
  sendAllyOrder(recipient:RadioRecipient,command:AllyCommand,options:{followPlayer?:boolean;excludeUnitId?:string}={}):OrderResult{
    const result:OrderResult={accepted:[],rejected:[]};if(this.status!=='running'||this.guidedMissile||this.passenger){result.error='inactive';return result;}
    if(command==='attack'&&this.iffCommand(recipient))return this.applyPlayerIff(recipient);
    const boarding=command==='board'?(this.selected?this.units.find(u=>u.id===this.selected):this.mounted):undefined;
    if(command==='board'&&(!boarding?.alive||(boarding.spec.boardable===false||this.entryShielded(boarding)))){result.error='target';return result;}
    const target=command==='follow'&&options.followPlayer?null:this.target;if(command==='attack'&&!this.validAttackTarget(target,true)){result.error='target';return result;}
    const members=this.recipientsFor(recipient);
    for(const member of members){if(options.excludeUnitId&&member.unit?.id===options.excludeUnitId)continue;if(!member.available||(!member.unit&&!member.soldier)){result.rejected.push({personId:member.personId,reason:member.reason??'missing'});continue;}
      let soldier=member.soldier;
      if(command==='board'){
        const carrier=boarding!,role=carrier.pilot?'passenger':'pilot',id=soldier?.id??member.personId;
        // Wilkins is already in his own HAWC, and the player's assault has no passenger seat.
        // F4 with no selected vehicle still accepts: he comes to the player and says he is heading out.
        if(!this.selected&&member.unit&&member.personId==='wilkins'){member.unit.order={kind:'follow'};result.accepted.push(member.unitId??member.facilityId??member.personId);continue;}
        if(carrier===member.unit||soldier?.passengerOf===carrier.id||(!this.selected&&member.unit)){result.rejected.push({personId:member.personId,reason:'occupied'});continue;}
        const reason:RadioFailure|undefined=role==='pilot'?(this.pilotReserved(carrier,id)?'reserved':undefined):carrier.iff!==(soldier?.iff??member.unit!.iff)?'iff':!this.canReserve(carrier,soldier?.iff??member.unit!.iff,id)?'full':undefined;
        if(reason){result.rejected.push({personId:member.personId,reason});continue;}
        if(member.unit)soldier=this.forceEject(member.unit,'boarding')!;
        if(soldier!.passengerOf)this.exitPassenger(soldier,false);
        soldier!.order=null;soldier!.boardingTarget=carrier.id;soldier!.boardingRole=role;
        result.accepted.push(member.unitId??member.facilityId??member.personId);continue;
      }
      if(command==='disembark'){
        if(member.unit)soldier=this.forceEject(member.unit,'boarding')??undefined;
        else if(soldier?.passengerOf)this.exitPassenger(soldier);
        else{result.rejected.push({personId:member.personId,reason:'unoccupied'});continue;}
        if(soldier)soldier.order=null;result.accepted.push(member.unitId??member.facilityId??member.personId);continue;
      }
      if(soldier){
        this.cancelBoarding(soldier);soldier.order=command==='attack'?{kind:'attack',targetId:target!.id}:command==='follow'?(target?{kind:'follow',targetId:target.id}:{kind:'follow'}):null;
        result.accepted.push(member.unitId??member.facilityId??member.personId);continue;
      }
      const unit=member.unit!;unit.order=command==='attack'?{kind:'attack',targetId:target!.id}:command==='follow'?(target?{kind:'follow',targetId:target.id}:{kind:'follow'}):null;
      result.accepted.push(member.unitId??member.facilityId??member.personId);
    }
    if(!result.accepted.length){result.error='unavailable';return result;}
    for(const id of result.accepted)this.suspendedUnitRoutes.add(id);
    this.emit({type:'ally-order',command,recipients:[...result.accepted],targetId:command==='attack'?target!.id:command==='board'?boarding!.id:command==='follow'?target?.id:undefined});return result;
  }
  private moveAllyToward(unit:Unit,goal:Vec,stop:number,dt:number,reverse=false){
    const remaining=distance(unit,goal)-stop;if(remaining<=.5){this.coastVehicle(unit,dt);return;}
    const bearing=Math.atan2(goal.x-unit.x,goal.z-unit.z),lookAhead=Math.min(12,remaining);
    const candidates=[0,.4,-.4,.8,-.8,1.2,-1.2,1.6,-1.6];let desired=bearing;
    for(const offset of candidates){const yaw=bearing+offset,next={x:unit.x+Math.sin(yaw)*lookAhead,z:unit.z+Math.cos(yaw)*lookAhead};
      if(Math.abs(next.x)>this.mission.terrain.halfWidth||next.z<this.mission.terrain.minZ||next.z>this.mission.terrain.maxZ)continue;
      if(this.mission.rocks.some(r=>distance(next,r)<r.r+4)||somePeakNearSegment(this.mission.terrain.peaks,next.x,next.z,next.x,next.z,4,peak=>Math.hypot((next.x-peak.x)/(peak.width/2+4),(next.z-peak.z)/(peak.depth/2+4))<1)||this.units.some(other=>other!==unit&&other.alive&&vehicleContactFraction(unit,next,other)!==null))continue;desired=yaw;break;
    }
    if(reverse)desired+=Math.PI;
    unit.yaw+=aiTurnStep(unit.kind,angle(desired-unit.yaw),dt);
    const alignment=Math.max(0,Math.cos(angle(desired-unit.yaw))),speed=unit.spec.speed*mobilityMultiplier(unit.parts)/3.6*alignment*Math.min(1,remaining/12);
    unit.speed=accelerateSpeed(unit.speed,reverse?-speed:speed,dt,unit.kind);this.move(unit,unit.yaw,Math.sign(unit.speed)*Math.min(remaining,Math.abs(unit.speed)*dt));
  }
  private allyFollowRoutes=new Map<string,{targetId:string;goal:Vec;until:number;route:Vec[]}>();
  private unitRouteSteps=new Map<string,number>();
  private followAlly(unit:Unit,goal:Vec,targetId:string,anchor:Vec,dt:number){
    if(distance(unit,goal)<=3.5){this.coastVehicle(unit,dt);return;}
    let plan=this.allyFollowRoutes.get(unit.id);
    if(!plan||plan.targetId!==targetId||this.time>=plan.until||distance(plan.goal,goal)>5){
      const area=this.mission.terrain;
      const circles=[...this.mission.rocks.map(r=>({...r,r:r.r+3})),...this.units.filter(other=>other!==unit&&other.alive).map(other=>({...other,r:vehicleRadius(unit.kind)+vehicleRadius(other.kind)+.6}))];
      const clearance=buildingClearance(unit)+.5,boxes=this.navigationObstacles(unit).map(b=>({...b,width:b.width+clearance*2,depth:b.depth+clearance*2}));
      const candidates=[{...goal,deviation:0}];for(const radius of [6,12,18,24])for(let i=0;i<12;i++)candidates.push({x:goal.x+Math.sin(i*Math.PI/6)*radius,z:goal.z+Math.cos(i*Math.PI/6)*radius,deviation:radius});
      candidates.sort((a,b)=>a.deviation-b.deviation||distance(a,anchor)-distance(b,anchor)||distance(a,unit)-distance(b,unit));
      const reachable=candidates.filter(candidate=>Math.abs(candidate.x)<=area.halfWidth&&candidate.z>=area.minZ&&candidate.z<=area.maxZ&&!circles.some(c=>distance(candidate,c)<c.r)&&!boxes.some(b=>Math.abs(candidate.x-b.x)<b.width/2&&Math.abs(candidate.z-b.z)<b.depth/2));
      const route=reachable.length?allyRoute(unit,reachable,area,circles,boxes)??[]:[];
      plan={targetId,goal:{...goal},until:this.time+.8,route};this.allyFollowRoutes.set(unit.id,plan);
    }
    while(plan.route.length>1&&distance(unit,plan.route[0])<.7)plan.route.shift();
    const next=plan.route[0];if(next)this.moveAllyToward(unit,next,plan.route.length===1?3:0,dt);else this.coastVehicle(unit,dt);
  }
  private allyManeuvers=new Map<string,{targetId:string;target:Vec;until:number;route:Vec[]}>();
  private enemyRoutes=new Map<string,{targetId:string;goal:Vec;until:number;route:Vec[]}>();
  private rallyArrived=new Set<string>();
  private assaultsOpen=new Set<string>();
  private assaultApproachesArrived=new Set<string>();
  private bridgeEscapedAt:number|null=null;
  private bridgeEscapeStarted=false;
  private bridgeCombatStarted=false;
  private crossingBridge(unit:Unit,goal:Vec){
    if(canFlyAcrossRiver(unit.kind))return false;
    return terrainRivers(this.mission.terrain).some(river=>{const frame=riverFrameAtZ(river,river.bridgeZ),nx=frame.tz,nz=-frame.tx,side=(p:Vec)=>(p.x-frame.x)*nx+(p.z-frame.z)*nz,along=(unit.x-frame.x)*frame.tx+(unit.z-frame.z)*frame.tz;
      return side(unit)*side(goal)<0&&Math.abs(side(unit))<river.width/2+90&&Math.abs(along)<river.bridgeWidth/2+50;
    });
  }
  private navigateEnemy(unit:Unit,goal:Vec,target:SelectionTarget|null,dt:number){
    if(unit.spec.speed<=0)return false;
    const crossing=this.crossingBridge(unit,goal);
    if(distance(unit,goal)<=unit.spec.ai.stopDistance&&!crossing)return false;
    const targetId=target?.id??'player';let plan=this.enemyRoutes.get(unit.id);
    if(!plan||plan.targetId!==targetId||this.time>=plan.until||distance(plan.goal,goal)>8){
      const area=this.mission.terrain,clearance=buildingClearance(unit)+.5;
      const circles=[...this.mission.rocks.map(r=>({...r,r:r.r+3})),...this.units.filter(other=>other!==unit&&other!==target&&other.alive).map(other=>({...other,r:vehicleRadius(unit.kind)+vehicleRadius(other.kind)+.6}))];
      const boxes=this.navigationObstacles(unit).map(b=>({...b,width:b.width+clearance*2,depth:b.depth+clearance*2}));
      const radius=Math.max(unit.spec.ai.stopDistance,target&&isFacility(target)?Math.hypot(target.width,target.depth)/2+clearance+3:0);
      const candidates:Vec[]=[goal];if(radius>0)for(let i=0;i<12;i++)candidates.push({x:goal.x+Math.sin(i*Math.PI/6)*radius,z:goal.z+Math.cos(i*Math.PI/6)*radius});
      plan={targetId,goal:{...goal},until:this.time+.9,route:allyRoute(unit,candidates,area,circles,boxes)??[]};this.enemyRoutes.set(unit.id,plan);
    }
    // No route means the planner could not leave the expanded obstacle around the unit.
    // A hovercraft still has to close; direct movement slides on the mountain ellipse and can cross lava.
    if(!plan.route.length){if(unit.spec.category==='hovercraft')return false;this.coastVehicle(unit,dt);return true;}
    if(plan.route.length===1&&!crossing)return false;
    while(plan.route.length>1&&distance(unit,plan.route[0])<2)plan.route.shift();
    const next=plan.route[0];if(next)this.moveAllyToward(unit,next,plan.route.length===1&&!crossing?unit.spec.ai.stopDistance:0,dt);else this.coastVehicle(unit,dt);
    return true;
  }
  private maneuverAlly(unit:Unit,target:SelectionTarget,range:number,index:number,dt:number){
    if(unit.spec.speed<=0)return;
    const dist=distance(unit,target),minimum=unit.spec.ai.minimumRange??0;
    const preferred=Math.max(minimum+15,Math.min(Math.max(30,unit.spec.ai.stopDistance),range*.65));
    const clear=this.clearAIShot(unit,{x:unit.x,y:unit.spec.height*.6,z:unit.z},{x:target.x,y:targetHeight(target),z:target.z},target);
    // A forward-only gun keeps its firing position while the line stays clear.
    if(unit.spec.torsoLimit===0&&clear&&dist>preferred*.75&&dist<Math.min(range*.8,Math.max(preferred*1.6,95))){this.coastVehicle(unit,dt);this.allyManeuvers.delete(unit.id);return;}
    if(unit.spec.torsoLimit!==0&&clear&&dist>preferred*.75&&dist<preferred*1.2&&(this.time+index*.7)%5>3){this.coastVehicle(unit,dt);this.allyManeuvers.delete(unit.id);return;}
    let plan=this.allyManeuvers.get(unit.id);
    if(!plan||plan.targetId!==target.id||this.time>=plan.until||distance(plan.target,target)>8){
      const side=index%2===0?1:-1,bearing=Math.atan2(unit.x-target.x,unit.z-target.z);
      const obstacles=this.units.filter(other=>other!==unit&&other.alive).map(other=>({...other,r:vehicleRadius(unit.kind)+vehicleRadius(other.kind)+.6}));
      const circles=[...this.mission.rocks.map(r=>({...r,r:r.r+3})),...obstacles];
      const clearance=buildingClearance(unit)+.5,boxes=this.navigationObstacles(unit).map(b=>({...b,width:b.width+clearance*2,depth:b.depth+clearance*2}));
      const candidates:Vec[]=[];
      // Try a nearby orbit point first, then alternative firing positions around the target.
      for(const radius of [preferred,preferred*1.4])for(const offset of [.38*side,-.38*side,0,...Array.from({length:12},(_,i)=>(i+1)*Math.PI/6*side)]){
        const yaw=bearing+offset;candidates.push({x:target.x+Math.sin(yaw)*radius,z:target.z+Math.cos(yaw)*radius});
      }
      if(!clear)candidates.sort((a,b)=>distance(unit,a)-distance(unit,b));
      const reachable=candidates.filter(goal=>distance(unit,goal)>=6&&this.clearAIShot(unit,{...goal,y:unit.spec.height*.6},{x:target.x,y:targetHeight(target),z:target.z},target));
      const route=reachable.length?allyRoute(unit,reachable,this.mission.terrain,circles,boxes)??[]:[];
      plan={targetId:target.id,target:{x:target.x,z:target.z},until:this.time+.9,route};this.allyManeuvers.set(unit.id,plan);
    }
    while(plan.route.length&&distance(unit,plan.route[0])<2)plan.route.shift();
    const next=plan.route[0];if(next)this.moveAllyToward(unit,next,0,dt,dist<preferred*.75);else this.coastVehicle(unit,dt);
  }
  private aimAI(unit:Unit,target:SelectionTarget,dt:number){const pitch=Math.atan2(targetHeight(target)-(unit.hoverHeight+unit.spec.height*.6),distance(unit,target));unit.aimPitch=this.isMesonTower(unit)?Math.max(MESON_TOWER_DOWN_PITCH_LIMIT,pitch):pitch;const bearing=Math.atan2(target.x-unit.x,target.z-unit.z),limit=unit.spec.torsoLimit;if(unit.spec.category!=='tower'&&(Math.abs(unit.speed)<.1||this.brakingUnits.has(unit.id))&&Math.abs(angle(bearing-unit.yaw))>limit*.8)unit.yaw+=aiTurnStep(unit.kind,angle(bearing-unit.yaw),dt);const desired=unit.yaw+Math.max(-limit,Math.min(limit,angle(bearing-unit.yaw)));unit.aim+=aiAimTurnStep(unit.kind,angle(desired-unit.aim),dt);unit.aim=unit.yaw+Math.max(-limit,Math.min(limit,angle(unit.aim-unit.yaw)));}
  private weaponReach(weapon:VehicleWeapon){return isLaser(weapon)?this.weapons.lasers[weapon].range:isMissile(weapon)?this.weapons.missiles[weapon].speed*this.weapons.missiles[weapon].lifetime:isDesignator(weapon)?this.mission.mountedLaserSite?.range??0:this.weapons.guns[weapon as MachineGun].range;}
  private aiWeaponRange(unit:Unit){return Math.max(0,...unit.spec.weapons.map(weapon=>this.weaponReach(weapon)));}
  private tickAllies(dt:number){
    const allies=[...(this.mission.companions??[]).map(member=>this.units.find(u=>u.pilot&&u.personId===member.personId)),...(this.mission.garrison??[]).map(id=>this.units.find(u=>u.id===id))];
    for(const [index,unit] of [...new Set(allies.filter((u):u is Unit=>!!u))].entries()){if(!unit.alive||!unit.pilot||unit===this.mounted)continue;
      const confusedAggressor=this.activeAggressor(unit);
      if(this.confusedReturnFire.has(unit)){
        this.coastVehicle(unit,dt);
        const focus=confusedAggressor&&'id' in confusedAggressor?confusedAggressor as SelectionTarget:null;
        const point=focus??this.human;
        if(unit.spec.category!=='tower')unit.yaw+=aiTurnStep(unit.kind,angle(Math.atan2(point.x-unit.x,point.z-unit.z)-unit.yaw),dt);
        const range=this.aiWeaponRange(unit);
        if(focus){
          this.aimAI(unit,focus,dt);
          const bearing=Math.atan2(focus.x-unit.x,focus.z-unit.z),settled=this.trackAiFocus(unit,focus.id,true);
          if(distance(unit,focus)<=range&&Math.abs(angle(unit.aim-bearing))<.12&&settled&&this.attackVisible(unit,focus)){if(unit.cooldown<=0)this.fireAI(unit,focus);const rapidSlot=this.rapidAISlot(unit,focus);if(rapidSlot>=0)this.fireAI(unit,focus,rapidSlot);}
        }else if(confusedAggressor){
          const bearing=Math.atan2(this.human.x-unit.x,this.human.z-unit.z),limit=unit.spec.torsoLimit,desired=unit.yaw+Math.max(-limit,Math.min(limit,angle(bearing-unit.yaw)));
          unit.aim+=aiAimTurnStep(unit.kind,angle(desired-unit.aim),dt);unit.aim=unit.yaw+Math.max(-limit,Math.min(limit,angle(unit.aim-unit.yaw)));
          const settled=this.trackAiFocus(unit,'player',true);
          if(distance(unit,this.human)<=range&&Math.abs(angle(unit.aim-bearing))<.12&&settled&&this.attackVisible(unit,this.human)){if(unit.cooldown<=0)this.fireAI(unit,null);const rapidSlot=this.rapidAISlot(unit,null);if(rapidSlot>=0)this.fireAI(unit,null,rapidSlot);}
        }
        continue;
      }
      const order=unit.order,route=this.suspendedUnitRoutes.has(unit.id)?undefined:this.mission.unitRoutes?.find(route=>(route.unitId===unit.id||!!route.personId&&route.personId===unit.personId)&&!this.suspendedUnitRoutes.has(route.unitId)&&this.time>=route.startAt);
      const range=this.aiWeaponRange(unit);
      const seen=this.combatTargets.filter(target=>target!==unit&&target!==this.mounted&&target.alive&&(!isVehicle(target)||target.pilot)&&target.iff!==unit.iff&&distance(unit,target)<unit.spec.ai.detection&&this.lineOfSight(unit,target)).sort((a,b)=>distance(a,unit)-distance(b,unit))[0];
      const aggressor=this.activeAggressor(unit);
      // A hit from outside detection is returned in place. Passive spotting stays inside detection, and this does not add a chase.
      // Restrict to SelectionTarget (Unit/Soldier/Facility); this.human is a Vec and cannot be used as an attack target here.
      const aggressorTarget='id' in (aggressor??{})?aggressor as SelectionTarget:undefined;
      const provoked=aggressorTarget&&aggressorTarget!==this.mounted&&distance(unit,aggressorTarget)<=range&&this.lineOfSight(unit,aggressorTarget)?aggressorTarget:undefined;
      const threat=provoked??seen,provokedBeyondDetection=!!provoked&&distance(unit,provoked)>=unit.spec.ai.detection;
      const steps=route?.via??[],step=route?this.unitRouteSteps.get(route.unitId)??0:0;
      if(order?.kind!=='follow'&&!route)this.allyFollowRoutes.delete(unit.id);if(order?.kind!=='attack'&&!threat)this.allyManeuvers.delete(unit.id);if(order?.kind==='follow'){
        const anchor=order.targetId?this.selectionTargets.find(t=>t.id===order.targetId&&t.alive):null;
        if(order.targetId&&!anchor){unit.order=null;this.coastVehicle(unit,dt);this.emit({type:'ally-order-complete',unit,command:'follow'});continue;}
        if(anchor===unit){unit.order=null;this.coastVehicle(unit,dt);continue;}
        const goal=followPosition(anchor??this.player,anchor?anchor.yaw:this.yaw,index);this.followAlly(unit,goal,order.targetId??'player',anchor??this.player,dt);
        continue;
      }else if(!order&&route&&step<steps.length&&!threat){
        const goal=steps[step]!;
        if(distance(unit,goal)<28){this.unitRouteSteps.set(route.unitId,step+1);this.allyFollowRoutes.delete(unit.id);}
        else this.followAlly(unit,goal,`route:${route.unitId}:${step}`,goal,dt);
      }
      const facilityIndex=!order&&route&&step>=steps.length?(route.attackTargetIds??[]).findIndex(id=>this.facilities.some(target=>target.id===id&&target.alive)):-1;
      const facility=facilityIndex>=0?this.facilities.find(target=>target.id===route!.attackTargetIds![facilityIndex]&&target.alive):undefined;
      const target=order?.kind==='attack'?this.selectionTargets.find(value=>value.id===order.targetId):threat??facility;
      if(!target&&order?.kind!=='attack'){if(!route||step>=steps.length)this.coastVehicle(unit,dt);continue;}
      if(!this.validAttackTarget(target,order?.kind==='attack'||!!facility)){if(order?.kind==='attack'){unit.order=null;this.emit({type:'ally-order-complete',unit});}if(!route)this.coastVehicle(unit,dt);continue;}
      const disguisedOrder=order?.kind==='attack'&&target!.iff===unit.iff;
      if((order?.kind==='attack'&&!disguisedOrder||!order&&!!threat&&!provokedBeyondDetection)&&target)this.maneuverAlly(unit,target,range,index,dt);
      else if(!order&&facility&&route){const goal=route.attackPositions?.[facilityIndex]??route;if(distance(unit,goal)>12&&(distance(unit,facility)>range*.7||!this.lineOfSight(unit,facility)))this.followAlly(unit,goal,`facility:${route.unitId}:${facility.id}`,goal,dt);else this.coastVehicle(unit,dt);}
      else if(!route)this.coastVehicle(unit,dt);const wasAlert=unit.alert||!!provoked;this.aimAI(unit,target!,dt);
      const bearing=Math.atan2(target!.x-unit.x,target!.z-unit.z),settled=this.trackAiFocus(unit,target!.id,wasAlert);if(distance(unit,target!)<=range&&Math.abs(angle(unit.aim-bearing))<.12&&settled){if(unit.cooldown<=0)this.fireAI(unit,target!);const rapidSlot=this.rapidAISlot(unit,target!);if(rapidSlot>=0)this.fireAI(unit,target!,rapidSlot);}
    }
  }
  private clearAIShot(unit:CombatTarget,from:Point3,to:Point3,target:SelectionTarget|null){
    if(!this.lineOfSight(from,to,target??undefined))return false;
    const hits=this.units.filter(u=>u!==unit&&u.alive).map(u=>({unit:u,hit:intersectParts(u,from,to,.1)})).filter(item=>item.hit).sort((a,b)=>a.hit!.t-b.hit!.t);
    const bodies=this.soldiers.filter(s=>s!==unit&&s.alive&&!isEmbarked(s)).map(s=>({soldier:s,t:segmentSphere(from,to,{x:s.x,y:targetHeight(s),z:s.z},s.prone?PRONE_HIT_RADIUS:INFANTRY_HIT_RADIUS)})).filter(b=>b.t!==null).sort((a,b)=>a.t!-b.t!);
    const firstBody=bodies[0];if(firstBody&&(!hits[0]||firstBody.t!<hits[0].hit!.t))return firstBody.soldier===target;
    return target&&isVehicle(target)?hits[0]?.unit===target:hits.length===0;
  }
  private clearAITerrainShot(from:Point3,to:Point3,target:SelectionTarget|null){
    if(!this.lineOfSight(from,to,target??undefined))return false;
    return !this.terrainObstacles.some(obstacle=>obstacle!==target&&buildingContact(from,to,obstacle,.1)!==null)
      &&!this.mission.rocks.some(rock=>rockSegmentContact(from,to,rock,.1)!==null)
      &&!somePeakNearSegment(this.mission.terrain.peaks,from.x,from.z,to.x,to.z,0,(peak)=>peakSegmentContact(from,to,peak)!==null);
  }
  private aiLaserReady(unit:Unit,weapon:LaserWeapon,point:Vec){
    if(unit.laserCharge>=1)return true;
    if(this.difficulty!=='Hard'||!this.aiLaserFired.has(unit)||unit.laserCharge<HARD_AI_RAPID_MIN_CHARGE)return false;
    const profile=this.weapons.lasers[weapon];
    return distance(unit,point)<=Math.min(laserRange(weapon,unit.laserCharge,profile),profile.range*HARD_AI_RAPID_RANGE_FRACTION);
  }
  private mountIntact(unit:Unit,side:number){return unit.parts[side<0?'leftWeapon':'rightWeapon']>0;}
  private weaponSlotIntact(unit:Unit,weapon:VehicleWeapon,slot:number){
    if(unit.kind==='scorp-asv'){
      if(weapon==='zWASP')return this.mountIntact(unit,slot===0?-1:1);
      if(weapon==='SREM'||weapon==='UNKPA')return this.mountIntact(unit,weapon==='SREM'?-1:1);
    }
    if(unit.kind==='union-asv'&&weapon==='TCROCK')return this.mountIntact(unit,1);
    return weaponMountCount(unit.kind,weapon)!==2||this.mountIntact(unit,-1)||this.mountIntact(unit,1);
  }
  private rapidAISlot(unit:Unit,target:SelectionTarget|null){const point=target??this.human;return unit.spec.weapons.findIndex((weapon,slot)=>isLaser(weapon)&&this.weaponSlotIntact(unit,weapon,slot)&&allowsLaserHoldFire(unit.kind,weapon)&&this.aiLaserReady(unit,weapon,point)&&unit.slotCooldown[slot]<=0&&unit.energy>=this.laserEnergyCost(unit,weapon)&&distance(unit,point)<=this.weapons.lasers[weapon].range);}
  private fireAI(unit:Unit,target:SelectionTarget|null,rapidSlot=-1){
    if(!this.unitPowered(unit))return;
    const spec=unit.spec,point={x:target?.x??this.human.x,y:target?targetHeight(target):(this.flight?.altitude??this.deckAt(this.human.x,this.human.z))+(this.prone?.5:1),z:target?.z??this.human.z};
    if(distance(unit,point)<(spec.ai.minimumRange??0))return;
    if(this.isMesonTower(unit)&&Math.atan2(point.y-(unit.hoverHeight+spec.height*.6),distance(unit,point))<MESON_TOWER_DOWN_PITCH_LIMIT)return;
    let slot=rapidSlot>=0?rapidSlot:(unit.attackCycle+1)%spec.weapons.length;
    if(rapidSlot<0){for(let i=0;i<spec.weapons.length;i++){const candidate=spec.weapons[slot];if(candidate&&isDesignator(candidate)){slot=(slot+1)%spec.weapons.length;continue;}if(!candidate||!isLaser(candidate)||!allowsLaserHoldFire(unit.kind,candidate))break;slot=(slot+1)%spec.weapons.length;}unit.attackCycle=slot;}
    const weapon=spec.weapons[slot];if(!weapon||isDesignator(weapon)||!this.weaponSlotIntact(unit,weapon,slot)||rapidSlot<0&&isLaser(weapon)&&allowsLaserHoldFire(unit.kind,weapon))return;
    if(isMissile(weapon)){
      let fired=false;for(let i=0;i<spec.ai.missileVolley;i++){if((unit.slotAmmo[slot]??0)<=0)break;
        const side=spec.ai.missileVolley===1?1:i%2===0?-1:1,from=this.missileOrigin(unit,weapon,side);
        const airborne=target?!isVehicle(target)&&!isFacility(target)&&!!target.flight:!this.mounted&&!this.passenger&&!!this.flight;
        const accuracy=airborne?AI_MISSILE_ACCURACY.airborne:AI_MISSILE_ACCURACY.ground;
        const seed=[...unit.id].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))|0,this.nextMissileId);
        const sample=(salt:number)=>{const n=Math.sin(seed+salt)*43758.5453;return (n-Math.floor(n))*2-1;};
        const stillTower=(unit.kind==='scorp-rocket-tower'||unit.kind==='union-rocket-tower'||unit.kind==='darken-rocket-tower'||unit.kind==='merc-rocket-tower')&&this.targetIsStill(target,!target),bearing=Math.atan2(point.x-from.x,point.z-from.z),range=distance(from,point),lateral=Math.tan(stillTower?0:accuracy.yawSpread)*range*sample(1),vertical=Math.tan(stillTower?0:accuracy.pitchSpread)*range*sample(2);
        let offset={x:Math.cos(bearing)*lateral,y:vertical,z:-Math.sin(bearing)*lateral},aimPoint={x:point.x+offset.x,y:point.y+offset.y,z:point.z+offset.z};
        // Scatter may miss the target on purpose. Pull it back only when another body is actually on that line.
        const body=this.weapons.missiles[weapon].radius;
        const crossesAlly=(to:Point3)=>this.units.some(other=>other!==unit&&other.alive&&other!==target&&!!intersectParts(other,from,to,body))||this.soldiers.some(soldier=>soldier!==target&&soldier.alive&&!isEmbarked(soldier)&&segmentSphere(from,to,{x:soldier.x,y:targetHeight(soldier),z:soldier.z},(soldier.prone?PRONE_HIT_RADIUS:INFANTRY_HIT_RADIUS)+body)!==null);
        if(unit.iff===this.iff&&crossesAlly(aimPoint)){if(crossesAlly(point))continue;offset={x:0,y:0,z:0};aimPoint={...point};}
        unit.slotAmmo[slot]!--;const missile=this.fireMissile(unit,weapon,side,aimPoint,target,slot);
        missile.aiGuidance={point:aimPoint,offset,refreshAt:this.time+accuracy.updateInterval};fired=true;
      }
      if(fired){unit.cooldown=this.weaponInterval(unit,weapon);unit.slotCooldown[slot]=unit.cooldown;}return;
    }
    const profile=isLaser(weapon)?this.weapons.lasers[weapon]:this.weapons.guns[weapon],range=isLaser(weapon)?laserRange(weapon,unit.laserCharge,this.weapons.lasers[weapon]):profile.range;
    if(isLaser(weapon)?!this.aiLaserReady(unit,weapon,point)||unit.energy<this.laserEnergyCost(unit,weapon):(unit.slotAmmo[slot]??0)<=0)return;
    const origin=this.sentryMuzzle(unit,weapon,{x:unit.x,y:unit.hoverHeight+spec.height*.6,z:unit.z});
    const length=Math.hypot(point.x-origin.x,point.y-origin.y,point.z-origin.z);if(rapidSlot>=0&&length>range||unit.kind==='union-aip'&&!isLaser(weapon)&&length>range)return;
    const fraction=Math.min(1,range/(length||1)),endpoint={x:origin.x+(point.x-origin.x)*fraction,y:origin.y+(point.y-origin.y)*fraction,z:origin.z+(point.z-origin.z)*fraction};
    const gunMuzzles=!isLaser(weapon)?this.weaponOrigins(unit,weapon,origin,slot).filter(muzzle=>this.clearAITerrainShot(muzzle,endpoint,target)):[];
    if(!isLaser(weapon)&&gunMuzzles.length===0)return;
    if(isLaser(weapon)&&this.mission.companions?.some(member=>member.personId===unit.personId)&&this.weaponOrigins(unit,weapon,origin).some(muzzle=>!this.clearAIShot(unit,muzzle,point,target)))return;
    const interval=this.weaponInterval(unit,weapon);
    if(rapidSlot<0)unit.cooldown=isLaser(weapon)?Math.max(interval,this.mission.tuning[this.difficulty].interval):interval;unit.slotCooldown[slot]=interval;
    if(isLaser(weapon)){const damage=laserDamage(weapon,unit.laserCharge,this.weapons.lasers[weapon]);unit.energy-=this.laserEnergyCost(unit,weapon);unit.laserCharge=0;this.laserRechargePending.add(unit);this.aiLaserFired.add(unit);this.fireLaser(unit,weapon,origin,endpoint,range,damage);}
    else{unit.slotAmmo[slot]!--;const gun=this.weapons.guns[weapon as MachineGun];if(gun.projectileSpeed!==undefined){this.fireMachineGunProjectile(unit,weapon as MachineGun,origin,endpoint,gunMuzzles);return;}for(const muzzle of gunMuzzles)if(unit.iff!==this.iff||this.clearAIShot(unit,muzzle,point,target))this.fireAIBullet(unit,muzzle,endpoint,weapon as MachineGun,gun.damage,gun.infantryDamage??gun.damage);}
  }
  // Hitscan AI machine guns stop at the nearest physical contact, regardless of IFF.
  private fireAIBullet(owner:CombatTarget,from:Point3,to:Point3,weapon:MachineGun|'PRIF44',damage:number,infantryDamage=damage){
    if(weapon==='PRIF44'){
      this.launchPRIF44(owner,from,to,damage,infantryDamage,INFANTRY_WEAPONS.PRIF44.structureDamage);
      return;
    }
    let first=Infinity,hit:Unit|null|undefined,body:Soldier|undefined,structure:Facility|undefined,part:BodyPart='hull';
    for(const obstacle of this.terrainObstacles){const t=buildingContact(from,to,obstacle,.1);if(t!==null&&t<first){first=t;structure=isFacility(obstacle)?obstacle:undefined;}}
    for(const rock of this.mission.rocks){const t=rockSegmentContact(from,to,rock,.1);if(t!==null&&t<first){first=t;structure=undefined;}}
    somePeakNearSegment(this.mission.terrain.peaks,from.x,from.z,to.x,to.z,.1,(peak)=>{const t=peakSegmentContact(from,to,peak,.1);if(t!==null&&t<first){first=t;structure=undefined;}return false;});
    for(const unit of this.units){if(!unit.alive||unit===owner)continue;const contact=intersectParts(unit,from,to,.1);if(contact&&contact.t<first){first=contact.t;hit=unit;structure=undefined;part=contact.part;}}
    for(const soldier of this.soldiers){if(!soldier.alive||soldier===owner||isEmbarked(soldier))continue;const t=segmentSphere(from,to,{x:soldier.x,y:targetHeight(soldier),z:soldier.z},soldier.prone?PRONE_HIT_RADIUS:INFANTRY_HIT_RADIUS);if(t!==null&&t<first){first=t;hit=undefined;structure=undefined;body=soldier;}}
    if(!this.mounted&&!this.passenger&&!this.insideFacility&&this.humanHealth>0){const t=segmentSphere(from,to,{x:this.human.x,y:this.humanHitHeight,z:this.human.z},this.humanHitRadius);if(t!==null&&t<first){first=t;hit=null;structure=undefined;body=undefined;}}
    if(from.y>.1&&to.y<=.1){const t=(from.y-.1)/(from.y-to.y);if(t<first){first=t;hit=undefined;structure=undefined;body=undefined;}}
    const point=first===Infinity?to:{x:from.x+(to.x-from.x)*first,y:from.y+(to.y-from.y)*first,z:from.z+(to.z-from.z)*first};
    this.emit({type:'shot',...(isVehicle(owner)?{unit:owner}:{soldier:owner}),from,to:point,weapon,position:from});
    if(structure)this.damageFacility(structure,damage,point);else if(body)this.damageSoldier(body,infantryDamage,point,owner);else if(hit!==undefined)this.damage(hit,hit===null?infantryDamage:damage,part,point,owner,weapon);
    else if(first!==Infinity)this.emit({type:'impact',weapon,position:point});
  }
  private launchPRIF44(owner:CombatTarget|string,from:Point3,to:Point3,damage:number,infantryDamage:number,facilityDamage=damage){
    const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,length=Math.hypot(dx,dy,dz);
    if(length===0)return;
    const player=typeof owner==='string',id=this.nextMissileId++,speed=INFANTRY_WEAPONS.PRIF44.tracerSpeed;
    this.missiles.push({...from,id,owner:player?owner:owner.id,playerOwned:player,weapon:'PRIF44',vx:dx/length*speed,vy:dy/length*speed,vz:dz/length*speed,damage,infantryDamage,facilityDamage,radius:.12,life:length/speed,fresh:true});
    this.emit({type:'shot',...(player?{}:isVehicle(owner)?{unit:owner}:{soldier:owner}),from,to,weapon:'PRIF44',projectileId:id,...(player?{}:{position:from})});
  }
  get guidedMissile(){return this.status==='running'&&this.mounted?.alive?this.missiles.find(p=>p.id===this.guidedMissileId&&p.owner===this.mounted!.id):undefined;}
  releaseGuidance(reason='released'){if(this.guidedMissileId===null)return;this.guidedMissileId=null;this.emit({type:'guidance-end',text:reason});}
  private shouldRamPlayer(unit:Unit){
    return unit.kind==='scorp-asv'&&unit.lured&&!this.mounted&&!this.passenger&&this.isHostile(unit)&&!!this.mission.lures?.some(rule=>rule.unitId===unit.id&&rule.weapon==='VISOM'&&rule.onFootResponse==='ram-player');
  }
  private waitingForLure(unit:Unit){return !unit.lured&&!!this.mission.lures?.some(rule=>rule.unitId===unit.id);}
  private assaultBegun(assault:{startAt:number;engageRange?:number;targetId:string;afterEliminateUnitId?:string;unlessEliminatedUnitId?:string;stopWhenBridgeRaisedId?:string;engageUnitIds?:readonly string[];retaliateOnFacilityHitOnly?:boolean},unit:Unit){
    if(assault.retaliateOnFacilityHitOnly)return false;
    if(assault.stopWhenBridgeRaisedId&&this.raisedBridges.has(assault.stopWhenBridgeRaisedId))return false;
    if(assault.afterEliminateUnitId&&!this.eliminated(assault.afterEliminateUnitId))return false;
    if(assault.unlessEliminatedUnitId&&this.eliminated(assault.unlessEliminatedUnitId))return false;
    if(this.time+1e-8<assault.startAt)return false;
    const range=assault.engageRange;if(range===undefined)return true;
    if(this.assaultsOpen.has(unit.id))return true;
    const near=(point:Vec)=>distance(this.player,point)<=range;
    const begun=near(unit)||this.selectionTargets.some(target=>target.id===assault.targetId&&near(target))||!!assault.engageUnitIds?.some(id=>{const other=this.units.find(item=>item.id===id&&item.alive);return !!other&&near(other);})||this.combatTargets.some(target=>target!==unit&&target.alive&&target.iff!==unit.iff&&(!isVehicle(target)||target.pilot)&&distance(unit,target)<Math.min(unit.spec.ai.detection,range)&&this.attackVisible(unit,target));
    if(begun)this.assaultsOpen.add(unit.id);
    return begun;
  }
  private lureImpact(unit:Unit,missile:Missile){const rule=this.mission.lures?.find(r=>r.unitId===unit.id&&r.weapon===missile.weapon);
    if(!rule||unit===this.mounted||!missile.playerOwned||!unit.alive||!unit.pilot||unit.lured)return;
    unit.lureHits++;if(unit.lureHits>=rule.hits){unit.lured=true;unit.alert=true;unit.aggressorId='player';this.emit({type:'lured',unit});}
  }
  get player():Vec{return this.mounted??this.passenger??this.insideFacility??this.human;} get yaw(){return this.mounted?.yaw??this.passenger?.yaw??this.humanYaw;} get aim(){return this.mounted?.aim??this.passenger?.yaw??this.humanYaw;}
  get enemies(){return this.units.filter(u=>u.alive&&u.pilot&&this.isHostile(u));}
  get detected(){return this.status==='running'&&this.enemies.some(u=>u!==this.mounted&&u.alert&&this.isHostile(u))||this.status==='running'&&this.soldiers.some(s=>s.alive&&!isEmbarked(s)&&s.alert&&this.soldierHostile(s));}
  get kills(){return this.units.filter(u=>u.spec.faction!==this.mission.playerFaction&&(!u.alive||this.soldiers.some(s=>s.sourceVehicle===u.id&&!s.alive))).length;}
  emit(e:GameEvent){this.events.push(e);}
  private humanVelocity={x:0,z:0};
  private centerVehicle(unit:Unit,stop=true){unit.aim=unit.yaw;unit.aimPitch=0;if(stop)unit.speed=0;unit.alert=false;unit.aggressorId=null;unit.aggressorUntil=0;}
  private pilotReserved(unit:Unit,id:string){return this.soldiers.some(s=>s.alive&&s.id!==id&&s.boardingTarget===unit.id&&s.boardingRole==='pilot');}
  private cancelBoarding(soldier:Soldier){soldier.boardingTarget=undefined;soldier.boardingRole=undefined;soldier.automaticBoarding=undefined;}
  private companionDisguiseBoarding(soldier:Soldier,unit:Unit|undefined){const disguise=this.mission.facilityIffDisguise;return this.facilityIffAcquired&&!!unit&&!!disguise?.vehicleIds.includes(unit.id)&&soldier.iff===disguise.footIff&&!!this.mission.companions?.some(member=>member.personId===soldier.personId);}
  private validBoarding(soldier:Soldier,unit:Unit|undefined){const claimPassenger=!!unit&&soldier.boardingRole==='passenger'&&soldier.automaticBoarding===true&&soldier.reclaimsVehicles===true&&unit.pilot&&unit.spec.category!=='tower'&&unit.iff===soldier.iff;return soldier.alive&&(soldier.boardingRole==='pilot'||soldier.iff===this.iff||soldier.automaticBoarding===true||!!unit&&this.companionDisguiseBoarding(soldier,unit))&&!!unit?.alive&&unit.spec.boardable!==false&&!this.entryShielded(unit)&&(soldier.boardingRole==='pilot'?!unit.pilot&&!this.pilotReserved(unit,soldier.id):!singleSeatHawk(unit.kind)&&(claimPassenger||unit.iff===soldier.iff&&unit.passengers.length<unit.spec.passengerCapacity));}
  private canReserve(unit:Unit,iff:string,id:string){return !singleSeatHawk(unit.kind)&&unit.alive&&unit.iff===iff&&unit.spec.passengerCapacity>0&&unit.passengers.length+this.soldiers.filter(s=>s.alive&&s.iff===unit.iff&&s.id!==id&&s.boardingTarget===unit.id&&s.boardingRole!=='pilot').length<unit.spec.passengerCapacity;}
  private playerHawkRide(unit:Unit){return !singleSeatHawk(unit.kind)&&isHawc(unit.kind)&&unit.pilot&&unit.passengers.length===0&&unit.iff===this.iff&&this.friendlyVehicle(unit);}
  entryShielded(target:Unit|Facility){
    const faction=isFacility(target)?target.faction:target.spec.faction;
    if(!isFacility(target)&&target.spec.category!=='tower')return false;
    return this.facilities.some(f=>f.alive&&f.facilityType==='shield-generator'&&f.faction===faction&&(this.mission.shieldProtectionRadius===undefined||distance(f,target)<=this.mission.shieldProtectionRadius));
  }
  get entryBlockReason(){
    const near=this.boardingTargets.filter(t=>t.alive&&this.entryDistance(t)<BOARDING_DISTANCE).sort((a,b)=>this.entryDistance(a)-this.entryDistance(b))[0];
    if(!near)return null;
    if((isFacility(near)?near.boardable:near.spec.boardable)===false)return 'forbidden';
    if(this.entryShielded(near))return 'generator';
    return near.pilot?'occupied':null;
  }
  get boardingTargets(){return [...this.units,...this.facilities];}
  entryDistance(target:Unit|Facility){return isFacility(target)?facilityDistance(target,this.human):distance(target,this.human);}
  canBoard(unit:Unit|Facility,allowPassenger=true){
    if(this.entryDistance(unit)>=BOARDING_DISTANCE)return false;
    const boardable=isFacility(unit)?unit.boardable:unit.spec.boardable;
    if(entryAllowed({...unit,boardable},this.entryShielded(unit)))return isFacility(unit)||!this.pilotReserved(unit,'player');
    return !isFacility(unit)&&unit.alive&&boardable!==false&&!this.entryShielded(unit)&&unit.pilot&&allowPassenger&&this.friendlyVehicle(unit)&&(this.canReserve(unit,this.iff,'player')||this.playerHawkRide(unit));
  }
  private exitPassenger(soldier?:Soldier,launch=true){
    const unit=soldier?this.units.find(u=>u.id===soldier.passengerOf):this.passenger;if(!unit)return;
    unit.passengers=unit.passengers.filter(id=>id!==(soldier?.id??'player'));
    const point={x:unit.x+Math.cos(unit.yaw)*9,z:unit.z-Math.sin(unit.yaw)*9};
    if(soldier){Object.assign(soldier,point);soldier.velocity=undefined;soldier.passengerOf=undefined;this.cancelBoarding(soldier);soldier.flight=launch&&unit.spec.ejectionSeat!==false&&unit.spec.category!=='tower'?this.launchFrom(unit.spec.height,unit.yaw,unit.x,unit.z):null;}
    else{this.passenger=null;this.humanVelocity={x:0,z:0};this.human=point;this.humanYaw=unit.yaw;this.flight=launch&&unit.spec.ejectionSeat!==false&&unit.spec.category!=='tower'?this.launchFrom(unit.spec.height,unit.yaw,unit.x,unit.z):null;this.pitch=0;this.throttle=0;this.speed=0;this.emit({type:'eject',unit,launch:!!this.flight});}
  }
  private syncWarningLevel(unit?:Unit|null){
    this.warningLevel=unit?Math.min(...PARTS.map(part=>unit.parts[part]))<=PART_DAMAGE_THRESHOLDS.critical?2:unit.shield<unit.spec.shield*.25?1:0:0;
    this.pendingDamageWarning=null;
  }
  board(allowPassenger=true){if(this.mounted||this.passenger||this.insideFacility||this.flight||this.status!=='running')return false;const u=this.boardingTargets.filter(u=>this.canBoard(u,allowPassenger)).sort((a,b)=>this.entryDistance(a)-this.entryDistance(b))[0];if(!u){const occupied=this.units.filter(unit=>unit.alive&&unit.pilot&&isHawc(unit.kind)&&this.entryDistance(unit)<BOARDING_DISTANCE).sort((a,b)=>this.entryDistance(a)-this.entryDistance(b))[0];if(occupied){if(singleSeatHawk(occupied.kind))this.occupiedContact(occupied,false);else this.emit({type:'occupied-contact',unit:occupied});}return false;}this.prone=false;this.kneeling=false;
    if(isFacility(u)){this.insideFacility=u;u.pilot=true;this.boardedFacilities.add(u.id);this.human={x:u.x,z:u.z};this.humanYaw=u.yaw;this.humanVelocity={x:0,z:0};this.pitch=0;this.throttle=0;this.speed=0;this.tracking=false;this.clearTarget();this.syncWarningLevel(null);
      const disguise=this.mission.facilityIffDisguise;if(disguise?.facilityId===u.id){this.facilityIffAcquired=true;this.playerIff=disguise.footIff;for(const vehicle of this.units)if(disguise.vehicleIds.includes(vehicle.id)&&vehicle.alive)vehicle.iff=disguise.enemyIff;}
      this.emit({type:'board',facility:u});return true;}
    if(u.pilot){this.footRechargePending.clear();this.humanVelocity={x:0,z:0};this.passenger=u;this.humanVelocity={x:0,z:0};this.setTarget(null);u.passengers.push('player');this.pitch=0;this.throttle=0;this.speed=0;this.tracking=false;this.syncWarningLevel(null);this.emit({type:'board',unit:u});this.applyBoardingOrders(u);return true;}
this.footRechargePending.clear();this.centerVehicle(u,false);this.humanVelocity={x:0,z:0};this.mounted=u;this.boardedUnits.add(u.id);u.hoverDisabled=false;
    const disguise=this.mission.facilityIffDisguise;if(this.facilityIffAcquired&&disguise?.vehicleIds.includes(u.id))this.playerIff=u.iff;else u.iff=this.iff;
    this.pitch=0;u.aimPitch=0;this.tracking=false;u.pilot=true;this.throttle=0;this.speed=u.speed;this.syncWarningLevel(u);this.emit({type:'board',unit:u});this.applyBoardingOrders(u);return true;}
  eject(mode:'launch'|'ground'='launch'){
    this.prone=false;this.kneeling=false;
    if(this.insideFacility){const facility=this.insideFacility;facility.pilot=false;this.insideFacility=null;this.human=facilityExit(facility);this.flight=null;this.humanVelocity={x:0,z:0};this.humanYaw=facility.yaw;this.pitch=0;this.throttle=0;this.speed=0;this.syncWarningLevel(null);this.emit({type:'eject',facility,launch:false});return;}
    if(this.passenger&&this.status==='running'){this.exitPassenger();return;}
    if(!this.mounted||this.status!=='running')return;
    this.releaseGuidance('ejected');const u=this.mounted;const disguise=this.mission.facilityIffDisguise;this.playerIff=this.facilityIffAcquired&&disguise?.vehicleIds.includes(u.id)?disguise.footIff:u.iff;u.pilot=false;this.centerVehicle(u,false);this.humanVelocity={x:0,z:0};
    const launch=mode==='launch'&&u.spec.ejectionSeat!==false&&u.spec.category!=='tower';
    this.human=launch?{x:u.x,z:u.z}:{x:u.x+Math.cos(u.yaw)*9,z:u.z-Math.sin(u.yaw)*9};
    this.flight=launch?this.launchFrom(u.spec.height,u.yaw,u.x,u.z):null;
    this.humanYaw=u.yaw;this.pitch=0;this.tracking=false;this.mounted=null;this.throttle=0;this.speed=0;this.syncWarningLevel(null);this.emit({type:'eject',unit:u,launch});
  }
  private applyGashrHit(unit:Unit,playerOwned:boolean){
    if(playerOwned)this.notePlayerStrike(unit);
    if(unit!==this.mounted){this.forceEject(unit);return;}
    if(!this.playerGashrVulnerable)return;
    if(unit.spec.category==='hovercraft')unit.hoverDisabled=true;
    this.eject();
  }
  private advanceFlight(body:Vec,flight:Flight,dt:number){
    const next={x:body.x+flight.vx*dt,z:body.z+flight.vz*dt};
    flight.vy-=9.8*dt;const altitude=flight.altitude+flight.vy*dt;
    // An airborne body can clear low wreckage; ground movement cannot.
    if(Math.abs(next.x)<=this.mission.terrain.halfWidth&&next.z>=this.mission.terrain.minZ&&next.z<=this.mission.terrain.maxZ){
      const from={...body,y:flight.altitude+.9},to={...next,y:altitude+.9};let contact=1;
      for(const obstacle of this.terrainObstacles){const t=buildingContact(from,to,obstacle,.4);if(t!==null)contact=Math.min(contact,Math.max(0,t-.001));}
      for(const water of this.riverObstacles){const hit=this.obstacleMotionContact(body,next,water,.4);if(hit)contact=Math.min(contact,Math.max(0,hit.t-.001));}
      for(const rock of this.mission.rocks){const t=segmentSphere(from,to,{x:rock.x,y:rock.r*.55,z:rock.z},rock.r+.4);if(t!==null)contact=Math.min(contact,Math.max(0,t-.001));}
      somePeakNearSegment(this.mission.terrain.peaks,from.x,from.z,to.x,to.z,.4,(peak)=>{const t=peakSegmentContact(from,to,peak,.4);if(t!==null)contact=Math.min(contact,Math.max(0,t-.001));return false;});
      body.x+=(next.x-body.x)*contact;body.z+=(next.z-body.z)*contact;
    }
    flight.altitude=altitude;
    return flight.altitude<=deckAltitude(this.mission.terrain,body.x,body.z)?null:flight;
  }
  forceEject(unit:Unit,cause:'gas'|'destruction'|'boarding'='gas'){
    if(!unit.alive||!unit.pilot||unit===this.mounted)return null;
    if(cause==='gas'&&unit.spec.category==='hovercraft')unit.hoverDisabled=true;
    unit.pilot=false;this.centerVehicle(unit,cause==='destruction');unit.order=null;
    let soldier=this.soldiers.find(s=>s.driverOf===unit.id&&s.alive);
    if(cause==='destruction'&&unit.spec.ejectionSeat===false){
      if(soldier){soldier.driverOf=undefined;soldier.flight=null;soldier.velocity=undefined;soldier.health=0;soldier.alive=false;this.cancelBoarding(soldier);}
      this.emit({type:'soldier-death',soldier,faction:soldier?.faction??unit.spec.faction,position:{x:unit.x,y:unit.spec.height*.6,z:unit.z}});return null;
    }

    if(!soldier){const faction=this.mission.companions?.find(member=>member.personId===unit.personId)?.faction??unit.spec.faction;soldier={id:`pilot-${unit.id}-${this.soldiers.length}`,sourceVehicle:unit.id,originVehicleId:unit.id,personId:unit.personId,faction,iff:unit.iff,aggressorId:null,aggressorUntil:0,x:unit.x,z:unit.z,yaw:unit.yaw,health:35,alive:true,alert:true,cooldown:1.5,flight:null,gashrAmmo:INFANTRY_WEAPONS.GASHR.ammo};this.soldiers.push(soldier);}
    soldier.originVehicleId??=unit.id;
    soldier.order=undefined;soldier.driverOf=undefined;soldier.iff=unit.iff;soldier.yaw=unit.yaw;this.cancelBoarding(soldier);
    const disguise=this.mission.facilityIffDisguise;if(this.facilityIffAcquired&&disguise?.vehicleIds.includes(unit.id)&&this.mission.companions?.some(member=>member.personId===soldier.personId)){soldier.iff=disguise.footIff;soldier.faction=this.mission.playerFaction;}
    const launch=cause!=='boarding'&&unit.spec.ejectionSeat!==false&&unit.spec.category!=='tower';soldier.velocity=undefined;soldier.x=unit.x+(launch?0:Math.cos(unit.yaw)*9);soldier.z=unit.z-(launch?0:Math.sin(unit.yaw)*9);soldier.flight=launch?this.launchFrom(unit.spec.height,unit.yaw,unit.x,unit.z):null;
    // Gas and destruction leave a living soldier. Attack orders stay on that person, not the empty hull. Boarding is a transfer, not this handoff.
    if(cause!=='boarding'&&soldier.alive)this.retargetAttackOrders(unit.id,soldier.id);
    if(cause!=='boarding'){
      this.emit({type:'pilot-eject',unit,soldier,ejection:cause});
      if(unit.id===this.mission.ionStrike?.retreatUnitId)this.retreatIonAlly();
    }
    return soldier;
  }
  private retargetAttackOrders(fromId:string,toId:string){
    for(const actor of [...this.units,...this.soldiers])if(actor.order?.kind==='attack'&&actor.order.targetId===fromId)actor.order={kind:'attack',targetId:toId};
  }
  private killVehiclePassengers(unit:Unit){
    for(const soldier of this.soldiers)if(soldier.alive&&soldier.passengerOf===unit.id){
      soldier.health=0;soldier.alive=false;soldier.flight=null;soldier.velocity=undefined;soldier.passengerOf=undefined;this.cancelBoarding(soldier);
      this.emit({type:'soldier-death',soldier,faction:soldier.faction,position:{x:unit.x,y:unit.spec.height*.6,z:unit.z}});
    }
    unit.passengers=[];
  }
  private killVehicleCrew(unit:Unit){
    if(!unit.alive)return;
    const crew=this.soldiers.filter(s=>s.alive&&(s.driverOf===unit.id||s.passengerOf===unit.id));
    if(unit.pilot&&!crew.some(s=>s.driverOf===unit.id)){
      const faction=this.mission.companions?.find(member=>member.personId===unit.personId)?.faction??unit.spec.faction;
      const pilot:Soldier={id:`pilot-${unit.id}-${this.soldiers.length}`,sourceVehicle:unit.id,originVehicleId:unit.id,driverOf:unit.id,personId:unit.personId,faction,iff:unit.iff,aggressorId:null,aggressorUntil:0,x:unit.x,z:unit.z,yaw:unit.yaw,health:35,alive:true,alert:false,cooldown:0,flight:null,gashrAmmo:INFANTRY_WEAPONS.GASHR.ammo};
      this.soldiers.push(pilot);crew.push(pilot);
    }
    for(const soldier of crew){soldier.health=0;soldier.alive=false;soldier.flight=null;soldier.velocity=undefined;soldier.driverOf=unit.id;soldier.passengerOf=undefined;this.cancelBoarding(soldier);this.emit({type:'soldier-death',soldier,faction:soldier.faction,position:{x:unit.x,y:unit.spec.height*.6,z:unit.z}});}
    // Dead occupants remain associated with the cabin and never become ground actors.
    unit.passengers=[];unit.pilot=false;unit.order=null;
  }
  private trackAiFocus(unit:Unit,focusId:string,wasAlert:boolean){
    const known=this.aiFocus.get(unit.id);
    // A fixture that is already alert has finished acquiring. A new focus, including the first sight of an idle unit, waits.
    if(!known||known.id!==focusId)this.aiFocus.set(unit.id,{id:focusId,readyAt:wasAlert&&!known?this.time:this.time+AI_TARGET_SETTLE});
    return this.time+1e-8>=this.aiFocus.get(unit.id)!.readyAt;
  }
  private activeAggressor(actor:CombatTarget){
    const confused=this.confusedReturnFire.has(actor)&&this.time<actor.aggressorUntil;
    const ally=this.nativeAlly(actor);
    if(actor.aggressorId==='player'){if(!ally&&this.humanHealth>0&&(confused||this.iff!==actor.iff))return this.mounted??this.passenger??this.human;}
    else if(actor.aggressorId){const target=this.combatTargets.find(t=>t.id===actor.aggressorId&&t.alive&&(confused||t.iff!==actor.iff)&&(!isVehicle(t)||t.pilot));if(target&&!(ally&&this.nativeAlly(target)))return target;}
    this.confusedReturnFire.delete(actor);actor.aggressorId=null;actor.aggressorUntil=0;return null;
  }
  private rememberAggressor(actor:CombatTarget,attacker:CombatTarget|null){
    if(attacker&&(!attacker.alive||isVehicle(attacker)&&!attacker.pilot||!isVehicle(attacker)&&isEmbarked(attacker)))return;
    const player=!attacker||attacker===this.mounted;if(attacker===actor)return;
    if(this.nativeAlly(actor)&&(player||attacker&&this.nativeAlly(attacker)))return;
    const same=actor.iff===(player?this.iff:attacker!.iff);
    const current=this.activeAggressor(actor);
    // A live lock holds. A different-IFF hit replaces only the short same-IFF answer.
    if(current&&this.time<actor.aggressorUntil&&(same||!this.confusedReturnFire.has(actor)))return;
    this.confusedReturnFire.delete(actor);
    if(same){actor.aggressorId=player?'player':attacker!.id;actor.aggressorUntil=this.time+CONFUSED_RETALIATION_SECONDS;this.confusedReturnFire.add(actor);if(isVehicle(actor))this.aiFocus.delete(actor.id);return;}
    actor.aggressorId=player?'player':attacker!.id;actor.aggressorUntil=this.time+AGGRO_LOCK_SECONDS;
  }
  private damageSoldier(soldier:Soldier,amount:number,position:Point3,attacker:CombatTarget|null=null){
    if(!soldier.alive||isEmbarked(soldier))return;if(amount>0){this.rememberAggressor(soldier,attacker);if(soldier.automaticBoarding)this.cancelBoarding(soldier);}soldier.health=Math.max(0,soldier.health-amount);this.emit({type:'soldier-hit',soldier,position});
    if(soldier.health===0){soldier.alive=false;this.cancelBoarding(soldier);this.emit({type:'soldier-death',soldier,position});}
  }
  private friendlyVehicle(unit:Unit){return unit.id===this.mission.assignedUnitId||(this.mission.friendlyFactions??[this.mission.playerFaction]).includes(unit.spec.faction)||!!unit.personId&&!!this.mission.companions?.some(member=>member.personId===unit.personId);}
  private friendlySoldier(soldier:Soldier){return (this.mission.friendlyFactions??[this.mission.playerFaction]).includes(soldier.faction)||!!soldier.personId&&!!this.mission.companions?.some(member=>member.personId===soldier.personId);}
  private nativeAlly(target:CombatTarget){return isVehicle(target)?this.friendlyVehicle(target):this.friendlySoldier(target);}
  private crushSoldier(soldier:Soldier,from:Point3,previousVehicle:Vec,unit:Unit|null=this.mounted){
    if(!unit?.alive||!soldier.alive||isEmbarked(soldier)||unit.spec.category==='hovercraft'&&unit!==this.mounted||(unit===this.mounted||this.friendlyVehicle(unit))===this.friendlySoldier(soldier))return false;
    const to={x:soldier.x,y:soldier.flight?.altitude??0,z:soldier.z};
    if(!sweptVehicleContact(unit,previousVehicle,from,to))return false;
    this.damageSoldier(soldier,soldier.health,to);return true;
  }
  private soldierHostile(soldier:Soldier){return !this.friendlySoldier(soldier)&&this.isHostile(soldier);}
  private moveInfantry(actor:Vec,yaw:number,speed:number,dt:number){
    const soldier=this.soldiers.find(s=>s===actor),previous=actor===this.human?this.humanVelocity:soldier?.velocity??{x:0,z:0};
    let velocity=infantryVelocity(previous,yaw,speed,dt);const from={x:actor.x,z:actor.z},magnitude=Math.hypot(velocity.x,velocity.z);
    if(magnitude>0)this.move(actor,Math.atan2(velocity.x,velocity.z),magnitude*dt);
    if(dt>0)velocity={x:(actor.x-from.x)/dt,z:(actor.z-from.z)/dt};
    if(actor===this.human){this.humanVelocity=velocity;this.speed=Math.hypot(velocity.x,velocity.z)*(velocity.x*Math.sin(this.humanYaw)+velocity.z*Math.cos(this.humanYaw)<0?-1:1);}
    else if(soldier)soldier.velocity=velocity;
  }
  private brakingUnits=new Set<string>();
  private coastVehicle(unit:Unit,dt:number){this.brakingUnits.add(unit.id);unit.speed=accelerateSpeed(unit.speed,0,dt,unit.hoverDisabled?undefined:unit.kind);if(unit.speed)this.move(unit,unit.yaw,unit.speed*dt);}
  private tickFootOrder(soldier:Soldier,dt:number,from:Point3){
    const order=soldier.order;if(order===undefined)return false;
    soldier.combatIdleTime=0;
    const complete=()=>{soldier.order=null;this.emit({type:'ally-order-complete',soldier,command:order?.kind,targetId:order?.targetId});};
    if(order?.kind==='follow'){
      soldier.alert=false;
      const anchor=order.targetId?this.selectionTargets.find(t=>t.id===order.targetId&&t.alive):undefined;
      if(order.targetId&&!anchor){complete();this.moveInfantry(soldier,soldier.yaw,0,dt);return true;}
      const slot=Math.max(0,(this.mission.companions??[]).findIndex(m=>m.personId===soldier.personId));
      this.approachPerson(soldier,followPosition(anchor??this.player,anchor?.yaw??this.yaw,slot),dt,3.5);
      for(const unit of this.units)if(unit.pilot)this.crushSoldier(soldier,from,unit,unit);return true;
    }
    const target=order?.kind==='attack'?this.selectionTargets.find(t=>t.id===order.targetId):this.combatTargets.filter(t=>t!==soldier&&t.alive&&!isFacility(t)&&(!isVehicle(t)||t.pilot)&&t.iff!==soldier.iff&&distance(t,soldier)<=INFANTRY_WEAPONS.PRIF44.range&&this.lineOfSight(soldier,t)).sort((a,b)=>distance(a,soldier)-distance(b,soldier))[0];
    if(order?.kind==='attack'&&!this.validAttackTarget(target,true)){complete();this.moveInfantry(soldier,soldier.yaw,0,dt);return true;}
    const visible=!!target&&this.lineOfSight(soldier,target,isFacility(target)?target:undefined),range=INFANTRY_WEAPONS.PRIF44.range;
    if(order?.kind==='attack'&&target&&(distance(soldier,target)>range*.65||!visible))this.approachPerson(soldier,target,dt,visible?range*.65:0);
    else this.moveInfantry(soldier,soldier.yaw,0,dt);
    for(const unit of this.units)if(unit.pilot)this.crushSoldier(soldier,from,unit,unit);if(!soldier.alive)return true;
    soldier.alert=!!target;if(!target)return true;
    const bearing=Math.atan2(target.x-soldier.x,target.z-soldier.z);soldier.yaw+=Math.max(-INFANTRY_MOVEMENT.turn*dt,Math.min(INFANTRY_MOVEMENT.turn*dt,angle(bearing-soldier.yaw)));
    const origin={x:soldier.x,y:1.2+(soldier.flight?0:(soldier.ground??0)),z:soldier.z},to={x:target.x,y:targetHeight(target),z:target.z},dist=distance(soldier,target);
    const useGashr=isVehicle(target)&&target.pilot&&(soldier.gashrAmmo??0)>0&&dist<=INFANTRY_WEAPONS.GASHR.range;
    const aimTolerance=useGashr ? .025 : INFANTRY_AI_AIM_TOLERANCE;
    if(Math.hypot(to.x-origin.x,to.y-origin.y,to.z-origin.z)<=range&&Math.abs(angle(bearing-soldier.yaw))<aimTolerance&&soldier.cooldown===0&&(!useGashr||this.time>=(soldier.gashrObserveUntil??0))&&this.clearAIShot(soldier,origin,to,target)){
      if(useGashr){
        soldier.gashrAmmo=(soldier.gashrAmmo??0)-1;soldier.cooldown=INFANTRY_WEAPONS.GASHR.cooldown;soldier.gashrObserveUntil=this.time+2+dist/100;
        const speed=INFANTRY_WEAPONS.GASHR.speed;const direction={x:Math.sin(soldier.yaw),y:(targetHeight(target)-origin.y)/(dist||1),z:Math.cos(soldier.yaw)};
        const projectile:Missile={...origin,id:this.nextMissileId++,owner:soldier.id,playerOwned:false,weapon:'GASHR',vx:direction.x*speed,vy:direction.y*speed,vz:direction.z*speed,damage:0,radius:.22,life:INFANTRY_WEAPONS.GASHR.range/speed};
        this.missiles.push(projectile);this.emit({type:'shot',soldier,from:origin,to,weapon:'GASHR',projectileId:projectile.id,position:origin});
      }else{
        soldier.cooldown=INFANTRY_WEAPONS.PRIF44.cooldown;this.fireAIBullet(soldier,origin,to,'PRIF44',INFANTRY_WEAPONS.PRIF44.vehicleDamage,INFANTRY_WEAPONS.PRIF44.damage);
      }
    }
    return true;
  }
  private vehicleClaimOf(soldier:Soldier){
    const claim=this.mission.vehicleClaim;
    if(!claim||soldier.faction!==claim.faction||soldier.order)return;
    if(!soldier.reclaimsVehicles&&claim.unitIds.includes(soldier.sourceVehicle))soldier.reclaimsVehicles=true;
    if(!soldier.reclaimsVehicles)return;
    return claim;
  }
  private claimRide(soldier:Soldier){
    const claim=this.vehicleClaimOf(soldier);if(!claim||soldier.flight)return;
    const open=(unit:Unit)=>unit!==this.mounted&&unit!==this.passenger&&unit.alive&&unit.spec.category!=='tower'&&unit.spec.boardable!==false&&!this.entryShielded(unit)&&distance(soldier,unit)<=claim.range;
    const nearest=(units:Unit[])=>units.sort((a,b)=>distance(soldier,a)-distance(soldier,b))[0];
    const empty=nearest(this.units.filter(unit=>open(unit)&&!unit.pilot&&!this.pilotReserved(unit,soldier.id)));
    if(empty)return {unit:empty,role:'pilot' as const};
    const ride=nearest(this.units.filter(unit=>open(unit)&&unit.pilot&&unit.iff===soldier.iff&&!singleSeatHawk(unit.kind)));
    if(ride)return {unit:ride,role:'passenger' as const};
  }
  private claimHolding(unit:Unit){
    const claim=this.mission.vehicleClaim;
    if(!claim||!unit.alive||!unit.pilot||unit.spec.category==='tower'||singleSeatHawk(unit.kind)||unit===this.mounted||unit.iff===undefined)return false;
    return this.soldiers.some(soldier=>{
      if(!soldier.alive||isEmbarked(soldier)||soldier.faction!==claim.faction||distance(soldier,unit)>claim.range)return false;
      if(!soldier.reclaimsVehicles&&claim.unitIds.includes(soldier.sourceVehicle))soldier.reclaimsVehicles=true;
      if(!soldier.reclaimsVehicles||soldier.iff!==unit.iff)return false;
      return !this.units.some(other=>other!==this.mounted&&other!==this.passenger&&other.alive&&!other.pilot&&other.spec.category!=='tower'&&other.spec.boardable!==false&&!this.entryShielded(other)&&!this.pilotReserved(other,soldier.id)&&distance(soldier,other)<=claim.range);
    });
  }
  private tickSoldiers(dt:number){
    for(const soldier of this.soldiers){
      if(isEmbarked(soldier)){soldier.prone=false;continue;}
      if(!soldier.alive){soldier.prone=false;if(soldier.flight)soldier.flight=this.advanceFlight(soldier,soldier.flight,dt);continue;}
      soldier.prone=false;
      const from={x:soldier.x,y:soldier.flight?.altitude??0,z:soldier.z};
      if(soldier.boardingTarget){const carrier=this.units.find(u=>u.id===soldier.boardingTarget);
        if(!this.validBoarding(soldier,carrier)){this.cancelBoarding(soldier);}
        else if(!soldier.flight){if(distance(soldier,carrier!)<BOARDING_DISTANCE){
          if(soldier.boardingRole==='pilot'){
            for(const old of this.units)if(old!==carrier&&old.personId===soldier.personId)delete old.personId;
            this.centerVehicle(carrier!,false);soldier.velocity=undefined;carrier!.hoverDisabled=false;carrier!.personId=soldier.personId;carrier!.iff=this.companionDisguiseBoarding(soldier,carrier!)?this.mission.facilityIffDisguise!.enemyIff:soldier.iff;soldier.iff=carrier!.iff;carrier!.pilot=true;carrier!.order=null;soldier.driverOf=carrier!.id;soldier.sourceVehicle=carrier!.id;soldier.order=undefined;
          }else{carrier!.passengers.push(soldier.id);soldier.passengerOf=carrier!.id;soldier.order=undefined;}
          this.cancelBoarding(soldier);soldier.x=carrier!.x;soldier.z=carrier!.z;this.emit({type:'board',unit:carrier,soldier});this.applyPassengerIff(carrier!);continue;}
          this.approachPerson(soldier,carrier!,dt);for(const unit of this.units)if(unit.pilot)this.crushSoldier(soldier,from,unit,unit);continue;}
      }
      if(soldier.flight){soldier.flight=this.advanceFlight(soldier,soldier.flight,dt);for(const unit of this.units)if(unit.pilot)this.crushSoldier(soldier,from,unit,unit);continue;}
      soldier.cooldown=Math.max(0,soldier.cooldown-dt);
      if(soldier.nonCombatant){const target=this.units.find(unit=>unit.id===soldier.destinationUnitId&&unit.alive);if(target){if(distance(soldier,target)<BOARDING_DISTANCE&&!target.pilot&&!this.pilotReserved(target,soldier.id)){soldier.boardingTarget=target.id;soldier.boardingRole='pilot';soldier.automaticBoarding=true;}else this.approachPerson(soldier,target,dt,BOARDING_DISTANCE*.8);}else this.moveInfantry(soldier,soldier.yaw,0,dt);continue;}
      const followThreat=soldier.order?.kind==='follow'&&this.combatTargets.some(target=>target!==soldier&&target.alive&&target.iff!==soldier.iff&&!(this.nativeAlly(soldier)&&this.nativeAlly(target))&&(!isVehicle(target)||target.pilot)&&distance(soldier,target)<120&&this.lineOfSight(soldier,target));
      if(!followThreat&&this.tickFootOrder(soldier,dt,from))continue;
      if(this.mission.pickups?.some(p=>p.personId===soldier.personId)){soldier.combatIdleTime=0;this.approachPerson(soldier,this.player,dt,6);continue;}
      const ride=this.claimRide(soldier);if(ride){soldier.boardingTarget=ride.unit.id;soldier.boardingRole=ride.role;soldier.automaticBoarding=true;soldier.combatIdleTime=0;this.approachPerson(soldier,ride.unit,dt);for(const other of this.units)if(other.pilot)this.crushSoldier(soldier,from,other,other);continue;}
      const autoCompanion=!!this.mission.autoBoardCompanions&&!!this.mission.companions?.some(member=>member.personId===soldier.personId);
      const carrier=this.units.filter(unit=>unit!==this.mounted&&unit!==this.passenger&&unit.alive&&!unit.pilot&&(isHawc(unit.kind)||autoCompanion&&unit.spec.category!=='tower')&&unit.spec.boardable!==false&&!this.entryShielded(unit)&&!this.pilotReserved(unit,soldier.id)&&distance(soldier,unit)<=INFANTRY_AUTO_BOARD_RANGE).sort((a,b)=>distance(soldier,a)-distance(soldier,b))[0];
      if((autoCompanion||(soldier.gashrAmmo??0)<=0)&&carrier){
        soldier.boardingTarget=carrier.id;soldier.boardingRole='pilot';soldier.automaticBoarding=true;soldier.combatIdleTime=0;this.approachPerson(soldier,carrier,dt);for(const unit of this.units)if(unit.pilot)this.crushSoldier(soldier,from,unit,unit);continue;
      }
      const opponents:{position:Vec;unit:CombatTarget|null}[]=this.combatTargets.filter(t=>t!==soldier&&t.alive&&t.iff!==soldier.iff&&!(this.nativeAlly(soldier)&&this.nativeAlly(t))&&(!isVehicle(t)||t.pilot)&&t!==this.mounted&&t!==this.passenger).map(t=>({position:t,unit:t}));
      if(this.soldierHostile(soldier)&&this.humanHealth>0)opponents.push({position:this.player,unit:this.mounted??this.passenger});
      const aggressor=this.activeAggressor(soldier);
      if(aggressor&&this.confusedReturnFire.has(soldier)&&!opponents.some(item=>item.position===aggressor||item.unit===aggressor))opponents.push({position:aggressor,unit:'id' in aggressor?aggressor as CombatTarget:this.mounted??this.passenger});
      const visible=opponents.filter(o=>distance(soldier,o.position)<120&&this.lineOfSight(soldier,o.position)).sort((a,b)=>distance(soldier,a.position)-distance(soldier,b.position));
      const opponent=aggressor?opponents.find(o=>o.position===aggressor||o.unit===aggressor):visible[0];
      if(!opponent){
        soldier.alert=false;soldier.combatIdleTime=(soldier.combatIdleTime??0)+dt;
        if(soldier.combatIdleTime>=INFANTRY_AUTO_BOARD_DELAY-1e-9){
          if(carrier){soldier.boardingTarget=carrier.id;soldier.boardingRole='pilot';soldier.automaticBoarding=true;soldier.combatIdleTime=0;this.approachPerson(soldier,carrier,dt);for(const unit of this.units)if(unit.pilot)this.crushSoldier(soldier,from,unit,unit);continue;}
        }
        this.moveInfantry(soldier,soldier.yaw,0,dt);continue;
      }
      soldier.combatIdleTime=0;soldier.alert=true;
      const dist=distance(soldier,opponent.position),away=Math.atan2(soldier.x-opponent.position.x,soldier.z-opponent.position.z);
      soldier.prone=this.difficulty==='Hard'&&soldier.iff!==this.iff&&(!opponent.unit||!isVehicle(opponent.unit))&&dist>=45&&dist<=100;
      const bearing=away+Math.PI;
      soldier.yaw+=Math.max(-INFANTRY_MOVEMENT.turn*dt,Math.min(INFANTRY_MOVEMENT.turn*dt,angle(bearing-soldier.yaw)));
      const observingVehicle=!!opponent.unit&&isVehicle(opponent.unit)&&(soldier.gashrAmmo??0)>0&&dist<=INFANTRY_WEAPONS.GASHR.range;
      const footSpeed=this.confusedReturnFire.has(soldier)||soldier.prone?0:(dist<45||dist>100||observingVehicle&&(soldier.cooldown>0||this.time<(soldier.gashrObserveUntil??0)))?3.5:0;
      this.moveInfantry(soldier,dist<45?away:observingVehicle?bearing+Math.PI/2:bearing,footSpeed,dt);
      for(const unit of this.units)if(unit.pilot)this.crushSoldier(soldier,from,unit,unit);if(!soldier.alive)continue;
      const aim=Math.atan2(opponent.position.x-soldier.x,opponent.position.z-soldier.z);
      const useGashr=!!opponent.unit&&isVehicle(opponent.unit)&&opponent.unit.pilot&&(soldier.gashrAmmo??0)>0&&dist<=INFANTRY_WEAPONS.GASHR.range;
      const aimTolerance=useGashr ? .025 : INFANTRY_AI_AIM_TOLERANCE;
      if(dist<100&&Math.abs(angle(aim-soldier.yaw))<aimTolerance&&this.lineOfSight(soldier,opponent.position)&&soldier.cooldown===0&&(!useGashr||this.time>=(soldier.gashrObserveUntil??0))){
        const origin={x:soldier.x,y:(soldier.prone?.55:1.2)+(soldier.flight?0:(soldier.ground??0)),z:soldier.z},range=dist+2,targetY=opponent.unit?targetHeight(opponent.unit):this.prone?this.deckAt(this.human.x,this.human.z)+1.2:this.eyeHeight;
        const to={x:origin.x+Math.sin(soldier.yaw)*range,y:origin.y+(targetY-origin.y)*range/(distance(soldier,opponent.position)||1),z:origin.z+Math.cos(soldier.yaw)*range};
        if(useGashr&&!this.clearAIShot(soldier,origin,{x:opponent.position.x,y:targetY,z:opponent.position.z},opponent.unit))continue;
        if(useGashr){
          soldier.gashrAmmo=(soldier.gashrAmmo??0)-1;soldier.cooldown=INFANTRY_WEAPONS.GASHR.cooldown;soldier.gashrObserveUntil=this.time+2+dist/100;
          const speed=INFANTRY_WEAPONS.GASHR.speed;const direction={x:Math.sin(soldier.yaw),y:(targetY-origin.y)/(dist||1),z:Math.cos(soldier.yaw)};
          const projectile:Missile={...origin,id:this.nextMissileId++,owner:soldier.id,playerOwned:false,weapon:'GASHR',vx:direction.x*speed,vy:direction.y*speed,vz:direction.z*speed,damage:0,radius:.22,life:INFANTRY_WEAPONS.GASHR.range/speed};
          this.missiles.push(projectile);this.emit({type:'shot',soldier,from:origin,to,weapon:'GASHR',projectileId:projectile.id,position:origin});
        }else{
          soldier.cooldown=1.4;this.fireAIBullet(soldier,origin,to,'PRIF44',INFANTRY_WEAPONS.PRIF44.vehicleDamage,INFANTRY_WEAPONS.PRIF44.damage);
        }
      }
    }
  }
  aimBy(delta:number){if(this.passenger)return;const missile=this.guidedMissile;if(missile){steerMissile(missile,delta,0);return;}const u=this.mounted;if(u){const limit=u.spec.torsoLimit;u.aim=u.yaw+Math.max(-limit,Math.min(limit,angle(u.aim+delta-u.yaw)));}else this.humanYaw+=delta;}
  aimMouseBy(x:number,y:number,sensitivity=1){
    const guided=!!this.guidedMissile,u=this.mounted,profile=manualAimFor(guided?undefined:u?.kind),yaw=x*profile.mouseYawPerPixel*sensitivity;
    if(!guided&&u&&isHawc(u.kind)){
      const limit=u.spec.torsoLimit;
      if(limit>=Math.PI)u.aim+=yaw;
      else{const relative=angle(u.aim-u.yaw)+yaw,clamped=Math.max(-limit,Math.min(limit,relative));u.yaw+=relative-clamped;u.aim=u.yaw+clamped;}
    }else this.aimBy(yaw);
    this.lookBy(-y*profile.mousePerPixel*sensitivity);
  }
  private isMesonTower(unit:Unit){return unit.kind==='merc-meson-tower'||unit.kind==='darken-meson-tower'||unit.kind==='scorp-meson-tower'||unit.kind==='union-meson-tower';}
  private clampPlayerPitch(value:number){return Math.max(this.mounted&&this.isMesonTower(this.mounted)?MESON_TOWER_DOWN_PITCH_LIMIT:-1.2,Math.min(.8,value));}
  lookBy(delta:number){if(this.passenger)return;const missile=this.guidedMissile;if(missile)steerMissile(missile,0,delta);else this.pitch=this.clampPlayerPitch(this.pitch+delta);}
  get eyeHeight(){if(this.insideFacility)return this.insideFacility.height*.65;if(this.passenger)return this.passenger.spec.height*.9;return this.mounted?this.mounted.hoverHeight+((this.mounted.kind==='union-sentry'||this.mounted.kind==='merc-assault')?this.mounted.spec.height*.6+VEHICLE_SHAPES[this.mounted.kind].cockpit.y+.15:this.mounted.spec.height*.81):(this.flight?.altitude??this.deckAt(this.human.x,this.human.z))+(this.prone?.7:this.kneeling?1.15:1.7);}
  private get humanHitHeight(){return (this.flight?.altitude??this.deckAt(this.human.x,this.human.z))+(this.prone?.45:this.kneeling?.85:1);}
  private get humanHitRadius(){return this.prone?PRONE_HIT_RADIUS:this.kneeling?.8:.9;}
  targetElevation(unit:SelectionTarget){return Math.atan2(targetHeight(unit)-this.eyeHeight,distance(unit,this.player));}
  get activeWaypoint(){return this.mission.waypoints.find(w=>w.id===this.selectedWaypoint)??null;}
  cycleWaypoint(){if(this.passenger)return this.activeWaypoint;const index=this.mission.waypoints.findIndex(w=>w.id===this.selectedWaypoint);this.selectedWaypoint=this.mission.waypoints[index+1]?.id??null;return this.activeWaypoint;}
  private guideReachedWaypoint(id:number){if(this.selectedWaypoint!==id)return;const next=this.mission.waypoints[this.mission.waypoints.findIndex(w=>w.id===id)+1];if(!next)return;this.selectedWaypoint=next.id;return next.id;}
  get combatTargets():CombatTarget[]{return [...this.units,...this.soldiers.filter(s=>!isEmbarked(s))];}
  get selectionTargets():SelectionTarget[]{return [...this.combatTargets,...this.facilities];}
  get target(){return this.selectionTargets.find(u=>u.id===this.selected&&u.alive&&u!==this.mounted)??null;}
  private setTarget(unit:SelectionTarget|null){this.selected=unit?.id??null;if(!unit)this.tracking=false;this.emit({type:'target',unit:unit&&isVehicle(unit)?unit:undefined,soldier:unit&&!isVehicle(unit)&&!isFacility(unit)?unit:undefined,facility:unit&&isFacility(unit)?unit:undefined});}
  private acquireHitTarget(target:SelectionTarget|null|undefined){if(target?.alive&&target!==this.mounted&&!this.target)this.setTarget(target);}
  selectTarget(){if(this.passenger)return;this.setTarget(this.selectionTargets.filter(u=>this.validAttackTarget(u,true)||this.adoptsPlayerIff(u)).sort((a,b)=>distance(a,this.player)-distance(b,this.player))[0]??null);}
  selectInCrosshair(){
    if(this.passenger)return null;
    this.emit({type:'target-select'});
    const rangeLimit=this.mounted?.spec.weapons.includes('GAUS30')?this.weapons.lasers.GAUS30.range:CROSSHAIR_SELECTION.range;
    const candidates=this.selectionTargets.filter(unit=>unit.alive&&unit!==this.mounted).map(unit=>{
      const range=distance(unit,this.player),horizontal=Math.abs(angle(Math.atan2(unit.x-this.player.x,unit.z-this.player.z)-this.aim)),vertical=Math.abs(this.targetElevation(unit)-this.pitch);
      return {unit,range,horizontal,vertical};
    }).filter(c=>c.range<=rangeLimit&&c.horizontal<Math.max(CROSSHAIR_SELECTION.horizontalAngle,Math.atan2(isFacility(c.unit)?Math.max(c.unit.width,c.unit.depth)*.5:2.5,c.range))&&c.vertical<Math.max(CROSSHAIR_SELECTION.verticalAngle,Math.atan2(isFacility(c.unit)?c.unit.height*.5:isVehicle(c.unit)?c.unit.spec.height*.5:.9,c.range)));
    const unit=candidates.sort((a,b)=>Math.hypot(a.horizontal,a.vertical)-Math.hypot(b.horizontal,b.vertical)||a.range-b.range)[0]?.unit;
    this.setTarget(unit??null);
    return unit??null;
  }
  cycleTarget(reverse=false){if(this.passenger)return;const list=this.selectionTargets.filter(u=>u.alive&&u!==this.mounted).sort((a,b)=>distance(a,this.player)-distance(b,this.player));const current=list.findIndex(u=>u.id===this.selected);const index=current<0?(reverse?list.length-1:0):(current+(reverse?-1:1)+list.length)%list.length;this.setTarget(list[index]??null);}
  clearTarget(){this.setTarget(null);}
  weaponRange(slot:number){if(!this.mounted)return INFANTRY_WEAPONS.PRIF44.range;const weapon=this.mounted.spec.weapons[slot-1];if(!weapon)return 0;return isLaser(weapon)?laserRange(weapon,this.mounted.laserCharge,this.weapons.lasers[weapon]):this.weaponReach(weapon);}
  private attackVisible(from:Vec,target:Vec){
    if(!isFacility(target))return this.lineOfSight(from,target);
    const contact=buildingContact({...from,y:1},{x:target.x,y:targetHeight(target),z:target.z},target),fraction=Math.max(0,(contact??1)-.001);
    return this.lineOfSight(from,{x:from.x+(target.x-from.x)*fraction,z:from.z+(target.z-from.z)*fraction});
  }
  private selectionVisible(unit:SelectionTarget){
    if(!isFacility(unit))return this.lineOfSight(this.player,unit);
    const from={...this.player,y:this.eyeHeight},to={x:unit.x,y:targetHeight(unit),z:unit.z},contact=buildingContact(from,to,unit);
    const fraction=Math.max(0,(contact??1)-.001);
    return this.lineOfSight(from,{x:from.x+(to.x-from.x)*fraction,z:from.z+(to.z-from.z)*fraction});
  }
  get targetState(){const unit=this.target;if(!unit)return null;const dist=distance(unit,this.player),inSight=this.selectionVisible(unit),onAim=Math.abs(this.targetElevation(unit)-this.pitch)<.085&&Math.abs(angle(Math.atan2(unit.x-this.player.x,unit.z-this.player.z)-this.aim))<.085;return {unit,distance:dist,inSight,onAim,locked:onAim&&inSight&&dist<(this.mounted?Math.max(this.weaponRange(1),this.weaponRange(2)):150),shield:isFacility(unit)?0:isVehicle(unit)?unit.shield/unit.spec.shield:unit.health/35,armor:isFacility(unit)?this.facilityIntegrity(unit):isVehicle(unit)?unit.armor/unit.spec.armor:unit.health/35};}

  isHostile(u:SelectionTarget){
    if(this.facilityIffAcquired&&this.mission.facilityIffDisguise&&!isVehicle(u)&&'personId' in u&&this.mission.companions?.some(member=>member.personId===u.personId))return false;
    if(u===this.mounted)return false;
    const onFoot=!this.mounted&&!this.passenger&&!this.insideFacility;
    if(onFoot)return !(this.mission.friendlyFactions??[this.mission.playerFaction]).includes(u.faction);
    return u.iff!==this.iff;
  }
  lineOfSight(a:Vec,b:Vec,ignore?:SelectionTarget){const dx=b.x-a.x,dz=b.z-a.z,dd=dx*dx+dz*dz,from={x:a.x,y:'y' in a&&typeof a.y==='number'?a.y:2,z:a.z},to={x:b.x,y:'y' in b&&typeof b.y==='number'?b.y:2,z:b.z};return !this.terrainObstacles.some(building=>building!==ignore&&crossesBuilding(a,b,building))&&!this.mission.rocks.some(r=>{const t=Math.max(0,Math.min(1,((r.x-a.x)*dx+(r.z-a.z)*dz)/(dd||1)));return Math.hypot(a.x+t*dx-r.x,a.z+t*dz-r.z)<r.r+ROCK_COVER_MARGIN;})&&!somePeakNearSegment(this.mission.terrain.peaks,a.x,a.z,b.x,b.z,0,peak=>peakSegmentContact(from,to,peak)!==null);}
  private collisionContacts=new Map<string,readonly string[]>();
  private barrierContacts=new Set<string>();
  private applyBarrierContact(actorId:string,barrierId:string,point:Vec,unit?:Unit){
    const key=`${actorId}/${barrierId}`;if(this.barrierContacts.has(key))return;this.barrierContacts.add(key);
    const position={...point,y:unit?unit.spec.height*.3:0};
    if(unit)this.damage(unit,BARRIER_CONTACT_DAMAGE,'hull',position,undefined,'barrier');else this.damage(null,BARRIER_CONTACT_DAMAGE,'hull',position,undefined,'barrier');
    this.emit({type:'barrier-contact',...(unit?{unit}:{}),position});
  }
  private clearBarrierContacts(actorId:string,touching:Set<string>){
    const prefix=`${actorId}/`;for(const key of this.barrierContacts)if(key.startsWith(prefix)&&!touching.has(key))this.barrierContacts.delete(key);
  }
  move(u:Vec,yaw:number,step:number){
    const destination={x:u.x+Math.sin(yaw)*step,z:u.z+Math.cos(yaw)*step},terrain=this.mission.terrain;
    const inside=(p:Vec)=>Math.abs(p.x)<=terrain.halfWidth&&p.z>=terrain.minZ&&p.z<=terrain.maxZ;
    if(!inside(destination))return;
    const vehicle=this.units.find(unit=>unit===u);
    if(!vehicle){
      const soldier=this.soldiers.find(s=>s===u),position={x:u.x,z:u.z},barrierTouches=new Set<string>();let remaining={x:destination.x-u.x,z:destination.z-u.z};
      for(let pass=0;pass<6;pass++){
        const end={x:position.x+remaining.x,z:position.z+remaining.z};let first:{unit?:Unit;t:number;nx:number;nz:number;barrierId?:string}|null=null;
        for(const unit of this.units){if(!unit.alive)continue;const boarding=soldier?.boardingTarget===unit.id||u===this.human&&(this.playerHawkRide(unit)||!unit.pilot||this.friendlyVehicle(unit)&&unit.iff===this.iff&&unit.spec.passengerCapacity>unit.passengers.length);const radius=boarding?Math.min(vehicleRadius(unit.kind)+.35,BOARDING_DISTANCE-.15):vehicleRadius(unit.kind)+.35;const contact=circleMotionContact(position,end,unit,radius);if(contact&&(!first||contact.t<first.t))first={unit,...contact};}
        for(const obstacle of this.movementObstacles()){const contact=this.obstacleMotionContact(position,end,obstacle,2);if(contact&&(!first||contact.t<first.t))first={...contact,...(obstacle.barrierId?{barrierId:obstacle.barrierId}:{})};}
        for(const rock of this.mission.rocks){const contact=circleMotionContact(position,end,rock,rock.r+2);if(contact&&(!first||contact.t<first.t))first=contact;}
        somePeakNearSegment(terrain.peaks,position.x,position.z,end.x,end.z,2,(peak)=>{const contact=peakMotionContact(position,end,peak,2);if(contact&&(!first||contact.t<first.t))first=contact;return false;});
        if(!first){Object.assign(position,end);break;}
        if(first.unit?.pilot&&(soldier?soldier.iff!==first.unit.iff&&this.friendlyVehicle(first.unit)!==this.friendlySoldier(soldier):u===this.human&&!this.friendlyVehicle(first.unit))){if(soldier)this.damageSoldier(soldier,soldier.health,{...position,y:0},first.unit);else if(u===this.human&&!this.occupiedContact(first.unit,false))this.damage(null,this.humanHealth);}
        else if(first.unit?.pilot&&u===this.human&&singleSeatHawk(first.unit.kind))this.occupiedContact(first.unit,false);
        const fraction=Math.max(0,first.t-.001);position.x+=remaining.x*fraction;position.z+=remaining.z*fraction;
        if(first.barrierId&&u===this.human){const key=`player/${first.barrierId}`;barrierTouches.add(key);this.applyBarrierContact('player',first.barrierId,position);}
        remaining={x:remaining.x*(1-fraction),z:remaining.z*(1-fraction)};const inward=remaining.x*first.nx+remaining.z*first.nz;
        if(inward<0){remaining.x-=inward*first.nx;remaining.z-=inward*first.nz;}if(Math.hypot(remaining.x,remaining.z)<1e-6)break;
      }
      Object.assign(u,position);if(u===this.human)this.clearBarrierContacts('player',barrierTouches);return;
    }
    const length=Math.abs(step);if(length<1e-9)return;
    type Contact={t:number;nx:number;nz:number;key:string;actors:readonly string[];other?:Unit;barrierId?:string};
    const firstContact=(from:Vec,to:Vec)=>{
      let hit:Contact|null=null;
      const take=(contact:{t:number;nx:number;nz:number}|null,key:string,actors:readonly string[],other?:Unit,barrierId?:string)=>{if(contact&&(!hit||contact.t<hit.t))hit={...contact,key,actors,other,...(barrierId?{barrierId}:{})};};
      for(const other of this.units){if(other===vehicle||!other.alive)continue;
        const actors=[vehicle.id,other.id].sort();take(circleMotionContact(from,to,other,vehicleRadius(vehicle.kind)+vehicleRadius(other.kind)),JSON.stringify(actors),actors,other);
      }
      const groundActors=[...this.soldiers.filter(s=>s.alive&&!s.flight&&!isEmbarked(s)&&(!vehicle.pilot||s.iff===vehicle.iff)),...(!this.mounted&&!this.passenger&&!this.flight&&(!vehicle.pilot||this.iff===vehicle.iff)?[this.human]:[])];
      for(const actor of groundActors){const id=actor===this.human?'player':(actor as Soldier).id;take(circleMotionContact(from,to,actor,vehicleRadius(vehicle.kind)+.35),`${vehicle.id}/infantry/${id}`,[vehicle.id,id]);}
      for(const [i,rock] of this.mission.rocks.entries())take(circleMotionContact(from,to,rock,rock.r+2),`${vehicle.id}/rock/${i}`,[vehicle.id]);
      const clearance=buildingClearance(vehicle);
      somePeakNearSegment(terrain.peaks,from.x,from.z,to.x,to.z,clearance,(peak,i)=>{const footprint=peakFootprint(peak),padding=Math.max(clearance,peak.width/2+3-footprint.x,peak.depth/2+3-footprint.z);take(peakMotionContact(from,to,peak,padding),`${vehicle.id}/peak/${i}`,[vehicle.id]);return false;});
      for(const b of this.movementObstacles(vehicle))take(this.obstacleMotionContact(from,to,b,buildingClearance(vehicle)),`${vehicle.id}/wall/${b.x}/${b.z}`,[vehicle.id],undefined,b.barrierId);
      return hit as Contact|null;
    };
    const start={x:u.x,z:u.z},position={...start},touching=new Set<string>(),barrierTouches=new Set<string>();let remaining={x:destination.x-start.x,z:destination.z-start.z},stopped=false;
    for(let pass=0;pass<6;pass++){
      const end={x:position.x+remaining.x,z:position.z+remaining.z},hit=firstContact(position,end);
      if(!hit){if(inside(end))Object.assign(position,end);break;}
      touching.add(hit.key);const magnitude=Math.hypot(remaining.x,remaining.z),inward=-(remaining.x*hit.nx+remaining.z*hit.nz),incidence=inward/(magnitude||1),fraction=Math.max(0,hit.t-.001);
      position.x+=remaining.x*fraction;position.z+=remaining.z*fraction;
      if(hit.barrierId&&vehicle===this.mounted){const key=`${vehicle.id}/${hit.barrierId}`;barrierTouches.add(key);this.applyBarrierContact(vehicle.id,hit.barrierId,position,vehicle);}
      // A broad frontal impact stops; a shallow contact retains its tangent motion.
      if(incidence>=.75){
        if(!hit.barrierId&&!this.collisionContacts.has(hit.key)&&Math.max(Math.abs(vehicle.speed),length/.05)>=2){this.emit({type:'vehicle-contact',unit:vehicle,otherUnitId:hit.other?.id,position:{...position,y:vehicle.spec.height*.3}});}
        this.collisionContacts.set(hit.key,hit.actors);stopped=true;break;
      }
      remaining={x:remaining.x*(1-fraction),z:remaining.z*(1-fraction)};
      const normal=remaining.x*hit.nx+remaining.z*hit.nz;if(normal<0){remaining.x-=normal*hit.nx;remaining.z-=normal*hit.nz;}
      if(Math.hypot(remaining.x,remaining.z)<1e-5)break;
    }
    for(const [key,actors] of this.collisionContacts)if(actors.includes(vehicle.id)&&!touching.has(key))this.collisionContacts.delete(key);
    this.clearBarrierContacts(vehicle.id,barrierTouches);
    Object.assign(u,position);
    vehicle.speed=stopped?0:vehicle.speed*Math.min(1,distance(start,position)/length);if(vehicle===this.mounted)this.speed=vehicle.speed;
  }

  damage(u:Unit|null,amount:number,part:BodyPart='hull',position?:Point3,attacker?:CombatTarget|null,weapon?:string){
    if(u){
      if(!u.alive)return;
      if(amount>0&&attacker===this.mounted)this.notePlayerStrike(u);
      if(amount>0&&u!==this.mounted&&u.pilot){
        u.alert=true;
        if(weapon!=='VISOM'){
          const threshold=this.mission.assaults?.find(assault=>assault.unitId===u.id)?.retaliateAfterHits;
          if(threshold){
            const hits=(this.assaultHitCounts.get(u.id)??0)+1;
            this.assaultHitCounts.set(u.id,hits);
            if(hits>=threshold)this.rememberAggressor(u,attacker??null);
          }else this.rememberAggressor(u,attacker??null);
        }
      }
      const absorbed=Math.min(u.shield,amount);u.shield-=absorbed;
      const penetrated=amount-absorbed,previousHealth=u.parts[part];
      applyPartDamage(u.parts,part,penetrated,u.spec.armor,part==='cockpit'&&!!position&&mercAipUpperTurret(u,position));
      if(u===this.mounted&&previousHealth>PART_DAMAGE_THRESHOLDS.yellow&&u.parts[part]<=PART_DAMAGE_THRESHOLDS.yellow&&u.parts[part]>PART_DAMAGE_THRESHOLDS.critical)this.pendingDamageWarning=u;
      if(penetrated>0)u.armor=u.spec.armor*PARTS.reduce((total,key)=>total+u.parts[key],0)/PARTS.length;
      u.lastHit=this.time;this.emit({type:'hit',unit:u,part,position,weapon});
      if(u.parts[part]<=0&&(part!=='leftWeapon'&&part!=='rightWeapon'||u.kind==='merc-aip')){
        const playerWasMounted=this.mounted===u,noEjectionSeat=u.spec.ejectionSeat===false,respawns=this.mission.respawningUnits?.includes(u.id)&&!playerWasMounted;
        if(this.passenger===u){
          if(noEjectionSeat){
            this.passenger=null;this.human={x:u.x,z:u.z};this.flight=null;this.humanVelocity={x:0,z:0};
            this.damage(null,this.humanHealth,'hull',{x:u.x,y:u.spec.height*.6,z:u.z},u);
          }else this.exitPassenger();
        }
        for(const soldier of this.soldiers)if(soldier.boardingTarget===u.id)this.cancelBoarding(soldier);
        if(noEjectionSeat){
          this.killVehiclePassengers(u);
          if(u.pilot&&!playerWasMounted)this.forceEject(u,'destruction');
        }
        else{
          for(const soldier of this.soldiers)if(soldier.passengerOf===u.id)this.exitPassenger(soldier);
          if(u.pilot&&!playerWasMounted)this.forceEject(u,'destruction');
        }
        u.armor=0;u.alive=false;u.pilot=false;u.order=null;u.speed=0;
        this.retreatDestroyedCompanion(u);
        if(respawns)this.scheduleRespawn(u);else this.emit({type:'destroy',unit:u});
        if(playerWasMounted){
          if(noEjectionSeat){
            this.mounted=null;this.human={x:u.x,z:u.z};this.humanYaw=u.yaw;this.humanVelocity={x:0,z:0};this.flight=null;
            this.damage(null,this.humanHealth,'hull',{x:u.x,y:u.spec.height*.6,z:u.z},u);
          }
          else{this.releaseGuidance('destroyed');this.eject();}
        }
      }
      return;
    }
    if(this.humanHealth<=0)return;
    const wasAlive=this.humanHealth>0;this.humanHealth=Math.max(0,this.humanHealth-amount);
    if(wasAlive&&this.humanHealth<=0){
      this.emit({type:'soldier-death',faction:this.mission.playerFaction,position:position??{x:this.human.x,y:(this.flight?.altitude??this.deckAt(this.human.x,this.human.z))+1,z:this.human.z}});
      this.status='lost';this.releaseGuidance('destroyed');this.emit({type:'lose'});
    }
  }
  private weaponInterval(unit:Unit,weapon:VehicleWeapon){if(isDesignator(weapon))return INFANTRY_LASER_SITE.cooldown;return unit.spec.weaponIntervals?.[weapon]??(isMissile(weapon)?this.weapons.missiles[weapon].interval:isLaser(weapon)?this.weapons.lasers[weapon].interval:this.weapons.guns[weapon as MachineGun].interval);}
  fire(slot:number){if(this.passenger||this.insideFacility||this.guidedMissile)return;const u=this.mounted;if(u&&!this.unitPowered(u))return;if(!u){this.fireFoot(slot);return;}
    const index=slot-1,weapon=u.spec.weapons[index];if(!weapon||!this.weaponSlotIntact(u,weapon,index)||u.slotCooldown[index]>0)return;
    if(isDesignator(weapon)){this.fireMountedLaserSite(u,index);return;}
    const profile=isLaser(weapon)?this.weapons.lasers[weapon]:null;
    if(profile?u.energy<this.laserEnergyCost(u,weapon as LaserWeapon):(u.slotAmmo[index]??0)<=0)return;
    // A slot waits on its own interval. Another number can fire during that wait, including on the same press.
    const arm=(interval:number)=>{u.cooldown=interval;u.slotCooldown[index]=interval;};
    if(isMissile(weapon)){const volley=u.kind==='darken-sentry'?Math.min(2,u.slotAmmo[index]??0):1;u.slotAmmo[index]!-=volley;arm(this.weaponInterval(u,weapon));for(let i=0;i<volley;i++)this.fireMissile(u,weapon,volley===1?1:i===0?-1:1,undefined,undefined,index);return;}
    const range=profile?laserRange(weapon as LaserWeapon,u.laserCharge,profile):this.weapons.guns[weapon as MachineGun].range;
    const sight={x:this.player.x,y:this.eyeHeight,z:this.player.z},from=this.sentryMuzzle(u,weapon,sight);
    const sightEnd={x:sight.x+Math.sin(this.aim)*Math.cos(this.pitch)*range,y:sight.y+Math.sin(this.pitch)*range,z:sight.z+Math.cos(this.aim)*Math.cos(this.pitch)*range};
    const end=this.sentryAimPoint(u,sight,sightEnd);
    if(profile){arm(this.weaponInterval(u,weapon));const damage=laserDamage(weapon as LaserWeapon,u.laserCharge,profile);u.energy-=this.laserEnergyCost(u,weapon as LaserWeapon);u.laserCharge=0;this.fireLaser(u,weapon as LaserWeapon,from,end,range,damage);return;}
    u.slotAmmo[index]!--;const gun=this.weapons.guns[weapon as MachineGun];arm(this.weaponInterval(u,weapon));if(gun.projectileSpeed!==undefined){this.fireMachineGunProjectile(u,weapon as MachineGun,from,end);return;}
    const damage=this.weapons.guns[weapon as MachineGun].damage;
    for(const muzzle of this.weaponOrigins(u,weapon,from,slot-1)){
      const structure=this.facilityShot(muzzle,end,.2);if(structure){this.damageFacility(structure.facility,damage,structure.point,u,true);this.acquireHitTarget(structure.facility);this.emit({type:'shot',unit:u,from:muzzle,to:structure.point,weapon,position:muzzle});continue;}
      let block=1;
      for(const obstacle of this.terrainObstacles){const t=buildingContact(muzzle,end,obstacle,.2);if(t!==null)block=Math.min(block,t);}
      for(const rock of this.mission.rocks){const t=rockSegmentContact(muzzle,end,rock,.2);if(t!==null)block=Math.min(block,t);}
      somePeakNearSegment(this.mission.terrain.peaks,muzzle.x,muzzle.z,end.x,end.z,.2,(peak)=>{const t=peakSegmentContact(muzzle,end,peak,.2);if(t!==null)block=Math.min(block,t);return false;});
      const cappedEnd={x:muzzle.x+(end.x-muzzle.x)*block,y:muzzle.y+(end.y-muzzle.y)*block,z:muzzle.z+(end.z-muzzle.z)*block};
      const hits=this.units.filter(v=>v!==u&&v.alive).map(unit=>({unit,hit:intersectParts(unit,muzzle,cappedEnd,.2)})).filter((v):v is {unit:Unit;hit:NonNullable<ReturnType<typeof intersectParts>>}=>!!v.hit&&this.lineOfSight(muzzle,v.hit.point)).sort((a,b)=>a.hit.t-b.hit.t);
      const target=hits[0],bodies=this.soldiers.filter(s=>s.alive&&!isEmbarked(s)).map(soldier=>({soldier,t:segmentSphere(muzzle,cappedEnd,{x:soldier.x,y:targetHeight(soldier),z:soldier.z},soldier.prone?PRONE_HIT_RADIUS:INFANTRY_HIT_RADIUS)})).filter((v):v is {soldier:Soldier;t:number}=>v.t!==null&&this.lineOfSight(muzzle,v.soldier)).sort((a,b)=>a.t-b.t);
      const body=bodies[0],bodyHit=body&&(!target||body.t<target.hit.t),to=bodyHit?{x:muzzle.x+(cappedEnd.x-muzzle.x)*body.t,y:muzzle.y+(cappedEnd.y-muzzle.y)*body.t,z:muzzle.z+(cappedEnd.z-muzzle.z)*body.t}:target?.hit.point??cappedEnd;
      this.emit({type:'shot',unit:u,from:muzzle,to,weapon,position:muzzle});
      if(bodyHit){this.damageSoldier(body.soldier,this.weapons.guns[weapon as MachineGun].infantryDamage??damage,to,u);this.acquireHitTarget(body.soldier);}else if(target){this.damage(target.unit,damage,target.hit.part,to,u,weapon);this.acquireHitTarget(target.unit);}else if(block<1)this.emit({type:'impact',weapon,position:to});
    }
  }
  private sentryAimPoint(unit:Unit,from:Point3,to:Point3):Point3{
    if(unit.kind!=='union-sentry')return to;
    let first=1;
    const accept=(t:number|null)=>{if(t!==null&&t<first)first=t;};
    for(const target of this.units)if(target!==unit&&target.alive)accept(intersectParts(target,from,to,.1)?.t??null);
    for(const soldier of this.soldiers)if(soldier.alive&&!isEmbarked(soldier))accept(segmentSphere(from,to,{x:soldier.x,y:targetHeight(soldier),z:soldier.z},soldier.prone?PRONE_HIT_RADIUS:INFANTRY_HIT_RADIUS));
    for(const obstacle of this.terrainObstacles)accept(buildingContact(from,to,obstacle,.1));
    for(const rock of this.mission.rocks)accept(rockSegmentContact(from,to,rock,.1));
    if(first<1)first=Math.min(1,first+.35/(Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)||1));
    return {x:from.x+(to.x-from.x)*first,y:from.y+(to.y-from.y)*first,z:from.z+(to.z-from.z)*first};
  }
  private sentryMuzzle(unit:Unit,weapon:string,fallback:Point3):Point3{
    if(unit.kind==='merc-meson-tower'||unit.kind==='darken-meson-tower'||unit.kind==='scorp-meson-tower'||unit.kind==='union-meson-tower'){const mount=VEHICLE_SHAPES[unit.kind].weapon,forward=mount.z+mount.d/2,pitch=unit===this.mounted?this.pitch:unit.aimPitch;return {x:unit.x+Math.sin(unit.aim)*Math.cos(pitch)*forward,y:unit.spec.height*.6+mount.y+Math.sin(pitch)*forward,z:unit.z+Math.cos(unit.aim)*Math.cos(pitch)*forward};}
    if(unit.kind!=='union-sentry')return fallback;
    const mount=VEHICLE_SHAPES['union-sentry'].weapon,forward=mount.z+mount.d/2+.61;
    return {x:unit.x+Math.sin(unit.yaw)*forward,y:unit.spec.height*.6+mount.y-.17,z:unit.z+Math.cos(unit.yaw)*forward};
  }
  private weaponOrigins(unit:Unit,weapon:string,fallback:Point3,slot?:number):Point3[]{
    if(unit.kind==='scorp-asv'&&weapon==='zWASP'&&slot!==undefined){
      const mount=VEHICLE_SHAPES[unit.kind].weapon,side=slot===0?-1:1,forward=mount.z+2.4;
      if(!this.mountIntact(unit,side))return [];
      return [{x:unit.x+Math.cos(unit.aim)*side*mount.x+Math.sin(unit.aim)*forward,y:unit.spec.height*.6+mount.y,z:unit.z-Math.sin(unit.aim)*side*mount.x+Math.cos(unit.aim)*forward}];
    }
    if(unit.kind==='scorp-tactical'&&weapon==='RAID'){
      const mount=SCORP_TACTICAL_RAID_MUZZLES;
      return [-1,1].filter(side=>this.mountIntact(unit,side)).map(side=>({x:unit.x+Math.cos(unit.aim)*side*mount.x+Math.sin(unit.aim)*mount.z,y:unit.spec.height*.6+mount.y,z:unit.z-Math.sin(unit.aim)*side*mount.x+Math.cos(unit.aim)*mount.z}));
    }
    const assault=unit.kind==='merc-assault'||unit.kind==='scorp-assault'||unit.kind==='union-assault',tactical=unit.kind==='union-tactical'&&(weapon==='P2MEC'||weapon==='TCREAP'),ceti=unit.kind==='scorp-sentry'&&weapon==='CETI';
    if(!tactical&&!ceti&&weaponMountCount(unit.kind,weapon)!==2)return [fallback];
    const mount=VEHICLE_SHAPES[unit.kind].weapon,forward=mount.z+mount.d/2+(ceti?1.05:.16);
    const unionMuzzle=unit.kind==='union-sentry',darkenMuzzle=unit.kind==='darken-sentry',stalker=unit.kind==='darken-tactical'?pitchDarkenTactical(mount.y,mount.z):null,muzzleForward=stalker?stalker.z+mount.d/2:assault||tactical||ceti||darkenMuzzle?forward:unionMuzzle?Math.sin(unit.aim)*(fallback.x-unit.x)+Math.cos(unit.aim)*(fallback.z-unit.z):mount.z+2.4,muzzleY=stalker?stalker.y:assault||tactical||ceti||darkenMuzzle?unit.spec.height*.6+mount.y-(ceti?.17:0):unionMuzzle?fallback.y:unit.spec.height*.6+mount.y;
    return [-1,1].filter(side=>this.mountIntact(unit,side)).map(side=>({x:unit.x+Math.cos(unit.aim)*side*mount.x+Math.sin(unit.aim)*muzzleForward,y:muzzleY,z:unit.z-Math.sin(unit.aim)*side*mount.x+Math.cos(unit.aim)*muzzleForward}));
  }
  private fireMachineGunProjectile(unit:Unit,weapon:MachineGun,from:Point3,to:Point3,origins=this.weaponOrigins(unit,weapon,from)){
    const profile=this.weapons.guns[weapon],speed=unit.spec.weaponProjectileSpeeds?.[weapon]??profile.projectileSpeed;if(speed===undefined)return;
    for(const origin of origins){
      const length=Math.hypot(to.x-origin.x,to.y-origin.y,to.z-origin.z)||1;
      const p:Missile={...origin,id:this.nextMissileId++,owner:unit.id,playerOwned:unit===this.mounted,weapon,vx:(to.x-origin.x)/length*speed,vy:(to.y-origin.y)/length*speed,vz:(to.z-origin.z)/length*speed,damage:profile.damage,infantryDamage:profile.infantryDamage,radius:.12,life:profile.range/speed};
      this.missiles.push(p);this.emit({type:'shot',unit,from:origin,to,weapon,projectileId:p.id,position:origin});
    }
  }
  private fireLaser(unit:Unit,weapon:LaserWeapon,from:Point3,to:Point3,range:number,damage:number){
    from=this.sentryMuzzle(unit,weapon,from);
    if(unit.kind==='merc-tactical'&&weapon==='RAID'){const mount=MERC_TACTICAL_RAID_MUZZLE;from={x:unit.x+Math.sin(unit.aim)*mount.z,y:unit.spec.height*.6+mount.y,z:unit.z+Math.cos(unit.aim)*mount.z};}
    if(unit===this.mounted)this.laserRechargePending.add(unit);
    const profile=this.weapons.lasers[weapon];
    for(const origin of this.weaponOrigins(unit,weapon,from)){
      const length=Math.hypot(to.x-origin.x,to.y-origin.y,to.z-origin.z)||1;
      const projectile:Missile={...origin,id:this.nextMissileId++,owner:unit.id,playerOwned:unit===this.mounted,weapon,vx:(to.x-origin.x)/length*profile.speed,vy:(to.y-origin.y)/length*profile.speed,vz:(to.z-origin.z)/length*profile.speed,damage,infantryDamage:profile.infantryDamage,radius:.12,life:range/profile.speed};
      this.missiles.push(projectile);this.emit({type:'shot',unit,from:origin,to,weapon,projectileId:projectile.id,position:origin});
    }
  }

  get footSecondaryWeapon(){return this.mission.footSecondaryWeapon??'GASHR';}
  get footSecondaryAmmo(){return this.footSecondaryWeapon==='EGGER'?this.eggerAmmo:this.gashrAmmo;}
  private updateFootCooldown(dt:number){
    for(const weapon of ['PRIF44','GASHR','EGGER'] as const){
      const before=this.footCooldown[weapon];this.footCooldown[weapon]=Math.max(0,before-dt);
      if(before>0&&this.footCooldown[weapon]===0&&this.footRechargePending.delete(weapon)&&!this.mounted&&!this.flight&&(weapon==='PRIF44'||(weapon==='EGGER'?this.eggerAmmo:this.gashrAmmo)>0))this.emit({type:'foot-ready',weapon});
    }
    if(this.mission.footWeapons?.laserSite){const before=this.laserSiteCooldown;this.laserSiteCooldown=Math.max(0,before-dt);if(before>0&&this.laserSiteCooldown===0&&!this.mounted&&!this.flight)this.emit({type:'foot-ready',weapon:'LaserSite'});}
  }
  private noteFacilityStrike(facility:Facility,attacker:CombatTarget|null){
    for(const assault of this.mission.assaults??[]){
      if(assault.retaliateOnFacilityHitId!==facility.id||assault.unlessEliminatedUnitId&&this.eliminated(assault.unlessEliminatedUnitId))continue;
      const unit=this.units.find(item=>item.id===assault.unitId&&item.alive&&item.pilot);
      if(!unit)continue;
      unit.alert=true;this.rememberAggressor(unit,attacker);
      if(assault.retaliateOnFacilityHitDuration!==undefined&&unit.iff===this.iff&&this.confusedReturnFire.has(unit))unit.aggressorUntil=this.time+assault.retaliateOnFacilityHitDuration;
    }
  }
  damageFacility(facility:Facility,amount:number,position:Point3,attacker:CombatTarget|null=null,playerStrike=false){
    if(!facility.alive||amount<=0)return;
    if(playerStrike)this.noteFacilityStrike(facility,attacker);
    facility.health=Math.max(0,facility.health-amount);
    this.emit({type:'facility-hit',facility,position});
    if(facility.health===0){if(this.insideFacility===facility)this.eject('ground');facility.alive=false;facility.pilot=false;
      for(const field of this.mission.minefields??[])if(field.controlFacilityId===facility.id){const ids=new Set(field.mines.map(mine=>mine.id));for(const mine of this.mines)if(ids.has(mine.id))mine.spent=true;}
      this.emit({type:'destroy',facility,position});
      const strike=this.mission.ionStrike;if(strike?.facilityId===facility.id&&this.ionStartedAt===null){
        this.retreatIonAlly();this.ionStartedAt=this.time;this.ionTargetUnitId=this.mounted?.id??this.mission.assignedUnitId;
        for(const id of strike.warningRadioIds)this.scriptedRadio(id,true);
      }
    }
  }
  private facilityShot(from:Point3,to:Point3,padding:number){
    let first=Infinity,facility:Facility|undefined;
    for(const obstacle of this.terrainObstacles){const t=buildingContact(from,to,obstacle,padding);if(t!==null&&t<first){first=t;facility=isFacility(obstacle)?obstacle:undefined;}}
    for(const rock of this.mission.rocks){const t=rockSegmentContact(from,to,rock,padding);if(t!==null&&t<first){first=t;facility=undefined;}}
    somePeakNearSegment(this.mission.terrain.peaks,from.x,from.z,to.x,to.z,padding,(peak)=>{const t=peakSegmentContact(from,to,peak,padding);if(t!==null&&t<first){first=t;facility=undefined;}return false;});
    for(const unit of this.units){if(!unit.alive||unit===this.mounted)continue;const hit=intersectParts(unit,from,to,padding);if(hit&&hit.t<first){first=hit.t;facility=undefined;}}
    for(const soldier of this.soldiers){if(!soldier.alive||isEmbarked(soldier))continue;const t=segmentSphere(from,to,{x:soldier.x,y:targetHeight(soldier),z:soldier.z},(soldier.prone?PRONE_HIT_RADIUS:INFANTRY_HIT_RADIUS)+padding);if(t!==null&&t<first){first=t;facility=undefined;}}
    if(!facility)return null;
    return {facility,point:{x:from.x+(to.x-from.x)*first,y:from.y+(to.y-from.y)*first,z:from.z+(to.z-from.z)*first}};
  }
  private facilityCrewHit(facility:Facility,lethal:boolean){
    if(!facility.pilot||this.insideFacility===facility)return;
    facility.pilot=false;const point=facilityExit(facility);
    let soldier=this.soldiers.find(s=>s.alive&&s.driverOf===facility.id);
    if(!soldier){soldier={id:`crew-${facility.id}-${this.soldiers.length}`,sourceVehicle:facility.id,iff:facility.iff,faction:facility.faction,x:point.x,z:point.z,yaw:facility.yaw,health:35,alive:true,alert:true,cooldown:1.5,flight:null,aggressorId:null,aggressorUntil:0,gashrAmmo:INFANTRY_WEAPONS.GASHR.ammo};this.soldiers.push(soldier);}
    if(lethal){soldier.driverOf=facility.id;soldier.health=0;soldier.alive=false;this.emit({type:'soldier-death',soldier,faction:soldier.faction,position:{x:facility.x,y:1,z:facility.z}});}
    else{soldier.driverOf=undefined;Object.assign(soldier,point);soldier.flight=null;this.emit({type:'pilot-eject',facility,soldier,ejection:'gas'});}
  }
  private fireFootEgger(){
    if(!this.mission.footWeapons?.egger)return;
    const profile=INFANTRY_WEAPONS.EGGER;
    if(this.footCooldown.EGGER>0||this.eggerAmmo<=0)return;
    this.footCooldown.EGGER=profile.cooldown;this.footRechargePending.add('EGGER');this.eggerAmmo--;
    const from={x:this.human.x,y:this.eyeHeight,z:this.human.z},direction={x:Math.sin(this.aim)*Math.cos(this.pitch),y:Math.sin(this.pitch),z:Math.cos(this.aim)*Math.cos(this.pitch)};
    const end={x:from.x+direction.x*profile.range,y:from.y+direction.y*profile.range,z:from.z+direction.z*profile.range},speed=profile.speed;
    const projectile:Missile={...from,id:this.nextMissileId++,owner:'player',playerOwned:true,weapon:'EGGER',vx:direction.x*speed,vy:direction.y*speed,vz:direction.z*speed,damage:0,radius:.22,life:profile.range/speed};
    this.missiles.push(projectile);this.emit({type:'shot',from,to:end,weapon:'EGGER',projectileId:projectile.id,position:from});
  }
  // Mounted slot whose weapon id is LaserSite. Same one-shot rule as the infantry designator, aimed from the cockpit. Dismounted fire does not reach this.
  private fireMountedLaserSite(unit:Unit,index:number){
    const site=this.mission.mountedLaserSite;if(!site)return;
    unit.slotCooldown[index]=INFANTRY_LASER_SITE.cooldown;
    const from={x:this.player.x,y:this.eyeHeight,z:this.player.z},direction={x:Math.sin(this.aim)*Math.cos(this.pitch),y:Math.sin(this.pitch),z:Math.cos(this.aim)*Math.cos(this.pitch)};
    const end={x:from.x+direction.x*site.range,y:from.y+direction.y*site.range,z:from.z+direction.z*site.range};
    const hit=this.facilityShot(from,end,.2),listed=!!hit&&site.facilityIds.includes(hit.facility.id);
    this.emit({type:'shot',unit,from,to:hit?.point??end,weapon:'LaserSite',position:from});
    if(listed&&hit)this.damageFacility(hit.facility,hit.facility.health,hit.point,unit,true);
  }
  // One trigger removes the listed facility's remaining health. Unlisted buildings, a blocked ray, and a shot past range stay intact. This does not script-kill a companion.
  private fireFootLaserSite(){
    const site=this.mission.footWeapons?.laserSite;
    if(!site||this.laserSiteCooldown>0)return;
    this.laserSiteCooldown=INFANTRY_LASER_SITE.cooldown;
    const from={x:this.human.x,y:this.eyeHeight,z:this.human.z},direction={x:Math.sin(this.aim)*Math.cos(this.pitch),y:Math.sin(this.pitch),z:Math.cos(this.aim)*Math.cos(this.pitch)};
    const end={x:from.x+direction.x*site.range,y:from.y+direction.y*site.range,z:from.z+direction.z*site.range};
    const hit=this.facilityShot(from,end,.2),listed=!!hit&&site.facilityIds.includes(hit.facility.id);
    this.emit({type:'shot',from,to:hit?.point??end,weapon:'LaserSite',position:from});
    if(listed&&hit)this.damageFacility(hit.facility,hit.facility.health,hit.point,null,true);
  }
  private fireFoot(slot:number){
    if(slot===3){this.fireFootEgger();return;}
    if(slot===4){this.fireFootLaserSite();return;}
    if(slot!==1&&slot!==2)return;
    const gas=slot===2,weapon=gas?this.footSecondaryWeapon:'PRIF44',profile=INFANTRY_WEAPONS[weapon];
    if(this.footCooldown[weapon]>0||(gas&&this.footSecondaryAmmo===0))return;
    this.footCooldown[weapon]=profile.cooldown;this.footRechargePending.add(weapon);
    const from={x:this.human.x,y:this.eyeHeight,z:this.human.z},direction={x:Math.sin(this.aim)*Math.cos(this.pitch),y:Math.sin(this.pitch),z:Math.cos(this.aim)*Math.cos(this.pitch)};
    const end={x:from.x+direction.x*profile.range,y:from.y+direction.y*profile.range,z:from.z+direction.z*profile.range};
    if(gas){
      if(weapon==='EGGER')this.eggerAmmo--;else this.gashrAmmo--;const speed=INFANTRY_WEAPONS[weapon==='EGGER'?'EGGER':'GASHR'].speed;
      const projectile:Missile={...from,id:this.nextMissileId++,owner:'player',playerOwned:true,weapon:weapon==='EGGER'?'EGGER':'GASHR',vx:direction.x*speed,vy:direction.y*speed,vz:direction.z*speed,damage:0,radius:.22,life:profile.range/speed};
      this.missiles.push(projectile);this.emit({type:'shot',from,to:end,weapon,projectileId:projectile.id,position:from});return;
    }
    this.launchPRIF44('player',from,end,INFANTRY_WEAPONS.PRIF44.vehicleDamage,INFANTRY_WEAPONS.PRIF44.damage,INFANTRY_WEAPONS.PRIF44.structureDamage);
  }
  private missileOrigin(unit:Unit,weapon:MissileWeapon,side:number):Point3{
    if(unit.kind==='union-assault'){const mount=VEHICLE_SHAPES['union-assault'].weapon,forward=mount.z+mount.d/2,offset=(weapon==='VISOM'?1:-1)*mount.x*.45;return {x:unit.x+Math.sin(unit.aim)*forward+Math.cos(unit.aim)*offset,y:unit.hoverHeight+unit.spec.height*.6+mount.y,z:unit.z+Math.cos(unit.aim)*forward-Math.sin(unit.aim)*offset};}
    if(unit.kind==='scorp-rocket-tower'||unit.kind==='darken-rocket-tower'||unit.kind==='merc-rocket-tower'){
      const ports=unit.kind==='darken-rocket-tower'?DARKEN_ROCKET_TOWER_PORTS:unit.kind==='merc-rocket-tower'?MERC_ROCKET_TOWER_PORTS:SCORP_ROCKET_TOWER_PORTS;
      const port=ports[(this.rocketPortIndex.get(unit)??0)%ports.length]!;
      const yaw=unit.kind==='darken-rocket-tower'?unit.yaw:unit.aim;
      return {x:unit.x+Math.cos(yaw)*port.x+Math.sin(yaw)*port.z,y:unit.hoverHeight+port.y,z:unit.z-Math.sin(yaw)*port.x+Math.cos(yaw)*port.z};
    }
    const tactical=unit.kind==='union-tactical'&&(weapon==='TCROCK'||weapon==='SAG5T');
    const mount=tactical?VEHICLE_SHAPES['union-tactical'].weapon:unit.kind==='scorp-asv'&&(weapon==='SREM'||weapon==='UNKPA')?VEHICLE_SHAPES['scorp-asv'].weapon:unit.kind==='darken-sentry'?VEHICLE_SHAPES['darken-sentry'].weapon:null;
    if(mount&&(tactical||unit.kind==='scorp-asv'))side=tactical?(weapon==='TCROCK'?-1:1):(weapon==='SREM'?-1:1);
    const y=unit.hoverHeight+(mount?unit.spec.height*.6+mount.y:unit.spec.height*(weapon==='VISOM'?.81:.6));
    const offset=mount?side*mount.x:weapon==='VISOM'?.5:side*2.3,forward=mount?mount.z+mount.d/2+.16:weapon==='VISOM'?2.8:2.5;
    return {x:unit.x+Math.sin(unit.aim)*forward+Math.cos(unit.aim)*offset,y,z:unit.z+Math.cos(unit.aim)*forward-Math.sin(unit.aim)*offset};
  }
  fireMissile(unit:Unit,weapon:MissileWeapon,side=1,target?:Point3,attackTarget?:SelectionTarget|null,slot?:number){
    const profile=this.weapons.missiles[weapon],from=this.missileOrigin(unit,weapon,side),y=from.y;
    if(unit.kind==='scorp-rocket-tower'||unit.kind==='darken-rocket-tower'||unit.kind==='merc-rocket-tower')this.rocketPortIndex.set(unit,(this.rocketPortIndex.get(unit)??0)+1);
    const targetY=target?.y??(this.mounted?this.mounted.spec.height*.6:(this.flight?.altitude??this.deckAt(this.human.x,this.human.z))+(this.prone?.5:1.1));
    const dx=unit===this.mounted?Math.sin(unit.aim)*Math.cos(this.pitch):(target?.x??this.player.x)-from.x,dy=unit===this.mounted?Math.sin(this.pitch):targetY-y,dz=unit===this.mounted?Math.cos(unit.aim)*Math.cos(this.pitch):(target?.z??this.player.z)-from.z,length=Math.hypot(dx,dy,dz)||1;
    const rack=unit.spec.missileSlotHomingScale,homingScale=slot!==undefined&&rack&&slot>=0&&slot<rack.length&&rack[slot]!==undefined?rack[slot]:unit.spec.missileHomingScale?.[weapon];
    const missile:Missile={...from,id:this.nextMissileId++,owner:unit.id,weapon,playerOwned:unit===this.mounted,homingScale,vx:dx/length*profile.speed,vy:dy/length*profile.speed,vz:dz/length*profile.speed,damage:profile.damage,radius:profile.radius,life:profile.lifetime};
    if(weapon!=='VISOM'){
      const candidate=unit===this.mounted?this.target:attackTarget??(this.mounted??null);
      const point=candidate?{x:candidate.x,y:targetHeight(candidate),z:candidate.z}:unit!==this.mounted&&!this.mounted&&!this.passenger&&this.humanHealth>0?{...this.human,y:(this.flight?.altitude??this.deckAt(this.human.x,this.human.z))+(this.prone?.5:1)}:null;
      if(point&&(!candidate||candidate.alive)&&homeMissile(missile,point,0,MISSILE_HOMING.acquisitionCone,0))missile.homingTargetId=candidate?.id??'player';
    }
    this.missiles.push(missile);
    if(weapon==='VISOM'&&unit===this.mounted){this.guidedMissileId=missile.id;this.tracking=false;}
    this.emit({type:'shot',unit,from,to:target??{...this.player},weapon,projectileId:missile.id,position:{...from}});
    return missile;
  }
  private targetIsStill(target:SelectionTarget|null,player:boolean){
    const stopped=(x:number,z:number)=>Math.hypot(x,z)<ROCKET_TOWER_STILL_SPEED;
    if(target&&isFacility(target))return true;
    if(target&&isVehicle(target))return Math.abs(target.speed)<ROCKET_TOWER_STILL_SPEED;
    if(target)return target.flight?stopped(target.flight.vx,target.flight.vz):stopped(target.velocity?.x??0,target.velocity?.z??0);
    return player&&(this.flight?stopped(this.flight.vx,this.flight.vz):stopped(this.humanVelocity.x,this.humanVelocity.z));
  }
  private advanceMissiles(dt:number){
    const survivors:Missile[]=[];
    for(const p of this.missiles){
      if(p.weapon==='PRIF44'&&p.fresh){p.fresh=false;survivors.push(p);continue;}
      const from={x:p.x,y:p.y,z:p.z},step=Math.min(dt,p.life);
      const hitPadding=isLaser(p.weapon)?(this.weapons.lasers[p.weapon].hitPadding??0):0;
      const infantryHitPadding=p.weapon==='GAUS30'?0:hitPadding;
      if(p.homingTargetId&&isMissile(p.weapon)&&p.weapon!=='VISOM'){
        const target=this.selectionTargets.find(t=>t.id===p.homingTargetId&&t.alive);
        const point=target?{x:target.x,y:targetHeight(target),z:target.z}:p.homingTargetId==='player'&&!this.mounted&&!this.passenger&&this.humanHealth>0?{...this.human,y:(this.flight?.altitude??this.deckAt(this.human.x,this.human.z))+(this.prone?.5:1)}:null;
        let aimPoint=point,turnRate=MISSILE_HOMING.turnRate;
        if(point&&p.aiGuidance){
          const airborne=target?!isVehicle(target)&&!isFacility(target)&&!!target.flight:p.homingTargetId==='player'&&!!this.flight;
          const accuracy=airborne?AI_MISSILE_ACCURACY.airborne:AI_MISSILE_ACCURACY.ground,guidance=p.aiGuidance;
          if(this.time>=guidance.refreshAt){guidance.point={x:point.x+guidance.offset.x,y:point.y+guidance.offset.y,z:point.z+guidance.offset.z};guidance.refreshAt=this.time+accuracy.updateInterval;}
          const rocketKind=this.units.find(u=>u.id===p.owner)?.kind;
          const towerStill=(rocketKind==='scorp-rocket-tower'||rocketKind==='union-rocket-tower'||rocketKind==='darken-rocket-tower'||rocketKind==='merc-rocket-tower')&&this.targetIsStill(target??null,!target&&p.homingTargetId==='player');
          aimPoint=towerStill?point:guidance.point;turnRate=accuracy.turnRate;
        }
        // A target behind a solid keeps the missile on its current line so guidance cannot steer around the cover.
        if(point&&!this.lineOfSight(p,point))p.homingTargetId=undefined;
        else if(!aimPoint||!homeMissile(p,aimPoint,turnRate*(p.homingScale??1),MISSILE_HOMING.trackingCone,step))p.homingTargetId=undefined;
      }
      const to={x:p.x+p.vx*step,y:p.y+p.vy*step,z:p.z+p.vz*step};
      let first=Infinity,hit:Unit|null|undefined,hitSoldier:Soldier|undefined,hitFacility:Facility|undefined,part:BodyPart='hull';
      const test=(center:Point3,radius:number,unit?:Unit|null)=>{const t=segmentSphere(from,to,center,radius+p.radius);if(t!==null&&t<first){first=t;hit=unit;hitFacility=undefined;}};
      for(const building of this.terrainObstacles){const t=buildingContact(from,to,building,p.radius);if(t!==null&&t<first){first=t;hit=undefined;hitFacility=isFacility(building)?building:undefined;}}
      for(const rock of this.mission.rocks){const t=rockSegmentContact(from,to,rock,p.radius);if(t!==null&&t<first){first=t;hit=undefined;hitFacility=undefined;}}
      somePeakNearSegment(this.mission.terrain.peaks,from.x,from.z,to.x,to.z,p.radius,(peak)=>{const t=peakSegmentContact(from,to,peak,p.radius);if(t!==null&&t<first){first=t;hit=undefined;hitFacility=undefined;}return false;});
      const owner=this.units.find(u=>u.id===p.owner),ownerCombat=owner??this.soldiers.find(s=>s.id===p.owner);
      for(const unit of this.units){
        if(!unit.alive||unit.id===p.owner||(p.owner==='player'&&unit===this.mounted))continue;
        const contact=intersectParts(unit,from,to,p.radius+hitPadding);if(contact&&contact.t<first){first=contact.t;hit=unit;hitFacility=undefined;part=contact.part;}
      }
      if(!this.mounted&&!this.passenger&&!this.insideFacility&&p.owner!=='player')test({x:this.human.x,y:this.humanHitHeight,z:this.human.z},this.humanHitRadius+infantryHitPadding,null);
      if(p.weapon!=='GASHR'&&p.weapon!=='EGGER')for(const soldier of this.soldiers){if(!soldier.alive||soldier.id===p.owner||isEmbarked(soldier))continue;const t=segmentSphere(from,to,{x:soldier.x,y:targetHeight(soldier),z:soldier.z},(soldier.prone?PRONE_HIT_RADIUS:INFANTRY_HIT_RADIUS)+p.radius+infantryHitPadding);if(t!==null&&t<first){first=t;hit=undefined;hitSoldier=soldier;hitFacility=undefined;}}
      if(to.y<=.1&&from.y>.1){const t=(from.y-.1)/(from.y-to.y);if(t<first){first=t;hit=undefined;hitSoldier=undefined;hitFacility=undefined;}}
      p.life-=step;
      if(first!==Infinity){
        Object.assign(p,{x:from.x+(to.x-from.x)*first,y:from.y+(to.y-from.y)*first,z:from.z+(to.z-from.z)*first});
        if(hit){if(p.playerOwned)this.beginBridgeCombat(hit);this.lureImpact(hit,p);}
        if(hitFacility){if(p.weapon==='EGGER'||p.weapon==='GASHR')this.facilityCrewHit(hitFacility,p.weapon==='EGGER');else this.damageFacility(hitFacility,p.weapon==='PRIF44'?p.facilityDamage??p.damage:p.damage,{x:p.x,y:p.y,z:p.z},ownerCombat??null,p.playerOwned);}
        else if(hitSoldier)this.damageSoldier(hitSoldier,p.weapon==='PRIF44'||p.weapon in this.weapons.guns||isLaser(p.weapon)?p.infantryDamage??p.damage:hitSoldier.health,{x:p.x,y:p.y,z:p.z},ownerCombat??null);else if(p.weapon==='EGGER'){if(hit){if(p.playerOwned)this.notePlayerStrike(hit);this.killVehicleCrew(hit);}}else if(p.weapon==='GASHR'){if(hit)this.applyGashrHit(hit,!!p.playerOwned);}else if(hit!==undefined)this.damage(hit,hit===null?(p.weapon==='PRIF44'||p.weapon in this.weapons.guns||isLaser(p.weapon)?p.infantryDamage??p.damage:this.humanHealth):p.damage,part,{x:p.x,y:p.y,z:p.z},ownerCombat,p.weapon);
        this.damageInfantryBlast(p,owner);
        if(p.playerOwned)this.acquireHitTarget(hitFacility??hitSoldier??hit);
        this.emit({type:'impact',projectileId:p.id,weapon:p.weapon,position:{x:p.x,y:p.y,z:p.z}});
      }else if(p.life>0){Object.assign(p,to);survivors.push(p);}
    }
    this.missiles=survivors;if(this.guidedMissileId!==null&&!this.guidedMissile)this.releaseGuidance('ended');
  }
  private damageInfantryBlast(missile:Missile,owner:Unit|undefined){
    if(!isMissile(missile.weapon))return;
    const profile=this.weapons.missiles[missile.weapon],radius=profile.infantryBlastRadius,damage=profile.infantryBlastDamage;
    if(!radius||!damage)return;
    const hit=(target:{x:number;y:number;z:number},apply:(amount:number)=>void)=>{
      if(!this.lineOfSight(missile,target))return;
      const distance=Math.hypot(missile.x-target.x,missile.y-target.y,missile.z-target.z);
      if(distance<radius)apply(damage*(1-distance/radius));
    };
    for(const soldier of this.soldiers){
      if(!soldier.alive||isEmbarked(soldier))continue;
      hit({x:soldier.x,y:targetHeight(soldier),z:soldier.z},amount=>this.damageSoldier(soldier,amount,{x:missile.x,y:missile.y,z:missile.z},owner??null));
    }
    if(!this.mounted&&!this.passenger&&!this.insideFacility&&this.humanHealth>0){
      hit({x:this.human.x,y:(this.flight?.altitude??this.deckAt(this.human.x,this.human.z))+(this.prone?.5:1),z:this.human.z},amount=>this.damage(null,amount,'hull',{x:missile.x,y:missile.y,z:missile.z},owner??null,missile.weapon));
    }
  }

  private occupiedContact(unit:Unit,moving:boolean){
    if(unit.spec.passengerCapacity<=0&&!singleSeatHawk(unit.kind))return false;
    const entered=this.occupiedContacts.get(unit.id);
    if(entered===undefined){this.occupiedContacts.set(unit.id,this.time);this.emit({type:'occupied-contact',unit});}
    else if(entered<this.time&&moving)this.damage(null,this.humanHealth);
    return true;
  }
  private passengerContact(unit:Unit,before:Vec,from:Point3,to:Point3){
    if(sweptVehicleContact(unit,before,from,to,this.prone))return true;
    // Ground approach uses the same envelope as the infantry movement blocker.
    return from.y<=0&&to.y<=0&&sweptCircle({x:from.x-before.x,z:from.z-before.z},{x:to.x-unit.x,z:to.z-unit.z},{x:0,z:0},vehicleRadius(unit.kind)+.36);
  }
  private checkCrush(from:Point3,previous:Map<string,Vec>){
    if(this.mounted||this.passenger||this.insideFacility||this.status!=='running')return false;
    const to={x:this.human.x,y:this.flight?.altitude??0,z:this.human.z};
    for(const unit of this.units){if(!unit.alive||!unit.pilot||this.friendlyVehicle(unit))continue;
      const before=previous.get(unit.id)??unit;
      if(unit.spec.passengerCapacity>0){
        if(!this.passengerContact(unit,before,from,to))continue;
        this.occupiedContact(unit,Math.hypot(unit.x-before.x,unit.z-before.z)>=1e-6);
        if(this.humanHealth<=0)return true;continue;
      }
      if(!sweptVehicleContact(unit,before,from,to,this.prone))continue;
      this.damage(null,this.humanHealth);return true;
    }
    return false;
  }
  callAirSupport(){
    const rule=this.mission.airSupport;
    if(this.status!=='running'||!this.mounted||!rule||this.airSupportUsed>0)return false;
    const unit=this.units.find(u=>u.id===rule.unitId),target=this.target;
    const enemy=target&&this.validAttackTarget(target)?target:this.combatTargets.filter(t=>t.alive&&t.iff!==this.iff&&(!isVehicle(t)||t.pilot)).sort((a,b)=>distance(a,this.player)-distance(b,this.player))[0];
    if(!unit?.alive||unit.pilot||!enemy)return false;
    unit.x=this.player.x-35;unit.z=this.player.z-45;unit.yaw=Math.atan2(enemy.x-unit.x,enemy.z-unit.z);unit.aim=unit.yaw;unit.iff=this.iff;unit.pilot=true;unit.alert=true;unit.order={kind:'attack',targetId:enemy.id};this.airSupportUsed++;this.emit({type:'air-support',unit,targetId:enemy.id});return true;
  }
  private collectSupply(waypointId:number){
    const supply=this.mission.supplies?.find(item=>item.waypointId===waypointId),unit=this.mounted;
    if(!supply||!unit||this.usedSupplies.has(waypointId))return;
    this.usedSupplies.add(waypointId);
    if(supply.kind==='ammunition')for(const [weapon,amount] of Object.entries(unit.spec.initialAmmo))unit.ammunition[weapon as VehicleWeapon]=amount;
    else{this.shieldDoublerUntil.set(unit.id,this.time+supply.duration);unit.shield=Math.max(unit.shield,unit.spec.shield*2);}
    this.emit({type:'supply',unit,text:supply.kind});
  }
  raiseBridge(){
    const facility=this.insideFacility,id=facility?.bridgeId;
    if(this.status!=='running'||facility?.facilityType!=='bridge-control'||!id)return false;
    const river=terrainRivers(this.mission.terrain).find(r=>r.bridgeId===id);
    if(!river||this.raisedBridges.has(id))return false;
    const bridge=riverFrameAtZ(river,river.bridgeZ),onBridge=(actor:Vec)=>{
      const dx=actor.x-bridge.x,dz=actor.z-bridge.z;
      return Math.abs(dx*bridge.tx+dz*bridge.tz)<=river.bridgeWidth/2&&Math.abs(dx*bridge.tz-dz*bridge.tx)<=river.width/2+9;
    };
    // Resolve occupants before completion; no ejection can evade the lifting deck.
    for(const unit of this.units)if(unit.alive&&onBridge(unit)&&!(canFlyAcrossRiver(unit.kind)&&unit.hoverHeight>0)){this.killVehicleCrew(unit);this.damage(unit,99999);}
    for(const soldier of this.soldiers)if(soldier.alive&&!isEmbarked(soldier)&&!soldier.insideFacility&&onBridge(soldier))this.damageSoldier(soldier,soldier.health,{x:soldier.x,y:1,z:soldier.z});
    if(!this.insideFacility&&!this.mounted&&!this.passenger&&onBridge(this.human))this.damage(null,this.humanHealth);
    this.raisedBridges.add(id);this.emit({type:'bridge-raised',facility});this.resolveObjectives();return true;
  }
  operateBridge(){
    const id=this.insideFacility?.bridgeId;
    if(!id)return false;
    if(!this.raisedBridges.has(id))return this.raiseBridge();
    if(this.status!=='running'||this.insideFacility?.facilityType!=='bridge-control'||!terrainRivers(this.mission.terrain).some(r=>r.bridgeId===id))return false;
    this.raisedBridges.delete(id);this.emit({type:'bridge-raised',facility:this.insideFacility,text:'lowered'});this.resolveObjectives();return true;
  }
  private companionPresent(personId:string){return this.units.some(u=>u.personId===personId)||this.soldiers.some(s=>s.personId===personId);}
  private companionAlive(personId:string){return this.units.some(u=>u.personId===personId&&u.alive&&u.pilot)||this.soldiers.some(s=>s.personId===personId&&s.alive&&!isEmbarked(s));}
  // A scripted casualty kills that person with the vehicle. Any earlier death loses the mission.
  private killCompanion(personId:string){
    this.scriptedCasualties.add(personId);
    for(const unit of this.units)if(unit.personId===personId&&unit.alive){this.killVehicleCrew(unit);this.damage(unit,99999);}
    for(const soldier of this.soldiers)if(soldier.personId===personId&&soldier.alive&&!isEmbarked(soldier))this.damageSoldier(soldier,soldier.health,{x:soldier.x,y:1,z:soldier.z});
  }
  private laserSightHeld(input:Input){
    const unit=this.mounted;if(!unit)return false;
    const held=[input.fire1,input.fire2,!!input.fire3,!!input.fire4];
    return held.some((down,index)=>down&&isLaser(unit.spec.weapons[index]??''));
  }
  // Holding a laser on the selected living facility paints it. Leaving the beam, the range, or the sight clears the time.
  private tickFacilityMarks(dt:number,input:Input){
    if(this.status!=='running')return;
    const paintingLaser=this.laserSightHeld(input);
    for(const objective of this.mission.objectives)if(objective.type==='mark-facility-casualty'&&!this.completedMarks.has(objective.id)){
      const facility=this.facilities.find(item=>item.id===objective.facilityId&&item.alive);
      const painting=!!facility&&paintingLaser&&this.selected===facility.id&&distance(this.player,facility)<=objective.range&&this.lineOfSight(this.player,facility,facility);
      const next=painting?(this.markHold.get(objective.id)??0)+dt:0;
      this.markHold.set(objective.id,next);
      if(next>=objective.holdSeconds&&this.companionAlive(objective.personId)){this.completedMarks.add(objective.id);this.killCompanion(objective.personId);}
    }
  }
  private resolveFacilityCasualties(){
    if(this.status!=='running')return;
    for(const objective of this.mission.objectives)if(objective.type==='destroy-facility-casualty'||objective.type==='mark-facility-casualty'){
      const alive=this.companionAlive(objective.personId);
      // completeOnDestroy finishes the same mark when that facility is already down and the person is still alive. It does not kill them. A death while the facility still stands loses, including when both are down in one update.
      if(objective.type==='mark-facility-casualty'&&objective.completeOnDestroy&&alive&&!this.completedMarks.has(objective.id)&&this.facilities.some(item=>item.id===objective.facilityId&&!item.alive))this.completedMarks.add(objective.id);
      if(!alive&&this.companionPresent(objective.personId)&&!this.scriptedCasualties.has(objective.personId)){this.status='lost';this.releaseGuidance('destroyed');this.emit({type:'lose'});return;}
      if(objective.type==='destroy-facility-casualty'){
        const down=objective.facilityIds.length>0&&objective.facilityIds.every(id=>this.facilities.some(f=>f.id===id&&!f.alive));
        if(down&&alive)this.killCompanion(objective.personId);
      }
    }
  }
  private resolveObjectives(){
    this.resolveFacilityCasualties();
    const states=this.objectiveStates;
    for(const objective of this.mission.objectives)if(objective.type==='escort-facility'&&!this.completedEscorts.has(objective.id)&&objective.afterObjectiveIds.every(id=>states.some(state=>state.id===id&&state.done))){
      const facility=this.facilities.find(f=>f.id===objective.facilityId&&f.alive),escort=this.units.find(u=>u.personId===objective.personId&&u.alive&&u.pilot)??this.soldiers.find(s=>s.personId===objective.personId&&s.alive&&!isEmbarked(s));
      if(facility&&escort&&distance(facility,escort)<=objective.radius)this.completedEscorts.add(objective.id);
    }
    for(const objective of this.objectiveStates)if(objective.type==='defend'&&objective.done)this.securedDefenses.add(objective.id);
    if(this.status==='running'&&this.mission.objectives.some(o=>o.type==='defend'&&!this.securedDefenses.has(o.id)&&o.targetIds.some(id=>!this.selectionTargets.some(t=>t.id===id&&t.alive))||o.type==='board-player'&&this.soldiers.some(s=>s.personId===o.personId&&!s.alive)||o.type==='meet-person'&&this.soldiers.some(s=>s.personId===o.personId&&!s.alive)||o.type==='escort-facility'&&!this.completedEscorts.has(o.id)&&(this.units.some(u=>u.personId===o.personId)||this.soldiers.some(s=>s.personId===o.personId))&&!this.units.some(u=>u.personId===o.personId&&u.alive&&u.pilot)&&!this.soldiers.some(s=>s.personId===o.personId&&s.alive))){this.status='lost';this.releaseGuidance('destroyed');this.emit({type:'lose'});}
    if(this.status==='running'&&this.mission.noCompanionCasualties&&this.mission.companions?.some(member=>this.soldiers.some(soldier=>soldier.personId===member.personId&&!soldier.alive))){this.status='lost';this.releaseGuidance('destroyed');this.emit({type:'lose'});}
    if(this.ionImpactAt!==null&&this.status==='running'&&!this.ionImpactSurvived){this.status='lost';this.releaseGuidance('destroyed');this.emit({type:'lose'});}
    const complete=this.mission.completionEnabled!==false&&this.objectiveStates.length>0&&this.objectiveStates.every(o=>o.optional||o.done);
    if(this.status!=='running'||!complete||this.bridgeEscapedAt!==null){this.completionStartedAt=null;return;}
    const configuredSequence=this.mission.completionSequence;
    const sequence=configuredSequence&&(!configuredSequence.whenFacilityDestroyedId||this.facilities.some(f=>f.id===configuredSequence.whenFacilityDestroyedId&&!f.alive))?configuredSequence:undefined;
    if(this.completionStartedAt===null){this.completionStartedAt=this.time;if(sequence)this.emit({type:'mission-radio',radioId:sequence.radioId});}
    if(sequence?.casualty&&this.time-this.completionStartedAt!>=sequence.casualty.after&&!this.scriptedCasualties.has(sequence.casualty.personId))this.killCompanion(sequence.casualty.personId);
    if(this.time-this.completionStartedAt>= (sequence?.delay??this.mission.completionDelay??0)){this.status='won';this.releaseGuidance('complete');this.emit({type:'win'});}
  }
  private deckAt(x:number,z:number){return deckAltitude(this.mission.terrain,x,z);}
  private launchFrom(height:number,yaw:number,x:number,z:number){const flight=launchFlight(height,yaw);flight.altitude+=deckAltitude(this.mission.terrain,x,z);return flight;}
  private applyDeckAltitude(){
    for(const unit of this.units){
      const deck=deckAltitude(this.mission.terrain,unit.x,unit.z),previous=this.deckUnder.get(unit.id)??0;
      if(unit.spec.category==='hovercraft')unit.hoverHeight+=deck-previous;
      else unit.hoverHeight=(unit.spec.hoverHeight??0)+deck;
      this.deckUnder.set(unit.id,deck);
    }
    for(const soldier of this.soldiers)soldier.ground=deckAltitude(this.mission.terrain,soldier.x,soldier.z);
  }
  tick(dt:number,input:Input){if(this.status!=='running')return;this.brakingUnits.clear();if(this.passenger)input={forward:false,back:false,left:false,right:false,boost:false,stop:false,fire1:input.fire1,fire2:input.fire2,fire3:input.fire3,fire4:input.fire4};dt=Math.min(dt,.05);this.time+=dt;const respawned=new Set<string>();for(const [id,readyAt] of this.pendingRespawns)if(this.time>=readyAt){const unit=this.units.find(candidate=>candidate.id===id&&!candidate.alive);if(unit){this.respawnVehicle(unit);respawned.add(id);}else this.pendingRespawns.delete(id);}
    for(const unit of this.units)if(unit.spec.category==='hovercraft'){unit.hoverHeight-=this.deckUnder.get(unit.id)??0;this.deckUnder.set(unit.id,0);const shape=VEHICLE_SHAPES[unit.kind],landed=-(unit.spec.height*.6+shape.hull.y-shape.hull.h/2),previousYaw=this.hoverYaw.get(unit.id),turning=previousYaw!==undefined&&Math.abs(angle(unit.yaw-previousYaw))>1e-4;this.hoverYaw.set(unit.id,unit.yaw);const moving=!unit.hoverDisabled&&(Math.abs(unit.speed)>.1||turning),goal=moving?unit.spec.hoverHeight??0:landed;unit.hoverHeight+=Math.sign(goal-unit.hoverHeight)*Math.min(Math.abs(goal-unit.hoverHeight),dt*1.5);}
    this.applyDeckAltitude();
    this.tickPickups();this.tickInfantrySorties();this.tickTowerCrewArrivals();this.tickVehicleLaunches();
    const fireDown=[input.fire1,input.fire2,!!input.fire3,!!input.fire4],firePressed=fireDown.map((down,i)=>down&&!this.fireHeld[i]);this.fireHeld=fireDown;
    for(const soldier of this.soldiers)if(soldier.insideFacility){const facility=this.facilities.find(f=>f.id===soldier.insideFacility);if(facility?.alive){soldier.x=facility.x;soldier.z=facility.z;}else if(soldier.alive){soldier.health=0;soldier.alive=false;}}
    for(const soldier of this.soldiers)if(soldier.boardingTarget){const carrier=this.units.find(u=>u.id===soldier.boardingTarget);if(!this.validBoarding(soldier,carrier))this.cancelBoarding(soldier);}
    const previousHuman={x:this.human.x,y:this.flight?.altitude??0,z:this.human.z},previousUnits=new Map(this.units.map(u=>[u.id,{x:u.x,z:u.z}]));for(const [id] of this.occupiedContacts){const unit=this.units.find(u=>u.id===id);if(this.mounted||this.passenger||!unit?.alive||!unit.pilot||this.friendlyVehicle(unit)&&!singleSeatHawk(unit.kind)||!this.passengerContact(unit,unit,previousHuman,previousHuman))this.occupiedContacts.delete(id);}this.updateFootCooldown(dt);const stopPressed=input.stop&&!this.stopHeld;this.stopHeld=input.stop;const centerPressed=!!input.center&&!this.centerHeld;this.centerHeld=!!input.center;if(this.selected&&!this.target)this.clearTarget();
    if(this.checkCrush(previousHuman,previousUnits))return;
    if(this.guidedMissileId!==null&&!this.guidedMissile)this.releaseGuidance('unavailable');
    const guiding=!!this.guidedMissile,manualAim=manualAimFor(this.mounted?.kind);
    const yawAxis=Number(input.right)-Number(input.left),pitchAxis=Number(!!input.lookUp)-Number(!!input.lookDown);
    let viewYawScale=0;
    if(guiding){this.yawKeyHeld=this.pitchKeyHeld=0;this.yawKeySign=this.pitchKeySign=0;if(centerPressed)this.releaseGuidance();else steerMissile(this.guidedMissile!, yawAxis*dt*VISOM_GUIDANCE.turnRate,(Number(!!input.lookUp||input.forward)-Number(!!input.lookDown||input.back))*dt*VISOM_GUIDANCE.turnRate);}
    else{const yawSign=Math.sign(yawAxis),pitchSign=Math.sign(pitchAxis);
      if(yawSign!==this.yawKeySign)this.yawKeyHeld=0;if(pitchSign!==this.pitchKeySign)this.pitchKeyHeld=0;
      this.yawKeySign=yawSign;this.pitchKeySign=pitchSign;
      viewYawScale=keyboardAimScale(this.yawKeyHeld);const pitchScale=keyboardAimScale(this.pitchKeyHeld);
      if(yawSign)this.yawKeyHeld+=dt;if(pitchSign)this.pitchKeyHeld+=dt;
      this.pitch=this.clampPlayerPitch(this.pitch+pitchAxis*dt*manualAim.pitch*pitchScale);
    if(centerPressed){this.pitch=0;this.tracking=false;this.emit({type:'center',unit:this.mounted??undefined});}}
    let u=this.mounted;const turn=yawAxis*dt*(u?(u.spec.category==='tower'?MANUAL_AIM.towerYaw:manualAim.vehicleYaw):MANUAL_AIM.infantryYaw)*viewYawScale;
    if(u){const fixed=u.spec.category==='tower'||u.spec.speed<=0,swivel=!!input.swivel&&u.spec.category!=='tower'&&u.spec.torsoLimit>0;if(!guiding){u.aimPitch=this.pitch;
      if(swivel&&!centerPressed){const limit=u.spec.torsoLimit;u.aim=limit>=Math.PI?u.aim+turn:u.yaw+Math.max(-limit,Math.min(limit,angle(u.aim-u.yaw)+turn));}
      else{if(u.spec.category!=='tower')u.yaw+=turn;u.aim+=turn;if(centerPressed||u.spec.torsoLimit===0)u.aim=u.yaw;}
      if(fixed)this.throttle=0;
      else if(input.stop){this.throttle=0;if(stopPressed)this.emit({type:'stop'});}
      else if(input.boost&&!input.swivel){if(this.throttle!==1)this.emit({type:'boost'});this.throttle=1;}
      else this.throttle=Math.max(-.35,Math.min(1,this.throttle+(Number(input.forward)-Number(input.back))*dt*.75));
      }
      if(fixed){this.throttle=0;this.speed=0;u.speed=0;}
      else{const desired=this.throttle*u.spec.speed*mobilityMultiplier(u.parts)/3.6;this.speed=accelerateSpeed(this.speed,desired,dt,u.kind);u.speed=this.speed;this.move(u,u.yaw,this.speed*dt);}
      if(!guiding){if(input.left||input.right||input.lookUp||input.lookDown)this.tracking=false;
      if(this.tracking){const t=this.target;if(t){const delta=angle(Math.atan2(t.x-u.x,t.z-u.z)-u.aim);const rate=u.spec.category==='tower'?MANUAL_AIM.towerTracking:1.3;this.aimBy(Math.max(-dt*rate,Math.min(dt*rate,delta)));this.pitch=this.clampPlayerPitch(this.pitch+Math.max(-dt,Math.min(dt,this.targetElevation(t)-this.pitch)));}}
      u.aimPitch=this.pitch;
    }}else if(!this.passenger&&!this.insideFacility){this.humanYaw+=turn;if(this.flight){this.speed=Math.hypot(this.flight.vx,this.flight.vz);this.flight=this.advanceFlight(this.human,this.flight,dt);}else{if(input.forward||input.back||input.boost){this.prone=false;this.kneeling=false;}if(input.stop){if(stopPressed&&this.throttle!==0)this.emit({type:'stop'});this.throttle=0;}
      else if(input.back)this.throttle=0;
      else if(input.boost){if(this.throttle!==1)this.emit({type:'boost'});this.throttle=1;}
      const direction=input.stop?0:this.throttle===1?1:Number(input.forward)-Number(input.back);
      const desired=direction*(this.throttle===1?infantryTopSpeed(this.mission.playerFaction):INFANTRY_MOVEMENT.walk);
      this.moveInfantry(this.human,this.humanYaw,desired,dt);this.board();}}
    u=this.mounted;
    if(u)for(const soldier of this.soldiers)this.crushSoldier(soldier,{x:soldier.x,y:soldier.flight?.altitude??0,z:soldier.z},previousUnits.get(u.id)??u);
    if(this.checkCrush(previousHuman,previousUnits))return;
    this.tickBridgeEncounter();
    const fireActor=u?.id??this.passenger?.id??'player';
    for(let i=0;i<fireDown.length;i++){if(!fireDown[i]){this.fireReleaseRequired[i]=false;this.fireRepeatAt[i]=0;}else if(this.fireActor!==undefined&&this.fireActor!==fireActor&&!firePressed[i])this.fireReleaseRequired[i]=true;}this.fireActor=fireActor;
    if(!guiding)for(let i=0;i<firePressed.length;i++){
      const weapon=u?.spec.weapons[i],rapidLaser=!!u&&!!weapon&&allowsLaserHoldFire(u.kind,weapon),charged=!weapon||!isLaser(weapon)||rapidLaser||u!.laserCharge>=1;
      if(!fireDown[i]||this.fireReleaseRequired[i]||!firePressed[i]&&(!charged||!rapidLaser&&this.time<this.fireRepeatAt[i]))continue;
      const before=this.events.length;this.fire(i+1);if(this.events.length>before)this.fireRepeatAt[i]=this.time+(weapon&&!isLaser(weapon)&&u?this.weaponInterval(u,weapon):HELD_TRIGGER_INTERVAL);
    }
    const bridgeRule=this.mission.bridgeEscape;
    if(bridgeRule&&this.bridgeEscapedAt===null&&this.raisedBridges.has(bridgeRule.bridgeId)){
      const river=terrainRivers(this.mission.terrain).find(item=>item.bridgeId===bridgeRule.bridgeId),bridge=river&&riverFrameAtZ(river,river.bridgeZ),runner=this.units.find(unit=>unit.id===bridgeRule.unitId);
      if(bridge&&(distance(this.player,bridge)<=bridgeRule.lowerRange||!!runner?.alive&&distance(runner,bridgeRule.approach)<=bridgeRule.lowerRange)){
        this.raisedBridges.delete(bridgeRule.bridgeId);this.emit({type:'bridge-raised',text:'lowered'});
      }
    }
    for(const unit of this.units){if(!unit.alive)continue;decayCooldowns(unit,dt);const spec=unit.spec,shieldCap=this.time<(this.shieldDoublerUntil.get(unit.id)??0)?spec.shield*2:spec.shield;unit.shield=Math.min(shieldCap,unit.shield);if(this.time-unit.lastHit>7&&this.unitPowered(unit)){unit.shield=Math.min(shieldCap,unit.shield+dt*1.5);unit.energy=Math.min(spec.energy,unit.energy+dt*4);}
      if(unit===u||respawned.has(unit.id))continue;if(!unit.pilot){this.aiFocus.delete(unit.id);this.coastVehicle(unit,dt);continue;}
      const wasAlert=unit.alert,respawning=this.mission.respawningUnits?.includes(unit.id)??false;
      if(respawning)unit.alert=true;
      const assault=this.mission.assaults?.find(a=>a.unitId===unit.id);
      const escape=this.mission.bridgeEscape;
      if(escape?.unitId===unit.id){
        if(this.bridgeEscapedAt!==null){this.coastVehicle(unit,dt);continue;}
        if(!this.bridgeEscapeStarted&&(escape.meetRange===undefined||distance(this.player,unit)<=escape.meetRange||this.bridgeCombatStarted))this.bridgeEscapeStarted=true;
        if(!this.bridgeEscapeStarted){this.coastVehicle(unit,dt);continue;}
        const playerTarget=this.mounted??this.passenger??null,playerDistance=distance(unit,this.player),canSeePlayer=this.bridgeCombatStarted&&this.humanHealth>0&&playerDistance<unit.spec.ai.detection&&this.attackVisible(unit,this.player);
        if(canSeePlayer){const bearing=Math.atan2(this.player.x-unit.x,this.player.z-unit.z),limit=unit.spec.torsoLimit,desiredAim=unit.yaw+Math.max(-limit,Math.min(limit,angle(bearing-unit.yaw)));
          unit.aim+=aiAimTurnStep(unit.kind,angle(desiredAim-unit.aim),dt);
          if(playerDistance<this.aiWeaponRange(unit)&&Math.abs(angle(unit.aim-bearing))<.12&&unit.cooldown<=0)this.fireAI(unit,playerTarget);
        }
        const goal=this.raisedBridges.has(escape.bridgeId)?escape.approach:escape.exit;
        this.followAlly(unit,goal,`bridge-escape:${escape.bridgeId}:${this.raisedBridges.has(escape.bridgeId)?'approach':'cross'}`,goal,dt);
        continue;
      }
      if(assault?.stopWhenBridgeRaisedId&&this.raisedBridges.has(assault.stopWhenBridgeRaisedId)){unit.alert=false;unit.speed=0;this.aiFocus.delete(unit.id);continue;}
      if(assault?.afterEliminateUnitId&&!this.eliminated(assault.afterEliminateUnitId)){this.coastVehicle(unit,dt);continue;}
      if(assault?.advanceTo&&!!assault.advanceAfterUnitIds?.length&&assault.advanceAfterUnitIds.every(id=>this.eliminated(id)&&(!assault.advanceAfterCrewsDefeated||!this.soldiers.some(soldier=>soldier.alive&&(soldier.originVehicleId??soldier.sourceVehicle)===id)))){unit.alert=false;this.aiFocus.delete(unit.id);if(this.claimHolding(unit)){unit.speed=0;continue;}this.followAlly(unit,assault.advanceTo,`advance:${unit.id}`,assault.advanceTo,dt);continue;}
      if(assault&&!this.assaultBegun(assault,unit)&&!this.activeAggressor(unit)){this.coastVehicle(unit,dt);continue;}
      if(assault?.holdAfterApproach&&distance(unit,this.player)<=spec.ai.stopDistance)this.assaultApproachesArrived.add(unit.id);
      const approachHeld=assault?.holdAfterApproach===true&&this.assaultApproachesArrived.has(unit.id);
      if(approachHeld)unit.speed=0;
      if(assault?.approachEvenIfFriendly&&unit.iff===this.iff){unit.alert=false;this.aiFocus.delete(unit.id);if(!approachHeld)this.followAlly(unit,this.player,`friendly-approach:${unit.id}`,this.player,dt);continue;}
      const assaultTarget=assault?this.selectionTargets.find(t=>t.id===assault.targetId&&t.alive&&t.iff!==unit.iff&&(!isVehicle(t)||t.pilot)):undefined;
      if(assaultTarget)unit.alert=true;
      this.activeAggressor(unit);
      if(this.mission.companions?.some(member=>member.personId===unit.personId)||this.mission.garrison?.includes(unit.id)){unit.alert=false;continue;}
      const opponent=unit.aggressorId&&unit.aggressorId!=='player'?this.combatTargets.find(candidate=>candidate.id===unit.aggressorId):undefined,retaliatingToPlayer=unit.aggressorId==='player';
      const disguise=this.facilityIffAcquired?this.mission.facilityIffDisguise:undefined;
      const exposedCompanion=disguise&&unit.iff===disguise.enemyIff?this.soldiers.filter(soldier=>soldier.alive&&!isEmbarked(soldier)&&soldier.iff!==unit.iff&&this.mission.companions?.some(member=>member.personId===soldier.personId)).sort((a,b)=>distance(unit,a)-distance(unit,b))[0]:undefined;
      const nearby=this.combatTargets.filter(candidate=>candidate!==unit&&candidate.alive&&candidate.iff!==unit.iff&&(!isVehicle(candidate)||candidate.pilot)&&distance(unit,candidate)<spec.ai.detection&&this.attackVisible(unit,candidate)).sort((a,b)=>distance(unit,a)-distance(unit,b))[0];
      const nearestHostile=respawning?this.combatTargets.filter(candidate=>candidate!==unit&&candidate.alive&&candidate.iff!==unit.iff&&(!isVehicle(candidate)||candidate.pilot)).sort((a,b)=>distance(unit,a)-distance(unit,b))[0]:undefined;
      const nearestPlayer=respawning&&this.isHostile(unit)&&this.humanHealth>0&&(!nearestHostile||distance(unit,this.player)<distance(unit,nearestHostile));
      const playerNearby=this.isHostile(unit)&&this.humanHealth>0&&distance(unit,this.player)<spec.ai.detection&&this.attackVisible(unit,this.player);
      const playerPursuit=unit.alert&&this.isHostile(unit)&&this.humanHealth>0&&distance(unit,this.player)<(spec.ai.pursuitRange??Infinity);
      if(!this.isHostile(unit)&&!opponent&&!retaliatingToPlayer&&!assaultTarget&&!exposedCompanion&&!nearby){unit.alert=false;this.aiFocus.delete(unit.id);this.coastVehicle(unit,dt);continue;}
      if(this.waitingForLure(unit)&&!unit.alert){this.aiFocus.delete(unit.id);this.coastVehicle(unit,dt);continue;}
      const hostile=!!opponent||retaliatingToPlayer||!!assaultTarget||!!exposedCompanion||!!nearby||playerNearby||playerPursuit||!!nearestHostile||!!nearestPlayer;if(!hostile){unit.alert=false;this.aiFocus.delete(unit.id);this.coastVehicle(unit,dt);continue;}
      const ramPlayer=this.shouldRamPlayer(unit),nearest=nearby&&(!playerNearby||distance(unit,nearby)<=distance(unit,this.player))?nearby:undefined;
      const target=respawning?(nearestPlayer?null:nearestHostile??null):ramPlayer?null:assault?.retaliateAfterHits&&retaliatingToPlayer?this.mounted??this.passenger??null:opponent??(retaliatingToPlayer?this.mounted??this.passenger:assaultTarget)??nearest??(playerNearby||playerPursuit?this.mounted??this.passenger:exposedCompanion)??exposedCompanion??null;
      if(assaultTarget&&assault?.retreatAt!==undefined&&assault.retreatToRange!==undefined&&this.time>=assault.retreatAt){
        const dx=unit.x-assaultTarget.x,dz=unit.z-assaultTarget.z,range=Math.hypot(dx,dz)||1;
        const destination={x:assaultTarget.x+dx/range*assault.retreatToRange,z:assaultTarget.z+dz/range*assault.retreatToRange};
        if(range<assault.retreatToRange-5)this.followAlly(unit,destination,`retreat:${unit.id}`,destination,dt);
        else this.coastVehicle(unit,dt);
        const bearing=Math.atan2(assaultTarget.x-unit.x,assaultTarget.z-unit.z),limit=spec.torsoLimit;
        const desiredAim=unit.yaw+Math.max(-limit,Math.min(limit,angle(bearing-unit.yaw)));
        unit.aim+=aiAimTurnStep(unit.kind,angle(desiredAim-unit.aim),dt);
        unit.aim=unit.yaw+Math.max(-limit,Math.min(limit,angle(unit.aim-unit.yaw)));
        if(range<spec.ai.detection&&this.attackVisible(unit,assaultTarget)&&Math.abs(angle(unit.aim-bearing))<.12&&unit.cooldown<=0)this.fireAI(unit,assaultTarget);
        continue;
      }
      const position=target??this.human,dist=distance(unit,position),sight=this.attackVisible(unit,position);
      if((target||playerNearby)&&dist<spec.ai.detection&&sight){unit.alert=true;if(position===this.player&&this.isHostile(unit)&&!this.playerDetectionAnnounced.has(unit.id)){this.playerDetectionAnnounced.add(unit.id);this.emit({type:'enemy-detected',unit});}}
      if(!unit.alert){this.aiFocus.delete(unit.id);continue;}
      if(!sight&&assaultTarget&&target===assaultTarget&&spec.category==='hovercraft'){this.followAlly(unit,assaultTarget,assault!.targetId,assaultTarget,dt);continue;}
      unit.phase+=dt;const bearing=Math.atan2(position.x-unit.x,position.z-unit.z);
      const rally=assault?.rally;if(rally&&distance(unit,rally)<=ASSAULT_RALLY_ARRIVE)this.rallyArrived.add(unit.id);
      const rallying=!!rally&&target===assaultTarget&&!this.rallyArrived.has(unit.id);
      if(this.confusedReturnFire.has(unit)){
        const advancing=!!assault?.retaliateOnFacilityHitId&&retaliatingToPlayer&&dist>spec.ai.stopDistance;
        const routed=advancing&&this.navigateEnemy(unit,position,target,dt);
        if(advancing&&!routed){
          unit.yaw+=aiTurnStep(unit.kind,angle(bearing-unit.yaw),dt,true);
          const desiredSpeed=spec.speed*mobilityMultiplier(unit.parts)/3.6;
          unit.speed=accelerateSpeed(unit.speed,desiredSpeed,dt,unit.kind);this.move(unit,unit.yaw,unit.speed*dt);
        }else if(!advancing)this.coastVehicle(unit,dt);
        if(spec.category!=='tower'&&(!advancing||routed))unit.yaw+=aiTurnStep(unit.kind,angle(bearing-unit.yaw),dt);
      }
      else if(rallying)this.followAlly(unit,rally,`rally:${unit.id}`,rally,dt);
      else{
      const fixedFirePosition=!assault?.holdAfterApproach&&!ramPlayer&&spec.torsoLimit===0&&(target||playerNearby||retaliatingToPlayer)&&dist>Math.max(25,spec.ai.stopDistance*.75)&&dist<Math.min(spec.ai.detection,120)&&this.clearAIShot(unit,{x:unit.x,y:unit.spec.height*.6,z:unit.z},{x:position.x,y:target?targetHeight(target):this.eyeHeight,z:position.z},target);
      if(fixedFirePosition){this.coastVehicle(unit,dt);unit.yaw+=aiTurnStep(unit.kind,angle(bearing-unit.yaw),dt);}
      let routed=approachHeld||!!fixedFirePosition;
      if(!routed&&!ramPlayer){
        if(assault?.holdAfterApproach){this.followAlly(unit,position,`approach:${unit.id}`,this.player,dt);routed=true;}
        else routed=this.navigateEnemy(unit,position,target,dt);
      }
      if(!routed){const strafe=unit.lured?0:spec.ai.keepMoving?spec.ai.strafe:Math.sin(unit.phase*.8)*spec.ai.strafe;
        const desired=bearing+(dist>95?strafe*.28:strafe);unit.yaw+=aiTurnStep(unit.kind,angle(desired-unit.yaw),dt,true);
        const holdingForVisom=this.waitingForLure(unit)&&unit.aggressorId===null,moving=ramPlayer||!holdingForVisom&&(dist>spec.ai.stopDistance||spec.ai.keepMoving),desiredSpeed=moving?spec.speed*mobilityMultiplier(unit.parts)/3.6:0;
        unit.speed=accelerateSpeed(unit.speed,desiredSpeed,dt,unit.kind);this.move(unit,unit.yaw,unit.speed*dt);
      }
      }
      const limit=spec.torsoLimit,desiredAim=unit.yaw+Math.max(-limit,Math.min(limit,angle(bearing-unit.yaw)));unit.aim+=aiAimTurnStep(unit.kind,angle(desiredAim-unit.aim),dt);unit.aim=unit.yaw+Math.max(-limit,Math.min(limit,angle(unit.aim-unit.yaw)));
      const focusId=target&&'id' in target?target.id:'player';
      if(!sight&&spec.ai.waitForClearShot)this.aiFocus.delete(unit.id);
      const settled=sight&&this.trackAiFocus(unit,focusId,wasAlert&&!(spec.ai.waitForClearShot&&!this.aiFocus.has(unit.id)));
      // Hovercraft detection is wider than a laser. Fire only inside the longest weapon, then keep closing.
      const reach=spec.category==='tower'?spec.ai.detection:spec.category==='hovercraft'?Math.min(spec.ai.detection,this.aiWeaponRange(unit)):180;
      if(!ramPlayer&&dist<reach&&sight&&Math.abs(angle(unit.aim-bearing))<.12&&settled){
        if(unit.cooldown<=0)this.fireAI(unit,target);
        const rapidSlot=this.rapidAISlot(unit,target);if(rapidSlot>=0)this.fireAI(unit,target,rapidSlot);
      }
    }
    this.tickAllies(dt);this.tickMines(previousHuman,previousUnits);if(this.status!=='running')return;this.tickMinefieldWarnings();this.tickMissionRadio();this.tickIonStrike();
    // Actual displacement includes coasting, reverse, AI movement and damaged legs.
    for(const unit of this.units){if(!unit.alive)continue;const weapon=unit.spec.weapons.find(isLaser);if(!weapon||!isLaser(weapon))continue;
      if(!this.unitPowered(unit)){unit.laserCharge=0;continue;}
      const moving=distance(unit,previousUnits.get(unit.id)??unit)>dt*.05,profile=this.weapons.lasers[weapon];
      unit.laserCharge=Math.min(1,unit.laserCharge+dt/profile.recharge*(moving?profile.movingRechargeFactor:1));
      if(unit.laserCharge===1&&this.laserRechargePending.delete(unit)&&unit===this.mounted)this.emit({type:'laser-ready',unit,weapon});
    }
    if(this.checkCrush(previousHuman,previousUnits))return;
    for(const unit of this.units){if(!unit.alive||!unit.pilot||unit===this.mounted||unit.spec.category==='hovercraft')continue;for(const soldier of this.soldiers){if(!soldier.alive||isEmbarked(soldier)||this.friendlyVehicle(unit)===this.friendlySoldier(soldier))continue;const point={x:soldier.x,y:soldier.flight?.altitude??0,z:soldier.z};if(sweptVehicleContact(unit,previousUnits.get(unit.id)??unit,point,point))this.damageSoldier(soldier,soldier.health,point,unit);}}
    this.advanceMissiles(dt);if(this.status!=='running')return;this.tickSoldiers(dt);
    if(this.passenger){if(!this.units.includes(this.passenger)||!this.passenger.alive)this.exitPassenger();else{this.human={x:this.passenger.x,z:this.passenger.z};this.speed=this.passenger.speed;}}
    for(const soldier of this.soldiers)if(soldier.passengerOf){const carrier=this.units.find(u=>u.id===soldier.passengerOf);if(carrier?.alive){soldier.x=carrier.x;soldier.z=carrier.z;}else if(carrier)this.exitPassenger(soldier);else soldier.passengerOf=undefined;}
    for(const soldier of this.soldiers)if(soldier.driverOf&&soldier.alive){const carrier=this.units.find(u=>u.id===soldier.driverOf);if(carrier?.alive&&carrier.pilot){soldier.x=carrier.x;soldier.z=carrier.z;soldier.iff=carrier.iff;}else{soldier.driverOf=undefined;soldier.flight=carrier?.spec.ejectionSeat===false?null:this.launchFrom(carrier?.spec.height??3,soldier.yaw,carrier?.x??soldier.x,carrier?.z??soldier.z);}}
    for(const objective of this.mission.objectives)if(objective.type==='meet-person'&&!this.metPersonObjectives.has(objective.id)){
      const person=this.soldiers.find(soldier=>soldier.personId===objective.personId&&soldier.alive&&!soldier.flight&&!isEmbarked(soldier));
      if(person&&distance(this.player,person)<=objective.range)this.metPersonObjectives.add(objective.id);
    }
    for(const waypoint of this.mission.waypoints)if(distance(this.player,waypoint)<waypoint.radius){if(!this.reachedWaypoints.has(waypoint.id)){this.reachedWaypoints.add(waypoint.id);this.waypoint=true;const next=this.guideReachedWaypoint(waypoint.id);this.emit({type:'waypoint',text:next===undefined?undefined:String(next)});}this.collectSupply(waypoint.id);}
    this.tickCompanionSabotage(dt);
    this.tickReinforcementTriggers();
    this.tickRendezvous();
    if(u&&u===this.mounted&&u.alive){const level=Math.min(...PARTS.map(part=>u.parts[part]))<=PART_DAMAGE_THRESHOLDS.critical?2:u.shield<u.spec.shield*.25?1:0,raised=level>this.warningLevel;if(raised)this.warningLevel=level;if(raised&&level===2)this.emit({type:'warning',unit:u,text:'ダメージクリティカル'});else if(this.pendingDamageWarning===u)this.emit({type:'warning',unit:u,text:'ダメージ'});else if(raised)this.emit({type:'warning',unit:u,text:'シールド低下、減速してください'});}this.pendingDamageWarning=null;
    this.tickFacilityMarks(dt,input);
    const escape=this.mission.bridgeEscape;
    if(escape){const runner=this.units.find(unit=>unit.id===escape.unitId);
      if(runner?.alive&&runner.pilot&&this.bridgeEscapedAt===null&&distance(runner,escape.exit)<=18){this.bridgeEscapedAt=this.time;this.raisedBridges.add(escape.bridgeId);this.emit({type:'bridge-raised'});}
      if(this.bridgeEscapedAt!==null&&this.time-this.bridgeEscapedAt>=escape.loseDelay){this.status='lost';this.lossReason='bridge-escaped';this.releaseGuidance('bridge-escaped');this.emit({type:'lose',text:'bridge-escaped'});return;}
    }
    this.tickSortieOccupation();if(this.status!=='running')return;
    this.resolveObjectives();
  }
}

// Earliest segment contact prevents fast missiles from crossing targets between frames.
export function segmentSphere(a:Point3,b:Point3,c:Point3,radius:number):number|null{
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const ox=a.x-c.x,oy=a.y-c.y,oz=a.z-c.z;
  const cc=ox*ox+oy*oy+oz*oz-radius*radius;if(cc<=0)return 0;
  const aa=dx*dx+dy*dy+dz*dz;if(aa===0)return null;
  const bb=2*(ox*dx+oy*dy+oz*dz),disc=bb*bb-4*aa*cc;if(disc<0)return null;
  const t=(-bb-Math.sqrt(disc))/(2*aa);return t>=0&&t<=1?t:null;
}
