export const LASER_RECHARGE_SECONDS=.55; // Provisional until measured against the original.
// Charge/range curves, movement penalty and firing intervals still need measurement.
// Provisional visible speed tiers in m/s. Weapon profiles choose a tier for every chassis using them.
export const LASER_SPEED_TIERS={slow:72,medium:90,fast:180} as const;
export const LASER_FLIGHT_SPEED=LASER_SPEED_TIERS.slow;
export const LASERS = {
  // Manual pp.41/57. Charge timing and the visible TAR12 bolt speed are provisional.
  TAR12:{range:500.5,minRange:50.05,recharge:1,movingRechargeFactor:.5,interval:1,energy:0,damage:10,speed:LASER_FLIGHT_SPEED},
  // Darken Tactical Defense HAWC card and W1 weapon table. Recharge and interval are provisional; visible bolt speed follows the other lasers.
  HOMP11:{range:635,minRange:62.5,recharge:1,movingRechargeFactor:.5,interval:.25,energy:3,damage:10,speed:LASER_FLIGHT_SPEED},
  GAUS20:{range:300,minRange:30,recharge:1.2,movingRechargeFactor:.5,interval:1.2,energy:6,damage:14,speed:LASER_SPEED_TIERS.medium},
  // Manual p.46: RUPP range/energy/armor damage. Charge timing and visible bolt speed are provisional.
  RUPP:{range:325,minRange:32.5,recharge:1,movingRechargeFactor:.5,interval:1,energy:2,damage:12,speed:LASER_FLIGHT_SPEED},
  // Manual p.57 lists 800 m range and 1000 m/s; current requested tuning widens range/hit width and slows flight.
  GAUS30:{range:1000,recharge:3.6,movingRechargeFactor:1,interval:2.8,energy:5,damage:28,speed:LASER_SPEED_TIERS.fast,hitPadding:1.5,chargeEffect:'damage'},
  P2MEC:{range:315,minRange:31.5,recharge:.8,movingRechargeFactor:.5,interval:.8,energy:2,damage:11,speed:LASER_FLIGHT_SPEED},
  // 3-2 Union AIP cockpit confirms the name; P2MEC values are provisional stand-ins.
  'ARC-M':{range:315,minRange:31.5,recharge:.8,movingRechargeFactor:.5,interval:.8,energy:2,damage:11,speed:LASER_FLIGHT_SPEED},
  'FIL-30': {range:220,minRange:22,recharge:LASER_RECHARGE_SECONDS,movingRechargeFactor:.5,interval:1,energy:2,damage:9,speed:LASER_FLIGHT_SPEED},
  CETI: {range:180,minRange:18,recharge:.7,movingRechargeFactor:.5,interval:.7,energy:2,damage:10,speed:LASER_FLIGHT_SPEED},
  // Scorp Assault cockpit reference confirms the LRIP name and green beam; performance remains provisional.
  LRIP: {range:800,minRange:80,recharge:.7,movingRechargeFactor:.5,interval:.6,energy:2,damage:10,speed:LASER_FLIGHT_SPEED},
  RAID: {range:180,minRange:18,recharge:.7,movingRechargeFactor:.5,interval:.7,energy:2,damage:10,speed:LASER_FLIGHT_SPEED},
} as const;
export type LaserWeapon = keyof typeof LASERS;
export const INFANTRY_WEAPONS={
  PRIF44:{range:80,damage:7,vehicleDamage:1,cooldown:.7,tracerSpeed:160},
  GASHR:{range:80,speed:60,cooldown:.8,ammo:5},
  // EGGER ballistics and capacity are provisional, pending original-game measurements.
  EGGER:{range:100,speed:60,cooldown:10,ammo:5},
} as const;
// Designator. On foot, a mission opts in with footWeapons.laserSite. Mounted, the vehicle lists LaserSite and the mission sets mountedLaserSite.
// This is not a vehicle laser profile. The 4-5 helmet frame shows the charge bar at 0. That frame is spent, not the charge at mission start.
// The recharge time is unmeasured. The 3-4 cockpit "1" is the same ready readout, not a round count.
export const INFANTRY_LASER_SITE={cooldown:1,displayName:'LaserSite'} as const;
// VISOM flight speed in m/s; lifetime below preserves the 1000 m range.
export const VISOM_SPEED=96;
// Provisional shared firing intervals; individual mission weapon overrides can replace them.
export const MACHINE_GUN_INTERVAL=.36;
export const MISSILE_INTERVAL=2;
// Manual p.46: PUG range/velocity/armor damage; radius and homing remain provisional.
export const MISSILES={
  PUG:{interval:MISSILE_INTERVAL,speed:100,damage:20,radius:.45,infantryBlastRadius:7,infantryBlastDamage:35,lifetime:625/700},
  HSSO:{interval:MISSILE_INTERVAL,speed:110,damage:18,radius:.5,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:600/110},
  CHUM:{interval:MISSILE_INTERVAL,speed:94,damage:18,radius:.45,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:425/94},
  SAG5T:{interval:MISSILE_INTERVAL,speed:110,damage:18,radius:.5,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:600/110},
  TCROCK:{interval:MISSILE_INTERVAL,speed:94,damage:18,radius:.45,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:425/94},
  SREM:{interval:MISSILE_INTERVAL,speed:110,damage:18,radius:.5,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:600/110},
  UNKPA:{interval:MISSILE_INTERVAL,speed:110,damage:18,radius:.5,infantryBlastRadius:5,infantryBlastDamage:28,lifetime:600/110},
  VISOM:{interval:MISSILE_INTERVAL,speed:VISOM_SPEED,damage:4,radius:.45,lifetime:1000/VISOM_SPEED}
};

