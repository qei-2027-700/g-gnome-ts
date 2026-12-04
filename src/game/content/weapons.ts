export const LASER_RECHARGE_SECONDS=.55; // Provisional until measured against the original.
// Charge/range curves, movement penalty and firing intervals still need measurement.
// Provisional visible speed tiers in m/s. Weapon profiles choose a tier for every chassis using them.
export const LASER_SPEED_TIERS={slow:72,medium:90,fast:180} as const;
export const LASER_FLIGHT_SPEED=LASER_SPEED_TIERS.slow;
export const LASERS = {
  // Manual p.40: TAR12 lethality 14. Armor damage on that page is 18. The single vehicle-damage field stays 10. Charge timing and bolt speed are provisional.
  TAR12:{range:500.5,minRange:50.05,recharge:1,movingRechargeFactor:.5,interval:1,energy:0,damage:10,infantryDamage:14,speed:LASER_FLIGHT_SPEED},
  // Manual p.49: range 400 m, energy 0, lethality 12. Damage 10 is that page's shield-damage figure. Charge timing and bolt speed stay on the shared provisional laser curve.
  WART:{range:400,minRange:40,recharge:1,movingRechargeFactor:.5,interval:1,energy:0,damage:10,infantryDamage:12,speed:LASER_FLIGHT_SPEED},
  // Manual p.47: HOMP11 lethality 14. Recharge and interval are provisional; visible bolt speed follows the other lasers.
  HOMP11:{range:635,minRange:62.5,recharge:1,movingRechargeFactor:.5,interval:.25,energy:3,damage:10,infantryDamage:14,speed:LASER_FLIGHT_SPEED},
  // Manual p.57: GAUS20 lethality 65. Vehicle damage stays the existing 14.
  GAUS20:{range:300,minRange:30,recharge:1.2,movingRechargeFactor:.5,interval:1.2,energy:6,damage:14,infantryDamage:65,speed:LASER_SPEED_TIERS.medium},
  // Manual p.47: RUPP lethality 18. Range, energy and the vehicle-damage field stay as previously set. Charge timing and visible bolt speed are provisional.
  RUPP:{range:325,minRange:32.5,recharge:1,movingRechargeFactor:.5,interval:1,energy:2,damage:12,infantryDamage:18,speed:LASER_FLIGHT_SPEED},
  // Manual p.57: lethality 160. Requested tuning keeps range 1000, flight on the fast tier, and vehicle damage 28 scaled by charge.
  GAUS30:{range:1000,recharge:3.6,movingRechargeFactor:1,interval:2.8,energy:5,damage:28,infantryDamage:160,speed:LASER_SPEED_TIERS.fast,hitPadding:1.5,chargeEffect:'damage'},
  // Manual p.28: P2MEC lethality 18. Vehicle damage stays 11.
  P2MEC:{range:315,minRange:31.5,recharge:.8,movingRechargeFactor:.5,interval:.8,energy:2,damage:11,infantryDamage:18,speed:LASER_FLIGHT_SPEED},
  // Manual p.30 ARCM lethality 14. The 3-2 cockpit names this ARC-M. Range and vehicle damage remain the previous stand-in.
  'ARC-M':{range:315,minRange:31.5,recharge:.8,movingRechargeFactor:.5,interval:.8,energy:2,damage:11,infantryDamage:14,speed:LASER_FLIGHT_SPEED},
  // Manual p.27 FIl30 lethality 10. Range and vehicle damage stay the previous values.
  'FIL-30': {range:220,minRange:22,recharge:LASER_RECHARGE_SECONDS,movingRechargeFactor:.5,interval:1,energy:2,damage:9,infantryDamage:10,speed:LASER_FLIGHT_SPEED},
  // Manual p.38: CETI lethality 15.
  CETI: {range:180,minRange:18,recharge:.7,movingRechargeFactor:.5,interval:.7,energy:2,damage:10,infantryDamage:15,speed:LASER_FLIGHT_SPEED},
  // Manual p.38: LRIP lethality 18. Cockpit confirms the name and green beam. Range and vehicle damage stay provisional.
  LRIP: {range:800,minRange:80,recharge:.7,movingRechargeFactor:.5,interval:.6,energy:2,damage:10,infantryDamage:18,speed:LASER_FLIGHT_SPEED},
  // Manual p.38: RAID lethality 12.
  RAID: {range:180,minRange:18,recharge:.7,movingRechargeFactor:.5,interval:.7,energy:2,damage:10,infantryDamage:12,speed:LASER_FLIGHT_SPEED},
} as const;
export type LaserWeapon = keyof typeof LASERS;
export const INFANTRY_WEAPONS={
  // Manual p.58: lethality 8, armor damage 7. vehicleDamage 1 is the existing anti-vehicle figure, not the printed armor column.
  PRIF44:{range:80,damage:8,vehicleDamage:1,structureDamage:7,cooldown:.7,tracerSpeed:160},
  // Manual p.58: lethality 2. The gas effect stays; this number is not a health subtraction.
  GASHR:{range:80,speed:60,cooldown:.8,ammo:5,lethality:2},
  // EGGER ballistics and capacity are provisional. Manual p.58 lethality is 2. The crew-kill effect stays.
  EGGER:{range:100,speed:60,cooldown:10,ammo:5,lethality:2},
} as const;
// Designator. On foot, a mission opts in with footWeapons.laserSite. Mounted, the vehicle lists LaserSite and the mission sets mountedLaserSite.
// This is not a vehicle laser profile. The 4-5 helmet frame shows the charge bar at 0. That frame is spent, not the charge at mission start.
// The recharge time is unmeasured. The 3-4 cockpit "1" is the same ready readout, not a round count.
export const INFANTRY_LASER_SITE={cooldown:1,displayName:'LaserSite'} as const;
// VISOM flight speed in m/s; lifetime below preserves the 1000 m range.
export const VISOM_SPEED=96;
// Provisional shared firing intervals; individual mission weapon overrides can replace them.
export const MACHINE_GUN_INTERVAL=.36;
export const MACHINE_GUN_SLOW_INTERVAL=.6;
export const MISSILE_INTERVAL=2;
// Manual p.46: PUG range/velocity/armor damage; radius and homing remain provisional.
// lethality is the manual infantry column. A direct hit still kills. Vehicle damage and splash stay as they were.
export const MISSILES={
  PUG:{interval:MISSILE_INTERVAL,speed:100,damage:20,lethality:48,radius:.45,infantryBlastRadius:7,infantryBlastDamage:35,lifetime:625/700},
  HSSO:{interval:MISSILE_INTERVAL,speed:110,damage:18,lethality:20,radius:.5,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:600/110},
  CHUM:{interval:MISSILE_INTERVAL,speed:94,damage:18,lethality:44,radius:.45,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:425/94},
  SAG5T:{interval:MISSILE_INTERVAL,speed:110,damage:18,lethality:38,radius:.5,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:600/110},
  TCROCK:{interval:MISSILE_INTERVAL,speed:94,damage:18,lethality:24,radius:.45,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:425/94},
  SREM:{interval:MISSILE_INTERVAL,speed:110,damage:18,lethality:12,radius:.5,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:600/110},
  UNKPA:{interval:MISSILE_INTERVAL,speed:110,damage:18,lethality:20,radius:.5,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:600/110},
  VISOM:{interval:MISSILE_INTERVAL,speed:VISOM_SPEED,damage:4,lethality:38,radius:.45,lifetime:1000/VISOM_SPEED}
};

