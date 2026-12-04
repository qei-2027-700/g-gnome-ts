import {radarPoint} from './game/presentation/radar.ts';
import {VEHICLES} from './game/content/vehicles.ts';
import {weaponDisplayName} from './game/content/weapons.ts';
import {MissionCompletion,missionCompletionMarkup,type MissionResult} from './game/presentation/mission-completion.ts';
import {CockpitMotionMeter} from './game/presentation/cockpit-motion.ts';
const cockpitMotion=new CockpitMotionMeter();
import {closeGameTab} from './game/presentation/tab-exit.ts';
import {unionTacticalCockpitShellSvg} from './game/presentation/union-tactical-cockpit.ts';
import {unionAipCockpitShellSvg} from './game/presentation/union-aip-cockpit.ts';
import {unionRocketTowerCockpitShellSvg} from './game/presentation/union-rocket-tower-cockpit.ts';
import {scorpRocketTowerCockpitShellSvg} from './game/presentation/scorp-rocket-tower-cockpit.ts';
import {facilityHologramSvg} from './game/presentation/facility-hologram.ts';
import {scorpCockpitShellSvg} from './game/presentation/scorp-cockpit.ts';
import {asvCockpitShellSvg,asvAimLadderSvg,asvWeaponSymbolSvg} from './game/presentation/asv-cockpit.ts';
import {orderReplies} from './game/content/radio-dialogue.ts';
import {RadioMenu,radioCallout,radioReceptionStatus,radioRejectionMessage} from './game/communications.ts';
import type {AllyCommand,RadioRecipient} from './game/simulation/ally-orders.ts';
import './style.css';
import './startup-splash.css';
import './bridge-control.css';
import {bridgeControlMarkup} from './game/presentation/bridge-control.ts';
import './mission-briefing.css';
import './mission-map.css';
import {missionMap,missionMapObjectives,drawMissionMap} from './game/presentation/mission-map.ts';
import {missionObjectiveText} from './game/presentation/mission-panels.ts';
import {missionBriefing,missionOptionsFrame,briefingDetail} from './game/presentation/mission-briefing.ts';
import './cockpit.css';
import './darken-sentry-cockpit.css';
import {darkenSentryCockpitShellSvg} from './game/presentation/darken-sentry-cockpit.ts';
import './scorp-sentry-cockpit.css';
import {scorpSentryCockpitShellSvg} from './game/presentation/scorp-sentry-cockpit.ts';
import './scorp-assault-cockpit.css';
import {scorpAssaultCockpitShellSvg} from './game/presentation/scorp-assault-cockpit.ts';
import './scorp-tactical-cockpit.css';
import {scorpTacticalCockpitShellSvg} from './game/presentation/scorp-tactical-cockpit.ts';
import './merc-cockpit.css';
import './merc-assault-cockpit.css';
import './union-assault-cockpit.css';
import './meson-cockpit.css';
import {scorpMesonCockpitShellSvg} from './game/presentation/scorp-meson-cockpit.ts';
import {mesonCockpitShellSvg,mesonReticleSvg,mesonHeadingScaleSvg} from './game/presentation/meson-cockpit.ts';
import {mercAssaultCockpitShellSvg} from './game/presentation/merc-assault-cockpit.ts';
import {unionAssaultCockpitShellSvg} from './game/presentation/union-assault-cockpit.ts';
import './union-tactical-cockpit.css';
import './union-aip-cockpit.css';
import './union-rocket-tower-cockpit.css';
import './scorp-rocket-tower-cockpit.css';
import './scorp-meson-tower-cockpit.css';
import {mercCockpitShellSvg} from './game/presentation/merc-cockpit.ts';
import './asv-cockpit.css';
import './scorp-cockpit.css';
import './visom-view.css';
import {visomFrameSvg} from './game/presentation/visom-view.ts';
import {cockpitShellSvg} from './game/presentation/cockpit.ts';
import {DEFAULT_MISSION,MISSIONS,type MissionDefinition} from './game/content/missions/index.ts';
import type {Localized} from './game/content/missions/types.ts';
import {isDesignator,isLaser,isMissile} from './game/simulation/weapons.ts';
import {defaults,validateSettings,type Settings} from './game/settings.ts';
import {readCampaignProgress,recordMissionClear,rememberMission,writeCampaignProgress,type CampaignProgress} from './game/progress.ts';
import {Simulation,distance,angle,isVehicle,isFacility,targetName as baseTargetName,type SelectionTarget,type GameEvent} from './game/simulation/simulation.ts';
import {World} from './game/presentation/renderer.ts';
import {LAB_INITIAL,LAB_CATEGORIES,LAB_FACTIONS,labAnnouncement,labMarkup,labMove,labSelection,LabViewer,type LabState,type LabCategory} from './game/presentation/lab.ts';
import './lab.css';
import {advanceSimulation,pausesSimulation,resolveMissionPanel} from './game/session.ts';
import {toggleCamera} from './game/presentation/camera-mode.ts';
import {readInput,resetIffFromKey} from './game/input.ts';
import {hologramSvg,infantryHologramSvg,HologramPoseSnapshots,updateHologramPose} from './game/presentation/hologram.ts';
import {GameAudio,waypointAnnouncement} from './game/presentation/audio.ts';
import {INFANTRY_LASER_SITE,INFANTRY_WEAPONS} from './game/content/weapons.ts';
const $=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!;
let settings:Settings;try{settings=validateSettings(JSON.parse(localStorage.getItem('gnome.settings.v1')??'null'));}catch{settings=defaults();}
const knownMissionIds=new Set<string>(MISSIONS.map(mission=>mission.id));
let campaign:CampaignProgress=readCampaignProgress(localStorage,knownMissionIds);
let campaignSaveFailed=false;
let selectedMission:MissionDefinition=MISSIONS.find(mission=>mission.id===campaign.lastMissionId)??DEFAULT_MISSION;
if(new URLSearchParams(location.search).get('previewVehicle')==='union-asv'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='3-3')!);
 selectedMission={...base,id:'preview-union-asv',title:'Union ASV · Cockpit Preview',bgm:undefined,
  companions:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  terrain:{...base.terrain,cliffs:[]},units:[base.units.find(unit=>unit.id==='player-asv')!],
 };
}
if(new URLSearchParams(location.search).get('previewVehicle')==='union-aip'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='3-2')!);
 selectedMission={...base,id:'preview-union-aip',title:'Union AIP · Cockpit Preview',bgm:undefined};
}
if(new URLSearchParams(location.search).get('previewVehicle')==='union-rocket-tower'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='1-1')!);
 selectedMission={...base,id:'preview-union-rocket-tower',title:'Union Rocket Tower · Cockpit Preview',bgm:undefined,
  startHint:{ja:'Unionロケットタワーの機内確認。Cで外部視点。',en:'Union Rocket Tower cockpit preview. Press C for an external view.'},
  player:{x:0,z:0},playerFaction:'union',assignedUnitId:'rocket-preview',startMountedUnitId:'rocket-preview',initialView:'first-person',
  companions:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  terrain:{...base.terrain,cliffs:[],peaks:[]},
  units:[{id:'rocket-preview',kind:'union-rocket-tower',x:0,z:0,yaw:0,pilot:false}],
 };
}
if(new URLSearchParams(location.search).get('previewVehicle')==='scorp-rocket-tower'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='1-1')!);
 selectedMission={...base,id:'preview-scorp-rocket-tower',title:'Scorp Rocket Tower · Cockpit Preview',bgm:undefined,
  startHint:{ja:'Scorpロケットタワーの機内確認。Cで外部視点。',en:'Scorp Rocket Tower cockpit preview. Press C for an external view.'},
  player:{x:0,z:0},playerFaction:'scorp',assignedUnitId:'rocket-preview',startMountedUnitId:'rocket-preview',initialView:'first-person',
  companions:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  terrain:{...base.terrain,cliffs:[],peaks:[]},
  units:[{id:'rocket-preview',kind:'scorp-rocket-tower',x:0,z:0,yaw:0,pilot:false}],
 };
}
if(new URLSearchParams(location.search).get('previewVehicle')==='scorp-meson-tower'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='1-1')!);
 selectedMission={...base,id:'preview-scorp-meson-tower',title:'Scorp Meson Tower · Cockpit Preview',bgm:undefined,
  startHint:{ja:'Scorpミーゾン・ガードタワーの機内確認。Cで外部視点。',en:'Scorp Meson Guard Tower cockpit preview. Press C for an external view.'},
  player:{x:0,z:0},playerFaction:'scorp',assignedUnitId:'meson-preview',startMountedUnitId:'meson-preview',initialView:'first-person',
  companions:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  terrain:{...base.terrain,cliffs:[],peaks:[]},
  units:[{id:'meson-preview',kind:'scorp-meson-tower',x:0,z:0,yaw:0,pilot:false}],
 };
}
// Isolated cockpit inspection route; not added to the campaign mission catalog.
if(new URLSearchParams(location.search).get('previewVehicle')==='merc-assault'){
 const base=MISSIONS.find(m=>m.id==='2-4')!;
 selectedMission={...base,id:'preview-merc-assault',title:'Merc Assault · Cockpit Preview',bgm:undefined,
  subtitle:{ja:'Merc Assault コックピット確認',en:'Merc Assault cockpit preview'},
  briefing:{ja:'専用コックピットの確認用。原作任務ではない。外部形状は仮モデル。',en:'Cockpit inspection only. Not an original mission. Exterior geometry is provisional.'},
  startHint:{ja:'Merc Assault HAWCのコックピット確認。C：視点切替、Backspace：降機。',en:'Merc Assault cockpit preview. C: camera, Backspace: eject.'},
  assignedUnitId:'merc-assault-preview',startMountedUnitId:'merc-assault-preview',companions:[],vehicleOverrides:{},
  units:[{id:'merc-assault-preview',kind:'merc-assault',x:0,z:0,yaw:0,pilot:false},{id:'preview-target',kind:'merc-sentry',x:0,z:100,yaw:Math.PI,pilot:false}],
 };
}
if(new URLSearchParams(location.search).get('previewVehicle')==='union-assault'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='1-1')!);
 selectedMission={...base,id:'preview-union-assault',title:'Union Assault · Cockpit Preview',bgm:undefined,
  subtitle:{ja:'ユニオン軍アサルト・ホーク 機内確認',en:'Union Assault cockpit preview'},
  briefing:{ja:'専用コックピットの確認用。原作任務ではない。',en:'Cockpit inspection only. Not an original mission.'},
  startHint:{ja:'ユニオン軍アサルト・ホークの機内確認。Cで外部視点。',en:'Union Assault cockpit preview. Press C for an external view.'},
  player:{x:0,z:40},playerFaction:'union',assignedUnitId:'union-assault-preview',startMountedUnitId:'union-assault-preview',initialView:'first-person',companions:[],assaults:[],garrison:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  units:[{id:'union-assault-preview',kind:'union-assault',x:0,z:40,yaw:0,pilot:false}],
 };
}
if(new URLSearchParams(location.search).get('previewVehicle')==='merc-meson-tower'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='2-6')!);
 selectedMission={...base,id:'preview-merc-meson-tower',title:'Merc Meson · Cockpit Preview',bgm:undefined,
  subtitle:{ja:'ミーゾン・ガードタワー 機内確認',en:'Merc Meson cockpit preview'},
  player:{x:0,z:0},assignedUnitId:'meson-preview',startMountedUnitId:'meson-preview',companions:[],personnel:[],assaults:[],pickups:[],base:undefined,rocks:[],objectives:[],waypoints:[],completionEnabled:false,
  units:[{id:'meson-preview',kind:'merc-meson-tower',x:0,z:0,pilot:false},{id:'aip-preview',kind:'merc-aip',x:32,z:138,yaw:Math.PI,pilot:true}],
  vehicleOverrides:{'merc-aip':{speed:0,ai:{...VEHICLES['merc-aip'].ai,detection:0}}},
 };
}
const darkenPreview=new URLSearchParams(location.search).get('previewVehicle');
if(darkenPreview==='darken-sentry'||darkenPreview==='darken-tactical'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='4-3')!);
 selectedMission={...base,id:`preview-${darkenPreview}`,title:`${VEHICLES[darkenPreview].name} · Cockpit Preview`,bgm:undefined,
  player:{x:0,z:0},playerFaction:'darken',initialIff:'5424',factionCodes:{...base.factionCodes,darken:'5424'},
  startHint:{ja:'Darken HAWCの機内確認。Cで外部視点に切り替える。',en:'Darken HAWC cockpit preview. Press C for an external view.'},
  assignedUnitId:'darken-preview',startMountedUnitId:'darken-preview',initialView:'first-person',companions:[],assaults:[],garrison:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  units:[{id:'darken-preview',kind:darkenPreview,x:0,z:0,yaw:0,pilot:false},...(darkenPreview==='darken-tactical'?[{id:'stalker-target-preview',kind:'darken-tactical' as const,x:0,z:140,yaw:Math.PI,pilot:true,iff:'6707',overrides:{weapons:[],speed:0,ai:{...VEHICLES['darken-tactical'].ai,detection:0}}}]:[])],
 };
}
if(new URLSearchParams(location.search).get('previewVehicle')==='scorp-sentry'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='1-1')!);
 selectedMission={...base,id:'preview-scorp-sentry',title:'Scorp Sentry · Cockpit Preview',bgm:undefined,
  subtitle:{ja:'スコープ軍セントリー・ホーク 機内確認',en:'Scorp Sentry cockpit preview'},
  briefing:{ja:'専用コックピットの確認用。原作任務ではない。',en:'Cockpit inspection only. Not an original mission.'},
  startHint:{ja:'スコープ軍セントリー・ホークの機内確認。Cで外部視点。',en:'Scorp Sentry cockpit preview. Press C for an external view.'},
  player:{x:0,z:40},playerFaction:'scorp',initialIff:'2620',factionCodes:{...base.factionCodes,scorp:'2620'},
  assignedUnitId:'scorp-preview',startMountedUnitId:'scorp-preview',initialView:'first-person',companions:[],assaults:[],garrison:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  units:[{id:'scorp-preview',kind:'scorp-sentry',x:0,z:40,yaw:0,pilot:false}],
 };
}
if(new URLSearchParams(location.search).get('previewVehicle')==='scorp-assault'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='1-1')!);
 selectedMission={...base,id:'preview-scorp-assault',title:'Scorp Assault · Cockpit Preview',bgm:undefined,
  subtitle:{ja:'スコープ軍アサルト・ホーク 機内確認',en:'Scorp Assault cockpit preview'},
  briefing:{ja:'専用コックピットの確認用。原作任務ではない。',en:'Cockpit inspection only. Not an original mission.'},
  startHint:{ja:'スコープ軍アサルト・ホークの機内確認。Cで外部視点。',en:'Scorp Assault cockpit preview. Press C for an external view.'},
  player:{x:0,z:40},playerFaction:'scorp',assignedUnitId:'scorp-assault-preview',startMountedUnitId:'scorp-assault-preview',initialView:'first-person',companions:[],assaults:[],garrison:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  units:[{id:'scorp-assault-preview',kind:'scorp-assault',x:0,z:40,yaw:0,pilot:false}],
 };
}
if(new URLSearchParams(location.search).get('previewVehicle')==='scorp-tactical'){
 const base=structuredClone(MISSIONS.find(m=>m.id==='3-3')!);
 selectedMission={...base,id:'preview-scorp-tactical',title:'Scorp Tactical · Cockpit Preview',bgm:undefined,
  subtitle:{ja:'スコープ軍タクティカル・ホーク 機内確認',en:'Scorp Tactical cockpit preview'},
  briefing:{ja:'専用コックピットの確認用。原作任務ではない。',en:'Cockpit inspection only. Not an original mission.'},
  startHint:{ja:'スコープ軍タクティカル・ホークの機内確認。Cで外部視点。',en:'Scorp Tactical cockpit preview. Press C for an external view.'},
  player:{x:0,z:40},playerFaction:'scorp',initialIff:'2620',factionCodes:{...base.factionCodes,scorp:'2620'},
  assignedUnitId:'scorp-td-preview',startMountedUnitId:'scorp-td-preview',initialView:'first-person',companions:[],assaults:[],garrison:[],base:undefined,rocks:[],minefields:[],objectives:[],waypoints:[],completionEnabled:false,
  units:[{id:'scorp-td-preview',kind:'scorp-tactical',x:0,z:40,yaw:0,pilot:false}],
 };
}
let launched=false,exitClosing=false;
const showStartupLogo=!new URLSearchParams(location.search).has('previewVehicle');
let startupActive=showStartupLogo;
let sim=new Simulation(settings.difficulty,selectedMission,{playerGashrVulnerable:settings.playerGashrVulnerable}), panel:string|null='briefing', previousPanel:string|null='briefing';
let labState:LabState={...LAB_INITIAL},labViewer:LabViewer|null=null;
let draft=structuredClone(settings), keys=new Set<string>(), mouseFire=false, dragging=false, abort=false, capture:string|null=null;
const radio=new RadioMenu();
const t=(ja:string,en:string)=>settings.locale==='ja'?ja:en;
const local=(text:Localized)=>settings.locale==='ja'?text.ja:text.en;
const objectiveText=(o:Simulation['objectiveStates'][number])=>`${o.done?'✓':'○'} ${missionObjectiveText(o,settings.locale)}`;
const app=$('#app');app.innerHTML=`
<main id="station"><aside id="squadOrders" aria-label="味方への指示"></aside><canvas id="world" aria-label="G-Nome 3D game viewport"></canvas><div id="vignette"></div><svg id="unionInfantryHelmet" viewBox="0 0 1290 970" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="uHelmetMetal" x2="0" y2="1"><stop stop-color="#d0d0c7"/><stop offset=".2" stop-color="#777d78"/><stop offset=".48" stop-color="#333b38"/><stop offset=".72" stop-color="#96978b"/><stop offset="1" stop-color="#252d29"/></linearGradient><linearGradient id="uHelmetSide" x2="1" y2="0"><stop stop-color="#1c2421"/><stop offset=".45" stop-color="#778079"/><stop offset=".72" stop-color="#a8aaa0"/><stop offset="1" stop-color="#343b37"/></linearGradient><linearGradient id="uHelmetBronze" x2="0" y2="1"><stop stop-color="#aa6d30"/><stop offset=".25" stop-color="#59391e"/><stop offset=".75" stop-color="#8d5225"/><stop offset="1" stop-color="#231b14"/></linearGradient><pattern id="uHelmetMesh" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0L8 8M8 0L0 8" stroke="#969a90" stroke-opacity=".15" stroke-width="1"/></pattern><pattern id="uHelmetSpeaker" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.5" fill="#afb4ad"/><circle cx="15" cy="15" r="2.5" fill="#afb4ad"/></pattern></defs><path fill="#171d1b" fill-rule="evenodd" d="M0 0H1290V970H0ZM60 150Q118 129 226 140L1060 140Q1174 134 1232 155L1232 592Q1223 668 1138 681L800 681 662 589 577 589 450 681 165 676Q70 663 58 597Z"/><path d="M60 150Q118 129 226 140L1060 140Q1174 134 1232 155L1232 592Q1223 668 1138 681L800 681 662 589 577 589 450 681 165 676Q70 663 58 597Z" fill="none" stroke="url(#uHelmetMetal)" stroke-width="30"/><path d="M0 0H214L254 18H1032L1080 0H1290V127Q1185 111 1060 127H226Q118 115 0 143ZM0 116Q25 113 54 138L77 576Q85 650 164 692L152 738Q76 713 31 673L0 632ZM1290 116Q1265 113 1236 138L1213 576Q1205 650 1126 692L1138 738Q1214 713 1259 673L1290 632ZM0 970V717L150 742L218 970ZM1290 970V717L1140 742L1072 970ZM150 741Q262 672 451 674L577 580H665L802 674Q1018 671 1140 741L1122 970H168Z" fill="url(#uHelmetMetal)"/><path d="M0 713L150 741L218 970H0ZM1290 713L1140 741L1072 970H1290Z" fill="url(#uHelmetBronze)"/><path d="M168 741Q274 687 451 684L577 596H665L802 684Q1015 685 1122 741V970H168Z" fill="#101513"/><path d="M168 741Q274 687 451 684L577 596H665L802 684Q1015 685 1122 741V970H168Z" fill="url(#uHelmetMesh)"/><path d="M0 113L58 143M1290 113L1232 143M45 260L69 602M1245 260L1221 602" fill="none" stroke="#d3d5ce" stroke-opacity=".75" stroke-width="12"/><circle cx="294" cy="840" r="101" fill="#1a211e" stroke="url(#uHelmetMetal)" stroke-width="16"/><circle cx="996" cy="840" r="101" fill="#1a211e" stroke="url(#uHelmetMetal)" stroke-width="16"/><circle cx="294" cy="840" r="79" fill="url(#uHelmetSpeaker)" stroke="#68706a" stroke-width="3"/><circle cx="996" cy="840" r="79" fill="url(#uHelmetSpeaker)" stroke="#68706a" stroke-width="3"/><path d="M190 747L253 713M1100 747L1037 713M477 960H813" fill="none" stroke="#c5c3b7" stroke-width="12"/><path d="M0 72h22v42H0m1268-42h22v42h-22" fill="#9b4738" stroke="#d06b53" stroke-width="7"/></svg><div id="infantryIff"><small>IFF</small><b id="infantryIffCode">2620</b></div>
<header class="topbar"><div class="brand">G–NOME <span>RECONSTRUCTION / 01</span></div><div class="mission-id">${sim.mission.id} <b>${sim.mission.title.toUpperCase()}</b></div><nav><button id="mapButton">B · 任務</button><button id="settingsButton">設定</button><button id="pauseButton">P · 一時停止</button></nav></header>
<div id="cockpit" aria-hidden="true">${cockpitShellSvg()}${darkenSentryCockpitShellSvg()}${scorpSentryCockpitShellSvg()}${scorpAssaultCockpitShellSvg()}${scorpTacticalCockpitShellSvg()}${unionTacticalCockpitShellSvg()}${unionAipCockpitShellSvg()}${unionRocketTowerCockpitShellSvg()}${scorpRocketTowerCockpitShellSvg()}${mercCockpitShellSvg()}${mercAssaultCockpitShellSvg()}${unionAssaultCockpitShellSvg()}${mesonCockpitShellSvg()}${scorpMesonCockpitShellSvg()}${asvCockpitShellSvg()}${scorpCockpitShellSvg()}${asvAimLadderSvg()}<div class="cockpit-well-underlay"></div><div class="cockpit-reference-metal"></div><div class="canopy top"></div><div class="pillar left"></div><div class="pillar right"></div><div class="dashboard"></div><div class="dash-rim"></div><div class="cockpit-grain"></div><div class="overhead-display"><span>UNION SYSTEMS</span><b>HAWC / PWL–01</b></div>
<div class="weapon-panel"><div><i>1</i> <b id="weapon1">FLECH</b> <span id="ammo"></span>${asvWeaponSymbolSvg('gun')}</div><div><i>2</i> <b id="weapon2">FIL-30</b> <span id="ammo2"></span>${asvWeaponSymbolSvg('laser')} <span class="charge-meter" id="laserCharge" role="progressbar" aria-label="レーザー充填" aria-valuemin="0" aria-valuemax="100"><span id="laserChargeFill"></span></span></div><div hidden><i>3</i> <b id="weapon3"></b> <span id="ammo3"></span>${asvWeaponSymbolSvg('missile')}</div><div hidden><i>4</i> <b id="weapon4"></b> <span id="ammo4"></span>${asvWeaponSymbolSvg('missile')}</div></div><div class="iff-display">IFF <strong id="iffDisplay">2620</strong></div>
<div class="instrument target-instrument"><div class="micro">TARGET HOLOGRAM</div><div class="holo-grid"></div><div id="targetHologram" hidden></div><div id="targetShieldMeter" hidden><div id="targetShieldFill"></div></div><div id="targetData">NO TARGET</div><button id="clearTarget" hidden title="目標選択を解除">×</button></div>
<div id="pingLight" role="img" aria-label="敵未検知"><span>PING</span></div><div class="instrument radar-instrument"><div class="micro">RADAR / <span id="radarRange">400</span> M <button id="radarZoomIn" title="レーダー拡大">＋</button><button id="radarZoomOut" title="レーダー縮小">−</button></div><canvas id="radar" width="400" height="240"></canvas></div>
<div class="instrument self-instrument"><div class="micro" id="unitName">UNION SENTRY</div><div class="holo-grid"></div><div class="mech-holo" id="selfHologram"></div><div class="vertical-meter"><div id="shieldFill"></div></div><div class="asv-energy-meter" role="progressbar" aria-label="ASVエネルギー" aria-valuemin="0" aria-valuemax="100"><div id="asvEnergyFill"></div></div></div></div>
<section id="infantryWeapons" class="infantry-weapons" aria-label="歩兵の武器と充填"><div class="foot-panel-heading">INFANTRY · ARMAMENT</div><div class="foot-weapon" id="rifleWeapon"><div class="foot-weapon-label"><i>1</i><b>PRIF44</b>${asvWeaponSymbolSvg('gun')}<span class="foot-ammo"><small>AMMO</small><span id="rifleAmmo" aria-label="PRIF44の弾数、試作版では無制限">∞</span></span></div><div class="foot-weapon-charge"><small>CHARGE</small><progress id="rifleCharge" max="100" value="100" aria-label="PRIF44の充填"></progress><span id="rifleReady">READY</span></div></div><div class="foot-weapon" id="gasWeapon"><div class="foot-weapon-label"><i>2</i><b>GASHR</b><span id="gasCartridges" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="foot-ammo"><small>AMMO</small><span id="gasAmmo">5</span></span></div><div class="foot-weapon-charge"><small>CHARGE</small><progress id="gasCharge" max="100" value="100" aria-label="GASHRの充填"></progress><span id="gasReady">READY</span></div></div><div class="foot-weapon" id="eggerWeapon" hidden><div class="foot-weapon-label"><i>3</i><b>EGGR</b><span class="foot-ammo"><small>AMMO</small><span id="eggerAmmo" aria-label="EGGRの残弾">2</span></span></div><div class="foot-weapon-charge"><small>CHARGE</small><progress id="eggerCharge" max="100" value="100" aria-label="EGGRの充填"></progress><span id="eggerReady">READY</span></div></div><div class="foot-weapon" id="laserSiteWeapon" hidden><div class="foot-weapon-label"><i>4</i><b>LaserSite</b></div><div class="foot-weapon-charge"><small>CHARGE</small><progress id="laserSiteCharge" max="100" value="100" aria-label="LaserSiteの充填"></progress><span id="laserSiteReady">READY</span></div></div></section><div id="flightHud"><div class="compass"><span id="heading">N · 000°</span><div class="ticks">╵┊╵┊╵┊╵┊╵┊╵┊╵┊╵┊╵┊╵</div>${mesonHeadingScaleSvg()}</div><div class="reticle" id="reticle">${mesonReticleSvg()}<i></i><b></b><span id="lockDistance"></span></div><div id="waypointMarker" hidden aria-label="第一ウェイポイント"><b>1</b><span></span></div><div class="throttle-meter"><div id="throttleFill"></div><span>THR</span></div><div id="targetBracket" hidden></div><div id="targetDirection" hidden></div></div>
<aside class="telemetry"><div><small id="modeLabel">INFANTRY</small><b id="speed">0 <em>KM/H</em></b></div><div class="stat"><label>SHIELD <span id="shieldText">—</span></label><progress id="shield" max="100" value="100"></progress></div><div class="stat"><label>ARMOR <span id="armorText">100%</span></label><progress id="armor" max="100" value="100"></progress></div><div class="stat"><label>ENERGY <span id="energyText">—</span></label><progress id="energy" max="100" value="100"></progress></div></aside>
<div class="objectives"><span class="micro">MISSION PROGRESS</span><div id="missionObjectives"></div></div>
<section id="missileHud" hidden aria-label="VISOMミサイルビュー">${visomFrameSvg()}<header><div><small>WIRE GUIDANCE / OPTICAL FEED</small><strong>VISOM <span>MISSILE VIEW</span></strong></div><b class="signal">● LIVE</b></header><div class="missile-crosshair"><i></i><b></b></div><div class="missile-readout"><span id="missileFlight"></span><span id="missileHits"></span></div><div class="missile-controls"><span>↑↓ / W S · PITCH　←→ / A D · STEER</span><button id="releaseGuidance">Space · 機体ビューへ戻る</button></div></section>
<div id="facilityInterior" class="facility-interior" hidden></div><div id="notice" role="status" aria-live="polite"></div><button id="boardButton" class="board-prompt" hidden>F · Union Sentryに搭乗</button>
<footer><div id="controls">W/S 移動 · A/D 旋回 · 1/2 射撃 · C 視点 · B 任務</div><div class="right"><span id="viewLabel">INFANTRY VIEW</span><button id="iffButton">IFF</button><button id="commButton">F1 / G · 通信</button><button id="abortButton">任務中断</button></div></footer>
<div id="bridgeInterior" hidden>${bridgeControlMarkup()}</div><div id="overlay"></div><div id="damageFlash"></div><div id="renderError" role="alert" hidden></div></main><div id="startupSplash" class="startup-splash" role="img" aria-label="G-NOME" ${showStartupLogo?'':'hidden'}><svg class="startup-logo" viewBox="0 0 900 220" aria-hidden="true"><defs><linearGradient id="startupMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f2dc"/><stop offset=".28" stop-color="#a4b3ac"/><stop offset=".5" stop-color="#354b4c"/><stop offset=".64" stop-color="#c6d0be"/><stop offset="1" stop-color="#5a756f"/></linearGradient></defs><text class="logo-shadow" x="450" y="159">G-NOME</text><text class="logo-face" x="450" y="159">G-NOME</text><text class="logo-edge" x="450" y="159">G-NOME</text></svg></div>`;
if(startupActive)$('#station').inert=true;else $('#startupSplash').remove();
const canvas=$<HTMLCanvasElement>('#world');let world:World;
try{world=new World(canvas,sim);}catch(error){$('#startupSplash').remove();$('#station').inert=false;$('#overlay').innerHTML=`<section class="modal"><h1>3Dを開始できませんでした</h1><p>WebGLが利用できるブラウザで開いてください。</p><pre></pre></section>`;$('#overlay pre').textContent=String(error);throw error;}
new ResizeObserver(()=>world.engine.resize()).observe(canvas);
const audio=new GameAudio(settings);
const completion=new MissionCompletion();
let noticeUntil=0,uiTimer=0;
function notice(text:string){$('#notice').textContent=text;noticeUntil=performance.now()+4500;}
function speak(ja:string,en:string,profile:'young'|'solemn'='young',priority=false){audio.say(ja,en,profile,priority);}
function presentLab(next:LabState,entered=false){const previous=labSelection(labState).item?.id;labState=next;if(panel==='lab')renderPanel();else setPanel('lab');const callout=labAnnouncement(previous,labSelection(labState).item,entered);if(callout)speak(callout.ja,callout.en,callout.voice,true);}
function clearInput(){keys.clear();mouseFire=false;dragging=false;}
function setPanel(next:string|null){if(panel==='completion'&&completion.active&&next!=='completion')return;if(panel==='abort'&&next!==null&&next!=='completion'&&next!=='briefing')return;next=resolveMissionPanel(next,launched,abort||sim.status!=='running');if(next==='briefing'){launched=false;audio.resetMissionMusic();}if(next!=='comm')radio.close();else if(!radio.isOpen)radio.begin();panel=next;$('#station').dataset.panel=next??'running';clearInput();if(pausesSimulation(panel))audio.pause(panel==='result'||panel==='completion'&&completion.result==='failed',panel==='completion'&&completion.result!=='aborted');else audio.resume();renderPanel();}
function restart(){completion.cancel();sim=new Simulation(settings.difficulty,selectedMission,{playerGashrVulnerable:settings.playerGashrVulnerable});world.reset(sim);audio.settings=settings;audio.beginMissionMusic(sim.mission);abort=false;launched=true;setPanel(null);notice(local(sim.mission.startHint));canvas.focus();}
function beginMissionCompletion(result:MissionResult){if(!completion.start(result))return;if(!completion.active){finishMissionCompletion();return;}world.completionTime=0;setPanel('completion');$('#overlay').style.setProperty('--door-closure','0');}
function finishMissionCompletion(){launched=false;abort=false;sim=new Simulation(settings.difficulty,selectedMission,{playerGashrVulnerable:settings.playerGashrVulnerable});world.reset(sim);setPanel('briefing');}
function updateLabels(){document.title=`G-NOME · ${sim.mission.title}`;document.documentElement.lang=settings.locale;$('.mission-id').textContent=`${sim.mission.id} · ${sim.mission.title.toUpperCase()}`;$('#mapButton').textContent=t('B · 任務','B · Mission');$('#settingsButton').textContent=t('設定','Settings');$('#pauseButton').textContent=t('P · 一時停止','P · Pause');$('#abortButton').textContent=t('任務中断','Abort');$('#commButton').textContent=t('F1 / G · 通信','F1 / G · Radio');}
function renderPanel(){const mission=sim.mission;const overlay=$('#overlay');labViewer?.dispose();labViewer=null;overlay.classList.toggle('active',!!panel);if(!panel){overlay.innerHTML='';return;}
const button=(action:string,label:string,cls='')=>`<button class="${cls}" data-action="${action}">${label}</button>`;
if(panel==='briefing')overlay.innerHTML=missionBriefing(mission,MISSIONS,settings.locale,campaign);
else if(panel==='lab')overlay.innerHTML=labMarkup(labState,settings.locale);
else if(panel==='completion')overlay.innerHTML=missionCompletionMarkup(completion.result);
else if(panel==='map')overlay.innerHTML=missionMap(sim,settings.locale);
else if(panel==='settings') {const labels:Record<string,string>={forward:'前進／出力上昇',back:'後退／出力低下',left:'左旋回',right:'右旋回',lookUp:'視線を上へ',lookDown:'視線を下へ',stop:'停止',center:'照準をセンターへ',boost:'出力全開',fire1:'武器1',fire2:'武器2',fire3:'武器3',fire4:'武器4',board:'搭乗',eject:'降機',camera:'後方ビュー',cameraDiagonal:'斜めビュー',map:'任務地図',waypoint:'ウェイポイント',target:'最寄りの敵',targetCursor:'照準内の目標選択',track:'追尾照準',prone:'全身伏せ',kneel:'片膝',pause:'一時停止',comm:'通信'};
 const settingsBody=`<span class="eyebrow">SYSTEM CONFIGURATION</span><h1>${t('設定','SETTINGS')}</h1><div class="settings-grid"><div><label class="field">${t('難易度（次の任務から）','Difficulty (next mission)')}<select id="difficulty">${['Easy','Medium','Hard'].map(v=>`<option ${v===draft.difficulty?'selected':''}>${v}</option>`).join('')}</select></label><label class="field">${t('主人公の搭乗機へのGASHR','GASHR against player vehicle')}<select id="playerGashrVulnerable"><option value="false" ${!draft.playerGashrVulnerable?'selected':''}>${t('効かない','No effect')}</option><option value="true" ${draft.playerGashrVulnerable?'selected':''}>${t('効く','Eject player')}</option></select></label><label class="field">${t('表示・音声の言語','Language')}<select id="locale"><option value="ja" ${draft.locale==='ja'?'selected':''}>日本語</option><option value="en" ${draft.locale==='en'?'selected':''}>English</option></select></label>${(['sfx','voice','music','sensitivity'] as const).map(k=>`<label class="field">${({sfx:'SE / Sound effects',voice:'音声 / Voice',music:'BGM',sensitivity:'照準感度 / Sensitivity'})[k]}<input data-setting="${k}" type="range" min="0" max="${k==='sensitivity'?2:1}" step="0.05" value="${draft[k]}"></label>`).join('')}<label class="field file">${t('手元のBGMを再生（端末内のみ）','Load local BGM (stays on your device)')}<input id="musicFile" type="file" accept="audio/*"></label><p class="muted">${t('システム案内と人物別の通信音声に対応しています。システム案内の声質は環境に依存します。','System announcements and character radio voices are supported. System announcement voices vary by device.')}<br>${t('難易度補正は仮設定。Easyが初期値です。','Difficulty modifiers are provisional. Default: Easy.')}</p></div><div><h2>${t('キー設定 · Windows / macOS','KEY BINDINGS · WINDOWS / MACOS')}</h2><div class="bindings">${Object.entries(draft.bindings).map(([key,value])=>`<label>${settings.locale==='ja'?labels[key]:key}<button data-binding="${key}">${capture===key?'PRESS KEY…':value.replace('Key','').replace('Digit','')}</button></label>`).join('')}</div><p class="muted">${t('ボタンを選び、割り当てたいキーを押します。Escで割り当てを取消。設定はEsc／Backspaceで元の画面へ戻ります。Fキーの通信は画面操作でも利用できます。','Click a binding and press a key. Esc cancels. Radio is also available through on-screen controls.')}</p></div></div><div class="actions">${button('save',t('保存して戻る','SAVE'),'primary')}${button('cancel',t('取消','CANCEL'))}${button('defaults',t('初期設定','DEFAULTS'))}</div><p id="settingsError" role="status"></p>`;overlay.innerHTML=launched?`<section class="modal settings-modal">${settingsBody}</section>`:missionOptionsFrame(settingsBody,mission,MISSIONS,settings.locale,campaign);
} else if(panel==='iff')overlay.innerHTML=`<section class="modal narrow"><span class="eyebrow">IDENTIFICATION / FRIEND OR FOE</span><h1>IFF CODE</h1><form id="iffForm"><label class="field">${t('4桁・各桁0〜7','Four octal digits (0–7)')}<input id="iffInput" inputmode="numeric" pattern="[0-7]{4}" maxlength="4" value="${sim.iff}" required></label><p class="muted">${t(`初期値：${mission.initialIff}。識別コードの対応は任務の定義に従います。`,`Initial: ${mission.initialIff}. Identification follows the mission definition.`)}</p><button class="primary" type="submit">${t('適用','APPLY')}</button> <button type="button" data-action="resetIff">${t('初期コードに戻す','RESET TO INITIAL')}</button> ${button('close',t('戻る','BACK'))}</form></section>`;
else if(panel==='comm'){
 const members=sim.radioMembers,selected=members.filter(m=>radio.recipient==='all'?m.includeInAllCommands!==false:m.personId===radio.recipient),statusMembers=radio.recipient==='all'?selected:members;
 overlay.innerHTML=`<section class="modal radio-panel"><span class="eyebrow">COMMUNICATIONS · LIVE</span><h2>${t('通信','RADIO')} · ${radio.recipient===null?t('宛先選択','RECIPIENT'):radio.recipient==='all'?t('全員','ALL'):local(selected[0]?.name??{ja:'不在',en:'Absent'})}</h2><p>${t('目標','Target')}: ${sim.target?targetName(sim.target):t('未選択','None')}</p>${radio.recipient===null?button('radio-recipient:all',t('F1 · 全員','F1 · All'))+members.map(m=>button('radio-recipient:'+m.personId,m.key+' · '+local(m.name))).join(''):`${button('radio-order:attack',attackOrderLabel())}${button('radio-order:board',(sim.selected?t('F4 · 選択機体に搭乗','F4 · Board selected vehicle'):t('F4 · 自分の機体へ同乗','F4 · Board my vehicle')))}${button('radio-order:disembark',t('F6 · 降機','F6 · Disembark'))}${button('radio-order:follow',(sim.target?t('F5 · 選択目標へ移動・追従','F5 · Move to / follow selected target'):t('F5 · プレイヤーに追従','F5 · Follow player')))}${button('radio-order:hold',t('F7 · 停止・命令解除','F7 · Hold / cancel order'))}`}<p class="muted">${statusMembers.length?statusMembers.map(m=>`<span data-radio-status="${m.personId}">${local(m.name)}: ${radioReceptionStatus(sim,m,settings.locale)}</span>`).join('<br>'):t('指揮できる味方はいません','No squad members')}</p>${radio.recipient!==null?button('radio-recipients',t('宛先を選び直す','Choose another recipient')):''}${button('close',t('Esc · 閉じる','Esc · Close'))}</section>`;
}
else if(panel==='exit')overlay.innerHTML=`<div class="exit-menu-background" inert aria-hidden="true">${missionBriefing(mission,MISSIONS,settings.locale,campaign)}</div><section class="modal narrow" role="dialog" aria-modal="true" aria-labelledby="exitTitle"><span class="eyebrow">EXIT GAME</span><h1 id="exitTitle">${t('よろしいですか？','Are you sure?')}</h1><p id="exitMessage">${t('このブラウザタブを閉じます。','Close this browser tab.')}</p><div class="actions">${button('confirmExit',t('Y · 終了する','Y · EXIT'),'danger')}${button('cancelExit',t('N · 戻る','N · BACK'))}</div></section>`;
else if(panel==='abort')overlay.innerHTML=`<section class="modal narrow"><span class="eyebrow">ABORT MISSION</span><h1>${t('よろしいですか？','Abort this mission?')}</h1><p>${t('現在の任務を終了します。','Your current mission will end.')}</p><div class="actions">${button('confirmAbort',t('Y · 終了する','Y · ABORT'),'danger')}${button('close',t('N · 続ける','N · CONTINUE'))}</div></section>`;
else if(panel==='result')overlay.innerHTML=`<section class="modal narrow result${!abort&&sim.status!=='won'?' failed':''}"><span class="eyebrow">MISSION ${mission.id}</span><h1>${abort?'MISSION ABORTED':sim.status==='won'?'MISSION COMPLETE':'MISSION FAILED'}</h1><p>${abort?t('任務を中断しました。','Mission aborted.'):sim.status==='won'?local(mission.success):sim.lossReason==='bridge-escaped'?t('シェリダンが橋を渡りました。','Sheridan crossed the bridge.'):t('主人公が戦闘不能です。','The player has been killed.')}</p><dl><div><dt>TIME</dt><dd>${Math.floor(sim.time/60)}:${String(Math.floor(sim.time%60)).padStart(2,'0')}</dd></div><div><dt>OBJECTIVES</dt><dd>${sim.objectiveStates.filter(o=>o.done).length} / ${mission.objectives.length}</dd></div><div><dt>DIFFICULTY</dt><dd>${sim.difficulty}</dd></div></dl><div class="actions">${button('start',t('再挑戦','RETRY'),'primary')}${button('briefing',t('任務説明へ','BRIEFING'))}</div></section>`;
else overlay.innerHTML=`<section class="modal narrow"><span class="eyebrow">SIMULATION PAUSED</span><h1>${t('一時停止','PAUSED')}</h1><div class="actions">${button('close',t('再開 · P','RESUME · P'),'primary')}${button('settings',t('設定','SETTINGS'))}${button('abort',t('任務中断','ABORT'))}</div></section>`;
if(panel==='lab'){const item=labSelection(labState).item,preview=document.querySelector<HTMLCanvasElement>('#labCanvas');if(item&&preview)labViewer=new LabViewer(preview,item,mission);}
if(panel==='map')drawMap();
if((panel==='briefing'||panel==='exit')&&document.querySelector('#briefingMap'))drawMap('briefingMap');
$('#station').setAttribute('data-panel',panel??'running');
if(panel==='settings'){
  $('#difficulty').onchange=()=>draft.difficulty=$<HTMLSelectElement>('#difficulty').value as Settings['difficulty'];$<HTMLSelectElement>('#playerGashrVulnerable').onchange=()=>draft.playerGashrVulnerable=$<HTMLSelectElement>('#playerGashrVulnerable').value==='true';$('#locale').onchange=()=>draft.locale=$<HTMLSelectElement>('#locale').value as Settings['locale'];
  document.querySelectorAll<HTMLInputElement>('[data-setting]').forEach(el=>el.oninput=()=>{const key=el.dataset.setting as 'sfx';draft[key]=Number(el.value);});
  $<HTMLInputElement>('#musicFile').onchange=async()=>{const f=$<HTMLInputElement>('#musicFile').files?.[0];if(f){audio.unlock();try{await audio.loadMusic(f);$('#settingsError').textContent=t('BGMを読み込みました。任務再開時に再生します。','Music loaded. Playback resumes with the mission.');audio.pause();}catch{$('#settingsError').textContent=t('この音声形式は再生できません。','Unsupported audio format.');}}};
}
if(panel==='iff')$('#iffForm').onsubmit=e=>{e.preventDefault();const value=$<HTMLInputElement>('#iffInput').value;if(sim.changeIff(value)){setPanel(null);notice(`IFF → ${value}`);}};
}
function openSettings(){if(panel==='settings'||panel==='abort'||panel==='completion')return;previousPanel=panel;draft=structuredClone(settings);setPanel('settings');}
function announceRadioRecipient(recipient:RadioRecipient|null){audio.unlock();const line=radioCallout(sim.mission.companions??[],recipient);if(line)void audio.sayRadio([{line}],'solemn');else void audio.radioSquelch();}
function closeCommunications(){setPanel(null);void audio.radioSquelch();}
function openCommunications(recipient:RadioRecipient|null=null){if(panel==='briefing'||panel==='result'||sim.status!=='running'||sim.guidedMissile||sim.passenger||abort)return;radio.begin(recipient);setPanel('comm');announceRadioRecipient(recipient);}
function attackOrderLabel(){return radio.recipient&&sim.iffCommand(radio.recipient)?t('F1 · 自分のIFFを使わせる','F1 · USE MY IFF'):t('F1 · 選択目標を攻撃','F1 · Attack selected target');}
function sendRadio(command:AllyCommand){if(!radio.recipient)return;const result=sim.sendAllyOrder(radio.recipient,command);if(result.accepted.length){setPanel(null);canvas.focus();}else{notice(result.error==='target'?(command==='board'?t('搭乗可能な機体を選択してください。','Select a boardable vehicle.'):t('攻撃する敵を選択してください。','Select an enemy target.')):radioRejectionMessage(sim,result,settings.locale));renderPanel();}}