export const MACHINE_GUNS={FLECH:{range:150,interval:.45,damage:3,infantryDamage:4.5},DASY:{range:180,interval:MACHINE_GUN_INTERVAL,damage:4,infantryDamage:6},TCREAP:{range:160,interval:MACHINE_GUN_INTERVAL,damage:3,infantryDamage:4.5,projectileSpeed:60},'3cREAP':{range:160,interval:.4,damage:3,infantryDamage:4.5,projectileSpeed:40},zWASP:{range:180,interval:MACHINE_GUN_INTERVAL,damage:3,infantryDamage:4.5,projectileSpeed:60}};
export type MachineGun=keyof typeof MACHINE_GUNS;
export type MissileWeapon=keyof typeof MISSILES;
// Mission loadout only. Not a flying laser and not a gun. See mountedLaserSite and footWeapons.laserSite.
export type DesignatorWeapon='LaserSite';
export type VehicleWeapon=LaserWeapon|MachineGun|MissileWeapon|DesignatorWeapon;
export function isDesignator(weapon:string):weapon is DesignatorWeapon{return weapon==='LaserSite';}
export type LaserSpec={hitPadding?:number;chargeEffect?:'damage';range:number;minRange?:number;recharge:number;movingRechargeFactor:number;interval:number;energy:number;damage:number;speed:number};
export type GunSpec={projectileSpeed?:number;infantryDamage?:number;range:number;interval:number;damage:number};
export type MissileSpec={interval:number;infantryBlastDamage?:number;infantryBlastRadius?:number;speed:number;damage:number;radius:number;lifetime:number};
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
 if(chassis==='merc-aip'||chassis==='union-aip'||chassis==='airborne-insurgent-platform')return 1;
 if(chassis==='scorp-asv'&&weapon==='zWASP')return 1; // Duplicate slots already denote the ASV's left and right guns.
 if(chassis==='merc-assault'&&weapon==='RUPP')return 2;
 if(chassis==='union-assault'&&weapon==='P2MEC')return 2;
 if(chassis==='scorp-assault'&&weapon==='LRIP')return 2;
 if(chassis==='union-sentry'&&weapon==='FIL-30')return 2;
 if(chassis==='darken-sentry'&&(weapon==='RUPP'||weapon==='CHUM'))return 2;
 if(chassis==='darken-tactical'&&(weapon==='HOMP11'||weapon==='DASY'))return 2;
 return (weapon in MACHINE_GUNS||chassis==='union-tactical'&&weapon==='P2MEC'||chassis==='scorp-sentry'&&weapon==='CETI'||chassis==='scorp-tactical'&&weapon==='RAID')?2:1;
}
export function weaponDisplayName(_chassis:string,weapon:string){return weapon;}
