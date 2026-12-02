import type {MissionDefinition} from './types.ts';
import {MAP_1_4_CLIFFS,MAP_1_4_POINTS,MAP_1_4_SOURCE} from './mission-1-4-map.ts';

const originalMap=new URL('../../../../assets/map/1-4/1-4-map.png',import.meta.url).href;
const P=MAP_1_4_POINTS;

// Cream ridges are traced from the mission-select map. Meters, health, IFF,
// counts are provisional. The start is the yellow cross. One of each named defender.
export const MISSION_1_4:MissionDefinition={
 id:'1-4',title:'LATLON',
 subtitle:{ja:'Latlon通信基地',en:'Latlon communication base'},
 briefing:{ja:'中央西のDarken Latlon通信基地へ入り、任務を完了する。入るには南のシールドジェネレーターを破壊する。基地の周囲にミーゾン・ガードタワー、セントリー、無人のTD、電力プラントがある。シールド設備の近くにロケットタワーとセントリーがいる。',en:'Enter the Darken Latlon communication base west of center to complete the mission. Destroy the shield generator on the south side before entering. A meson guard tower, a sentry, an empty TD and a power plant stand around the base. A rocket tower and a sentry stand near the shield facility.'},
 startHint:{ja:'Union TD HAWCに搭乗済み。地図の黄色い十字から南を向いている。明るい尾根は歩けない。緑の点は通信基地。南のシールドジェネレーターを壊してから基地へ入る。',en:'You start aboard a Union TD HAWC on the yellow cross, facing south. Bright ridges cannot be crossed. The green dot is the communication base. Destroy the shield generator on the south side, then enter the base.'},
 success:{ja:'Darken Latlon通信基地へ入った。',en:'Entered the Darken Latlon communication base.'},
 radio:{ja:'南のシールドジェネレーターを破壊し、Darken Latlon通信基地へ入れ。',en:'Destroy the shield generator on the south side and enter the Darken Latlon communication base.'},
 briefingPresentation:{mapPreview:{src:originalMap,width:1780,height:1336,viewBox:`${MAP_1_4_SOURCE.x} ${MAP_1_4_SOURCE.y} ${MAP_1_4_SOURCE.width} ${MAP_1_4_SOURCE.height}`,label:{ja:'原作の1-4任務地図',en:'Original mission 1-4 map'},mapProjection:{pixelOrigin:{x:636,y:394},worldOrigin:{x:0,z:0},pixelPerWorldX:{x:.25,y:0},pixelPerWorldZ:{x:0,y:-.25}}},entries:[
  {label:{ja:'Darken Latlon通信基地に入る',en:'Enter the Darken Latlon communication base'},detail:{ja:'南のシールドジェネレーターを破壊するまで、同じ軍の施設には入れない。',en:'Same-faction facilities stay closed until the shield generator on the south side is destroyed.'}},
 ]},
 playerFaction:'union',initialIff:'2620',factionCodes:{union:'2620',darken:'6707'},
 player:{x:P.start.x,z:P.start.z},initialYaw:Math.PI,assignedUnitId:'player-td',startMountedUnitId:'player-td',initialView:'first-person',completionEnabled:true,
 units:[
  {id:'player-td',kind:'union-tactical',x:P.start.x,z:P.start.z,yaw:Math.PI,pilot:false},
  {id:'base-meson',kind:'darken-meson-tower',x:P.meson.x,z:P.meson.z,yaw:Math.PI/2,pilot:true,powerSourceId:'darken-power'},
  {id:'base-sentry',kind:'darken-sentry',x:P.baseSentry.x,z:P.baseSentry.z,yaw:Math.PI/2,pilot:true},
  {id:'spare-td',kind:'darken-tactical',x:P.spareTd.x,z:P.spareTd.z,yaw:0,pilot:false},
  {id:'shield-rocket',kind:'scorp-rocket-tower',x:P.rocket.x,z:P.rocket.z,yaw:0,pilot:true,overrides:{name:'Darken Rocket Tower',jp:'ダーケン軍 ロケットタワー',faction:'darken',color:'#a6522b'}},
  {id:'shield-sentry',kind:'darken-sentry',x:P.shieldSentry.x,z:P.shieldSentry.z,yaw:0,pilot:true},
 ],
 base:{name:'Darken Latlon',faction:'darken',x:P.comm.x,z:P.comm.z,width:80,depth:80,buildings:[
  {id:'darken-latlon',kind:'comm-array',name:'Darken Latlon通信基地',x:P.comm.x,z:P.comm.z,width:36,depth:30,height:17,health:500},
  {id:'darken-power',kind:'power-plant',name:'Darken電力プラント',x:P.power.x,z:P.power.z,width:40,depth:32,height:18,health:400,boardable:false},
  {id:'darken-shield',kind:'shield-generator',name:'Darkenシールドジェネレーター',x:P.shield.x,z:P.shield.z,width:30,depth:26,height:14,health:120,boardable:false},
 ]},
 waypoints:[],
 objectives:[{id:'enter-latlon',type:'board-facility',facilityId:'darken-latlon',label:{ja:'Darken Latlon通信基地に入る',en:'Enter the Darken Latlon communication base'}}],
 terrain:{biome:'desert',weather:'clear',ridgeStyle:'rocky',halfWidth:1200,minZ:-1200,maxZ:1200,ridgeHeight:90,ridgeVariation:24,seed:14,cliffs:MAP_1_4_CLIFFS},
 rocks:[],
 bgm:{start:{trackId:'bgm-betrayal',delay:0}},
 tuning:{Easy:{interval:2.6},Medium:{interval:1.9},Hard:{interval:1.35}},
};