function requestAbort(){if(!launched||sim.status!=='running'||abort||panel==='abort'||panel==='completion')return;setPanel('abort');audio.sayAlert('よろしいですか','Are you sure?');}
function openMissionList(){
 const list=$<HTMLElement>('#missionList');
 list.hidden=false;
 (list.querySelector<HTMLElement>('[aria-current]')??list.querySelector<HTMLElement>('.console-mission-options button'))?.focus();
}
function closeMissionList(){
 $<HTMLElement>('#missionList').hidden=true;
 $<HTMLButtonElement>('.console-load').focus();
}
function persistCampaign(next:CampaignProgress){
 if(next===campaign)return;
 campaign=next;
 if(writeCampaignProgress(localStorage,campaign)||campaignSaveFailed)return;
 campaignSaveFailed=true;
 notice(t('進行状況を保存できませんでした。この画面を閉じるまで表示は残ります。','Could not save campaign progress. It stays on this screen until you leave.'));
}
function saveMissionClear(){persistCampaign(recordMissionClear(campaign,{id:sim.mission.id,difficulty:sim.difficulty,timeSeconds:sim.time},knownMissionIds));}
function selectMission(id:string){
 const mission=MISSIONS.find(m=>m.id===id);
 if(!mission)return;
 persistCampaign(rememberMission(campaign,mission.id,knownMissionIds));
 audio.resetMissionMusic();
 selectedMission=mission;
 sim=new Simulation(settings.difficulty,selectedMission,{playerGashrVulnerable:settings.playerGashrVulnerable});
 world.reset(sim);
 updateLabels();
 renderPanel();
}
function action(name:string){if(name.startsWith('selectMission:')){selectMission(name.slice(14));return;}if(name==='loadMissions'||name==='newMission'){openMissionList();return;}if(name==='closeMissions'){closeMissionList();return;}if(panel==='completion'||panel==='abort'&&!['confirmAbort','close'].includes(name))return;if(name==='radio-recipients'){radio.begin();renderPanel();return;}if(name.startsWith('radio-recipient:')){radio.select(name.slice(16));announceRadioRecipient(radio.recipient);renderPanel();return;}if(name.startsWith('radio-order:')){sendRadio(name.slice(12) as AllyCommand);return;}if(name.startsWith('lab-category:')){const category=name.slice(13) as LabCategory;if(LAB_CATEGORIES.includes(category))presentLab({...labState,category,index:0});return;}if(name.startsWith('lab-faction:')){const faction=name.slice(12) as LabState['faction'];if(LAB_FACTIONS.includes(faction))presentLab({...labState,faction,index:0});return;}if(name.startsWith('lab-view:')){labViewer?.view(name.slice(9) as 'front'|'side'|'back');return;}if(name.startsWith('lab-zoom:')){labViewer?.zoom(name.slice(9) as 'in'|'out');return;}switch(name){case'loadout':presentLab({...LAB_INITIAL},true);break;case'credits':{const detail=$('#briefingDetail');detail.textContent=t('G-NOME 再現プロジェクト。開始前画面は提供された原作画像を使用。地形と配置、一部の性能値は仮設定。','G-NOME reconstruction. Mission console artwork from the supplied reference. Terrain, placement and some performance values are provisional.');detail.hidden=false;break;}case'exitBriefing':if(panel==='briefing'||panel==='lab'||panel==='settings'&&!launched){audio.unlock();exitClosing=false;setPanel('exit');speak('よろしいですか？','Are you sure?','young',true);$<HTMLButtonElement>('[data-action="confirmExit"]').focus();}break;case'cancelExit':exitClosing=false;setPanel('briefing');break;case'confirmExit':if(panel==='exit'&&!exitClosing){exitClosing=true;audio.pause();closeGameTab(window,()=>{exitClosing=false;if(panel==='exit')$('#exitMessage').textContent=t('ブラウザがタブの終了を許可しませんでした。Ctrl+W（Macは⌘W）で閉じてください。','Your browser blocked closing this tab. Press Ctrl+W (⌘W on Mac) to close it.');});}break;case'start':if(launched&&panel!=='result')return;audio.unlock();restart();break;case'settings':openSettings();break;case'save':settings=validateSettings(draft);sim.playerGashrVulnerable=settings.playerGashrVulnerable;try{localStorage.setItem('gnome.settings.v1',JSON.stringify(settings));}catch{notice(t('設定を保存できませんでした。この画面内では反映されます。','Settings could not be persisted.'));}audio.settings=settings;capture=null;updateLabels();setPanel(previousPanel);break;case'cancel':capture=null;setPanel(previousPanel);break;case'defaults':draft=defaults();capture=null;renderPanel();break;case'close':if(panel==='comm')closeCommunications();else setPanel(null);break;case'abort':requestAbort();break;case'confirmAbort':if(panel==='abort'&&sim.status==='running'){abort=true;beginMissionCompletion('aborted');}break;case'briefing':setPanel('briefing');break;case'lab-prev':presentLab(labMove(labState,-1));break;case'lab-next':presentLab(labMove(labState,1));break;case'resetIff':sim.resetIff();setPanel(null);notice(`IFF → ${sim.iff}`);break;case'signal':notice(t('通信先がありません。','No recipient.'));setPanel(null);break;}}
$('#overlay').onclick=e=>{const list=document.querySelector<HTMLElement>('#missionList:not([hidden])');if(list&&!list.contains(e.target as Node)){closeMissionList();return;}const review=(e.target as HTMLElement).closest<HTMLElement>('[data-review]');if(review){const detail=$('#briefingDetail');const active=review.getAttribute('aria-pressed')==='true';document.querySelectorAll('[data-review]').forEach(el=>el.setAttribute('aria-pressed','false'));review.setAttribute('aria-pressed',String(!active));detail.textContent=briefingDetail(sim.mission,Number(review.dataset.review),settings.locale);detail.hidden=active;return;}const el=(e.target as HTMLElement).closest<HTMLElement>('[data-action],[data-binding]');if(el?.dataset.action)action(el.dataset.action);if(el?.dataset.binding){capture=el.dataset.binding;renderPanel();}};
$('#bridgeSwitch').onclick=()=>sim.operateBridge();
$('#settingsButton').onclick=openSettings;$('#mapButton').onclick=()=>{if(sim.status==='running'&&!abort&&panel!=='briefing')setPanel(panel==='map'?null:'map');};$('#pauseButton').onclick=()=>{if(!pausesSimulation(panel))setPanel('pause');else if(panel==='pause')setPanel(null);};$('#abortButton').onclick=requestAbort;$('#iffButton').onclick=()=>{if(panel!=='briefing'&&panel!=='result')setPanel('iff');};$('#commButton').onclick=()=>openCommunications();$('#boardButton').onclick=()=>sim.board();$('#clearTarget').onclick=()=>{if(!panel)sim.clearTarget();};$('#releaseGuidance').onclick=()=>{if(!panel)sim.releaseGuidance();};$('#radarZoomIn').onclick=()=>radarRange=Math.max(100,radarRange/2);$('#radarZoomOut').onclick=()=>radarRange=Math.min(800,radarRange*2);
window.addEventListener('keydown',e=>{
if(startupActive){e.preventDefault();return;}
const missionList=document.querySelector<HTMLElement>('#missionList:not([hidden])');
if(missionList){if(e.code==='Escape'){e.preventDefault();closeMissionList();return;}if(e.code==='Tab'){const items=[...missionList.querySelectorAll<HTMLElement>('button')],first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}return;}
if(capture){e.preventDefault();if(e.code==='Escape'){capture=null;renderPanel();return;}const key=capture;const candidate=structuredClone(draft);candidate.bindings[key]=e.code;const valid=validateSettings(candidate);if(valid.bindings[key]!==e.code||Object.entries(draft.bindings).some(([k,v])=>k!==key&&v===e.code)){notice(t('このキーは利用できないか、すでに割り当てられています。','Key unavailable or already assigned.'));return;}draft.bindings[key]=e.code;capture=null;renderPanel();return;}
if(panel==='settings'&&['Escape','Backspace'].includes(e.code)){e.preventDefault();action('cancel');return;}
if((e.target as HTMLElement).matches('input,select'))return;
if(!panel&&sim.insideFacility?.facilityType==='bridge-control'&&['Enter','NumpadEnter'].includes(e.code)){e.preventDefault();if(!e.repeat)sim.operateBridge();return;}
if(!panel&&e.code==='Tab'){e.preventDefault();if(e.ctrlKey)sim.clearTarget();else sim.cycleTarget(e.shiftKey);return;}
if(e.metaKey||e.ctrlKey||e.altKey)return;
if(panel&&['Enter','NumpadEnter','Space'].includes(e.code)&&(e.target as HTMLElement).closest('button'))return;
if(['Enter','NumpadEnter','Space','Backspace','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','F1','F2','F3','F4','F5','F6','F7','F9'].includes(e.code))e.preventDefault();
if(panel==='completion'){e.preventDefault();return;}
if(panel==='exit'){if(['KeyY','KeyN','Escape','Backspace'].includes(e.code)){e.preventDefault();if(!e.repeat)action(e.code==='KeyY'?'confirmExit':'cancelExit');}return;}
if(panel){if(panel==='lab'){if(e.code==='Escape'||e.code==='Backspace'){e.preventDefault();setPanel('briefing');return;}if(e.code==='ArrowLeft'||e.code==='PageUp'){e.preventDefault();action('lab-prev');return;}if(e.code==='ArrowRight'||e.code==='PageDown'){e.preventDefault();action('lab-next');return;}return;}if(panel==='map'&&e.code===settings.bindings.pause){setPanel('pause');return;}if(panel==='comm'){if(e.code===settings.bindings.pause){setPanel('pause');return;}const input=radio.key(e.code,sim.mission.companions??[],e.repeat);if(input?.kind==='select'){announceRadioRecipient(input.recipient);renderPanel();}if(input?.kind==='send')sendRadio(input.command);if(input?.kind==='signal')action('signal');if(e.code==='Escape'||e.code===settings.bindings.map)closeCommunications();return;}if(panel==='abort'&&(e.code==='KeyY'||e.code==='KeyN')){if(!e.repeat)action(e.code==='KeyY'?'confirmAbort':'close');}else if((e.code==='Escape'||e.code===settings.bindings.pause||e.code===settings.bindings.map)&&!['briefing','result','settings'].includes(panel))setPanel(null);return;}
if(e.repeat)return;keys.add(e.code);const b=settings.bindings;
if(sim.guidedMissile){if(e.code===b.pause)setPanel('pause');if(e.code==='Escape')requestAbort();return;}
if(resetIffFromKey(e.code,sim)){e.preventDefault();notice(`IFF → ${sim.iff}`);return;}
if(sim.passenger||sim.insideFacility){if(e.code===b.eject)sim.eject();else if(e.code===b.pause)setPanel('pause');else if(e.code==='Escape')requestAbort();return;}
if(e.code===b.camera||e.code===b.cameraDiagonal){world.mode=toggleCamera(world.mode,e.code===b.camera?'rear':'diagonal');notice(t([sim.mounted?'機内ビュー':'歩兵の一人称ビュー','外部斜めビュー','外部後方ビュー'][world.mode],['First person','External diagonal view','Rear view'][world.mode]));}
if(e.code===b.map)setPanel('map');if(e.code===b.pause)setPanel('pause');if(e.code==='Escape')requestAbort();if(e.code===b.board&&!sim.board()){if(sim.entryBlockReason==='generator')notice(t('シールドジェネレーターが稼働中のため入れません。','Shield generator active. Entry blocked.'));else if(sim.entryBlockReason==='forbidden')notice(t('この設備には入れません。','This equipment cannot be entered.'));}if(e.code===b.eject)sim.eject();if(e.code===b.target)sim.selectTarget();if(e.code===b.targetCursor){const selected=sim.selectInCrosshair();if(!selected)notice(t('目標選択を解除しました。','Target cleared.'));}if(e.code===b.track){sim.tracking=!sim.tracking;if(!sim.selected)sim.selectTarget();notice(`AUTO TRACK ${sim.tracking?'ON':'OFF'}`);}if(e.code===b.prone)sim.toggleProne();if(e.code===b.kneel)sim.toggleKneeling();
if(e.code===b.waypoint){const waypoint=sim.cycleWaypoint();if(waypoint){const line=waypointAnnouncement(waypoint.id);speak(line.ja,line.en,'young',true);}else notice(t('ウェイポイント非表示','Waypoint hidden'));}if(e.code===b.comm)openCommunications();else {const entry=radio.key(e.code,sim.mission.companions??[]);if(entry?.kind==='select')openCommunications(entry.recipient);}
if(e.code==='KeyU'||e.code==='KeyI'||e.code==='KeyO'){const i=['KeyU','KeyI','KeyO'].indexOf(e.code);const digits=sim.iff.split('');digits[i]=String((Number(digits[i])+1)%8);sim.changeIff(digits.join(''));notice(`IFF → ${sim.iff}`);}
if(e.code==='KeyX')radarRange=Math.min(800,radarRange*2);
if(e.code==='KeyV'&&sim.mission.airSupport){if(!sim.callAirSupport())notice(t('航空支援を呼び出せません。搭乗中に敵がいる場合のみ利用できます。','Air support unavailable. Board a vehicle with an enemy in the area.'));}
});window.addEventListener('keyup',e=>keys.delete(e.code));
// Losing focus releases held controls; only explicit menus pause the mission.
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
canvas.tabIndex=0;canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('pointerdown',e=>{if(panel)return;audio.unlock();canvas.focus();if(e.button===2){dragging=true;canvas.setPointerCapture(e.pointerId);}else if(e.button===0)mouseFire=true;});canvas.addEventListener('pointerup',e=>{mouseFire=false;dragging=false;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(dragging&&!panel){sim.tracking=false;sim.aimMouseBy(e.movementX,e.movementY,settings.sensitivity);}});
function processEvent(e:GameEvent){world.event(e);if(e.type==="ion-lock")audio.sayAlert("イオンキャノン準備完了","Ion cannon ready");if(e.type==='supply')notice(e.text==='ammunition'?t('WP1：弾薬を補給しました。','WP1: ammunition replenished.'):t('WP2：Shield Doublerを取得しました。','WP2: Shield Doubler acquired.'));if(e.type==='air-support')notice(t('Union航空支援を呼び出しました。','Union air support inbound.'));if(e.type==='bridge-raised'){audio.doorClosed();notice(e.text==='lowered'?t('橋を下ろしました。','Bridge lowered.'):t('橋を上げました。','Bridge raised.'));}if((e.type==='enemy-detected'||e.type==='enemy-engaged')&&e.unit)audio.missionMusicDetected(e.unit.kind);if(e.type==='minefield-found')audio.sayMinefieldFound();if(e.type==='occupied-contact')audio.sayOccupied();if(e.type==='barrier-contact')audio.sound('barrier');if(e.type==='soldier-death'&&e.soldier)audio.infantryDeath(e.soldier.faction);if(e.type==='vehicle-contact'&&(e.unit===sim.mounted||!!sim.mounted&&e.otherUnitId===sim.mounted.id||(e.position&&distance(e.position,sim.player)<80)))audio.sound('collision');if(e.type==='mission-radio'){if(e.text==='rendezvous')notice(t('味方が合流しました。','Allies joined the squad.'));if(e.text==='pickup-ready')notice(t('ターンが要塞から出ました。同乗できる機体で迎えてください。','Thane has left the fortress. Pick her up in a vehicle with a passenger seat.'));const cue=sim.mission.radioTriggers?.find(c=>c.id===e.radioId);if(cue)audio.queueMissionRadio({radioId:cue.id,personId:cue.speakerId,line:cue.line});}if(e.type==='ally-order'&&e.command){const replies=orderReplies(sim.mission.companions??[],e.recipients??[],e.command,e.targetId);audio.sayRadio(replies);}if(e.type==='ally-order-complete')notice(t('指示対象が無効になりました。味方は停止します。','Order target unavailable. Squad member holding.'));if(e.type==='guidance-end'){clearInput();notice(t('機体ビューへ復帰','Returned to vehicle view'));}if(e.type==='lured')notice(t('敵ASVを誘い出しました','Enemy ASV lured out'));if(e.type==='shot')audio.sound(e.weapon==='GASHR'?'gas':isMissile(e.weapon??'')?'missile':'shot',isLaser(e.weapon??''),e.weapon,isMissile(e.weapon??'')&&e.position?{source:e.position,listener:sim.player}:undefined);if(e.type==='mine')audio.sound('destroy');if(e.type==='impact')audio.sound(e.weapon==='GASHR'?'gas':'impact',false,e.weapon);if(e.type==='hit'&&e.unit===sim.mounted){if(e.weapon!=='barrier')audio.sound('hit');$('#damageFlash').classList.remove('flash');void $('#damageFlash').offsetWidth;$('#damageFlash').classList.add('flash');}if(e.type==='destroy'){if(e.unit)audio.vehicleDestroyed(e.unit.kind);else audio.sound('destroy');notice(`${e.facility?.name??(e.unit?e.unit.spec.name:'')} · ${t('撃破','DESTROYED')}`);}if(e.type==='board'&&e.facility){audio.sound('board');notice(`${e.facility.name} · ${t('施設に入りました','Entered facility')}`);}if(e.type==='board'&&e.unit){if(e.unit===sim.mounted&&!e.soldier)audio.missionMusicBoarded(e.unit.id);audio.sound('board');if(e.soldier){if(e.unit===sim.mounted&&e.soldier.passengerOf===e.unit.id&&!sim.isHostile(e.soldier))audio.sayAllyBoarded();const member=sim.mission.companions?.find(m=>m.personId===e.soldier!.personId);notice(`${member?local(member.name):t('味方','Ally')} · ${e.unit.spec.name} · ${e.soldier.driverOf?t('搭乗完了','Boarded as pilot'):t('同乗完了','Boarded as passenger')}`);}else speak(e.unit.spec.jp,e.unit.spec.name,e.unit.spec.voice,true);}if(e.type==='eject'&&e.launch)speak('脱出','Ejecting','young',true);if(e.type==='pilot-eject'){const member=sim.mission.companions?.find(m=>m.personId===e.soldier?.personId);notice(member?t(`${local(member.name)}が脱出しました。`,`${local(member.name)} ejected.`):e.soldier?.faction==='scorp'?t('スコープ戦闘員が脱出しました。','Scorp combatant ejected.'):e.ejection==='destruction'?t('搭乗兵が脱出しました。','Pilot ejected.'):t('敵兵が脱出。機体が無人になりました。','Enemy pilot ejected. Vehicle unoccupied.'));}if(e.type==='boost')speak('出力全開','Full power','solemn',true);if(e.type==='stop')audio.say('停止します','Stopping','young',true);if(e.type==='center')speak('センター','Center','young',true);if(e.type==='target-select')speak('目標選択','Target selection','young',true);if(e.type==='laser-ready')audio.sayReady();if(e.type==='foot-ready'&&!sim.mounted&&world.mode===0)audio.sayReady();if(e.type==='target')notice(e.facility?`${t('目標選択：','Target: ')}${e.facility.name}`:e.unit?t(`目標選択：${e.unit.spec.name}`,`Target: ${e.unit.spec.name}`):t('目標選択を解除','Target cleared'));if(e.type==='warning')audio.sayAlert(e.text!,e.text==='ダメージ'?'Damage':e.text?.includes('クリティカル')?'Damage critical':'Shield low. Reduce speed.');if(e.type==='waypoint'&&e.text){const line=waypointAnnouncement(Number(e.text));speak(line.ja,line.en,'young',true);}if(e.type==='win'){saveMissionClear();beginMissionCompletion('complete');}else if(e.type==='lose'&&!completion.active){beginMissionCompletion('failed');audio.announceResult(false);if(sim.humanHealth<=0)audio.infantryDeath(sim.mission.playerFaction);}}
let radarRange=400;
function drawRadar(){const c=$<HTMLCanvasElement>('#radar'),ctx=c.getContext('2d')!;ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle=(sim.mounted?.kind==='union-asv'||sim.mounted?.kind==='scorp-asv'||sim.mounted?.kind==='union-tactical')?'#000':'#050d0b';ctx.beginPath();ctx.ellipse(200,130,193,101,0,0,Math.PI*2);ctx.fill();const asv=(sim.mounted?.kind==='union-asv'||sim.mounted?.kind==='scorp-asv'||sim.mounted?.kind==='union-tactical')&&world.mode===0;ctx.strokeStyle=asv?'#829080':'#326047';ctx.lineWidth=1;for(const r of asv?[]:[45,90,145,195]){ctx.beginPath();ctx.ellipse(200,130,r,r*.5,0,0,Math.PI*2);ctx.stroke();}ctx.beginPath();ctx.moveTo(40,35);ctx.lineTo(200,130);ctx.lineTo(360,35);ctx.stroke();ctx.fillStyle='#8df5a3';ctx.beginPath();ctx.moveTo(200,122);ctx.lineTo(195,138);ctx.lineTo(205,138);ctx.fill();for(const u of sim.selectionTargets){if(u===sim.mounted||!u.alive||distance(u,sim.player)>radarRange)continue;const {x,y}=radarPoint(sim,u,radarRange);ctx.fillStyle=isVehicle(u)&&!u.pilot?'#5fc9f0':u.id===sim.selected?'#ffe17e':sim.isHostile(u)?'#ff6955':'#87f2a3';ctx.fillRect(x-3,y-3,6,6);}$('#radarRange').textContent=String(radarRange);}
function drawMap(canvasId='map'){drawMissionMap(sim,$<HTMLCanvasElement>('#'+canvasId));if(document.querySelector('#mapObjectives'))$('#mapObjectives').innerHTML=missionMapObjectives(sim,settings.locale);}
let hologramKey='',selfHologramKey='',viewportSizeKey='';
const hologramSnapshots=new HologramPoseSnapshots();
function snapshotSelectedTarget(){
 const target=sim.target;hologramSnapshots.select(target&&isVehicle(target)?target:null);
 const pose=hologramSnapshots.target;if(pose)updateHologramPose($('#targetHologram'),pose.yaw,pose.aim);
}
function targetName(target:SelectionTarget){return baseTargetName(target,sim.mission.companions,settings.locale,sim.mission.personNames);}
function updateTargetHud(){
  const state=sim.targetState,holo=$('#targetHologram'),meter=$('#targetShieldMeter'),reticle=$('#reticle');
  holo.hidden=!state;meter.hidden=!state;$('#clearTarget').hidden=!state;
  reticle.classList.toggle('on-target',!!state?.onAim&&!!state?.inSight);reticle.classList.toggle('locked',!!state?.locked);
  $('#lockDistance').textContent=state?`${Math.round(state.distance)} m`:'';
  if(!state){$('#targetData').textContent='NO TARGET';hologramKey='';holo.innerHTML='';document.querySelectorAll('.weapon-panel>div').forEach(el=>el.classList.remove('ready'));$('#rifleWeapon').classList.remove('ready');return;}
  const targetUnit=state.unit,vehicle=isVehicle(targetUnit),customName=vehicle&&targetUnit.spec.name!==VEHICLES[targetUnit.kind].name,crewName=vehicle?sim.companionCrew(targetUnit).map(m=>m.name.en).join(' / ')||(customName?targetUnit.spec.name:''):'',crewColor=customName&&sim.isHostile(targetUnit)?'#ff5247':'#baff9e',key=isFacility(targetUnit)?targetUnit.id:vehicle?targetUnit.kind+JSON.stringify(targetUnit.parts)+crewName+crewColor:'infantry:'+targetName(targetUnit);if(hologramKey!==key){holo.innerHTML=isFacility(targetUnit)?facilityHologramSvg(targetUnit.facilityType):vehicle?hologramSvg(targetUnit.kind,targetUnit.parts,crewName,crewColor):infantryHologramSvg(targetName(targetUnit),sim.isHostile(targetUnit)?'#ff5247':'#baff9e');hologramKey=key;}
  if(vehicle&&hologramSnapshots.target)updateHologramPose(holo,hologramSnapshots.target.yaw,hologramSnapshots.target.aim);
  const damageColor=(ratio:number)=>ratio>.6?'#72ff75':ratio>.25?'#ffe36c':'#ff5a49',durability=isFacility(targetUnit)?state.armor:state.shield;
  meter.classList.toggle('facility',isFacility(targetUnit));
  const fill=$('#targetShieldFill');fill.style.height=`${Math.max(0,durability)*100}%`;fill.style.background=damageColor(durability);
  const name=document.createElement('span');name.textContent=targetName(state.unit);name.classList.toggle('hostile-name',sim.isHostile(targetUnit));
  $('#targetData').replaceChildren(name,document.createTextNode(`\n${Math.round(state.distance)} m · ${isFacility(targetUnit)?`${t('施設','FACILITY')} · ${t('耐久','INTEGRITY')} ${Math.max(0,Math.round(state.armor*100))}%`:`${vehicle?'SHIELD':'HEALTH'} ${Math.max(0,Math.round(state.shield*100))}%`} · IFF ${state.unit.iff}${sim.tracking?' · TRACK':''}`));
  document.querySelectorAll('.weapon-panel>div').forEach((el,i)=>el.classList.toggle('ready',state.onAim&&state.inSight&&state.distance<(sim.mounted?sim.weaponRange(i+1):150)));
  $('#rifleWeapon').classList.toggle('ready',!sim.mounted&&state.onAim&&state.inSight&&state.distance<sim.weaponRange(1));
}
function updateTargetMarkers(){
 const target=sim.target,bracket=$('#targetBracket'),direction=$('#targetDirection');
 const own=sim.mounted??sim.passenger,cockpit=!!own&&world.mode===0&&!sim.guidedMissile;
 const {targetChanged,selfChanged}=hologramSnapshots.capture(target&&isVehicle(target)?target:null,own,cockpit);
 if(selfChanged&&hologramSnapshots.self)updateHologramPose($('#selfHologram'),hologramSnapshots.self.yaw,hologramSnapshots.self.aim);
 if(targetChanged&&hologramSnapshots.target)updateHologramPose($('#targetHologram'),hologramSnapshots.target.yaw,hologramSnapshots.target.aim);
 bracket.hidden=true;direction.hidden=true;
 const hudRect=$('#flightHud').getBoundingClientRect(),rect=canvas.getBoundingClientRect();
 $('#reticle').style.top=`${rect.top+rect.height/2-hudRect.top}px`;
 if(!target)return;
  const projection=world.projectTarget(target);
  if(projection.visible){
    const x=rect.left+projection.x*rect.width-hudRect.left,y=rect.top+projection.y*rect.height-hudRect.top;
    if(x>12&&x<hudRect.width-12&&y>12&&y<hudRect.height*.74){
      bracket.hidden=false;bracket.style.left=`${x}px`;bracket.style.top=`${y}px`;
      bracket.style.width=`${Math.max(25,Math.min(170,projection.size*rect.height*.8))}px`;bracket.style.height=`${Math.max(25,Math.min(180,projection.size*rect.height))}px`;
    }
  }
  if(bracket.hidden){direction.hidden=false;direction.className=projection.side;direction.textContent=`${projection.side==='left'?'◀':'▶'} ${Math.round(distance(target,sim.player))} m`;}
}
function updateInfantryWeapons(){
 $('#gasWeapon b').textContent=sim.footSecondaryWeapon;$('#gasCharge').setAttribute('aria-label',`${sim.footSecondaryWeapon}の充填`);
 for(const [weapon,prefix] of [['PRIF44','rifle'],[sim.footSecondaryWeapon,'gas']] as const){
  const empty=weapon!=='PRIF44'&&sim.footSecondaryAmmo===0,charge=Math.max(0,Math.min(1,1-sim.footCooldown[weapon]/INFANTRY_WEAPONS[weapon].cooldown));
  $<HTMLProgressElement>(`#${prefix}Charge`).value=empty?0:charge*100;
  $(`#${prefix}Ready`).textContent=empty?'EMPTY':charge===1?'READY':`${Math.floor(charge*100)}%`;
  $(`#${prefix}Weapon`).classList.toggle('empty',empty);$(`#${prefix}Weapon`).classList.toggle('charging',!empty&&charge<1);
 }
 const egger=sim.mission.footWeapons?.egger,site=sim.mission.footWeapons?.laserSite;
 $('#eggerWeapon').hidden=!egger;$('#laserSiteWeapon').hidden=!site;$('#infantryWeapons').classList.toggle('quad',!!(egger&&site));
 if(egger){
  const empty=sim.eggerAmmo===0,charge=Math.max(0,Math.min(1,1-sim.footCooldown.EGGER/INFANTRY_WEAPONS.EGGER.cooldown));
  $('#eggerAmmo').textContent=String(sim.eggerAmmo);
  $<HTMLProgressElement>('#eggerCharge').value=empty?0:charge*100;
  $('#eggerReady').textContent=empty?'EMPTY':charge===1?'READY':`${Math.floor(charge*100)}%`;
  $('#eggerWeapon').classList.toggle('empty',empty);$('#eggerWeapon').classList.toggle('charging',!empty&&charge<1);
 }
 if(site){
  const charge=Math.max(0,Math.min(1,1-sim.laserSiteCooldown/INFANTRY_LASER_SITE.cooldown));
  $<HTMLProgressElement>('#laserSiteCharge').value=charge*100;
  $('#laserSiteReady').textContent=charge===1?'READY':`${Math.floor(charge*100)}%`;
  $('#laserSiteWeapon').classList.toggle('charging',charge<1);
 }
}
function followOrderText(targetId?:string){const target=sim.combatTargets.find(t=>t.id===targetId);return targetId?`${t('目標追従','Following target')} → ${target?targetName(target):'—'}`:t('プレイヤー追従','Follow player');}
function hud(){const interior=sim.insideFacility;const bridgeActive=interior?.facilityType==='bridge-control'&&world.mode===0&&panel!=='completion';$('#bridgeInterior').hidden=!bridgeActive;$('#station').classList.toggle('bridge-control-view',bridgeActive);if(bridgeActive){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1842/1120);station.style.setProperty('--bridge-width',`${width}px`);station.style.setProperty('--bridge-height',`${width*1120/1842}px`);$('#bridgeReadout').textContent=`BRIDGE CONTROL\nIFF ${interior.iff}`;const raised=!!interior.bridgeId&&sim.raisedBridges.has(interior.bridgeId);$('#bridgeStateLabel').textContent=raised?'BRIDGE UP':'BRIDGE DOWN';$('#bridgeDiagram').setAttribute('d',raised?'M5 65L35 20M65 20L95 65':'M5 65H95');$<HTMLButtonElement>('#bridgeSwitch').disabled=false;$('#bridgeSwitch').textContent=raised?t('橋を下ろす · Enter','LOWER BRIDGE · Enter'):t('橋を上げる · Enter','RAISE BRIDGE · Enter');$('#bridgeSwitch').setAttribute('aria-label',raised?t('橋を下ろす','Lower bridge'):t('橋を上げる','Raise bridge'));}$('#facilityInterior').hidden=!interior||!!panel;$('#facilityInterior').textContent=interior?`${interior.name} · ${t('施設内','FACILITY INTERIOR')}${bridgeActive?'':` · IFF ${interior.iff}`} · Backspace ${t('退出','EXIT')}`:'';for(const id of ['boardButton','commButton','iffButton','clearTarget'])$<HTMLButtonElement>('#'+id).disabled=!!sim.passenger;if(panel==='comm')for(const member of sim.radioMembers){const status=document.querySelector(`[data-radio-status="${member.personId}"]`);if(status)status.textContent=`${local(member.name)}: ${radioReceptionStatus(sim,member,settings.locale)}`;}const squad=$('#squadOrders');squad.hidden=!sim.mission.companions?.length||panel==='briefing';squad.textContent=sim.radioMembers.map(m=>`${local(m.name)} · ${m.soldier?m.soldier.insideFacility?t('要塞内で作業中','Working inside fortress'):m.soldier.passengerOf?t('同乗中','Passenger'):m.soldier.boardingTarget?(m.soldier.boardingRole==='pilot'?t('選択機体へ移動中','Moving to selected vehicle'):t('同乗先へ移動中','Boarding')):m.soldier.order?.kind==='attack'?t('攻撃中・徒歩','Attacking on foot'):m.soldier.order?.kind==='follow'?t('追従中・徒歩','Following on foot'):m.soldier.order===null?t('待機・徒歩','Holding on foot'):t('徒歩','On foot'):!m.unit?.alive?(sim.mission.rendezvous?.units.some(u=>u.personId===m.personId)&&!sim.reachedWaypoints.has(sim.mission.rendezvous?.waypointId??-1)?t('未合流','Not joined'):sim.soldiers.some(s=>s.personId===m.personId&&s.alive)?t('脱出・徒歩','Ejected / on foot'):t('戦闘不能','Down')):m.unit.personId&&m.unit.id!==m.unitId?`${m.unit.spec.name} · ${m.unit.order?.kind==='follow'?followOrderText(m.unit.order.targetId):m.unit.order?.kind==='attack'?t('攻撃','Attack'):t('搭乗中','Piloting')}`:m.unit.order?.kind==='attack'?t('攻撃','Attack')+' → '+(sim.units.find(u=>u.id===(m.unit!.order as {targetId:string}).targetId)?.spec.name??'—'):m.unit.order?.kind==='follow'?followOrderText(m.unit.order.targetId):t('待機','Hold')}`).join('\n');const u=sim.mounted??sim.passenger,spec=u?u.spec:null;const guided=sim.guidedMissile,cockpit=!!u&&world.mode===0&&!guided,external=world.mode!==0||!!guided;$('#station').classList.toggle('guiding',!!guided);$('#missileHud').hidden=!guided;if(guided){$('#missileFlight').textContent=`${Math.round(Math.hypot(guided.vx,guided.vy,guided.vz))} m/s · ${Math.max(0,guided.life).toFixed(1)} s`;}const lure=sim.mission.lures?.[0],lureUnit=sim.units.find(v=>v.id===lure?.unitId);$('#missileHits').textContent=lure?`ASV IMPACTS · ${Math.min(lure.hits,lureUnit?.lureHits??0)} / ${lure.hits}`:'';$('#station').classList.toggle('external-view',external);$('#flightHud').setAttribute('aria-hidden',String(external));$('#cockpit').classList.toggle('visible',cockpit);$('#flightHud').classList.toggle('mounted',!!u);$('#infantryWeapons').hidden=!!u||!!sim.passenger||!!interior;$('#gasAmmo').textContent=String(sim.footSecondaryAmmo);$('#infantryIffCode').textContent=sim.iff;$('#gasCartridges').classList.toggle('empty',sim.footSecondaryAmmo===0);if(!u&&!interior)updateInfantryWeapons();$('#station').classList.toggle('mounted',cockpit);$('#station').classList.toggle('union-infantry-view',!u&&!sim.passenger&&!interior&&!guided&&!sim.flight&&world.mode===0&&sim.mission.playerFaction==='union'&&!panel);$('#cockpit').dataset.vehicle=u?.kind??'none';$('#station').classList.toggle('union-cockpit',cockpit&&u?.kind==='union-sentry');$('#station').classList.toggle('asv-cockpit',cockpit&&(u?.kind==='union-asv'||u?.kind==='scorp-asv'));$('#station').classList.toggle('scorp-cockpit',cockpit&&u?.kind==='scorp-asv');$('#station').classList.toggle('merc-cockpit',cockpit&&u?.kind==='merc-tactical');if(cockpit&&u?.kind==='merc-tactical'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1386/940);station.style.setProperty('--merc-width',`${width}px`);station.style.setProperty('--merc-height',`${width*940/1386}px`);}
if(cockpit&&u?.kind==='scorp-asv'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1422/1000),height=width*1000/1422;station.style.setProperty('--scorp-width',`${width}px`);station.style.setProperty('--scorp-height',`${height}px`);}
$('#station').classList.toggle('meson-cockpit',cockpit&&(u?.kind==='merc-meson-tower'||u?.kind==='darken-meson-tower'));
if(cockpit&&(u?.kind==='merc-meson-tower'||u?.kind==='darken-meson-tower')){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1650/952);station.style.setProperty('--meson-width',`${width}px`);station.style.setProperty('--meson-height',`${width*952/1650}px`);}
$('#station').classList.toggle('scorp-meson-tower-cockpit',cockpit&&u?.kind==='scorp-meson-tower');
if(cockpit&&u?.kind==='scorp-meson-tower'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1428/1058);station.style.setProperty('--scorp-meson-width',`${width}px`);station.style.setProperty('--scorp-meson-height',`${width*1058/1428}px`);}
$('#station').classList.toggle('merc-assault-cockpit',cockpit&&u?.kind==='merc-assault');
if(cockpit&&u?.kind==='merc-assault'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1882/1424);station.style.setProperty('--merc-assault-width',`${width}px`);station.style.setProperty('--merc-assault-height',`${width*1424/1882}px`);}
$('#station').classList.toggle('union-assault-cockpit',cockpit&&u?.kind==='union-assault');
if(cockpit&&u?.kind==='union-assault'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1314/978);station.style.setProperty('--union-assault-width',`${width}px`);station.style.setProperty('--union-assault-height',`${width*978/1314}px`);}
$('#station').classList.toggle('tactical-cockpit',cockpit&&u?.kind==='union-tactical');
if(cockpit&&u?.kind==='union-tactical'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1804/1126);station.style.setProperty('--tactical-width',`${width}px`);station.style.setProperty('--tactical-height',`${width*1126/1804}px`);}
$('#station').classList.toggle('union-aip-cockpit',cockpit&&u?.kind==='union-aip');
if(cockpit&&u?.kind==='union-aip'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1142/858);station.style.setProperty('--union-aip-width',`${width}px`);station.style.setProperty('--union-aip-height',`${width*858/1142}px`);}
$('#station').classList.toggle('union-rocket-tower-cockpit',cockpit&&u?.kind==='union-rocket-tower');
if(cockpit&&u?.kind==='union-rocket-tower'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1314/858);station.style.setProperty('--union-rocket-width',`${width}px`);station.style.setProperty('--union-rocket-height',`${width*858/1314}px`);}
$('#station').classList.toggle('scorp-rocket-tower-cockpit',cockpit&&u?.kind==='scorp-rocket-tower');
if(cockpit&&u?.kind==='scorp-rocket-tower'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1232/922);station.style.setProperty('--scorp-rocket-width',`${width}px`);station.style.setProperty('--scorp-rocket-height',`${width*922/1232}px`);}
$('#station').classList.toggle('darken-sentry-cockpit',cockpit&&(u?.kind==='darken-sentry'||u?.kind==='darken-tactical'));
if(cockpit&&(u?.kind==='darken-sentry'||u?.kind==='darken-tactical')){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1460/1098);station.style.setProperty('--darken-sentry-width',`${width}px`);station.style.setProperty('--darken-sentry-height',`${width*1098/1460}px`);}
$('#station').classList.toggle('scorp-sentry-cockpit',cockpit&&u?.kind==='scorp-sentry');
if(cockpit&&u?.kind==='scorp-sentry'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1708/1000);station.style.setProperty('--scorp-sentry-width',`${width}px`);station.style.setProperty('--scorp-sentry-height',`${width*1000/1708}px`);}
$('#station').classList.toggle('scorp-assault-cockpit',cockpit&&u?.kind==='scorp-assault');
if(cockpit&&u?.kind==='scorp-assault'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1684/966);station.style.setProperty('--scorp-assault-width',`${width}px`);station.style.setProperty('--scorp-assault-height',`${width*966/1684}px`);}
$('#station').classList.toggle('scorp-tactical-cockpit',cockpit&&u?.kind==='scorp-tactical');
if(cockpit&&u?.kind==='scorp-tactical'){const station=$('#station'),width=Math.min(station.clientWidth,(station.clientHeight-38)*1144/860);station.style.setProperty('--scorp-tactical-width',`${width}px`);station.style.setProperty('--scorp-tactical-height',`${width*860/1144}px`);}
const viewportRect=canvas.getBoundingClientRect(),viewportKey=`${viewportRect.width}/${viewportRect.height}`;if(viewportKey!==viewportSizeKey){viewportSizeKey=viewportKey;world.engine.resize();}
$('#iffDisplay').textContent=sim.iff;$('#unitName').textContent=sim.passenger?`${sim.passenger.spec.name} · 乗客 / PASSENGER`:spec?.name??'INFANTRY';$('#modeLabel').textContent=interior?`${interior.name} · FACILITY`:sim.passenger?`${sim.passenger.spec.name} · 乗客 / PASSENGER`:spec?.name??(sim.flight?'INFANTRY / EJECTING':sim.prone?'INFANTRY / PRONE':sim.kneeling?'INFANTRY / KNEELING':`${sim.mission.playerFaction.toUpperCase()} INFANTRY`);$('#speed').innerHTML=`${Math.round(Math.abs(sim.speed)*3.6)} <em>KM/H</em>`;const shield=u?u.shield/spec!.shield*100:0,armor=u?u.armor/spec!.armor*100:sim.humanHealth,energy=u?u.energy/spec!.energy*100:100;
for(const [id,value] of [['shield',shield],['armor',armor],['energy',energy]] as const){$<HTMLProgressElement>(`#${id}`).value=value;$(`#${id}Text`).textContent=id==='energy'&&u?String(Math.round(u.energy)):`${Math.max(0,Math.round(value))}%`;}
if(u){const crewName=sim.companionCrew(u).map(m=>m.name.en).join(' / '),key=u.kind+JSON.stringify(u.parts)+crewName,selfHologram=$('#selfHologram');if(selfHologramKey!==key){selfHologram.innerHTML=hologramSvg(u.kind,u.parts,crewName);selfHologramKey=key;}if(hologramSnapshots.self)updateHologramPose(selfHologram,hologramSnapshots.self.yaw,hologramSnapshots.self.aim);}
if(spec&&u){const rows=document.querySelectorAll('.weapon-panel>div'),laserIndex=spec.weapons.findIndex(isLaser);$('#laserCharge').hidden=laserIndex<0;if(laserIndex>=0)rows[laserIndex].append($('#laserCharge'));for(let i=0;i<4;i++){const w=spec.weapons[i],row=rows[i] as HTMLElement;row.hidden=!w;if(!w)continue;const designator=isDesignator(w);$(`#weapon${i+1}`).textContent=weaponDisplayName(u.kind,w);const ready=sim.unitPowered(u)&&(u.slotCooldown[i]??0)<=0&&(designator||(isLaser(w)?u.spec.powerSupply==='external'||u.energy>0:(u.slotAmmo[i]??0)>0));row.dataset.state=ready?'ready':designator?'firing':(u.slotAmmo[i]??1)<=0?'empty':'firing';row.setAttribute('aria-label',`${i+1} ${w} ${ready?'READY':designator?'WAIT':(u.slotAmmo[i]??1)<=0?'EMPTY':'WAIT'}`);const el=$(i===0?'#ammo':`#ammo${i+1}`);row.append(el);el.hidden=isLaser(w);el.textContent=designator?(ready?'1':'0'):String(u.slotAmmo[i]??0);const kind=isLaser(w)||designator?'laser':isMissile(w)?'missile':'gun',symbol=row.querySelector('.asv-weapon-symbol');if(symbol&&symbol.getAttribute('data-kind')!==kind)symbol.outerHTML=asvWeaponSymbolSvg(kind);if(isLaser(w)){const chargeSymbol=row.querySelector<SVGElement>('.asv-laser-charge');if(chargeSymbol)chargeSymbol.style.clipPath=`inset(0 ${Math.round((1-u.laserCharge)*100)}% 0 0)`;}}}

