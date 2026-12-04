import type {
  MachineGun,VehicleWeapon
} from './weapons.ts';
export type Faction = 'union' | 'merc' | 'darken' | 'scorp';
// Fixed towers do not fire at targets inside this provisional close range.
export const TOWER_MINIMUM_ATTACK_RANGE=40;
export const MESON_TOWER_DOWN_PITCH_LIMIT=-.28; // Provisional original-game view limit.
// The Union card lists two identical TCROCK racks. Weaker homing on the second rack is a user rule, not a printed turn rate.
export const UNION_ROCKET_WEAK_HOMING_SCALE=.5;
export type VehicleSpec={
  missileHomingScale?:Partial<Record<VehicleWeapon,
  number>>;missileSlotHomingScale?:readonly (number|undefined)[];weaponIntervals?:Partial<Record<VehicleWeapon,number>>;weaponProjectileSpeeds?:Partial<Record<MachineGun,number>>;powerSupply?:'external';boardable?:boolean;ejectionSeat?:boolean;category?:'vehicle'|'tower'|'hovercraft';hoverHeight?:number;mineDetectorRange?:number;name:string;jp:string;faction:Faction;speed:number;shield:number;energy:number;armor:number;height:number;passengerCapacity:number;color:string;weapons:readonly VehicleWeapon[
  ];torsoLimit:number;voice:'young'|'solemn';initialAmmo:Partial<Record<VehicleWeapon,
number>>;ai:{
  minimumRange?:number;detection:number;pursuitRange?:number;waitForClearShot?:boolean;strafe:number;keepMoving:boolean;stopDistance:number;missileVolley:number
}
};
// A mission override names only the fields it changes. Unspecified ai fields stay on the vehicle.
export type VehicleOverride=Omit<Partial<VehicleSpec>,'ai'>&{ai?:Partial<VehicleSpec['ai']>};
type ShapeBox={w:number;h:number;d:number;x?:number;y:number;z:number};
// Dimensions are prototype metres in chassis-local coordinates.
export type VehicleShape={
 hull:ShapeBox;cockpit:ShapeBox;weapon:ShapeBox;legX:number;
 shoulder?:ShapeBox;upperLeg?:ShapeBox;brace?:ShapeBox;
 spider?:{hipX:number;hipY:number;hipZ:number;kneeX:number;kneeY:number;kneeZ:number;footX:number;footZ:number;upperWidth:number;lowerWidth:number;step:number;lift:number;kneeLift:number;sway:number;sideStep:number};
 track?:ShapeBox;chinWeapon?:ShapeBox;support?:ShapeBox;roof?:ShapeBox;gunHousing?:ShapeBox;leg?:ShapeBox;
 legScale?:{x:number;y:number;z:number};legHip?:number;
};
// Visual tuning, not measured original animation data.
type GaitProfile={stride:number;lift:number;lean:number;bounce:number};
type DriveProfile={idle:number;rev:number;harmonic:number;filter:number;volume:number;wave:'sine'|'triangle'};
type VehicleDefinition=VehicleSpec&{shape:VehicleShape;gait:GaitProfile;drive:DriveProfile};
export const MERC_TACTICAL_PALETTE={
  white:'#e1e8e7',
  blue:'#8fbcd0',
  gray:'#839296',
  black:'#11191d'
} as const;
export const SCORP_ASV_PALETTE={
  armor:'#d3d8d1',
  black:'#1a2020',
  metal:'#7c8987',
  green:'#1f6b58',
  ochre:'#a98b4f'
} as const;
// Screen samples from the Darken ASV card and the close front still. Not measured paint codes.
export const DARKEN_ASV_PALETTE={
  gold:'#c4a03c',
  goldDeep:'#8d6a24',
  track:'#8a8680',
  trackDark:'#2c2822',
  recess:'#1a1612'
} as const;
export const MERC_MESON_PALETTE={
  blue:'#183462',
  metal:'#b8c1c4',
  rim:'#606970',
  dark:'#11171c',
  red:'#973124'
} as const;
export const SCORP_TOWER_PALETTE={
  green:'#38856c',
  panel:'#4a967d',
  dark:'#182d26',
  metal:'#8c9390',
  ochre:'#b18138'
} as const;
// Approximate colors from the low-resolution Merc Rocket Tower reference card.
export const MERC_ROCKET_TOWER_PALETTE={
  navy:'#28365e',
  blue:'#40568a',
  metal:'#858782',
  pale:'#b2b1aa',
  red:'#a43b3b',
  dark:'#171b25'
} as const;
// Front card of the Darken rocket tower. Gold, gray and the blue base panel are sampled from that still.
export const DARKEN_ROCKET_PALETTE={
  gold:'#a56a34',
  goldDeep:'#7c4c22',
  metal:'#8d9092',
  recess:'#161311',
  blue:'#3c628f',
  pale:'#d2cdc2'
} as const;

