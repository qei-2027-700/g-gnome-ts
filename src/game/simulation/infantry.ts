import type {AllyOrder} from './ally-orders.ts';
import type {Faction} from '../content/vehicles.ts';
// Boarding radius from the vehicle center; user-tuned prototype value.
export const BOARDING_DISTANCE=4;
export const INFANTRY_HIT_RADIUS=1;
export const PRONE_HIT_RADIUS=.35;
export const INFANTRY_AI_AIM_TOLERANCE=.06;
export const INFANTRY_AUTO_BOARD_DELAY=60;
export const INFANTRY_AUTO_BOARD_RANGE=120;
// User-tuned walking, ally walk and turn. full is the Union manual maximum and stays the default.
export const INFANTRY_MOVEMENT={walk:4.4,allyWalk:8,full:32/3.6,turn:2.8} as const;
// Manual maximum speeds. Boost uses the player's faction; walking stays the user-tuned value above.
export const INFANTRY_MAX_KPH={union:32,merc:28,darken:18,scorp:24} as const;
export function infantryTopSpeed(faction:Faction){return INFANTRY_MAX_KPH[faction]/3.6;}
export type Flight={altitude:number;vy:number;vx:number;vz:number};
export type Soldier={order?:AllyOrder|null;insideFacility?:string;velocity?:{x:number;z:number};driverOf?:string;passengerOf?:string;boardingTarget?:string;boardingRole?:'pilot'|'passenger';automaticBoarding?:boolean;destinationUnitId?:string;nonCombatant?:boolean;reclaimsVehicles?:boolean;combatIdleTime?:number;gashrObserveUntil?:number;prone?:boolean;id:string;iff:string;aggressorId:string|null;aggressorUntil:number;sourceVehicle:string;originVehicleId?:string;personId?:string;faction:Faction;x:number;z:number;yaw:number;health:number;alive:boolean;alert:boolean;cooldown:number;flight:Flight|null;ground?:number;gashrAmmo?:number};
export function launchFlight(height:number,yaw:number):Flight{return {altitude:height*.8,vy:9,vx:Math.cos(yaw)*4.5,vz:-Math.sin(yaw)*4.5};}

export const isEmbarked=(soldier:Soldier)=>!!(soldier.passengerOf||soldier.driverOf||soldier.insideFacility);