const charge=u?.laserCharge??1;$('#laserChargeFill').style.transform=`scaleX(${charge})`;$('#laserCharge').setAttribute('aria-valuenow',String(Math.round(charge*100)));$('#laserCharge').classList.toggle('charging',charge<1);
const detected=sim.detected;$('#pingLight').classList.toggle('alert',detected);$('#pingLight').classList.toggle('lit',detected&&Math.floor(sim.time*3)%2===0);$('#pingLight').setAttribute('aria-label',detected?'敵に発見されています':'敵未検知');
$('#shieldFill').style.height=`${shield}%`;$('#asvEnergyFill').style.height=`${energy}%`;$('.asv-energy-meter').setAttribute('aria-valuenow',String(Math.round(energy)));$('#throttleFill').style.height=`${(u?cockpitMotion.level:Math.abs(sim.throttle))*100}%`;$('#heading').textContent=`${['N','NE','E','SE','S','SW','W','NW'][Math.round(((sim.aim*180/Math.PI+3600)%360)/45)%8]} · ${String(Math.round((sim.aim*180/Math.PI+3600)%360)).padStart(3,'0')}°`;
$('#missionObjectives').innerHTML=sim.objectiveStates.map(o=>`<div>${objectiveText(o)}</div>`).join('');$('#viewLabel').textContent=guided?'VISOM VIEW':['FIRST PERSON','EXTERNAL / DIAGONAL','EXTERNAL / REAR'][world.mode];$('#boardButton').hidden=!!u||!!sim.passenger||!!interior||!!sim.flight||!sim.boardingTargets.some(v=>sim.canBoard(v))||!!panel;$('#boardButton').textContent=`${settings.bindings.board.replace('Key','')} · ${t('機体・施設に入る','BOARD / ENTER')}`;
updateTargetHud();
const activeWaypoint=sim.activeWaypoint,marker=$('#waypointMarker'),destination=world.projectWaypoint(),hudRect=$('#flightHud').getBoundingClientRect(),canvasRect=canvas.getBoundingClientRect();
marker.hidden=!activeWaypoint;const bearing=angle(Math.atan2((activeWaypoint??sim.mission.waypoints[0]??sim.player).x-sim.player.x,(activeWaypoint??sim.mission.waypoints[0]??sim.player).z-sim.player.z)-sim.aim);
const x=destination.visible?canvasRect.left+destination.x*canvasRect.width-hudRect.left:(bearing<0?hudRect.width*.15:hudRect.width*.85);
const y=destination.visible?canvasRect.top+destination.y*canvasRect.height-hudRect.top:hudRect.height*.46;
marker.style.left=`${Math.max(25,Math.min(hudRect.width-25,x))}px`;marker.style.top=`${Math.max(75,Math.min(hudRect.height*.72,y))}px`;marker.style.opacity=activeWaypoint&&sim.reachedWaypoints.has(activeWaypoint.id)?'.35':'1';const number=activeWaypoint?.id??1;marker.querySelector('b')!.textContent=destination.visible?String(number):bearing<0?`‹ ${number}`:`${number} ›`;marker.querySelector('span')!.textContent=`${Math.round(distance(sim.player,activeWaypoint??sim.mission.waypoints[0]??sim.player))} m`;

