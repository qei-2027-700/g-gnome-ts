import type {MissionDefinition} from './types.ts';
import {MAP_2_3_POINTS as P,MISSION_2_3_TERRAIN} from './mission-2-3-map.ts';

const reference=new URL('../../../../assets/map/2-3/sc- 2026-12-03 23.11.56.png',import.meta.url).href;
const initialYaw=Math.atan2(P.waypoint1.x-P.start.x,P.waypoint1.z-P.start.z);
export const MISSION_2_3:MissionDefinition={
 id:'2-3',title:'Canyon Maze',playerFaction:'union',initialIff:'7513',factionCodes:{union:'7513',merc:'5031'},
 subtitle:{ja:'2-3: Canyon Maze／峡谷の迷宮',en:'2-3: Canyon Maze'},
 briefing:{ja:'北側からUnion Tactical Defense HAWKで開始する。右前方にはキリーのUnion Sentry HAWK、少し離れた西側にはMerc TD HAWKがいる。南西の第1ウェイポイントを越えた先で、徒歩のターンと合流せよ。Waypointの谷を挟んだ南東のくぼみに通信基地があり、その周囲をMerc Assault HAWKが3機守っている。右奥のロケットタワー、そのさらに奥にある電力プラントで敵IFFを取得せよ。',en:'Start in the north in a Union Tactical Defense HAWK. Kylie is in a Union Sentry HAWK to your right-front, with a Merc TD HAWK farther to the west. Pass the first waypoint in the southwest and meet Thane on foot beyond it to the south. The comm array lies in the hollow southeast of the waypoint, across the valley, guarded by three Merc Assault HAWKs. Acquire the enemy IFF at the power plant beyond the rocket tower in the far right.'},
 startHint:{ja:'開始地点から距離を置いたMerc TD HAWKを残して第1 waypointへ近づくと、第1 waypointの西側にある西端の通行可能な谷からMerc ASVとMerc TD HAWK 2機が出現して接近する。近接距離まで来ると停止し、その後はプレイヤーを追尾しない。車両のIFFをMercに合わせても接近するが、攻撃してこない。電力プラントを破壊すると足元のバリアーとロケットタワーが停止する。',en:'If the Merc TD HAWK remains when you approach waypoint 1, an ASV and two TD HAWKs appear in the passable western edge west of the waypoint and advance. They stop at close range and do not keep following the player. Matching your vehicle IFF to the Merc code does not stop their approach, but they will not attack. Destroying the power plant disables the ground barrier and rocket tower.'},
 success:{ja:'第1ウェイポイントの先で、徒歩のターンと合流した。',en:'Met Thane on foot beyond the first waypoint.'},
 radio:{ja:'開始数秒後と西側増援の出現時に、キリーが敵部隊の接近を警告する。',en:'Kylie warns of approaching enemies shortly after the start and when the western reinforcements appear.'},
 briefingPresentation:{mapPreview:{src:reference,width:802,height:752,viewBox:'18 35 404 409',label:{ja:'原作の2-3任務地図',en:'Original mission 2-3 map'},mapProjection:{pixelOrigin:{x:229,y:239},worldOrigin:{x:0,z:0},pixelPerWorldX:{x:.25,y:0},pixelPerWorldZ:{x:0,y:-.25}}},entries:[
  {label:{ja:'第1ウェイポイントを越え、南側でターンと合流',en:'Pass waypoint 1 and meet Thane to its south'},detail:{ja:'主人公は北側の黄色いXから開始し、南西の緑の三角形を経由して、その先にいる徒歩のターンと合流する。',en:'Start at the northern yellow X, pass the southwest green triangle, and meet Thane on foot beyond it.'}},
  {label:{ja:'Mercの増援と通信基地周辺の警備機',en:'Merc reinforcements and comm-array guards'},detail:{ja:'初期Merc TD HAWKが生存したまま第1 waypointへ近づくと、西端からASV 1機とTD HAWK 2機が出現する。通信基地周辺のAssault HAWK 3機は南東のくぼみにいる別部隊。',en:'If the initial Merc TD HAWK survives until you approach waypoint 1, one ASV and two TD HAWKs appear at the western edge. Three Assault HAWKs separately guard the comm array in the southeast hollow.'}},
 ]},
 player:P.start,initialYaw,
 assignedUnitId:'player-hawk',startMountedUnitId:'player-hawk',initialView:'first-person',completionEnabled:true,
 units:[
  {id:'player-hawk',kind:'union-tactical',...P.start,yaw:initialYaw,pilot:false},
  {id:'kylie-sentry',kind:'union-sentry',...P.kylie,yaw:initialYaw,pilot:true,personId:'kylie'},
  {id:'merc-td-near-start',kind:'merc-tactical',...P.mercTd,yaw:Math.PI,pilot:true},
  {id:'merc-rocket-tower',kind:'merc-rocket-tower',...P.rocketTower,yaw:Math.PI,pilot:true,powerSourceId:'merc-power-plant'},
  {id:'merc-attack-a',kind:'merc-assault',...P.mercA,yaw:Math.PI,pilot:true},
  {id:'merc-attack-b',kind:'merc-assault',...P.mercB,yaw:Math.PI,pilot:true},
  {id:'merc-attack-c',kind:'merc-assault',...P.mercC,yaw:Math.PI,pilot:true},
 ],
 reinforcementTriggers:[{id:'merc-west-reinforcements',waypointId:1,range:168,requiresAliveUnitId:'merc-td-near-start',radioId:'kylie-west-contacts',units:[
  {id:'merc-west-asv',kind:'merc-asv',...P.mercWestAsv,yaw:Math.PI,pilot:true},
  {id:'merc-west-td-a',kind:'merc-tactical',...P.mercWestTdA,yaw:Math.PI,pilot:true},
  {id:'merc-west-td-b',kind:'merc-tactical',...P.mercWestTdB,yaw:Math.PI,pilot:true},
 ]}],
 personNames:{kylie:{ja:'キリー',en:'Kylie'},thane:{ja:'ターン',en:'Thane'}},
 companions:[
  {personId:'kylie',unitId:'kylie-sentry',key:'F2',name:{ja:'キリー',en:'Kylie'}},
  {personId:'thane',key:'F3',name:{ja:'ターン',en:'Thane'},radioEnabled:false},
 ],
 personnel:[{personId:'thane',...P.thane,faction:'union',iff:'7513'}],
 radioTriggers:[
  {id:'kylie-incoming-contact',event:'time',at:3,speakerId:'kylie',vehicleKind:'union-tactical',line:{ja:'長距離レーダーに、接近中の敵反応！かなり早いぞ',en:'Long-range radar! Enemy contacts closing in—moving fast!'}},
  {id:'kylie-west-contacts',event:'scripted',speakerId:'kylie',vehicleKind:'union-sentry',line:{ja:'まずいな...敵部隊がこちらに気付いたようだ',en:'This is bad... the enemy squad must have spotted us.'}},
 ],
 assaults:[
  ...['merc-attack-a','merc-attack-b','merc-attack-c'].map(unitId=>({unitId,targetId:'player-hawk',startAt:0,retaliateOnFacilityHitOnly:true,retaliateOnFacilityHitId:'merc-latlon',retaliateOnFacilityHitDuration:3})),
  ...['merc-west-asv','merc-west-td-a','merc-west-td-b'].map(unitId=>({unitId,targetId:'player-hawk',startAt:0,unlessEliminatedUnitId:'merc-td-near-start',approachEvenIfFriendly:true,holdAfterApproach:true})),
 ],
 base:{name:'Merc canyon installation',faction:'merc',x:P.powerPlant.x,z:P.powerPlant.z,width:220,depth:180,buildings:[
  {id:'merc-power-plant',kind:'power-plant',name:'Merc Power Plant',iff:'5031',...P.powerPlant,width:28,depth:24,height:14,health:400,boardable:true},
  {id:'merc-latlon',kind:'comm-array',name:'Merc Latlon COMM Array',iff:'5031',...P.commArray,width:34,depth:28,height:18,health:500,boardable:true},
 ]},
 groundShields:[{id:'merc-power-barrier',powerPlantId:'merc-power-plant',...P.barrier,width:120,depth:8,height:5}],
 facilityIffDisguise:{facilityId:'merc-power-plant',enemyIff:'5031',footIff:'7513',vehicleIds:['player-hawk','kylie-sentry']},
 waypoints:[{id:1,...P.waypoint1,radius:36}],
 objectives:[
  {id:'reach-waypoint-1',type:'reach',waypointId:1,label:{ja:'南西の第1ウェイポイントへ到達',en:'Reach the first waypoint in the southwest'}},
  {id:'meet-thane',type:'meet-person',personId:'thane',range:18,label:{ja:'第1ウェイポイントの先で徒歩のターンと合流',en:'Meet Thane on foot beyond the first waypoint'}},
  {id:'nearby-merc-td',type:'eliminate',optional:true,unitIds:['merc-td-near-start'],label:{ja:'開始地点のMerc TD HAWKを撃破（西端の増援を阻止）',en:'Destroy the starting-area Merc TD HAWK to stop the western reinforcements'}},
  {id:'merc-squad',type:'eliminate',optional:true,unitIds:['merc-attack-a','merc-attack-b','merc-attack-c'],label:{ja:'通信基地周辺のMerc Assault HAWKを撃破（任意）',en:'Destroy the Merc Assault HAWKs near the comm array (optional)'}},
 ],
 terrain:MISSION_2_3_TERRAIN,rocks:[],
 vehicleOverrides:{'union-tactical':{initialAmmo:{TCREAP:150}}},
 tuning:{Easy:{interval:2.6},Medium:{interval:1.9},Hard:{interval:1.35}},
};