// infantryDamage is the manual lethality column. Vehicle damage stays the previous figure. 3cREAP is not in the manual; its 4.5 stays provisional.
export const MACHINE_GUNS={FLECH:{range:150,interval:MACHINE_GUN_SLOW_INTERVAL,damage:3,infantryDamage:6},DASY:{range:180,interval:MACHINE_GUN_SLOW_INTERVAL,damage:4,infantryDamage:9,projectileSpeed:40},TCREAP:{range:160,interval:MACHINE_GUN_INTERVAL,damage:3,infantryDamage:4,projectileSpeed:60},'3cREAP':{range:160,interval:MACHINE_GUN_INTERVAL,damage:3,infantryDamage:4.5,projectileSpeed:40},zWASP:{range:180,interval:MACHINE_GUN_INTERVAL,damage:3,infantryDamage:7,projectileSpeed:60},
 // Manual: High-caliber Riot-Suppression Machine Gun. Range 100 m, armor damage 1, lethality 10. Velocity 600 and the 37.5 m / 40-point radius are not implemented. Visible speed matches the other projectile guns.
 POPPR:{range:100,interval:MACHINE_GUN_INTERVAL,damage:1,infantryDamage:10,projectileSpeed:60}};
export type MachineGun=keyof typeof MACHINE_GUNS;
export type MissileWeapon=keyof typeof MISSILES;
// Mission loadout only. Not a flying laser and not a gun. See mountedLaserSite and footWeapons.laserSite.
export type DesignatorWeapon='LaserSite';
export type VehicleWeapon=LaserWeapon|MachineGun|MissileWeapon|DesignatorWeapon;
export function isDesignator(weapon:string):weapon is DesignatorWeapon{return weapon==='LaserSite';}
export type LaserSpec={hitPadding?:number;chargeEffect?:'damage';range:number;minRange?:number;recharge:number;movingRechargeFactor:number;interval:number;energy:number;damage:number;infantryDamage?:number;speed:number};
export type GunSpec={projectileSpeed?:number;infantryDamage?:number;range:number;interval:number;damage:number};
export type MissileSpec={interval:number;lethality?:number;infantryBlastDamage?:number;infantryBlastRadius?:number;speed:number;damage:number;radius:number;lifetime:number};
export type WeaponOverrides={lasers?:Partial<Record<LaserWeapon,Partial<LaserSpec>>>;guns?:Partial<Record<MachineGun,Partial<GunSpec>>>;missiles?:Partial<Record<MissileWeapon,Partial<MissileSpec>>>};
export function resolveWeapons(overrides:WeaponOverrides={}){
 const lasers=Object.fromEntries(Object.entries(LASERS).map(([id,p])=>[id,{...p,...overrides.lasers?.[id as LaserWeapon]}])) as Record<LaserWeapon,LaserSpec>;
 const guns=Object.fromEntries(Object.entries(MACHINE_GUNS).map(([id,p])=>[id,{...p,...overrides.guns?.[id as MachineGun]}])) as Record<MachineGun,GunSpec>;
 const missiles=Object.fromEntries(Object.entries(MISSILES).map(([id,p])=>[id,{...p,...overrides.missiles?.[id as MissileWeapon]}])) as Record<MissileWeapon,MissileSpec>;
 return {lasers,guns,missiles};
}