const BASE_VEHICLES = {
  'union-sentry': {
    name:'Union Sentry HAWC',
    jp:'ユニオン軍 セントリー ホーク',
    faction:'union',
    speed:70,
    shield:35,
    energy:1600,
    armor:100,
    height:6.8,
    passengerCapacity:0,
    color:'#85898c',
    weapons:[
      'FLECH',
      'FIL-30'],
    torsoLimit:0,
    voice:'young',
    initialAmmo:{
      FLECH:400
    },
    ai:{
      detection:125,
      strafe:1.1,
      keepMoving:true,
      stopDistance:60,
      missileVolley:1
    },
    shape:{hull:{w:2.45,h:1.05,d:2.1,y:-.85,z:0},cockpit:{w:1.5,h:1.1,d:1.7,y:-.12,z:.5},weapon:{w:.5,h:.42,d:1.1,x:.65,y:-1.02,z:1.05},shoulder:{w:1.45,h:1.3,d:2.4,x:2.35,y:2.05,z:.05},legX:2.35,upperLeg:{w:.85,h:2.65,d:1.1,y:4.72,z:-.1},brace:{x:1.5,y:.9,z:-.15,w:1.7,h:2.2,d:.7}},
    gait:{stride:6.8,lift:.65,lean:.085,bounce:.10},
    drive:{idle:82,rev:65,harmonic:2.1,filter:360,volume:.035,wave:'sine'}
  },
  'darken-sentry': {
    ejectionSeat:true,
    name:'Darken Sentry HAWC',
    jp:'ダーケン軍 セントリー ホーク',
    faction:'darken',
    // Manual p.41 Talon. Mass 18 t has no field. Armor 84 stays provisional.
    speed:75,
    shield:60,
    energy:1000,
    armor:84,
    height:6.3,
    passengerCapacity:0,
    color:'#e0b03a',
    weapons:[
      'CHUM',
      'RUPP',
    ],
    torsoLimit:Math.PI/3,
    voice:'solemn',
    initialAmmo:{
      // Manual: 50 per rack. One trigger consumes two, so the shared counter holds both racks.
      CHUM:100
    },
    ai:{
      detection:125,
      strafe:1.1,
      keepMoving:true,
      stopDistance:60,
      missileVolley:2
    },
    // Manual p.41 Talon height is 6.3 m. The mesh stays the 6.9 m prototype and is not rescaled. legHip keeps the walk off height*0.5. The face fills most of the head; pods sit beside it. Legs are narrower than the hip.
    shape:{hull:{w:1.7,h:1.55,d:1.35,y:.16,z:.05},cockpit:{w:1.7,h:2.27,d:.95,y:1.345,z:.18},weapon:{w:.95,h:1.22,d:1.55,x:1.72,y:1.51,z:.12},legX:1.18,legHip:3.52,leg:{w:.95,h:4.85,d:.95,y:2.4,z:.06}},
    gait:{stride:6.8,lift:.65,lean:.085,bounce:.10},
    drive:{idle:82,rev:65,harmonic:2.1,filter:360,volume:.035,wave:'sine'}
  },
  // Manual p.22: Rampage is a separate chassis, not a Sentry paint variant.
  'union-tactical':{
    name:'Union Tactical Defense HAWC',
    jp:'ユニオン軍 タクティカル ディフェンス ホーク',
    faction:'union',
    speed:60,
    shield:36,
    energy:1200,
    armor:120,
    height:7.5,
    passengerCapacity:0,
    color:'#a5a098',
    weapons:[
      'P2MEC',
      'TCREAP',
      'TCROCK',
      'SAG5T',
    ],
    torsoLimit:Math.PI/3,
    voice:'young',
    initialAmmo:{
      TCREAP:300,
      TCROCK:10,
      SAG5T:26
    },
    ai:{
      detection:160,
      strafe:.7,
      keepMoving:false,
      stopDistance:65,
      missileVolley:1
    },
    // User-tuned leg proportions; keep the upper assembly and declared height unchanged.
    shape:{hull:{w:2.9,h:1.1,d:2.1,y:-.35,z:0},cockpit:{w:1.9,h:.82,d:1.35,y:1.58,z:.2},weapon:{w:1.7,h:1.3,d:2.6,x:2.65,y:1.5,z:.05},legX:2.2,legScale:{x:.82,y:1.1,z:.9},legHip:4.125,support:{w:1.65*.82,h:4.125,d:2.35*.9,y:4.125/2,z:.2*.9}},
    gait:{stride:7,lift:.65,lean:.06,bounce:.13},
    drive:{idle:72,rev:52,harmonic:2.5,filter:320,volume:.035,wave:'triangle'}
  },
  'merc-sentry': {
    ejectionSeat:false,
    name:'Merc Sentry HAWC',
    jp:'メルク軍 セントリー ホーク',
    faction:'merc',
    speed:85,
    shield:22,
    energy:1100,
    armor:84,
    height:6.9,
    passengerCapacity:0,
    color:'#17365f',
    weapons:[
      'RAID',
      'CHUM',
    ],
    torsoLimit:Math.PI/3,
    voice:'young',
    initialAmmo:{
      CHUM:25
    },
    ai:{
      detection:125,
      strafe:1.1,
      keepMoving:true,
      stopDistance:60,
      missileVolley:1
    },
    shape:{hull:{w:2.6,h:1.3,d:2.5,y:0,z:0},cockpit:{w:2.65,h:2.15,d:2.25,y:1.35,z:0},weapon:{w:1.3,h:1.05,d:2.9,x:2.05,y:.65,z:.3},legX:1.5},
    gait:{stride:7.6,lift:.85,lean:.12,bounce:.24},
    drive:{idle:110,rev:90,harmonic:2,filter:450,volume:.032,wave:'sine'}
  },
  'merc-tactical': {
    ejectionSeat:false,
    name:'Merc Tactical Defense HAWC',
    jp:'メルク軍 タクティカル ディフェンス ホーク',
    faction:'merc',
    speed:72,
    shield:50,
    energy:1700,
    armor:144,
    height:9.5,
    passengerCapacity:0,
    color:MERC_TACTICAL_PALETTE.white,
    // Manual p.51 Minotaur: two DASY at 300 each, two SAG5T racks at 40 each, one RAID.
    // DASY is one slot with mount count 2, so the shared counter is 600. The two SAG5T slots split 80 into 40 and 40.
    weapons:[
      'DASY',
      'SAG5T',
      'SAG5T',
      'RAID',
    ],
    torsoLimit:0,
    voice:'solemn',
    initialAmmo:{
      DASY:600,
      SAG5T:80,
    },
    ai:{
      detection:145,
      strafe:.9,
      keepMoving:false,
      stopDistance:60,
      missileVolley:2
    },
    shape:{hull:{w:2.6,h:1.25,d:2.3,y:-.45,z:0},cockpit:{w:2.65,h:1.85,d:1.95,y:1.4,z:.1},weapon:{w:1.25,h:1.25,d:2.1,x:2.65,y:2.05,z:.05},legX:1.6},
    gait:{stride:7.4,lift:2.15,lean:.105,bounce:.52},
    drive:{idle:62,rev:45,harmonic:2.8,filter:300,volume:.035,wave:'triangle'}
  },
  // Manual p.52: Venom's speed/shield/energy/height and standard armament. External geometry, armor, articulation and AI are provisional.
  'merc-assault':{
    ejectionSeat:false,
    name:'Merc Heavy Assault HAWC',
    jp:'メルク軍 アサルト ホーク',
    faction:'merc',
    speed:31.5,
    shield:70,
    energy:1800,
    armor:160,
    height:7.9,
    passengerCapacity:0,
    color:'#748b96',
    weapons:[
      'RUPP',
      'zWASP',
      'PUG',
      'VISOM'
    ],
    torsoLimit:Math.PI/3,
    voice:'solemn',
    initialAmmo:{
      zWASP:1000,
      PUG:20,
      VISOM:10,
    },
    ai:{
      detection:200,
      strafe:.3,
      keepMoving:false,
      stopDistance:100,
      missileVolley:1
    },
    // Side-reference prototype: low body and four raised, outward-splayed legs.
    shape:{hull:{w:3.2,h:1.25,d:5.8,y:-1.1,z:0},cockpit:{w:2.6,h:1.25,d:2.8,y:-.1,z:-.8},weapon:{w:.55,h:.5,d:2,x:1.8,y:-1.15,z:2.2},legX:4.8,spider:{hipX:1.25,hipY:3.8,hipZ:1.45,kneeX:3.7,kneeY:7.3,kneeZ:2.9,footX:4.8,footZ:3.8,upperWidth:.7,lowerWidth:.6,step:.65,lift:.95,kneeLift:.55,sway:.95,sideStep:1.1}},
    gait:{stride:4,lift:.25,lean:.03,bounce:.05},
    drive:{idle:58,rev:40,harmonic:2.8,filter:280,volume:.035,wave:'triangle'}
  },
  // ASV speed/shield/energy/height and ammunition follow manual pp.23 and 33.
  // Armor, colors, AI, firing profiles, pooling of twin racks/guns and three passenger seats are provisional.
  'union-asv':{
    name:'Union ASV',
    jp:'ユニオン軍 アーマードサポートビークル',
    faction:'union',
    speed:72,
    shield:30,
    energy:800,
    armor:100,
    height:3.1,
    passengerCapacity:3,
    color:'#85898c',
    weapons:[
      'TCREAP',
      'TCROCK',
    ],
    torsoLimit:Math.PI,
    voice:'young',
    initialAmmo:{
      TCREAP:300,
      TCROCK:60,
    },
    ai:{
      detection:200,
      strafe:0,
      keepMoving:false,
      stopDistance:60,
      missileVolley:1,
    },
    shape:{hull:{w:3.2,h:1.1,d:4.5,y:-.25,z:0},cockpit:{w:1.8,h:.85,d:2.2,y:.45,z:.1},weapon:{w:.6,h:.6,d:2.2,x:1.05,y:.65,z:.8},legX:1.85,track:{w:1.05,h:1.1,d:5.1,y:.65,z:0}},
    gait:{stride:5,lift:0,lean:0,bounce:0},
    drive:{idle:70,rev:50,harmonic:2.4,filter:320,volume:.035,wave:'triangle'}
  },
  'scorp-asv':{
    mineDetectorRange:120,
    name:'Scorp ASV',
    jp:'スコープ軍 アーマードサポートビークル',
    faction:'scorp',
    speed:64,
    shield:24,
    energy:1200,
    armor:100,
    height:4.2,
    passengerCapacity:3,
    color:SCORP_ASV_PALETTE.armor,
    weapons:[
      'zWASP',
      'zWASP',
      'SREM',
      'UNKPA',
    ],
    torsoLimit:Math.PI,
    voice:'solemn',
    initialAmmo:{
      zWASP:1600,
      SREM:20,
      UNKPA:10
    },
    ai:{
      detection:200,
      strafe:0,
      keepMoving:false,
      stopDistance:60,
      missileVolley:1
    },
    shape:{hull:{w:4.2,h:.95,d:3.5,y:-.55,z:0},cockpit:{w:2.1,h:.72,d:1.7,y:.5,z:.3},weapon:{w:.55,h:.36,d:1,x:.8,y:1.08,z:.35},legX:2.15,track:{w:1.65,h:1.85,d:5,y:1.05,z:0}},
    gait:{stride:5,lift:0,lean:0,bounce:0},
    drive:{idle:64,rev:45,harmonic:2.6,filter:300,volume:.035,wave:'triangle'}
  },
  // Manual pp.31-32: speed, shield, energy, height, weapon names and ammunition.
  // Geometry, armor, weapon performance, articulation and tower values are prototypes.
  'scorp-sentry':{
    name:'Scorp Sentry HAWC',
    jp:'スコープ軍 セントリー ホーク',
    faction:'scorp',
    speed:56.25,
    shield:42,
    energy:800,
    armor:100,
    height:6.3,
    passengerCapacity:0,
    color:'#c8c7c0',
    weapons:[
      'CETI',
      'zWASP',
      'SREM'
    ],
    torsoLimit:0,
    voice:'young',
    initialAmmo:{
      zWASP:400,
      SREM:20,
    },
    ai:{
      detection:300,
      strafe:.7,
      keepMoving:false,
      stopDistance:65,
      missileVolley:1
    },
    // Card front, full height 6.3 m = 1. Pale trapezoid chest, blue window on the upper face, gold arms at x 2 so paired CETI stays 4 m apart. leg.w is the open column's thickness. Metres are prototypes from that 3/4 view.
    shape:{hull:{w:2.5,h:2.42,d:1.12,y:1.21,z:0},cockpit:{w:2.2,h:1.12,d:.16,y:1.78,z:.58},weapon:{w:1.15,h:3.8,d:.7,x:2,y:.5,z:.22},legX:.62,legHip:3.95,leg:{w:.62,h:3.72,d:.55,y:2.09,z:0}},
    gait:{stride:6,lift:.6,lean:.06,bounce:.1},
    drive:{idle:78,rev:60,harmonic:2,filter:320,volume:.035,wave:'sine'}
  },
  'scorp-tactical':{
    name:'Scorp Tactical Defense HAWC',
    jp:'スコープ軍 タクティカル ディフェンス ホーク',
    faction:'scorp',
    speed:54,
    shield:48,
    energy:1700,
    armor:140,
    height:8.9,
    passengerCapacity:0,
    color:'#b18a42',
    weapons:[
      'RAID',
      'zWASP',
      'HSSO',
    ],
    torsoLimit:0,
    voice:'solemn',
    initialAmmo:{
      zWASP:1000,
      HSSO:15,
    },
    ai:{
      detection:350,
      strafe:.4,
      keepMoving:false,
      stopDistance:70,
      missileVolley:1
    },
    // 3-4 front and rear views: a narrow ochre center, small silver head, low hanging arms and slim separated legs. Metre dimensions remain prototypes.
    shape:{hull:{w:1.55,h:1.55,d:1.15,y:-.15,z:0},cockpit:{w:.92,h:.72,d:.85,y:1.23,z:.08},weapon:{w:.8,h:2.05,d:.85,x:1.52,y:.04,z:.12},legX:1.17,chinWeapon:{x:.55,y:-.05,z:1.7,w:.28,h:.28,d:1.2}},
    gait:{stride:7,lift:.65,lean:.05,bounce:.15},
    drive:{idle:64,rev:50,harmonic:2.5,filter:300,volume:.035,wave:'triangle'}
  },
  // Manual p.54: one GAUS30, fixed tower; dimensions and defensive values are provisional.
  // Manual p.53: Razor hovercraft. Hover gap, armor and AI remain provisional.
  // Manual p.51: WidowMaker. Armor and geometry remain provisional.
  'merc-cruiser':{
    ejectionSeat:false,
    name:'Merc Cruiser HAWC (WidowMaker)',
    jp:'メルク軍 ホーク クルーザー',
    faction:'merc',
    speed:45,
    shield:40,
    energy:1000,
    armor:140,
    height:12.4,
    passengerCapacity:0,
    color:'#87939e',
    weapons:[
      'FLECH',
      'GAUS20',
    ],
    torsoLimit:Math.PI,
    voice:'solemn',
    initialAmmo:{
      FLECH:300
    },
    ai:{
      detection:300,
      strafe:.3,
      keepMoving:false,
      stopDistance:90,
      missileVolley:1
    },
    shape:{hull:{w:2.4,h:2,d:2.8,y:1.4,z:0},cockpit:{w:2,h:2.6,d:2.4,y:3.2,z:0},weapon:{w:.6,h:.6,d:2.4,x:.9,y:2.6,z:1.3},legX:4.5,support:{w:.5,h:9,d:7,y:4.5,z:0}},
    gait:{stride:4,lift:.2,lean:.02,bounce:.02},
    drive:{idle:56,rev:35,harmonic:2.5,filter:280,volume:.035,wave:'triangle'}
  },
  'union-aip':{
    category:'hovercraft',
    // Provisional hover altitude. A stop uses the hull tip on the ground, not this value.
    hoverHeight:1.8,
    ejectionSeat:true,
    name:'Union Airborne Insurgence Platform',
    jp:'ユニオン軍 エアボーンインサージェンスプラットフォーム',
    faction:'union',
    // Manual p.24 Rapier: shield 20, energy 1900, height 2.7 m. The mesh stays the 3.7 m hull and is not rescaled.
    speed:100,
    shield:20,
    energy:1900,
    armor:80,
    height:2.7,
    // Three passenger seats besides the pilot. Provisional; the original count is unconfirmed.
    passengerCapacity:3,
    color:'#7890a4',
    // The 3-2 cockpit identifies both weapons; this loadout applies to every Union AIP.
    weapons:[
      'ARC-M',
      '3cREAP'],
    torsoLimit:Math.PI,
    voice:'young',
    initialAmmo:{'3cREAP':220},
    ai:{
      detection:650,
      strafe:.3,
      keepMoving:false,
      stopDistance:110,
      missileVolley:1
    },
    shape:{hull:{w:6.4,h:1.12,d:4.5,y:-.7,z:0},cockpit:{w:1.55,h:.82,d:2.25,y:.12,z:.45},weapon:{w:.42,h:.28,d:1.4,x:2.65,y:-.28,z:.35},legX:2.6,support:{w:.2,h:.2,d:.2,y:0,z:0}},
    gait:{stride:1,lift:0,lean:0,bounce:0},
    drive:{idle:110,rev:70,harmonic:2,filter:400,volume:.035,wave:'sine'}
  },
  'merc-aip':{
    category:'hovercraft',
    // Provisional cruise. Darken and Scorp AIP inherit it. The original altitude is unconfirmed.
    hoverHeight:1.8,
    ejectionSeat:false,
    name:'Merc Airborne Insurgence Platform (Razor)',
    jp:'メルク軍 エアボーンインサージェンスプラットフォーム',
    faction:'merc',
    speed:103.5,
    shield:18,
    energy:1400,
    armor:84,
    height:3.7,
    // Three passenger seats besides the pilot. Provisional; Darken and Scorp AIP inherit this cabin.
    passengerCapacity:3,
    color:'#386849',
    weapons:[
      'TAR12',
      'TCREAP',
      'DASY'],
    torsoLimit:Math.PI,
    voice:'young',
    initialAmmo:{
      TCREAP:500,
      DASY:510
    },
    ai:{
      detection:650,
      strafe:1,
      keepMoving:true,
      stopDistance:90,
      missileVolley:1
    },
    shape:{hull:{w:6,h:1.7,d:5,y:-.4,z:0},cockpit:{w:2.2,h:1.5,d:2.4,y:.7,z:.8},weapon:{w:.7,h:.7,d:2.7,x:2.4,y:.1,z:1},legX:2.6,support:{w:.2,h:.2,d:.2,y:0,z:0}},
    gait:{stride:1,lift:0,lean:0,bounce:0},
    drive:{idle:110,rev:70,harmonic:2,filter:400,volume:.035,wave:'sine'}
  },
  // Tower shield/armor raised from 60/180 to 120/360 (provisional; original values unconfirmed).
  'merc-meson-tower':{
    powerSupply:'external',
    ejectionSeat:true,
    category:'tower',
    name:'Merc Meson Guard Tower',
    jp:'ミーゾン ガードタワー',
    faction:'merc',
    speed:0,
    shield:120,
    energy:1200,
    armor:360,
    height:12,
    passengerCapacity:1,
    color:MERC_MESON_PALETTE.blue,
    weapons:[
      'GAUS30'],
    torsoLimit:Math.PI,
    voice:'solemn',
    initialAmmo:{
    },
    ai:{
      minimumRange:0,
      detection:1000,
      strafe:0,
      keepMoving:false,
      stopDistance:0,
      missileVolley:1
    },
    shape:{hull:{w:4.4,h:6.1,d:4.4,y:-4.15,z:0},cockpit:{w:6.8,h:4,d:6.4,y:.9,z:0},roof:{w:4.2,h:.9,d:3.8,y:3.35,z:-.35},weapon:{w:.36,h:.28,d:2.4,x:0,y:3.55,z:2.5},legX:0,support:{w:4.6,h:.3,d:4.6,y:.15,z:0}},
    gait:{stride:1,lift:0,lean:0,bounce:0},
    drive:{idle:0,rev:0,harmonic:1,filter:300,volume:0,wave:'sine'}
  },
  'scorp-meson-tower':{
    powerSupply:'external',
    ejectionSeat:true,
    category:'tower',
    name:'Scorp Meson Guard Tower',
    jp:'ミーゾン ガードタワー',
    faction:'scorp',
    speed:0,
    shield:120,
    energy:1200,
    armor:360,
    height:12,
    passengerCapacity:1,
    color:SCORP_TOWER_PALETTE.green,
    weapons:[
      'GAUS30'],
    torsoLimit:Math.PI,
    voice:'solemn',
    initialAmmo:{
    },
    ai:{
      minimumRange:0,
      detection:1000,
      strafe:0,
      keepMoving:false,
      stopDistance:0,
      missileVolley:1
    },
    shape:{hull:{w:5.4,h:9.6,d:5.4,y:-2.4,z:0},cockpit:{w:6.8,h:1.3,d:6.7,y:3.2,z:0},weapon:{w:.32,h:.24,d:4.6,x:0,y:4.5,z:2.8},legX:2.8,support:{w:3.4,h:5.6,d:7,y:2.8,z:0}},
    gait:{stride:1,lift:0,lean:0,bounce:0},
    drive:{idle:0,rev:0,harmonic:1,filter:300,volume:0,wave:'sine'}
  },
  'scorp-rocket-tower':{
    category:'tower',
    name:'Scorp Rocket Tower',
    jp:'ロケットタワー',
    faction:'scorp',
    speed:0,
    shield:120,
    energy:1200,
    armor:360,
    height:12,
    passengerCapacity:1,
    color:SCORP_TOWER_PALETTE.green,
    weapons:[
      'SREM',
      'UNKPA'],
    torsoLimit:Math.PI,
    voice:'solemn',
    initialAmmo:{
      SREM:100,
      UNKPA:30
    },
    missileHomingScale:{
      UNKPA:1.2
    },
    ai:{
      minimumRange:TOWER_MINIMUM_ATTACK_RANGE,
      detection:400,
      strafe:0,
      keepMoving:false,
      stopDistance:0,
      missileVolley:2
    },
    shape:{hull:{w:5.4,h:9.6,d:5.4,y:-2.4,z:0},cockpit:{w:8,h:2.4,d:8,y:3.6,z:0},weapon:{w:1.2,h:2.1,d:3.2,x:2.5,y:1.15,z:0},legX:2.8,support:{w:3.4,h:5.6,d:7,y:2.8,z:0}},
    gait:{stride:1,lift:0,lean:0,bounce:0},
    drive:{idle:0,rev:0,harmonic:1,filter:300,volume:0,wave:'sine'}
  },
  'scorp-popup-turret':{
    category:'tower',boardable:false,ejectionSeat:false,
    name:'Scorp Pop-up Turret',jp:'ポップアップタレット',faction:'scorp',
    speed:0,shield:15,energy:0,armor:75,height:3,passengerCapacity:0,
    color:SCORP_TOWER_PALETTE.green,weapons:['TCREAP'],torsoLimit:Math.PI,
    voice:'solemn',initialAmmo:{TCREAP:300},
    ai:{minimumRange:0,detection:70,strafe:0,keepMoving:false,stopDistance:0,missileVolley:1},
    shape:{hull:{w:3.4,h:1.2,d:3.4,y:-1,z:0},cockpit:{w:2.6,h:.65,d:2.6,y:.25,z:0},weapon:{w:.4,h:.4,d:2.1,x:0,y:.3,z:1.2},legX:0},
    gait:{stride:1,lift:0,lean:0,bounce:0},drive:{idle:0,rev:0,harmonic:1,filter:300,volume:0,wave:'sine'}
  },
} as const satisfies Record<string,VehicleDefinition>;
// Chassis and loadouts are provisional until the original Darken variants are measured.
// Resting nose-down pitch from the close side view. Positive rotation.x matches gait lean.
// Thigh and shin lengths are prototype ratios with torso width 1. Positive rotation.x
// swings a limb toward world -Z, so the positive rest step places both feet ahead of the high hip.
export const DARKEN_TACTICAL_HUNCH=1.3;
export const DARKEN_TACTICAL_TORSO_Y=3.69;
export const DARKEN_TACTICAL_HIP_Y=3.45;
export const DARKEN_TACTICAL_HIP_Z=-.55;
export const DARKEN_TACTICAL_THIGH=2.3;
export const DARKEN_TACTICAL_SHIN=2.4;
export const DARKEN_TACTICAL_REST_STEP=.65;
export const SCORP_TACTICAL_THIGH=2.75;
export const SCORP_TACTICAL_SHIN=2.55;
export const SCORP_TACTICAL_REST_STEP=.75;
// Card front: the waist sits high and the legs run most of the 6.3 m height. Lengths match shape.legHip 3.95.
// SPLAY is the outward hip roll. The gait divides the vertical step by cos(SPLAY) so a stopped sole still meets the ground.
export const SCORP_SENTRY_THIGH=1.96;
export const SCORP_SENTRY_SHIN=1.94;
export const SCORP_SENTRY_SPLAY=.24;
export function pitchDarkenTactical(localY:number,localZ:number){
 const c=Math.cos(DARKEN_TACTICAL_HUNCH),s=Math.sin(DARKEN_TACTICAL_HUNCH);
 return {y:DARKEN_TACTICAL_TORSO_Y+localY*c-localZ*s,z:localY*s+localZ*c};
}
export const VEHICLES={...BASE_VEHICLES,
  'union-asv':{...BASE_VEHICLES['union-asv'],weaponProjectileSpeeds:{TCREAP:90}},
 // The Union card shows a square gray tower with red corner rails and paired rocket racks.
 // Chassis dimensions and combat values remain provisional until measured from gameplay.
 'union-rocket-tower':{...BASE_VEHICLES['scorp-rocket-tower'],name:'Union Rocket Tower',jp:'ユニオン軍 ロケットタワー',faction:'union',color:'#aeb2ae',
  weapons:['TCROCK','TCROCK'],initialAmmo:{TCROCK:120},missileHomingScale:{},missileSlotHomingScale:[undefined,UNION_ROCKET_WEAK_HOMING_SCALE],
  shape:{hull:{w:5.4,h:9.6,d:5.4,y:-2.4,z:0},cockpit:{w:6.2,h:2.5,d:5.8,y:3.2,z:0},weapon:{w:1.1,h:2.1,d:2.8,x:2.45,y:1.15,z:0},legX:2.8,support:{w:3.4,h:5.6,d:7,y:2.8,z:0}}},
 // Front card: a gold tower that flares to the ground, with a pyramid cap and a 3x3 port block on the upper right.
 // Height stays the 12 m tower prototype. Widths are ratios of that height. Depth is not on the card.
 // Manual p.44: up to 100 CHUM, self-contained power. Shield, armor, energy, the 12 m height and volley 2 stay the inherited tower provisional values.
 'darken-rocket-tower':{...BASE_VEHICLES['scorp-rocket-tower'],name:'Darken Rocket Tower',jp:'ダーケン軍 ロケットタワー',faction:'darken',color:DARKEN_ROCKET_PALETTE.gold,
  weapons:['CHUM'],initialAmmo:{CHUM:100},missileHomingScale:{},
  shape:{hull:{w:9.1,h:8.9,d:5.6,y:-2.65,z:0},cockpit:{w:4.6,h:3.2,d:2.9,y:3.3,z:0},weapon:{w:1.75,h:1.55,d:.45,x:-.67,y:3.1,z:1.22},legX:3.2,support:{w:1.6,h:1.1,d:2.2,y:-6.65,z:0}}},
 // Union meson card: the same square tower, without rocket racks. One roof cannon and a small mid-face block.
 // GAUS30, external power, armor and the 12 m height stay the Scorp meson provisional values. Depth and the rear are not on the card.
 'union-meson-tower':{...BASE_VEHICLES['scorp-meson-tower'],name:'Union Meson Guard Tower',jp:'ユニオン軍 ミーゾン ガードタワー',faction:'union',color:'#aeb2ae',
  shape:{hull:{w:5.4,h:9.6,d:5.4,y:-2.4,z:0},cockpit:{w:6.2,h:2.5,d:5.8,y:3.2,z:0},weapon:{w:1.35,h:.62,d:1.75,x:0,y:4.17,z:.55},legX:2.8,support:{w:3.4,h:5.6,d:7,y:2.8,z:0}}},
 // Four meson towers: merc, darken, scorp, union. Darken stats and the exterior mesh stay the Merc provisional values until a Darken card is measured.
 'darken-meson-tower':{...BASE_VEHICLES['merc-meson-tower'],name:'Darken Meson Guard Tower',jp:'ダーケン軍 ミーゾン・ガードタワー',faction:'darken',color:'#a6522b'},
 // Rear view, torso width = 1. Pods are 1.15 wide at x 2.05, so the inner gap is about 2.95. The head sits on the rear top of the dark center. Metres use the 7.9 m card height as a prototype scale.
 'darken-tactical':{...BASE_VEHICLES['merc-tactical'],ejectionSeat:true,name:'Darken Tactical Defense HAWC',jp:'ダーケン軍 タクティカル ディフェンス ホーク',faction:'darken',speed:67.5,shield:50,energy:1500,height:7.9,color:'#a77d26',weapons:['HOMP11','DASY'],weaponIntervals:{HOMP11:.4},initialAmmo:{DASY:400},gait:{...BASE_VEHICLES['merc-tactical'].gait,lean:0},shape:{hull:{w:1.05,h:1.8,d:1.05,y:.4,z:.05},cockpit:{w:.58,h:.46,d:.5,y:1.44,z:-.37},weapon:{w:1.15,h:1.25,d:1.95,x:1.5,y:.7,z:.35},legX:1.5,legHip:DARKEN_TACTICAL_HIP_Y,leg:{w:1.15,h:3.5,d:3.4,y:1.75,z:.85}}},
 // LAB front: height 3.8 m, full width 1.175 of that height. Roof is 0.27 of the width.
 // The wedge stops at the track tops, 0.44 down, at 0.80 of the width. Tracks are the outer edge below that.
 // Depth, the rear and the barrel length are not on that still.
 // Card: 68 km/h, shield 35, energy 1300, one CHUM (30) and one DASY (400). Weight 6.2 t has no field. Armor stays the inherited provisional 100.
 'darken-asv':{...BASE_VEHICLES['union-asv'],name:'Darken ASV',jp:'ダーケン軍 アーマードサポートビークル',faction:'darken',speed:68,shield:35,energy:1300,height:3.8,color:DARKEN_ASV_PALETTE.gold,
  weapons:['CHUM','DASY'],initialAmmo:{CHUM:30,DASY:400},
  shape:{hull:{w:3.58,h:1.36,d:4.15,y:.52,z:.05},cockpit:{w:1.2,h:.3,d:1.9,y:1.37,z:.05},weapon:{w:.22,h:.18,d:.7,x:.2,y:.4,z:1.55},legX:1.74,track:{w:.98,h:2.06,d:5.15,y:1.09,z:.08}}},
 // Manual p.43 (Vulture): 95 km/h, shield 25, energy 1600, height 2.9 m, one WART and one DASY with 200 rounds.
 // Mass 3.4 t has no field. Armor, the Merc hull, and the shared 1.8 m hover stay provisional.
 'darken-aip':{...BASE_VEHICLES['merc-aip'],ejectionSeat:true,name:'Darken AIP',jp:'ダーケン軍 エアボーンインサージェンスプラットフォーム',faction:'darken',speed:95,shield:25,energy:1600,height:2.9,color:'#a6522b',weapons:['WART','DASY'],initialAmmo:{DASY:200}},
 // Manual p.33 Wasp: 90 km/h, shield 24, energy 1500, height 3.7 m, one TAR12 and one zWASP with 200 rounds.
 // Hover 1.8 m, armor and the Merc hull stay provisional. Ejection stays on for this faction.
 'scorp-aip':{...BASE_VEHICLES['merc-aip'],ejectionSeat:true,name:'Scorp AIP',jp:'スコープ軍 エアボーンインサージェンスプラットフォーム',faction:'scorp',speed:90,shield:24,energy:1500,height:3.7,color:'#548565',weapons:['TAR12','zWASP'],initialAmmo:{zWASP:200}},
 // Manual p.32: Scorpion speed, shield, energy and height. zWASP is 1000 each, stored as 2000 on the twin mount. SREM is 30. HSSO stays off the four cockpit slots. Armor is not on the card and stays the provisional 160.
 // Hull, canopy and gun origins drop by (8.6-7.9)*0.6 so the photo-matched body stays on the legs.
 'scorp-assault':{...BASE_VEHICLES['merc-assault'],ejectionSeat:true,name:'Scorp Assault HAWC',jp:'スコープ軍 アサルト ホーク',faction:'scorp',speed:30,shield:72,energy:1900,height:8.6,color:'#4b795e',weapons:['zWASP','LRIP','VISOM','SREM'],weaponIntervals:{LRIP:.5},initialAmmo:{zWASP:2000,VISOM:20,SREM:30},ai:{...BASE_VEHICLES['merc-assault'].ai,detection:450},
  shape:{hull:{w:2.45,h:1.25,d:5.6,y:-1.92,z:.5},cockpit:{w:1.55,h:.9,d:4.7,y:-1.37,z:1.9},weapon:{w:.48,h:.52,d:1.8,x:.35,y:.33,z:-1.25},legX:3.2,spider:{hipX:1.2,hipY:3.45,hipZ:1.65,kneeX:2.7,kneeY:5.15,kneeZ:2.35,footX:3.2,footZ:2.9,upperWidth:.38,lowerWidth:.25,step:.55,lift:.75,kneeLift:.3,sway:.38,sideStep:.35}}},
 // Manual Union Heavy Assault HAWC (Lion): 90 km/h, shield 90, energy 2200, height 14.7 m, mass 57 t. Armor is not on the card.
 // Behind view: a low central chassis between legs that drop from the outer corners. The gray waist is wider and shorter than the first box. Side length stays long. Guns sit under the jaw. The walk is a provisional four-beat beast gait. Metres and armor 240 are provisional.
 'union-assault':{
  name:'Union Assault HAWC',jp:'ユニオン軍 アサルト ホーク',faction:'union',
  speed:90,shield:90,energy:2200,armor:240,height:14.7,passengerCapacity:0,color:'#c8cbc4',
  weapons:['P2MEC','TCREAP','VISOM','TCROCK'],weaponIntervals:{P2MEC:.6,TCREAP:.5},torsoLimit:Math.PI/3,voice:'solemn',
  initialAmmo:{TCREAP:3000,VISOM:30,TCROCK:50},
  ai:{detection:220,strafe:.2,keepMoving:false,stopDistance:120,missileVolley:1},
  shape:{hull:{w:9,h:2.4,d:10.6,y:2.38,z:-.3},cockpit:{w:3.2,h:1.7,d:3.2,y:2.4,z:5.3},weapon:{w:.5,h:.38,d:1.7,x:.95,y:1.05,z:6.3},legX:4.65,spider:{hipX:4.35,hipY:9.85,hipZ:3.2,kneeX:4.5,kneeY:5.2,kneeZ:3.35,footX:4.65,footZ:3.6,upperWidth:1.45,lowerWidth:.78,step:1.2,lift:2.2,kneeLift:.26,sway:0,sideStep:0}},
  gait:{stride:8.5,lift:.2,lean:0,bounce:.04},
  drive:{idle:48,rev:32,harmonic:2.2,filter:220,volume:.04,wave:'triangle'}
 },
 // Manual p.52 (Legionnaire): 90 km/h, shield 25, energy 1200, height 4.1 m, one CHUM (40) and one zWASP (500).
 // Mass 12 t has no field. Armor 100 and three passenger seats stay the Union ASV provisional values.
 // The mesh is the Union ASV hull tinted #727c8c. Height lifts the torso (height*0.6) and does not rescale that hull.
 'merc-asv':{...BASE_VEHICLES['union-asv'],ejectionSeat:false,name:'Merc ASV',jp:'メルク軍 アーマードサポートビークル',faction:'merc',speed:90,shield:25,energy:1200,height:4.1,color:'#727c8c',
  weapons:['CHUM','zWASP'],initialAmmo:{CHUM:40,zWASP:500}},
 // Manual p.54: CHUM and UNKPA with a self-contained power supply. The card shows a blue bowl, flared gray pedestal and one upper rack.
 // Tube count and depth are unclear; the eight visible ports, dimensions and silhouette proportions are provisional.
 // Ammo 50/50, shield 120, armor 360, energy 1200, height 12 and volley 2 stay provisional. The Scorp tower's UNKPA homing scale is not copied.
 'merc-rocket-tower':{...BASE_VEHICLES['scorp-rocket-tower'],ejectionSeat:true,name:'Merc Rocket Tower',jp:'メルク軍 ロケットタワー',faction:'merc',color:'#727c8c',
  weapons:['CHUM','UNKPA'],initialAmmo:{CHUM:50,UNKPA:50},missileHomingScale:{},
  shape:{hull:{w:4.8,h:8.4,d:4.6,y:-2.2,z:0},cockpit:{w:5.4,h:3,d:4.5,y:2,z:0},weapon:{w:1.55,h:1.7,d:.9,x:1,y:3.8,z:2.05},legX:1.5,support:{w:1.8,h:5.4,d:3.2,y:2.7,z:0}}},
 // The manual does not name the pop-up gun. These reuse the Scorp turret mesh and its unconfirmed TCREAP 300.
 'union-popup-turret':{...BASE_VEHICLES['scorp-popup-turret'],name:'Union Pop-up Turret',jp:'ユニオン軍 ポップアップタレット',faction:'union',color:'#aeb2ae'},
 'darken-popup-turret':{...BASE_VEHICLES['scorp-popup-turret'],name:'Darken Pop-up Turret',jp:'ダーケン軍 ポップアップタレット',faction:'darken',color:'#a6522b'},
 'merc-popup-turret':{...BASE_VEHICLES['scorp-popup-turret'],name:'Merc Pop-up Turret',jp:'メルク軍 ポップアップタレット',faction:'merc',color:'#727c8c'},
 // Manual: up to two POPPR and friend/foe IFF. Shield, armor, energy, height and 400 rounds are copied from the pop-up as provisional values.
 // Detection 100 m matches the gun range. The mesh is the pop-up turret with a second barrel. The sweep-turret building still does not fire.
 'scorp-sweep-turret':{...BASE_VEHICLES['scorp-popup-turret'],name:'Scorp Sweep Turret',jp:'スコープ軍 スイープタレット',faction:'scorp',color:SCORP_TOWER_PALETTE.green,
  weapons:['POPPR'],initialAmmo:{POPPR:400},ai:{...BASE_VEHICLES['scorp-popup-turret'].ai,detection:100},
  shape:{...BASE_VEHICLES['scorp-popup-turret'].shape,weapon:{...BASE_VEHICLES['scorp-popup-turret'].shape.weapon,x:.45}}},
 'union-sweep-turret':{...BASE_VEHICLES['scorp-popup-turret'],name:'Union Sweep Turret',jp:'ユニオン軍 スイープタレット',faction:'union',color:'#aeb2ae',
  weapons:['POPPR'],initialAmmo:{POPPR:400},ai:{...BASE_VEHICLES['scorp-popup-turret'].ai,detection:100},
  shape:{...BASE_VEHICLES['scorp-popup-turret'].shape,weapon:{...BASE_VEHICLES['scorp-popup-turret'].shape.weapon,x:.45}}},
 'darken-sweep-turret':{...BASE_VEHICLES['scorp-popup-turret'],name:'Darken Sweep Turret',jp:'ダーケン軍 スイープタレット',faction:'darken',color:'#a6522b',
  weapons:['POPPR'],initialAmmo:{POPPR:400},ai:{...BASE_VEHICLES['scorp-popup-turret'].ai,detection:100},
  shape:{...BASE_VEHICLES['scorp-popup-turret'].shape,weapon:{...BASE_VEHICLES['scorp-popup-turret'].shape.weapon,x:.45}}},
 'merc-sweep-turret':{...BASE_VEHICLES['scorp-popup-turret'],name:'Merc Sweep Turret',jp:'メルク軍 スイープタレット',faction:'merc',color:'#727c8c',
  weapons:['POPPR'],initialAmmo:{POPPR:400},ai:{...BASE_VEHICLES['scorp-popup-turret'].ai,detection:100},
  shape:{...BASE_VEHICLES['scorp-popup-turret'].shape,weapon:{...BASE_VEHICLES['scorp-popup-turret'].shape.weapon,x:.45}}},
} as const satisfies Record<string,VehicleDefinition>;
export type VehicleKind=keyof typeof VEHICLES;
type VehicleDataKey='shape'|'gait'|'drive';
function vehicleData<K extends VehicleDataKey>(key:K):{[Kind in VehicleKind]:(typeof VEHICLES)[Kind][K]}{
 return Object.fromEntries(Object.entries(VEHICLES).map(([kind,definition])=>[kind,definition[key]])) as {[Kind in VehicleKind]:(typeof VEHICLES)[Kind][K]};
}
export const VEHICLE_SHAPES=vehicleData('shape');
export const VEHICLE_GAITS=vehicleData('gait');
export const VEHICLE_DRIVE_PROFILES=vehicleData('drive');
export function resolveVehicle(kind:VehicleKind,
                               ...overrides:(VehicleOverride|undefined)[
]):VehicleSpec {
  const {shape:_shape,gait:_gait,drive:_drive,...base}=VEHICLES[kind];let spec:VehicleSpec={
    ...base,
    weapons:[
      ...base.weapons],
    initialAmmo:{
      ...base.initialAmmo
    },
    ai:{
      ...base.ai
    }
  };
for(const override of overrides)if(override)spec={
  ...spec,
  ...override,
  weapons:[
    ...(override.weapons??spec.weapons)],
  initialAmmo:{
    ...spec.initialAmmo,
    ...override.initialAmmo
  },
  ai:{
    ...spec.ai,
    ...override.ai
  }
};
return spec;
}
