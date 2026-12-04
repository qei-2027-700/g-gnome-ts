import type {MissionDefinition} from './types.ts';
import {MAP_2_5_POINTS as P,MISSION_2_5_TERRAIN} from './mission-2-5-map.ts';

const reference=new URL('../../../../assets/map/2-5/sc- 2026-12-03 23.15.13.png',import.meta.url).href;
// Player starts at northern yellow X, heading south toward waypoint 1.
const initialYaw=Math.atan2(P.waypoint1.x-P.start.x,P.waypoint1.z-P.start.z);

// 2-5: The Citadel Approach / 接触
//
// Setting: Merc territory, snowfield (same biome as 2-3 and 2-4).
// Player: Merc ASV, Kylie: Union TD HAWK. Both start at the northern yellow X.
// Initial IFF: 5031 (Merc code) — but Merc units are hostile until IFF is changed
// to match via the popup-turret-control facility.
//
// Two routes from start:
//   South-west → triggers Merc reinforcement sortie
//     (Merc Hawk Cruiser + Merc Assault HAWK + Merc ASV)
//   South-east → reaches waypoint 1 and popup-turret cluster / control facility.
//     Entering the control facility and pressing Y copies the player's IFF
//     onto the popup turrets, making them friendly.
//
// Scout HAWK near the elevator must be drawn away before Thane's rendezvous.
// Thane waits on foot near the vehicle elevator (waypoint 2).
// Win condition: reach the elevator. completionEnabled false until confirmed.
//
// Objectives based on the five briefing lines:
//   1. 最重要項目：メサ・カラコン基地に集合せよ   → reach waypoint 1
//   2. 基地の防衛線を突破せよ                     → (south-west reinforcements trigger)
//   3. ポップアップ・タレット群を利用または回避せよ → board popup-turret-control (optional)
//   4. 偵察機をエレベーターから引き離せ           → eliminate scout hawk (provisional)
//   5. ターンの信号に従ってエレベーターに集合せよ  → reach waypoint 2