// Fixed-speed manual guidance; turn rate is provisional.
export const VISOM_GUIDANCE={turnRate:1.15,pitchLimit:1.15,fov:.85};

// Limited automatic guidance for ordinary missiles; seeker angles/rate are provisional.
export const MISSILE_HOMING={turnRate:.45,acquisitionCone:Math.PI/6,trackingCone:Math.PI/4};

// AI aim and seeker response are provisional tuning values; both sides share them.
export const AI_MISSILE_ACCURACY={
 ground:{yawSpread:.035,pitchSpread:.018,turnRate:.18,updateInterval:.35},
 airborne:{yawSpread:.14,pitchSpread:.09,turnRate:.045,updateInterval:.75},
};
// Scorp rocket tower guides SREM and UNKPA onto a target at or below this horizontal speed.
// Provisional threshold for "stopped"; moving targets keep the scattered aim above.
export const ROCKET_TOWER_STILL_SPEED=.75;

// User-confirmed laser-only hold-fire exceptions. Union Assault repeats P2MEC at its own interval.
export const LASER_HOLD_FIRE_HAWCS=['scorp-assault','darken-tactical','merc-assault','union-assault'] as const;
export function allowsLaserHoldFire(chassis:string,weapon:VehicleWeapon){return weapon in LASERS&&(LASER_HOLD_FIRE_HAWCS as readonly string[]).includes(chassis);}

// Provisional floor for repeating a held player trigger; manual weapon intervals remain authoritative.
export const HELD_TRIGGER_INTERVAL=.5;

export function weaponMountCount(chassis:string,weapon:string){
 if(chassis==='merc-aip'||chassis==='union-aip'||chassis==='darken-aip'||chassis==='scorp-aip'||chassis==='airborne-insurgent-platform')return 1;
 if(chassis==='scorp-asv'&&weapon==='zWASP')return 1; // Duplicate slots already denote the ASV's left and right guns.
 if(chassis==='merc-assault'&&weapon==='RUPP')return 2;
 if(chassis==='union-assault'&&weapon==='P2MEC')return 2;
 if(chassis==='scorp-assault'&&weapon==='LRIP')return 2;
 if(chassis==='union-sentry'&&weapon==='FIL-30')return 2;
 if(chassis==='darken-sentry'&&(weapon==='RUPP'||weapon==='CHUM'))return 2;
 if(chassis==='merc-sentry'&&weapon==='RAID')return 2;
 if(chassis==='darken-tactical'&&(weapon==='HOMP11'||weapon==='DASY'))return 2;
 if(chassis==='darken-asv')return 1; // Card: one CHUM and one DASY. DASY would otherwise count as a twin machine gun.
 if(chassis==='merc-asv'&&weapon==='zWASP')return 1; // Manual: one zWASP. It would otherwise count as a twin machine gun.
 return (weapon in MACHINE_GUNS||chassis==='union-tactical'&&weapon==='P2MEC'||chassis==='scorp-sentry'&&weapon==='CETI'||chassis==='scorp-tactical'&&weapon==='RAID')?2:1;
}
export function weaponDisplayName(_chassis:string,weapon:string){return weapon;}
