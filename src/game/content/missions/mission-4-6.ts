import type {MissionDefinition} from './types.ts';
import {MAP_4_6_LAVA,MAP_4_6_POINTS,MAP_4_6_RIDGES,MAP_4_6_SOURCE} from './mission-4-6-map.ts';

const originalMap=new URL('../../../../assets/map/4-6/map4-6.png',import.meta.url).href;
const faceSouth=Math.PI;
export const MISSION_4_6:MissionDefinition={
 id:'4-6',title:'Mano-a-Mano',
 subtitle:{ja:'決着',en:'Final confrontation'},
 bgm:{start:{trackId:'bgm-mission-3-3',delay:0},afterDetection:{unitKind:'union-assault',trackId:'bgm-union-march'}},
 briefing:{ja:'夕暮れの黄色いX地点から出撃する。シェリダンは橋手前の広場で待ち、プレイヤーが近づくと低速のAssault HAWKで南の橋へ向かう。先制攻撃はせず、攻撃を受けると反撃する。HAWKと脱出後のシェリダンを倒せ。橋の通過から3秒後に任務失敗となる。',en:'Start from the yellow X at dusk. Sheridan waits in the plaza before the bridge, then moves toward it in a slow Assault HAWK when the player approaches. He only returns fire after being hit. Destroy both his HAWK and Sheridan on foot. The mission fails three seconds after he crosses.'},
 startHint:{ja:'シェリダンのHAWKと脱出した本人を撃破せよ。',en:'Destroy Sheridan’s HAWK and Sheridan on foot.'},
 success:{ja:'シェリダンを撃破した。',en:'Sheridan destroyed.'},
 radio:{ja:'シェリダンが橋を渡る前に阻止せよ。',en:'Stop Sheridan before he crosses the bridge.'},
 playerFaction:'union',friendlyFactions:[],initialIff:'4601',factionCodes:{union:'4601'},
 player:MAP_4_6_POINTS.start,initialYaw:faceSouth,
 assignedUnitId:'player-hawk',startMountedUnitId:'player-hawk',initialView:'first-person',
 briefingPresentation:{
  mapPreview:{src:originalMap,width:908,height:868,viewBox:`${MAP_4_6_SOURCE.x} ${MAP_4_6_SOURCE.y} ${MAP_4_6_SOURCE.width} ${MAP_4_6_SOURCE.height}`,
   label:{ja:'原作4-6の任務地図',en:'Original Mission 4-6 map'},
   mapProjection:{pixelOrigin:{x:249,y:269},worldOrigin:{x:0,z:0},pixelPerWorldX:{x:.25,y:0},pixelPerWorldZ:{x:0,y:-.25}}},
  entries:[{label:{ja:'最重要項目：シェリダンのHAWKと本人を撃破せよ',en:'Primary: defeat Sheridan and his HAWK'},
   detail:{ja:'黄色いX印から出撃する。橋はプレイヤーかシェリダンが近づくと下がり、シェリダンの通過後に上がる。',en:'Launch from the yellow X. The bridge lowers as either pilot approaches and rises after Sheridan crosses.'}}],
 },
 units:[
  {id:'player-hawk',kind:'union-tactical',kindsByDifficulty:{Hard:'union-sentry'},...MAP_4_6_POINTS.start,yaw:faceSouth,pilot:false},
  {id:'sheridan-assault',kind:'union-assault',...MAP_4_6_POINTS.sheridanPlaza,yaw:Math.PI,pilot:true,personId:'sheridan',iff:'4602',overrides:{name:'シェリダン',jp:'シェリダン',speed:30}},
 ],
 waypoints:[{id:1,...MAP_4_6_POINTS.waypoint1,radius:48}],
 objectives:[{id:'eliminate-sheridan',type:'eliminate',unitIds:['sheridan-assault'],crewMustDie:true,label:{ja:'シェリダンのHAWKと脱出した本人を撃破',en:'Destroy Sheridan’s HAWK and Sheridan on foot'}}],
 completionDelay:5,
 personNames:{sheridan:{ja:'シェリダン',en:'Sheridan'}},
 initialRaisedBridges:['sheridan-bridge'],
 bridgeEscape:{unitId:'sheridan-assault',bridgeId:'sheridan-bridge',approach:MAP_4_6_POINTS.bridgeApproach,exit:MAP_4_6_POINTS.bridgeExit,lowerRange:85,meetRange:230,loseDelay:3},
 terrain:{biome:'volcanic',weather:'clear',skyPalette:'amber',ridgeStyle:'rocky',river:MAP_4_6_LAVA,
  halfWidth:888,minZ:-888,maxZ:888,ridgeHeight:50,ridgeVariation:25,seed:46,cliffs:MAP_4_6_RIDGES},
 rocks:[],tuning:{Easy:{interval:2.2},Medium:{interval:1.6},Hard:{interval:1.1}},
};