$('#controls').textContent=t(`${settings.bindings.forward.replace('Key','')}/${settings.bindings.back.replace('Key','')} 移動 · A/D 旋回 · Shift+←/→ 上半身 · 1/2/3/4 射撃 · 右ドラッグ 照準 · ←/→ 進行方向 · ↑/↓ 上下照準 · PageUp/Down 上下照準 · Space センター · Enter 停止 · Q 選択`, 'W/S Throttle · A/D Turn · Shift+←/→ Upper body · ↑/↓ Look up/down · 1/2/3/4 Fire · Right drag Aim · Space Center · Enter Stop · Q Select · E Nearest');if(interior)$('#controls').textContent=t('施設内 · Backspaceで退出','FACILITY · Backspace to exit');if(sim.passenger)$('#controls').textContent=t('乗客 · Backspaceで脱出','PASSENGER · Backspace to eject');if(guided)$('#controls').textContent=t('矢印キー / W A S D · ミサイル誘導　右ドラッグ · 照準　Space · 機体ビューへ戻る　P · 一時停止','Arrows / WASD: Steer missile · Right drag: Aim · Space: Return to vehicle view · P: Pause');drawRadar();if(panel==='map')drawMap();
}
updateLabels();renderPanel();if(startupActive)requestAnimationFrame(()=>setTimeout(()=>{const splash=$('#startupSplash');splash.classList.add('is-leaving');setTimeout(()=>{splash.remove();$('#station').inert=false;startupActive=false;},400);},1800));let last=performance.now();world.engine.runRenderLoop(()=>{const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;const advanced=advanceSimulation(sim,panel,dt,readInput(settings,keys,mouseFire,world.mode!==0&&!!sim.mounted&&!sim.guidedMissile));if(advanced>0){for(const event of sim.events){if(event.type==="target")snapshotSelectedTarget();processEvent(event);}sim.events=[];}if(panel==='completion'){const finished=completion.step(dt);if(completion.takeDoorImpact())audio.doorClosed();world.completionTime=completion.elapsed;$('#overlay').style.setProperty('--door-closure',String(completion.closure));if(finished)finishMissionCompletion();}world.update(panel==='completion'?dt:pausesSimulation(panel)?0:advanced);$('#station').style.setProperty('--assault-backdrop-sway',`${world.cockpitBackdropSwayPercent}%`);cockpitMotion.update(sim.mounted??sim.passenger,sim.pitch,pausesSimulation(panel)?0:advanced);void audio.updateMissionRadio(pausesSimulation(panel)||!launched||sim.status!=='running'||abort);audio.updateMissionMusic(sim.time,pausesSimulation(panel)||!launched||sim.status!=='running'||abort,sim.missionMusicUnits,sim.missionMusicAssaultReady,sim.ionAnnouncementAt,sim.missionMusicBridgeCrossed,sim.missionMusicPassengerRide,sim.missionMusicWaypointReached);if(audio.musicError){notice(audio.musicError==='missing-next'?t('切り替え先のBGM音源が未配置です。','The next music track is not installed.'):t('BGMを再生できませんでした。','Music could not be played.'));audio.musicError=null;}audio.updateWind(world.mode!==0&&!sim.guidedMissile,pausesSimulation(panel)||sim.status!=='running'||abort);audio.updateBuildingInterior(sim.insideFacility?.faction??((sim.mounted??sim.passenger)?.spec.category==='tower'?(sim.mounted??sim.passenger)!.spec.faction:null),pausesSimulation(panel)||world.mode!==0||!launched||sim.status!=='running'||abort);audio.updateDrive(sim.mounted?.kind??null,Math.abs(sim.speed)*3.6/Math.max(1,sim.mounted?sim.mounted.spec.speed:70),Math.abs(sim.throttle),pausesSimulation(panel)||world.mode!==0||sim.status!=='running'||abort);uiTimer+=dt;if(uiTimer>.08){hud();uiTimer=0;}updateTargetMarkers();if(world.renderError){$('#renderError').hidden=false;$('#renderError').textContent=t('3D描画エラー：','3D rendering error: ')+world.renderError;}if(now>noticeUntil)$('#notice').textContent='';});
