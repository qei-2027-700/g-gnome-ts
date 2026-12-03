import type {MissionDefinition} from './types.ts';
import {MAP_4_3_POINTS,MAP_4_3_SOURCE,MAP_4_3_TERRAIN,map43PixelToWorld as p} from './mission-4-3-map.ts';
const originalMap=new URL('../../../../assets/map/4-3/4-3map.png',import.meta.url).href;

// The route, force size, IFF codes and supply values are provisional; see docs/missions/mission-4-3.md.
export const MISSION_4_3:MissionDefinition={
 id:'4-3',title:'War Zone',playerFaction:'union',initialIff:'2620',factionCodes:{union:'2620',merc:'6707',darken:'5142'},
 bgm:{start:{trackId:'bgm-barren-landscape',delay:0},afterBridge:{bridgeId:'war-north-bridge',trackId:'bgm-merc-region'}},
 briefingPresentation:{mapPreview:{src:originalMap,width:786,height:738,viewBox:`${MAP_4_3_SOURCE.x} ${MAP_4_3_SOURCE.y} ${MAP_4_3_SOURCE.width} ${MAP_4_3_SOURCE.height}`,label:{ja:'原作4-3の任務地図',en:'Original Mission 4-3 map'},mapProjection:{pixelOrigin:{x:220,y:100},worldOrigin:MAP_4_3_POINTS.start,pixelPerWorldX:{x:1/6.75,y:0},pixelPerWorldZ:{x:0,y:-1/6.75}}},entries:[
  {label:{ja:'戦域を横断してWP3へ',en:'Cross the war zone to WP3'},detail:{ja:'北側から出撃し、橋制御施設で橋を下ろして対岸へ進む。',en:'Start in the north. Lower the bridge at its control building and cross.'}},
  {label:{ja:'Union HAWCと航空支援を利用',en:'Use the Union HAWC and one airstrike'},detail:{ja:'航空支援は搭乗中にVで1回呼び出す。操作と効果は試作設定。',en:'Press V while mounted to call support once. The control and effect are provisional.'}},
  {label:{ja:'WP1で弾薬を補給',en:'Ammunition supply at WP1'},detail:{ja:'右側のDarken武器庫で弾薬を補給する。',en:'Replenish ammunition at the Darken weapons depot on the right.'}},
  {label:{ja:'WP2でShield Doublerを取得',en:'Shield Doubler supply at WP2'},detail:{ja:'WP2は地図の左側。搭乗中に到達するとシールド上限が一時的に2倍になる。',en:'WP2 is on the left. Arrive while mounted for a temporary doubled shield capacity.'}},
  {label:{ja:'WP3で戦域の端に到達',en:'Reach the edge of the war zone at WP3'},detail:{ja:'WP3到達で任務完了。途中の補給と航空支援は試作上は任意。',en:'Reaching WP3 completes the mission. Supplies and support are optional in this prototype.'}},
 ]},
 subtitle:{ja:'交戦中の戦域を抜けてWP3へ',en:'Cross the contested zone to WP3'},
 briefing:{ja:'MercとDarkenが交戦する戦域を横断し、WP3へ向かう。WP1には弾薬補給、WP2にはShield Doublerがある。Unionの航空支援は1回だけ呼び出せる。補給と航空支援は任意。',en:'Cross the Merc–Darken war zone and reach WP3. WP1 has ammunition; WP2 has a Shield Doubler. Union air support can be called once. Supplies and support are optional.'},
 startHint:{ja:'KylieとThaneが近くにいる。襲撃を退け、橋制御施設で橋を下ろす。Vで航空支援を1回呼べる。',en:'Kylie and Thane are nearby. Defeat the attacker and lower the bridge at its control building. Press V for one airstrike.'},
 success:{ja:'戦域の端へ到達した。',en:'Reached the far edge of the war zone.'},
 radio:{ja:'交戦を避けながらWP3へ向かえ。',en:'Proceed to WP3 through the contested area.'},
 player:MAP_4_3_POINTS.start,initialYaw:Math.atan2(MAP_4_3_POINTS.northBridge.x-MAP_4_3_POINTS.start.x,MAP_4_3_POINTS.northBridge.z-MAP_4_3_POINTS.start.z),assignedUnitId:'union-player',startMountedUnitId:'union-player',
 units:[
  {id:'union-player',kind:'union-tactical',...MAP_4_3_POINTS.start,yaw:Math.atan2(MAP_4_3_POINTS.northBridge.x-MAP_4_3_POINTS.start.x,MAP_4_3_POINTS.northBridge.z-MAP_4_3_POINTS.start.z),pilot:true},
  {id:'kylie-asv',kind:'union-asv',...p(206,96),yaw:Math.PI,personId:'kylie',pilot:true},
  {id:'thane-sentry',kind:'union-sentry',...p(234,96),yaw:Math.PI,personId:'thane',pilot:true},
  {id:'union-support',kind:'union-aip',...p(245,98),pilot:false},
  {id:'darken-opening-sentry',kind:'darken-sentry',...p(235,109),yaw:-Math.PI/4,pilot:true},
  {id:'darken-asv',kind:'darken-asv',...p(215,245),yaw:-Math.PI/2,pilot:true},
  {id:'merc-cruiser',kind:'merc-cruiser',...p(268,207),yaw:Math.PI/2,pilot:true},
  {id:'darken-tactical',kind:'darken-tactical',...p(331,227),yaw:-Math.PI/2,pilot:true},
 ],
 bridgeEncounter:{bridgeId:'war-north-bridge',units:[
  {id:'merc-tactical',kind:'merc-tactical',...p(215,184),yaw:Math.PI/2,pilot:true},
  {id:'merc-aip',kind:'merc-aip',...p(210,190),yaw:Math.PI/2,pilot:true},
  {id:'darken-aip',kind:'darken-aip',...p(235,184),yaw:-Math.PI/2,pilot:true},
 ]},
 garrison:['union-support'],
 companions:[{personId:'kylie',unitId:'kylie-asv',name:{ja:'キリー',en:'Kylie'},key:'F2'},{personId:'thane',unitId:'thane-sentry',name:{ja:'ターン',en:'Thane'},key:'F3'}],
 assaults:[
  {unitId:'darken-opening-sentry',targetId:'union-player',startAt:0},
  {unitId:'merc-tactical',targetId:'darken-aip',startAt:0},
  {unitId:'merc-aip',targetId:'darken-aip',startAt:0},
  {unitId:'darken-aip',targetId:'merc-aip',startAt:0},
 ],
 airSupport:{unitId:'union-support'},
 supplies:[{waypointId:1,kind:'ammunition'},{waypointId:2,kind:'shield-doubler',duration:60}],
 waypoints:[{id:1,...MAP_4_3_POINTS.waypoint1,radius:56.25},{id:2,...MAP_4_3_POINTS.waypoint2,radius:56.25},{id:3,...MAP_4_3_POINTS.waypoint3,radius:78.75}],
 objectives:[{id:'cross-war-zone',type:'reach',waypointId:3,label:{ja:'戦域を横断してWP3へ到達',en:'Cross the war zone and reach WP3'}}],
 initialRaisedBridges:['war-north-bridge','war-east-bridge','war-west-bridge','war-south-bridge'],
 minefields:[{id:'east-minefield',controlFacilityId:'minefield-control',...p(273,192),width:135,depth:135,triggerRadius:15.75,warningRange:202.5,mines:[{id:'east-mine-1',...p(265,186)},{id:'east-mine-2',...p(278,190)},{id:'east-mine-3',...p(272,200)}]}],
 base:{name:'War Zone facilities',faction:'darken',...p(200,215),width:2250,depth:1912.5,buildings:[
  {id:'north-bridge-control',kind:'bridge-control',bridgeId:'war-north-bridge',name:'North Bridge Control',...p(226,137),width:54,depth:45,height:18,iff:'2620',boardable:true},
  {id:'east-bridge-control',kind:'bridge-control',bridgeId:'war-east-bridge',name:'East Bridge Control',...p(276,214),width:54,depth:45,height:18,iff:'2620',boardable:true},
  {id:'west-bridge-control',kind:'bridge-control',bridgeId:'war-west-bridge',name:'West Bridge Control',...p(145,238),width:54,depth:45,height:18,iff:'2620',boardable:true},
  {id:'south-bridge-control',kind:'bridge-control',bridgeId:'war-south-bridge',name:'South Bridge Control',...p(205,294),width:54,depth:45,height:18,iff:'2620',boardable:true},
  {id:'minefield-control',kind:'mine-control',name:'Minefield Control',...p(310,196),width:49.5,depth:40.5,height:15.75},
  {id:'wp1-depot',kind:'command',name:'Darken Weapons Depot',...p(316,244),width:49.5,depth:40.5,height:15.75,boardable:false},
  {id:'wp2-depot',kind:'command',name:'WP2 Shield Doubler Depot',...p(68,236),width:49.5,depth:40.5,height:15.75,boardable:false},
 ]},
 terrain:{biome:'volcanic',skyPalette:'amber',ridgeStyle:'rocky',weather:'clear',halfWidth:1350,minZ:-1480,maxZ:1370,ridgeHeight:112.5,ridgeVariation:56.25,seed:43,
  ...MAP_4_3_TERRAIN},
 rocks:[{...p(146,181),r:27},{...p(313,200),r:33.75},{...p(147,357),r:31.5}],
 tuning:{Easy:{interval:2.2},Medium:{interval:1.6},Hard:{interval:1.1}},
};