export const MISSION_2_5:MissionDefinition={
 id:'2-5',
 title:'The Citadel Approach',
 playerFaction:'merc',
 initialIff:'5031',
 factionCodes:{merc:'5031',union:'7513'},
 subtitle:{ja:'2-5: The Citadel Approach／接触',en:'2-5: The Citadel Approach'},
 briefing:{
  ja:'真北からMerc ASVで開始。キリーはUnion TD HAWKに搭乗。南西へ向かうとMerc巡回部隊が出現し戦闘になる。南東ルートから第1ウェイポイントへ向かえば、ポップアップタレット群と制御施設に到達する。制御施設に入りYを押すと、タレット群が味方になる。エレベーター付近の偵察機を排除し、ターンの信号に従ってエレベーターに集合せよ。配置・勝敗条件は仮設定。',
  en:'Start in a Merc ASV at true north. Kylie is in a Union TD HAWK. Heading south-west triggers a Merc patrol. The south-east route leads to waypoint 1 and the popup-turret cluster; enter the control facility and press Y to make the turrets friendly. Destroy the scout near the elevator, then follow Thane\'s signal and rally there. Placement and win condition provisional.',
 },
 startHint:{
  ja:'真北からMerc ASVで開始。南西ルートは敵増援が出現する。南東から第1ウェイポイントへ向かい、タレット制御施設でYを押せばポップアップタレットが味方になる。',
  en:'Start in a Merc ASV at true north. South-west triggers reinforcements. Head south-east to waypoint 1; enter the turret control facility and press Y to flip the pop-up turrets.',
 },
 success:{ja:'エレベーターに集合した。',en:'Reached the elevator.'},
 radio:{ja:'キリーがUnion TD HAWKで同行。ターンはエレベーター付近で待機（仮）。',en:'Kylie accompanies you in a Union TD HAWK. Thane waits near the elevator (provisional).'},
 briefingPresentation:{
  mapPreview:{
   src:reference,
   width:806,
   height:762,
   viewBox:'22 38 388 402',
   label:{ja:'原作2-5の任務地図',en:'Original mission 2-5 map'},
   mapProjection:{
    pixelOrigin:{x:216,y:239},
    worldOrigin:{x:0,z:0},
    pixelPerWorldX:{x:.25,y:0},
    pixelPerWorldZ:{x:0,y:-.25},
   },
  },
  vehiclePreview:{
   src:reference,
   width:806,
   height:762,
   viewBox:'418 38 370 402',
   label:{ja:'原作2-5の機体プレビュー（Citadel）',en:'Original 2-5 vehicle preview (Citadel)'},
  },
  entries:[
   {
    label:{ja:'最重要項目：メサ・カラコン基地に集合せよ',en:'Primary: rally at Mesa Caracon base'},
    detail:{ja:'真北の開始地点から南下し、第1ウェイポイントで示される基地へ向かう。南西ルートは敵増援が出現するため、南東ルートを推奨。',en:'Head south from the northern start toward waypoint 1. South-west triggers reinforcements; south-east is recommended.'},
   },
   {
    label:{ja:'基地の防衛線を突破せよ',en:'Break through the base defence line'},
    detail:{ja:'南西ルートを辿ると、Merc Hawk Cruiser・Merc Assault HAWK・Merc ASVの3機が出現して攻撃してくる。南東ルートで回避することも可能（仮）。',en:'Taking the south-west route triggers three Merc units (Cruiser, Assault HAWK, ASV). Avoidable via the south-east route (provisional).'},
   },
   {
    label:{ja:'ポップアップ・タレット群を利用または回避せよ',en:'Use or avoid the pop-up turret cluster'},
    detail:{ja:'第1ウェイポイント手前のエリアにMercポップアップタレット群と制御施設がある。制御施設に徒歩で入ってYを押すと、タレット群が自軍側になり、近づく敵を攻撃する。',en:'A cluster of Merc pop-up turrets and their control facility sit before waypoint 1. Enter the control facility on foot and press Y to flip the turrets to your side.'},
   },
   {
    label:{ja:'偵察機をエレベーターから引き離せ',en:'Draw the scout away from the elevator'},
    detail:{ja:'エレベーター付近を守るMerc TD HAWK（偵察機）を撃破または誘引して、ターンとの合流経路を開ける（仮）。',en:'Destroy or lure the Merc TD HAWK scouting near the elevator to clear Thane\'s approach (provisional).'},
   },
   {
    label:{ja:'ターンの信号に従ってエレベーターに集合せよ',en:'Follow Thane\'s signal and rally at the elevator'},
    detail:{ja:'第2ウェイポイントで示されるビークルエレベーターに到達すると任務完了（達成条件は仮）。',en:'Reach the vehicle elevator at waypoint 2 to complete the mission (win condition provisional).'},
   },
  ],
 },
 player:P.start,
 initialYaw,
 // Player starts mounted in Merc ASV
 assignedUnitId:'player-asv',
 startMountedUnitId:'player-asv',
 initialView:'first-person',
 completionEnabled:false,
 units:[
  // Player: Merc ASV
  {id:'player-asv',  kind:'merc-asv',         ...P.start,              yaw:initialYaw, pilot:false},
  // Kylie: Union TD HAWK, alongside player
  {id:'kylie-td',    kind:'union-tactical',    ...P.kylie,              yaw:initialYaw, pilot:true,  personId:'kylie', iff:'5031'},
  // South-west reinforcements (appear when player moves toward south-west route)
  // Listed only in reinforcementTriggers below; not in initial units.
  // Popup turrets (Merc IFF initially; control facility flips them)
  {id:'popup-a',     kind:'merc-popup-turret', ...P.popupA,              yaw:Math.PI,    pilot:false, controlFacilityId:'popup-ctrl'},
  {id:'popup-b',     kind:'merc-popup-turret', ...P.popupB,              yaw:Math.PI,    pilot:false, controlFacilityId:'popup-ctrl'},
  {id:'popup-c',     kind:'merc-popup-turret', ...P.popupC,              yaw:Math.PI,    pilot:false, controlFacilityId:'popup-ctrl'},
  {id:'popup-d',     kind:'merc-popup-turret', ...P.popupD,              yaw:Math.PI,    pilot:false, controlFacilityId:'popup-ctrl'},
  // Scout hawk near elevator
  {id:'scout-hawk',  kind:'merc-tactical',     ...P.scoutHawk,           yaw:Math.PI,    pilot:true},
 ],
 // Thane waits on foot near the elevator
 personnel:[{personId:'thane',...P.thane,faction:'union',iff:'7513'}],
 companions:[
  {personId:'kylie',unitId:'kylie-td',key:'F2',name:{ja:'キリー',en:'Kylie'}},
  {personId:'thane',key:'F3',name:{ja:'ターン',en:'Thane'},radioEnabled:false},
 ],
 personNames:{kylie:{ja:'キリー',en:'Kylie'},thane:{ja:'ターン',en:'Thane'}},
 // South-west patrol assaults are attached after they spawn via reinforcement trigger.
 // scout-hawk is an initial unit and can be assigned an assault from the start.
 assaults:[
  {unitId:'scout-hawk', targetId:'player-asv',startAt:0,holdAfterApproach:true},
 ],
 // South-west reinforcements appear when player reaches the waypoint that leads
 // toward the south-west corridor (waypointId 1 used as trigger; range = 220 m
 // approximates the branch point between the two routes).
 reinforcementTriggers:[{
  id:'sw-route-trigger',
  waypointId:1,
  range:220,
  units:[
   {id:'sw-cruiser', kind:'merc-cruiser',  ...P.reinforceCruiser, yaw:Math.PI, pilot:true},
   {id:'sw-assault', kind:'merc-assault',  ...P.reinforceAssault, yaw:Math.PI, pilot:true},
   {id:'sw-asv',     kind:'merc-asv',      ...P.reinforceAsv,     yaw:Math.PI, pilot:true},
  ],
 }],
 base:{
  name:'Mesa Caracon installation',
  faction:'merc',
  x:P.elevator.x,
  z:P.elevator.z,
  width:240,
  depth:240,
  buildings:[
   {
    id:'popup-ctrl',
    kind:'popup-turret-control',
    name:'Merc Pop-up Turret Control',
    iff:'5031',
    ...P.popupControl,
    width:28,
    depth:24,
    height:12,
    health:400,
    boardable:true,
   },
   {
    id:'mesa-elevator',
    kind:'vehicle-elevator',
    name:'Mesa Caracon Vehicle Elevator · 昇降機',
    iff:'5031',
    ...P.elevator,
    width:40,
    depth:36,
    height:10,
    health:600,
    boardable:false,
   },
  ],
 },
 vehicleElevator:{
  ...P.elevator,
  width:40,
  depth:36,
 },
 waypoints:[
  {id:1,...P.waypoint1,radius:30},
  {id:2,...P.elevator, radius:20},
 ],
 objectives:[
  {
   id:'reach-base',
   type:'reach',
   waypointId:1,
   label:{ja:'メサ・カラコン基地に集合せよ',en:'Rally at Mesa Caracon base'},
  },
  {
   id:'board-popup-ctrl',
   type:'board-facility',
   facilityId:'popup-ctrl',
   optional:true,
   label:{ja:'ポップアップ・タレット制御施設に入り、タレットを味方にする（任意）',en:'Enter the pop-up turret control facility to flip the turrets (optional)'},
  },
  {
   id:'eliminate-scout',
   type:'eliminate',
   unitIds:['scout-hawk'],
   label:{ja:'偵察機をエレベーターから引き離せ',en:'Draw the scout away from the elevator'},
  },
  {
   id:'reach-elevator',
   type:'reach',
   waypointId:2,
   label:{ja:'エレベーターに集合せよ',en:'Rally at the elevator'},
  },
 ],
 rocks:[],
 terrain:MISSION_2_5_TERRAIN,
 tuning:{Easy:{interval:2.6},Medium:{interval:1.9},Hard:{interval:1.35}},
};
