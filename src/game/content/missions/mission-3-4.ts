import type {MissionDefinition} from './types.ts';
import {MAP_3_4_POINTS,MAP_3_4_SOURCE,MISSION_3_4_TERRAIN} from './mission-3-4-map.ts';

const originalMap=new URL('../../../../assets/map/3-4/3-4.png',import.meta.url).href;

// Terrain scale and exact base spacing remain provisional.
export const MISSION_3_4:MissionDefinition={
 id:'3-4',title:'Ur-Alr',playerFaction:'union',initialIff:'4033',factionCodes:{scorp:'3317',union:'4033'},
 bgm:{start:{trackId:'bgm-sneaking-in',delay:0}},
 subtitle:{ja:'ウル・アルーへ',en:'Approach Ur-Alr'},
 briefing:{ja:'ターンとともに橋制御棟へ向かい、GASHRで敵歩兵を排出して倒す。開始時、橋は下がった姿から上がる。橋制御棟に入って橋を下ろし、敵IFFに合わせてエラスカット川を渡る。第2ウェイポイントに着くと、北東からキリーとシェリダンがUnionのIFFのまま第3ウェイポイントの基地へ向かう。合流時、シェリダンは「暗号を手に入れたぞ」と無線する。通信でF1、F1を送ると2人へ自分のIFFを合わせられる。谷の右側にある赤い地雷原を避け、ウル・アルー司令部を目指す。自機の武器4 LaserSiteは、第3ウェイポイントの発進用エレベーターを1発で破壊する。',en:'Secure bridge control with Thane. The bridge starts down and rises; enter the control building to lower it, then match the enemy IFF before crossing the Erreskat River. At waypoint 2, Kylie and Sheridan appear to the northeast on the Union IFF and head for the waypoint 3 base. Sheridan radios that he has the cipher. Press F1, then F1, to copy your IFF onto them. Avoid the red minefield on the right side of the valley and continue toward Ur-Alr headquarters. LaserSite in your slot 4 destroys the waypoint 3 launch elevator in one shot.'},
 startHint:{ja:'ターンとScorp TD HAWCで第1ウェイポイント近くから開始する。橋は下がった姿から上がり、橋制御棟に入ると下ろせる。橋制御棟は西岸、橋は東側。自機の武器4はLaserSite。',en:'Start near waypoint 1 with Thane in Scorp Tactical HAWCs. The bridge starts down and rises; enter bridge control to lower it. Bridge control is on the west bank; the bridge is east of it. Your slot 4 is LaserSite.'},
 success:{ja:'シェリダンがUr-Alr司令部に侵入し、研究所の座標を取得した。',en:'Sheridan infiltrated Ur-Alr headquarters and retrieved the laboratory coordinates.'},
 radio:{ja:'橋制御棟を確保し、川を渡れ。',en:'Secure bridge control and cross the river.'},
 player:MAP_3_4_POINTS.playerStart,initialYaw:-Math.PI/6,assignedUnitId:'player-td',startMountedUnitId:'player-td',initialView:'first-person',
 units:[
  {id:'player-td',kind:'scorp-tactical',...MAP_3_4_POINTS.playerStart,yaw:-Math.PI/6,pilot:false,iff:'4033',overrides:{weapons:['RAID','zWASP','HSSO','LaserSite']}},
  {id:'thane-td',kind:'scorp-tactical',...MAP_3_4_POINTS.thaneStart,yaw:-Math.PI/6,pilot:true,personId:'thane',iff:'4033'},
  {id:'east-meson-tower',kind:'scorp-meson-tower',...MAP_3_4_POINTS.mesonTower,yaw:-Math.PI/2,pilot:true,iff:'3317',overrides:{ai:{detection:280,strafe:0,keepMoving:false,stopDistance:0,missileVolley:1}}},
  {id:'east-bank-sentry',kind:'scorp-sentry',...MAP_3_4_POINTS.bridgeSentry,yaw:-Math.PI/2,pilot:true,iff:'3317'},
  {id:'base-rocket-tower',kind:'scorp-rocket-tower',...MAP_3_4_POINTS.rocketTower,yaw:-Math.PI/4,pilot:true,iff:'3317'},
  {id:'base-scoe-td-hawk-01',kind:'scorp-tactical',x:860,z:-400,pilot:true,iff:'3317'},
  {id:'base-scoe-td-hawk-02',kind:'scorp-tactical',x:1060,z:-400,pilot:true,iff:'3317'},
  {id:'base-scoe-td-hawk-03',kind:'scorp-tactical',x:1060,z:-600,pilot:true,iff:'3317'},
  {id:'base-scoe-td-hawk-04',kind:'scorp-tactical',x:1072,z:-720,pilot:true,iff:'3317'},
  {id:'base-scoe-td-hawk-05',kind:'scorp-tactical',x:1060,z:-1000,pilot:true,iff:'3317'},
  {id:'base-scoe-td-hawk-06',kind:'scorp-tactical',x:1136,z:-1008,pilot:true,iff:'3317'},
  {id:'base-scoe-td-hawk-07',kind:'scorp-tactical',x:464,z:-1168,pilot:true,iff:'3317'},
  {id:'base-scoe-td-hawk-08',kind:'scorp-tactical',x:656,z:-1136,pilot:true,iff:'3317'},
  // {id:'scorp-tactical-guard2',kind:'scorp-tactical',x:-90,z:715,pilot:true},
  // {id:'scorp-td-north',kind:'scorp-tactical',...map32PixelToWorld(155,148),yaw:0,pilot:true},
 ],
 companions:[
  {personId:'kylie',unitId:'kylie-td',faction:'union',key:'F2',name:{ja:'キリー',en:'Kylie'}},
  {personId:'thane',unitId:'thane-td',faction:'union',key:'F3',name:{ja:'ターン',en:'Thane'}},
  {personId:'sheridan',unitId:'sheridan-asv',faction:'union',key:'F4',name:{ja:'シェリダン',en:'Sheridan'}}
 ],
 rendezvous:{waypointId:2,radioId:'sheridan-got-cipher',units:[
  {id:'kylie-td',kind:'scorp-tactical',...MAP_3_4_POINTS.kylieArrival,yaw:Math.atan2(MAP_3_4_POINTS.finalBase.x-MAP_3_4_POINTS.kylieArrival.x,MAP_3_4_POINTS.finalBase.z-MAP_3_4_POINTS.kylieArrival.z),pilot:true,personId:'kylie',iff:'4033'},
  {id:'sheridan-asv',kind:'scorp-asv',...MAP_3_4_POINTS.sheridanArrival,yaw:Math.atan2(MAP_3_4_POINTS.finalBase.x-MAP_3_4_POINTS.sheridanArrival.x,MAP_3_4_POINTS.finalBase.z-MAP_3_4_POINTS.sheridanArrival.z),pilot:true,personId:'sheridan',iff:'4033'},
 ]},
 unitRoutes:[
  {unitId:'kylie-td',personId:'kylie',...MAP_3_4_POINTS.kylieArrival,via:[MAP_3_4_POINTS.squadApproach,MAP_3_4_POINTS.finalBase],startAt:0},
  {unitId:'sheridan-asv',personId:'sheridan',...MAP_3_4_POINTS.sheridanArrival,via:[MAP_3_4_POINTS.sheridanApproach,MAP_3_4_POINTS.finalBase],startAt:0},
 ],radioRange:400,
 base:{name:'Ur-Alr',faction:'scorp',...MAP_3_4_POINTS.finalBase,width:120,depth:100,buildings:[
  {id:'ur-alr-hq',kind:'command',name:'Ur-Alr Headquarters',...MAP_3_4_POINTS.finalBase,width:38,depth:32,height:19,health:800,boardable:true},
  {id:'ur-alr-shield',kind:'shield-generator',name:'Ur-Alr Shield Generator',...MAP_3_4_POINTS.shieldGenerator,width:24,depth:20,height:14,health:320,boardable:false},
  {id:'ur-alr-mine-control',kind:'mine-control',name:'Ur-Alr Minefield Control',...MAP_3_4_POINTS.mineControl,width:14,depth:14,height:12,health:320,boardable:false},
  {id:'ur-alr-elevator',kind:'vehicle-elevator',name:'発進用エレベーター',...MAP_3_4_POINTS.vehicleElevator,width:32,depth:28,height:8,health:400,boardable:false},
  {id:'bridge-control',kind:'bridge-control',bridgeId:'ur-alr-bridge',name:'Bridge Control Building',...MAP_3_4_POINTS.bridgeControl,width:24,depth:20,height:12,health:400,pilot:true,iff:'3317',boardable:true},
 ]},
 // Slot 4 on the player's TD only. One hit spends the elevator's remaining health. The ferry interval and living cap are unmeasured.
 vehicleElevator:{...MAP_3_4_POINTS.vehicleElevator,width:32,depth:28,launch:{facilityId:'ur-alr-elevator',kind:'scorp-tactical',iff:'3317',interval:45,limit:3,yaw:0,exit:{x:0,z:22}}},
 mountedLaserSite:{range:220,facilityIds:['ur-alr-elevator']},
 minefields:[{id:'ur-alr-approach',controlFacilityId:'ur-alr-mine-control',visual:'area',x:512,z:-1120,width:128,depth:64,triggerRadius:3,mines:[
  {id:'ur-alr-mine-1',x:464,z:-1136},{id:'ur-alr-mine-2',x:512,z:-1136},{id:'ur-alr-mine-3',x:560,z:-1136},
  {id:'ur-alr-mine-4',x:464,z:-1144},{id:'ur-alr-mine-5',x:512,z:-1144},{id:'ur-alr-mine-6',x:560,z:-1144},
 ]}],shieldProtectionRadius:180,
 waypoints:[
  {id:1,...MAP_3_4_POINTS.bridge,radius:48},
  {id:2,...MAP_3_4_POINTS.waypoint2,radius:56},
  {id:3,...MAP_3_4_POINTS.waypoint3,radius:56},
 ],
 objectives:[
  {id:'sheridan-hq',type:'escort-facility',personId:'sheridan',facilityId:'ur-alr-hq',radius:52,afterObjectiveIds:['bridge-defense','approach','ur-alr-attack'],label:{ja:'最重要項目：シェリダンのスコープ軍司令部への侵入を援護せよ',en:'Primary: support Sheridan entering the Scorp headquarters'}},
  {id:'bridge-defense',type:'neutralize',unitIds:['east-meson-tower'],facilityIds:[],loweredBridgeId:'ur-alr-bridge',label:{ja:'エラスカット川を渡り、橋の防衛ラインを無力化せよ',en:'Cross the Erreskat River and neutralize the bridge defenses'}},
  {id:'approach',type:'reach',waypointId:2,label:{ja:'ウル・アルーに接近せよ：第2ウェイポイント',en:'Approach Ur-Alr: waypoint 2'}},
  {id:'ur-alr-attack',type:'neutralize',unitIds:['base-rocket-tower'],facilityIds:['ur-alr-shield','ur-alr-mine-control'],label:{ja:'ウル・アルーを攻撃せよ',en:'Attack Ur-Alr'}},
 ],initialRaisedBridges:['ur-alr-bridge'],openingBridgeRaise:{bridgeId:'ur-alr-bridge',duration:6},facilityIffDisguise:{facilityId:'bridge-control',enemyIff:'3317',footIff:'4033',vehicleIds:['player-td','thane-td']},
 radioTriggers:[
  {id:'sheridan-got-cipher',event:'scripted',speakerId:'sheridan',vehicleKind:'scorp-asv',line:{ja:'暗号を手に入れたぞ',en:'I have the cipher.'}},
 ],terrain:MISSION_3_4_TERRAIN,rocks:[],
 briefingPresentation:{
  mapPreview:{src:originalMap,width:772,height:724,viewBox:`${MAP_3_4_SOURCE.x} ${MAP_3_4_SOURCE.y} ${MAP_3_4_SOURCE.width} ${MAP_3_4_SOURCE.height}`,label:{ja:'3-4の原作任務地図',en:'Original 3-4 mission map'},mapProjection:{pixelOrigin:{x:220,y:234},worldOrigin:{x:0,z:0},pixelPerWorldX:{x:.125,y:0},pixelPerWorldZ:{x:0,y:-.125}}},
  entries:[
   {label:{ja:'最重要項目：シェリダンのスコープ軍司令部への侵入を援護せよ',en:'Primary: support Sheridan entering the Scorp headquarters'},detail:{ja:'第2ウェイポイントで合流したシェリダンが、司令部へ入ると完了する。第3ウェイポイントだけではキリーとシェリダンは現れない。',en:'Sheridan, who joins at waypoint 2, completes this by reaching headquarters. Waypoint 3 alone does not bring Kylie and Sheridan.'}},
   {label:{ja:'エラスカット川を渡り、橋の防衛ラインを無力化せよ',en:'Cross the Erreskat River and neutralize the bridge defenses'},detail:{ja:'開始時に橋は下がった姿から上がる。西岸の橋制御棟に入って橋を下ろし、対岸のミーゾン・ガードタワーを無力化する。',en:'The bridge starts down and rises. Enter the west-bank control building to lower it, and neutralize the meson tower on the far bank.'}},
   {label:{ja:'ウル・アルーに接近せよ：第2ウェイポイント',en:'Approach Ur-Alr: waypoint 2'},detail:{ja:'第2ウェイポイントに着くと、北東からキリーとシェリダンがUnionのIFFのまま現れ、第3ウェイポイントの基地へ向かう。合流時、シェリダンは「暗号を手に入れたぞ」と無線する。通信でF1、F1を送ると2人へ自分のIFFを合わせられる。',en:'At waypoint 2, Kylie and Sheridan appear to the northeast on the Union IFF and head for the waypoint 3 base. Sheridan radios that he has the cipher. Press F1, then F1, to copy your IFF onto them.'}},
   {label:{ja:'ウル・アルーを攻撃せよ',en:'Attack Ur-Alr'},detail:{ja:'第3ウェイポイントへ向かう谷の右側に赤い地雷原がある。シールド、地雷原コントロール、ロケットタワーを無力化する。',en:'A red minefield lies on the right side of the valley toward waypoint 3. Neutralize the shield, the minefield control, and the rocket tower.'}},
  ],
 },
 tuning:{Easy:{interval:2.6},Medium:{interval:1.9},Hard:{interval:1.35}},
};
