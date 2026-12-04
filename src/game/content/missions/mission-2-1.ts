import type {MissionDefinition} from './types.ts';
import {MAP_2_1_POINTS as P,MISSION_2_1_TERRAIN} from './mission-2-1-map.ts';

const reference=new URL('../../../../assets/map/2-1/sc- 2026-12-03 23.11.21.png',import.meta.url).href;
export const MISSION_2_1:MissionDefinition={
 id:'2-1',title:'Dropship Rendezvous',playerFaction:'union',initialIff:'2620',factionCodes:{union:'2620',merc:'5031'},
 subtitle:{ja:'2-1: 輸送船との合流',en:'2-1: Dropship Rendezvous'},
 briefing:{ja:'キリーと別々のMerc TD HAWCに乗り、第1ウェイポイントの敵機2機を排除する。次に電力プラント付近の歩兵がロケットタワーへ入るのを阻み、キリーが武器庫を破壊するまで援護する。奥のUnion機との合流地点へ向かえ。',en:'Board separate Merc TD HAWCs, eliminate the two HAWCs at waypoint 1, stop infantry from occupying the rocket tower, cover Kylie while she destroys the armory, and reach the Union vehicles.'},
 startHint:{ja:'近くの無人Merc TD HAWCに搭乗する。キリーは別の機体に搭乗する。F2→F5でキリー機を追従させ、第1ウェイポイントへ操縦する。',en:'Board the nearby empty Merc TD HAWC. Kylie boards another. Use F2 then F5 to have her follow you to waypoint 1.'},
 success:{ja:'Unionの機体との合流地点に到達した。',en:'Reached the Union vehicles.'},
 radio:{ja:'キリーへF2→F5で追従を指示できる。',en:'Use F2 then F5 to order Kylie to follow.'},
 briefingPresentation:{mapPreview:{src:reference,width:399,height:399,viewBox:'0 0 399 399',label:{ja:'原作の2-1任務地図',en:'Original mission 2-1 map'},mapProjection:{pixelOrigin:{x:200,y:200},worldOrigin:{x:0,z:0},pixelPerWorldX:{x:.25,y:0},pixelPerWorldZ:{x:0,y:-.25}}},entries:[
  {label:{ja:'Merc TD HAWCに搭乗',en:'Board the Merc TD HAWC'},detail:{ja:'キリーは別のMerc TD HAWCに搭乗する。',en:'Kylie boards a separate Merc TD HAWC.'}},
  {label:{ja:'第1ウェイポイントの敵機を排除',en:'Eliminate the HAWCs at waypoint 1'},detail:{ja:'敵のTD HAWCが2機いる。',en:'Two hostile TD HAWCs are ahead.'}},
  {label:{ja:'塔への歩兵の到達を阻止',en:'Stop the infantry reaching the tower'},detail:{ja:'電力プラントから歩兵が出る。',en:'Infantry leave the power plant.'}},
  {label:{ja:'Union機と合流',en:'Rendezvous with Union vehicles'},detail:{ja:'キリーの武器庫破壊後、奥の無人機へ向かう。',en:'After Kylie destroys the armory, head to the empty Union vehicles.'}},
 ]},
 bgm:{start:{trackId:'bgm-merc-region',delay:0},afterDetection:{unitKind:'merc-tactical',trackId:'bgm-merc-ambush'},afterWaypoint:{waypointId:2,trackId:'bgm-fighting-on-the-tundra'}},
 player:P.player,initialYaw:Math.PI,assignedUnitId:'player-hawk',completionEnabled:true,
 units:[
  {id:'player-hawk',kind:'merc-tactical',...P.hawk,yaw:Math.PI,pilot:false},
  {id:'kylie-hawk',kind:'merc-tactical',...P.kylieHawk,yaw:Math.PI,pilot:false},
  {id:'plaza-hawk-a',kind:'merc-tactical',...P.enemy1,yaw:0,pilot:true},
  {id:'plaza-hawk-b',kind:'merc-tactical',...P.enemy2,yaw:0,pilot:true},
  {id:'empty-rocket',kind:'merc-rocket-tower',...P.tower,pilot:false},
  {id:'union-td',kind:'union-tactical',...P.unionTd,pilot:false},
  {id:'union-sentry',kind:'union-sentry',...P.unionSentry,pilot:false},
 ],
 personnel:[{personId:'kylie',...P.kylie,boardingTargetId:'kylie-hawk'}],
 companions:[{personId:'kylie',unitId:'kylie-hawk',key:'F2',name:{ja:'キリー',en:'Kylie'}}],
 radioTriggers:[{id:'kylie-spotted',speakerId:'kylie',vehicleKind:'merc-tactical',event:'near-units',unitIds:['plaza-hawk-a','plaza-hawk-b'],range:155,line:{ja:'あちゃーバレちまったぞ',en:'Ah, they spotted us!'}}],
 base:{name:'merc-depot',faction:'merc',...P.power,width:215,depth:200,buildings:[
  {id:'merc-power',kind:'power-plant',name:'Merc電力プラント',...P.power,width:52,depth:46,height:24,health:500,boardable:false},
  {id:'merc-armory',kind:'command',name:'Merc武器庫',...P.armory,width:36,depth:30,height:15,health:250,boardable:true},
 ]},
 waypoints:[{id:1,...P.waypoint1,radius:32},{id:2,...P.waypoint2,radius:42},{id:3,...P.rendezvous,radius:32}],
 objectives:[
  {id:'board-hawk',type:'board-unit',unitId:'player-hawk',label:{ja:'Merc TD HAWCに搭乗',en:'Board the Merc TD HAWC'}},
  {id:'clear-plaza',type:'eliminate',unitIds:['plaza-hawk-a','plaza-hawk-b'],label:{ja:'第1ウェイポイントの敵機を排除',en:'Eliminate the HAWCs at waypoint 1'}},
  {id:'reach-depot',type:'reach',waypointId:2,label:{ja:'第2ウェイポイントへ向かう',en:'Reach waypoint 2'}},
  {id:'stop-infantry',type:'eliminate-sortie',sortieId:'tower-rush',label:{ja:'ロケットタワーへ向かう歩兵を排除',en:'Eliminate the infantry heading for the rocket tower'}},
  {id:'destroy-armory',type:'destroy-facility',facilityIds:['merc-armory'],label:{ja:'キリーがMerc武器庫を破壊する',en:'Kylie destroys the Merc armory'}},
  {id:'rendezvous',type:'reach',waypointId:3,label:{ja:'奥のUnion機と合流',en:'Rendezvous with the Union vehicles'}},
 ],
 infantrySorties:[{id:'tower-rush',facilityId:'merc-power',vehicleKind:'merc-tactical',range:235,count:3,delay:2,interval:2,boardingTargetId:'empty-rocket',nonCombatant:true,afterObjectiveIds:['clear-plaza']}],
 companionSabotage:{personId:'kylie',facilityId:'merc-armory',afterWaypointId:2,afterObjectiveIds:['clear-plaza'],range:240,holdSeconds:3},
 terrain:MISSION_2_1_TERRAIN,rocks:[],tuning:{Easy:{interval:2.6},Medium:{interval:1.9},Hard:{interval:1.35}},
};
