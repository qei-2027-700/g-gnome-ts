import {hawcCollapseSamples} from './hawc-collapse-audio.ts';
import {isHawc} from '../simulation/movement.ts';
import {BGM_ASSETS} from '../content/music.ts';
import type {MissionDefinition} from '../content/missions/types.ts';
import {RADIO_STATIC_DURATION,radioStaticSamples} from './radio-static.ts';
import {deathCrySamples} from './death-voice.ts';
import {mercInteriorSamples} from './merc-interior-audio.ts';
import {ExternalWind} from './wind-audio.ts';
import {RADIO_VOICE_CLIPS,radioVoiceKey} from '../content/radio-voice-assets.ts';
import type {Settings} from '../settings.ts';
import {VEHICLE_DRIVE_PROFILES,type Faction,type VehicleKind} from '../content/vehicles.ts';
import {GUN_FIRE_VOICES,LASER_FIRE_VOICES,MISSILE_FIRE_VOICES,WEAPON_FIRE_GAIN,ZWASP_BURST_GAP,ZWASP_PITCH_STEPS,ZWASP_TWIN_GAP,weaponFireSamples,type WeaponFireVoice} from './weapon-fire-audio.ts';
const MISSILE_LAUNCH_URL=new URL('../../../assets/audio/sfx/missile-launch.wav',import.meta.url).href;
// Fallback for non-GAUS lasers that do not have an auditory class yet, including RUPP.
const LASER_SHOT={wave:'sine' as OscillatorType,frequency:1100,duration:.12,gain:.1};
const MISSILE_AUDIO_MAX_DISTANCE=600;
const LOCAL_REFERENCE_FILES={bowWheeGggo:'tcrock.wav',gausImpact:'gaus-hit.wav',hawcDestroy:'sentry-destroy.wav'} as const;
type LocalReferenceKey=keyof typeof LOCAL_REFERENCE_FILES;
const LOCAL_REFERENCE_ROOT=typeof location!=='undefined'&&/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'/.artifacts/mission-4-5-original-audio/game/':null;
type HorizontalPosition={x:number;z:number};
function missileDistanceGain(source:HorizontalPosition,listener:HorizontalPosition){
  return Math.max(0,1-Math.hypot(source.x-listener.x,source.z-listener.z)/MISSILE_AUDIO_MAX_DISTANCE);
}
export const DRIVE_PROFILES=VEHICLE_DRIVE_PROFILES;
export function waypointAnnouncement(id:number){return {ja:id===1?'第一ウェイポイント':`第${id}ウェイポイント`,en:`Waypoint ${id}`};}
// Dedicated character voices; system announcements retain their existing profiles.
export const CHARACTER_VOICE_PROFILES={
 kylie:{pitch:.94,rate:1.04,preferred:/Otoya|Eddy|Alex|Tom/i},
 sheridan:{pitch:.78,rate:.88,preferred:/Reed|Takumi|Daniel|David/i},
 // General Wilkins: a lower, slower male voice than Sheridan. The shipped clips use macOS Reed.
 wilkins:{pitch:.74,rate:.84,preferred:/Reed|Grandpa|Albert|Gordon|Otoya/i},
} as const;
const maleVoiceName=/Otoya|Ichiro|Keita|Takumi|Naoki|Daichi|Eddy|Reed|Rocko|Grandpa|Alex|Daniel|David|Fred|George|James|Thomas|Aaron|Arthur|Gordon|Ralph|Albert|\bTom\b|\bMark\b|\bmale\b|男性/i;
type VoiceProfile='young'|'solemn';
export const RADIO_RESPONSE_STAGGER_SECONDS=.18;
type RadioReply={radioId?:string;personId?:string;line:{ja:string;en:string}};
type RadioTransmission={kind:'voice';replies:readonly RadioReply[];profile:VoiceProfile;radioCueId?:string;missionRadio?:boolean}|{kind:'squelch'};
export class GameAudio {
  private occupiedUtterance:SpeechSynthesisUtterance|null=null;
  private afterOccupied:(()=>void)|null=null;
  sayMinefieldFound(){this.sayAlert('地雷原を発見','Minefield detected.','solemn');}
  sayOccupied(){
    if(!('speechSynthesis'in window)||!this.settings.voice)return;
    this.stopRadio();this.cancelSpeech();this.afterOccupied=null;this.lastSpeech=performance.now();
    const utterance=this.utterance(this.settings.locale==='ja'?'占拠されています！':'Occupied!','solemn');this.occupiedUtterance=utterance;
    const finish=()=>{if(this.occupiedUtterance!==utterance)return;this.occupiedUtterance=null;const next=this.afterOccupied;this.afterOccupied=null;next?.();};
    utterance.onend=finish;utterance.onerror=finish;this.speakSystem(utterance);
  }
  announceResult(won:boolean){
    if(won)return;
    const speak=()=>this.sayAlert('任務失敗','Mission failed');
    if(this.occupiedUtterance)this.afterOccupied=speak;else speak();
  }
  private deathSources=new Set<AudioBufferSourceNode>();
  private collapseSources=new Set<AudioBufferSourceNode>();
  private collapseBuffer:AudioBuffer|null=null;
  vehicleDestroyed(kind:VehicleKind){
    if(!isHawc(kind)){this.sound('destroy');return;}
    const ctx=this.ctx;if(!ctx||ctx.state!=='running'||this.settings.sfx<=0)return;
    if(this.playLocalReference('hawcDestroy',1.6,this.collapseSources))return;
    if(!this.collapseBuffer){const samples=hawcCollapseSamples(ctx.sampleRate);this.collapseBuffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);this.collapseBuffer.copyToChannel(samples,0);}
    // Bound overlapping collapses, including several HAWCs on a lifting bridge.
    if(this.collapseSources.size>=2){const oldest=this.collapseSources.values().next().value!;oldest.stop();this.collapseSources.delete(oldest);}
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.collapseBuffer;gain.gain.value=this.settings.sfx*.6;source.connect(gain);gain.connect(ctx.destination);
    this.collapseSources.add(source);source.onended=()=>{this.collapseSources.delete(source);source.disconnect();gain.disconnect();};source.start();
  }

  infantryDeath(faction:Faction){
    const ctx=this.ctx;if(!ctx||ctx.state!=='running'||this.settings.voice<=0)return;
    const samples=deathCrySamples(faction,ctx.sampleRate),buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.copyToChannel(samples,0);
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=this.settings.voice*.6;source.connect(gain);gain.connect(ctx.destination);
    this.deathSources.add(source);source.onended=()=>{this.deathSources.delete(source);source.disconnect();gain.disconnect();};source.start();
  }
  private wind=new ExternalWind();
  updateWind(external:boolean,paused=false){this.wind.update(this.ctx,external,this.settings.sfx,paused);}
  private radioStaticBuffer:AudioBuffer|null=null;private radioSpeechTimer:ReturnType<typeof setTimeout>|undefined;
  private radioQueue:RadioTransmission[]=[];
  private missionRadioPaused=true;
  private missionRadioCue:{id:string;generation:number}|null=null;
  queueMissionRadio(reply:RadioReply){this.radioQueue.push({kind:'voice',replies:[reply],profile:reply.personId==='wilkins'?'solemn':'young',radioCueId:reply.radioId,missionRadio:true});}
  async updateMissionRadio(paused=false){this.missionRadioPaused=paused;if(paused||this.radioPending>0||this.occupiedUtterance)return;await this.startNextRadio();}
  private radioPending=0;private radioGeneration=0;
  private radioSources=new Map<AudioBufferSourceNode,GainNode>();private radioBuffers=new Map<string,Promise<AudioBuffer|null>>();
  private guidanceBuffer=new Map<string,Promise<AudioBuffer|null>>();private guidanceSource:AudioBufferSourceNode|null=null;private guidanceGeneration=0;
  guidanceError:string|null=null;
  ctx:AudioContext|null=null; music:HTMLAudioElement|null=null;url:string|null=null;lastSpeech=0;
  private drive:{gain:GainNode;osc:OscillatorNode;harmonic:OscillatorNode;filter:BiquadFilterNode;volume:number;pitch:number;kind:VehicleKind|null}|null=null;
  private buildingHum:{source:AudioBufferSourceNode;gain:GainNode}|null=null;
  private buildingHumBuffer:AudioBuffer|null=null;
  private gausShots=new Set<OscillatorNode>();
  private missileBuffer:AudioBuffer|null=null;private missileLoading:Promise<AudioBuffer|null>|null=null;
  private fireBuffers=new Map<string,AudioBuffer>();
  private fireSources=new Set<AudioBufferSourceNode>();
  private referenceBuffers=new Map<LocalReferenceKey,AudioBuffer>();
  private referenceLoading=new Map<LocalReferenceKey,Promise<void>>();
  private referenceLastAt=new Map<LocalReferenceKey,number>();
  private zWaspStep=0;
  private zWaspLast=-1;
  private missionMusic:{cues:NonNullable<MissionDefinition['bgm']>;boarded:boolean;detected:boolean;eliminated:boolean;assault:boolean;radioEnded:boolean;bridged:boolean;waypoint:boolean;track:string|null;missingReported:boolean}|null=null;
  private passengerHawk=false;private passengerLoose=false;private passengerMissing=false;
  private musicOwner:'manual'|'mission'|null=null;
  private musicPaused=true;private musicPending=false;private musicFailed=false;private musicGeneration=0;
  musicError:string|null=null;
  constructor(public settings:Settings,private readonly bgmAssets:Readonly<Record<string,string|null>>=BGM_ASSETS,private readonly referenceRoot:string|null=LOCAL_REFERENCE_ROOT){}
  private preloadLocalReferences(){
    const ctx=this.ctx;if(!ctx||!this.referenceRoot)return;
    for(const key of Object.keys(LOCAL_REFERENCE_FILES) as LocalReferenceKey[]){
      if(this.referenceBuffers.has(key)||this.referenceLoading.has(key))continue;
      const loading=fetch(this.referenceRoot+LOCAL_REFERENCE_FILES[key]).then(response=>{if(!response.ok)throw new Error('Reference sound unavailable');return response.arrayBuffer();}).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{this.referenceBuffers.set(key,buffer);}).catch(()=>{}).finally(()=>{this.referenceLoading.delete(key);});
      this.referenceLoading.set(key,loading);
    }
  }
  private playLocalReference(key:LocalReferenceKey,volume:number,sources=this.fireSources):boolean{
    const ctx=this.ctx,buffer=this.referenceBuffers.get(key);if(!ctx||!buffer)return false;
    const last=this.referenceLastAt.get(key)??-Infinity;
    if(ctx.currentTime-last<buffer.duration*.8)return true;
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=this.settings.sfx*volume;
    source.connect(gain);gain.connect(ctx.destination);sources.add(source);this.referenceLastAt.set(key,ctx.currentTime);
    source.onended=()=>{sources.delete(source);source.disconnect();gain.disconnect();};source.start();return true;
  }
  private stopMusic(){
    this.musicGeneration++;this.music?.pause();this.music=null;this.musicOwner=null;this.musicPending=false;this.musicFailed=false;
    if(this.url){URL.revokeObjectURL(this.url);this.url=null;}
  }
  beginMissionMusic(mission:MissionDefinition){
    this.radioQueue=[];this.missionRadioCue=null;
    if(mission.bgm||this.musicOwner==='mission')this.stopMusic();
    this.passengerHawk=false;this.passengerLoose=false;this.passengerMissing=false;
    this.missionMusic=mission.bgm?{cues:mission.bgm,boarded:false,detected:false,eliminated:false,assault:false,radioEnded:false,bridged:false,waypoint:false,track:null,missingReported:false}:null;this.musicError=null;
  }
  resetMissionMusic(){this.radioQueue=[];this.missionRadioCue=null;if(this.musicOwner==='mission')this.stopMusic();this.missionMusic=null;this.passengerHawk=false;this.passengerLoose=false;this.passengerMissing=false;this.musicError=null;}
  missionMusicBoarded(unitId:string){if(this.missionMusic?.cues.afterBoard?.unitId===unitId)this.missionMusic.boarded=true;}
  missionMusicDetected(unitKind:VehicleKind){if(this.missionMusic?.cues.afterDetection?.unitKind===unitKind)this.missionMusic.detected=true;}
  missionMusicRadioEnded(radioId:string){if(this.missionMusic?.cues.afterRadio?.radioId===radioId)this.missionMusic.radioEnded=true;}
  private pauseMusic(){
    this.musicPaused=true;if(this.musicPending){this.musicGeneration++;this.musicPending=false;}this.music?.pause();
  }
  private playCurrentMusic(){
    const music=this.music;if(!music||this.musicPaused||this.musicPending||this.musicFailed||!music.paused)return;
    const generation=this.musicGeneration;this.musicPending=true;
    void music.play().then(()=>{if(generation!==this.musicGeneration)return;this.musicPending=false;if(this.musicPaused)music.pause();}).catch(()=>{
      if(generation!==this.musicGeneration)return;this.musicPending=false;if(this.musicPaused)return;
      this.musicFailed=true;this.musicError='playback';
    });
  }
  private get musicVolume(){return this.settings.music*(this.musicOwner==='mission'?(this.missionMusic?.cues.volumeScale??1):1);}
  updateMissionMusic(time:number,paused:boolean,units?:readonly {id:string;alive:boolean;defeated?:boolean;crewDead?:boolean}[],assaultReady=false,ionAnnouncementAt:number|null=null,bridgeCrossed=false,passengerHawk=false,waypointReached=false){
    this.musicPaused=paused;if(this.music)this.music.volume=this.musicVolume;
    if(paused){this.pauseMusic();return;}
    const releasePassenger=!passengerHawk&&this.passengerHawk;
    if(passengerHawk)this.passengerHawk=true;
    else if(releasePassenger){this.passengerHawk=false;this.passengerLoose=false;if(this.missionMusic?.track==='bgm-passenger')this.missionMusic.track=null;else if(!this.missionMusic&&this.musicOwner==='mission')this.stopMusic();}
    if(this.musicOwner==='manual'){this.playCurrentMusic();return;}
    const state=this.missionMusic;
    if(state){
      const elimination=state.cues.afterEliminate;
      if(!state.eliminated&&units&&elimination?.unitIds.length&&elimination.unitIds.every(id=>units.some(unit=>unit.id===id&&(elimination.when==='crew-dead'?unit.crewDead===true:!unit.alive||unit.defeated===true))))state.eliminated=true;
      if(!state.assault&&assaultReady&&state.cues.afterAssault)state.assault=true;
      if(!state.bridged&&bridgeCrossed&&state.cues.afterBridge)state.bridged=true;
      if(!state.waypoint&&waypointReached&&state.cues.afterWaypoint)state.waypoint=true;
      const ion=state.cues.beforeIonLock,ionDue=!!ion&&ionAnnouncementAt!==null&&time+1e-8>=ionAnnouncementAt-ion.lead;
      const bridge=state.bridged?state.cues.afterBridge:undefined;
      const waypoint=state.waypoint?state.cues.afterWaypoint:undefined;
      const passenger=this.passengerHawk?{trackId:'bgm-passenger'}:undefined;
      const missionNext=state.eliminated?elimination:state.waypoint?waypoint:state.detected?state.cues.afterDetection:state.boarded?state.cues.afterBoard:state.assault?state.cues.afterAssault:state.radioEnded?state.cues.afterRadio:ionDue?ion:bridge;
      const next=(state.eliminated||ionDue)?missionNext:(passenger??missionNext),availableNext=next&&this.bgmAssets[next.trackId];
      if(next&&!availableNext&&!state.missingReported){state.missingReported=true;this.musicError='missing-next';}
      const track=availableNext?next!.trackId:time>=state.cues.start.delay?state.cues.start.trackId:null;
      if(track&&track!==state.track){
        const url=this.bgmAssets[track];state.track=track;
        if(url){this.stopMusic();this.music=new Audio(url);this.music.loop=true;this.musicOwner='mission';this.music.volume=this.musicVolume;}
        else this.musicError='missing-start';
      }
    }else if(this.passengerHawk){
      const url=this.bgmAssets['bgm-passenger'];
      if(!url){if(!this.passengerMissing){this.passengerMissing=true;this.musicError='missing-next';}}
      else if(!this.passengerLoose){this.passengerLoose=true;this.stopMusic();this.music=new Audio(url);this.music.loop=true;this.musicOwner='mission';this.music.volume=this.musicVolume;}
    }
    this.playCurrentMusic();
  }

  updateDrive(kind:VehicleKind|null,speedRatio:number,throttle:number,paused=false){
    const ctx=this.ctx;if(!ctx)return;
    const active=kind!==null&&!paused,profile=DRIVE_PROFILES[kind??'union-sentry'];
    if(!this.drive){
      if(!active)return;
      const gain=ctx.createGain(),osc=ctx.createOscillator(),harmonic=ctx.createOscillator(),filter=ctx.createBiquadFilter();
      gain.gain.setValueAtTime(0,ctx.currentTime);osc.type='sine';harmonic.type='triangle';filter.type='lowpass';filter.Q.value=.4;
      osc.connect(filter);harmonic.connect(filter);filter.connect(gain);gain.connect(ctx.destination);osc.start();harmonic.start();
      this.drive={gain,osc,harmonic,filter,volume:0,pitch:0,kind:null};
    }
    const drive=this.drive,speed=Math.max(0,Math.min(1,speedRatio)),load=Math.max(0,Math.min(1,throttle));
    const volume=active?this.settings.sfx*profile.volume*(.55+.35*speed+.1*load):0;
    if(Math.abs(volume-drive.volume)>.00001){drive.gain.gain.cancelScheduledValues(ctx.currentTime);drive.gain.gain.setValueAtTime(drive.gain.gain.value,ctx.currentTime);drive.gain.gain.linearRampToValueAtTime(volume,ctx.currentTime+.1);drive.volume=volume;}
    const pitch=profile.idle+speed*profile.rev+load*12;
    if(kind!==drive.kind||Math.abs(pitch-drive.pitch)>.25){drive.osc.type=profile.wave;drive.osc.frequency.setTargetAtTime(pitch,ctx.currentTime,.15);drive.harmonic.frequency.setTargetAtTime(pitch*profile.harmonic,ctx.currentTime,.15);drive.filter.frequency.setTargetAtTime(profile.filter+speed*170,ctx.currentTime,.15);drive.pitch=pitch;drive.kind=kind;}
  }
  updateBuildingInterior(faction:Faction|null,paused=false){
    const ctx=this.ctx,active=faction==='merc'&&!paused&&this.settings.sfx>0;
    if(!ctx)return;
    if(!active){
      if(this.buildingHum){const {source,gain}=this.buildingHum;gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(gain.gain.value,ctx.currentTime);gain.gain.linearRampToValueAtTime(0,ctx.currentTime+.08);source.stop(ctx.currentTime+.08);this.buildingHum=null;}
      return;
    }
    if(!this.buildingHum){
      if(!this.buildingHumBuffer){
        const samples=mercInteriorSamples(ctx.sampleRate);
        this.buildingHumBuffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);this.buildingHumBuffer.copyToChannel(samples,0);
      }
      const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.buildingHumBuffer;source.loop=true;gain.gain.setValueAtTime(0,ctx.currentTime);source.connect(gain);gain.connect(ctx.destination);source.onended=()=>{source.disconnect();gain.disconnect();};source.start();this.buildingHum={source,gain};
    }
    this.buildingHum.gain.gain.setTargetAtTime(this.settings.sfx*.32,ctx.currentTime,.08);
  }
  private playGausSweep(){
    const ctx=this.ctx!,t=ctx.currentTime+.15,filter=ctx.createBiquadFilter();
    filter.type='lowpass';filter.Q.value=.6;filter.frequency.setValueAtTime(1000,t);filter.frequency.exponentialRampToValueAtTime(350,t+.8);filter.connect(ctx.destination);
    const layers=[{wave:'triangle',start:240,end:100,volume:.022},{wave:'sawtooth',start:244,end:102,volume:.01},{wave:'sine',start:120,end:50,volume:.018}] as const;
    let remaining=layers.length;
    for(const layer of layers){
      const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=layer.wave;osc.frequency.setValueAtTime(layer.start,t);osc.frequency.exponentialRampToValueAtTime(layer.end,t+.8);
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(this.settings.sfx*layer.volume,t+.045);gain.gain.exponentialRampToValueAtTime(this.settings.sfx*layer.volume*.6,t+.3);gain.gain.exponentialRampToValueAtTime(.00001,t+.8);
      osc.connect(gain);gain.connect(filter);this.gausShots.add(osc);osc.onended=()=>{this.gausShots.delete(osc);osc.disconnect();gain.disconnect();if(--remaining===0)filter.disconnect();};osc.start(t);osc.stop(t+.82);
    }
  }

  unlock(){this.ctx??=new AudioContext();void this.ctx.resume();void this.loadMissileSound();this.preloadLocalReferences();}
  doorClosed(){
    const ctx=this.ctx;if(!ctx||this.settings.sfx===0)return;
    // Short body thud and metallic contact, both finished before the menu returns.
    for(const [frequency,endFrequency,volume,duration] of [[110,35,.22,.22],[920,260,.07,.09]]){
      const oscillator=ctx.createOscillator(),gain=ctx.createGain(),time=ctx.currentTime;
      oscillator.type='triangle';oscillator.frequency.setValueAtTime(frequency,time);oscillator.frequency.exponentialRampToValueAtTime(endFrequency,time+duration);
      gain.gain.setValueAtTime(this.settings.sfx*volume,time);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
      oscillator.connect(gain);gain.connect(ctx.destination);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};oscillator.start(time);oscillator.stop(time+duration);
    }
  }
  private playBarrierSqueak(){
    const ctx=this.ctx;if(!ctx)return;
    for(const [offset,startFrequency,endFrequency,duration,gainScale] of [[0,1500,760,.12,.145],[.095,1750,680,.16,.125]]){
      const time=ctx.currentTime+offset,oscillator=ctx.createOscillator(),gain=ctx.createGain();
      oscillator.type='sine';oscillator.frequency.setValueAtTime(startFrequency,time);oscillator.frequency.exponentialRampToValueAtTime(endFrequency,time+duration);
      gain.gain.setValueAtTime(this.settings.sfx*gainScale,time);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
      oscillator.connect(gain);gain.connect(ctx.destination);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};oscillator.start(time);oscillator.stop(time+duration);
    }
  }
  sound(kind:'shot'|'hit'|'destroy'|'board'|'missile'|'impact'|'gas'|'collision'|'barrier',laser=false,weapon?:string,missilePositions?:{source:HorizontalPosition;listener:HorizontalPosition}){
    if(!this.ctx||this.settings.sfx===0)return;
    if(kind==='barrier')return this.playBarrierSqueak();
    if(kind==='missile'){
      const distanceGain=missilePositions?missileDistanceGain(missilePositions.source,missilePositions.listener):1;
      if(distanceGain===0)return;
      const voice=weapon?MISSILE_FIRE_VOICES[weapon]:undefined;
      if(voice)return this.playWeaponFire(voice,distanceGain);
      return this.playMissileLaunch(distanceGain);
    }
    if(kind==='shot'&&(weapon==='GAUS30'||weapon==='GAUS20'))return this.playGausSweep();
    if(kind==='shot'){
      const laserVoice=weapon?LASER_FIRE_VOICES[weapon]:undefined;
      if(laserVoice)return this.playWeaponFire(laserVoice,1);
      if(weapon&&GUN_FIRE_VOICES[weapon])return this.playGunFire(weapon);
    }
    if(kind==='impact'&&(weapon==='GAUS30'||weapon==='GAUS20')&&this.playLocalReference('gausImpact',.3))return;
    const gaus=(weapon==='GAUS30'||weapon==='GAUS20')&&(kind==='shot'||kind==='impact'),laserShot=kind==='shot'&&laser,ctx=this.ctx,o=ctx.createOscillator(),g=ctx.createGain();o.type=gaus?'sine':kind==='collision'||laserShot?LASER_SHOT.wave:'sawtooth';const t=ctx.currentTime,duration=gaus?.09:kind==='collision'?.18:kind==='gas'?.3:kind==='impact'?.25:kind==='destroy'?.65:kind==='board'?.2:laserShot?LASER_SHOT.duration:.12;o.frequency.setValueAtTime(gaus?420:kind==='collision'?70:kind==='impact'?65:kind==='shot'?(laserShot?LASER_SHOT.frequency:160):kind==='hit'?90:60,t);o.frequency.exponentialRampToValueAtTime(25,t+duration);g.gain.setValueAtTime(this.settings.sfx*(gaus?.008:laserShot?LASER_SHOT.gain:.1),t);g.gain.exponentialRampToValueAtTime(gaus?.00001:.001,t+duration);o.connect(g);g.connect(ctx.destination);o.start();o.stop(t+duration);
  }
  private playGunFire(weapon:string){
    const voice=GUN_FIRE_VOICES[weapon];if(!voice||!this.ctx)return;
    let step=0;
    if(weapon==='zWASP'){
      const now=this.ctx.currentTime,gap=now-this.zWaspLast;
      if(gap>ZWASP_BURST_GAP)this.zWaspStep=0;else if(gap>=ZWASP_TWIN_GAP)this.zWaspStep=Math.min(this.zWaspStep+1,ZWASP_PITCH_STEPS);
      this.zWaspLast=now;step=this.zWaspStep;
    }
    this.playWeaponFire(voice,1,step);
  }
  private playWeaponFire(voice:WeaponFireVoice,distanceGain:number,pitchStep=0){
    const ctx=this.ctx;if(!ctx||distanceGain===0)return;
    if(voice in LOCAL_REFERENCE_FILES&&this.playLocalReference(voice as LocalReferenceKey,WEAPON_FIRE_GAIN[voice]*distanceGain))return;
    const key=`${voice}:${pitchStep}:${ctx.sampleRate}`;
    let buffer=this.fireBuffers.get(key);
    if(!buffer){const samples=weaponFireSamples(voice,ctx.sampleRate,pitchStep);buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.copyToChannel(samples,0);this.fireBuffers.set(key,buffer);}
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=this.settings.sfx*WEAPON_FIRE_GAIN[voice]*distanceGain;
    source.connect(gain);gain.connect(ctx.destination);this.fireSources.add(source);
    source.onended=()=>{this.fireSources.delete(source);source.disconnect();gain.disconnect();};source.start();
  }
  private loadMissileSound():Promise<AudioBuffer|null>{
    const ctx=this.ctx;if(!ctx)return Promise.resolve(null);
    if(this.missileBuffer)return Promise.resolve(this.missileBuffer);
    if(!this.missileLoading)this.missileLoading=fetch(MISSILE_LAUNCH_URL).then(response=>{if(!response.ok)throw new Error('Missile sound unavailable');return response.arrayBuffer();}).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{this.missileBuffer=buffer;return buffer;}).catch(()=>{this.missileLoading=null;return null;});
    return this.missileLoading;
  }
  private async playMissileLaunch(distanceGain:number){
    const ctx=this.ctx;if(!ctx)return;const requested=performance.now(),buffer=await this.loadMissileSound();
    if(!buffer||!this.settings.sfx||ctx.state!=='running'||performance.now()-requested>800)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=this.settings.sfx*.45*distanceGain;
    source.connect(gain);gain.connect(ctx.destination);source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
  }
  private utterance(text:string,profile:VoiceProfile,personId?:string){
    const u=new SpeechSynthesisUtterance(text);u.lang=this.settings.locale==='ja'?'ja-JP':'en-US';u.pitch=profile==='young'?1.05:.82;u.rate=profile==='young'?1:.88;u.volume=this.settings.voice;
    const voices=speechSynthesis.getVoices().filter(v=>v.lang.startsWith(u.lang.slice(0,2))),character=personId==='kylie'||personId==='sheridan'||personId==='wilkins'?CHARACTER_VOICE_PROFILES[personId]:null;
    if(character){
      const male=voices.filter(v=>maleVoiceName.test(v.name)),kylie=male.find(v=>CHARACTER_VOICE_PROFILES.kylie.preferred.test(v.name))??male[0];
      const candidates=(personId==='sheridan'||personId==='wilkins')&&male.length>1?male.filter(v=>v!==kylie):male;
      u.voice=candidates.find(v=>character.preferred.test(v.name))??candidates[0]??null;u.pitch=character.pitch;u.rate=character.rate;
    }else u.voice=voices.find(v=>/Kyoko|Samantha|female|女性|O-Ren/i.test(v.name))??voices[0]??null;
    return u;
  }
  private cancelSpeech(){
    if('speechSynthesis'in window)speechSynthesis.cancel();
  }
  private speakSystem(utterance:SpeechSynthesisUtterance){
    speechSynthesis.speak(utterance);
  }
  say(ja:string,en:string,profile:VoiceProfile='young',priority=false){
    if(!('speechSynthesis'in window)||!this.settings.voice)return;
    const now=performance.now();
    // Target selection and the other cockpit callouts stay quiet until the transmission ends.
    if(this.radioPending>0)return;
    if(!priority&&now-this.lastSpeech<1800)return;
    if(priority){this.occupiedUtterance=null;this.afterOccupied=null;this.cancelSpeech();}this.lastSpeech=now;
    this.speakSystem(this.utterance(this.settings.locale==='ja'?ja:en,profile));
  }
  sayAllyBoarded(){this.say('搭乗しました','Ally boarded','young',true);}
  sayAlert(ja:string,en:string,profile:VoiceProfile='young'){
    if(!('speechSynthesis'in window)||!this.settings.voice)return;
    this.stopRadio();this.say(ja,en,profile,true);
  }
  private stopRadio(){
    if(this.radioSpeechTimer!==undefined){clearTimeout(this.radioSpeechTimer);this.radioSpeechTimer=undefined;}
    this.radioGeneration++;this.radioPending=0;this.radioQueue=this.radioQueue.filter(item=>item.kind==='voice'&&item.missionRadio===true);
    for(const [source,gain] of this.radioSources){source.onended=null;source.stop();source.disconnect();gain.disconnect();}this.radioSources.clear();
  }
  private loadRadioBuffer(url:string):Promise<AudioBuffer|null>{
    const ctx=this.ctx;if(!ctx)return Promise.resolve(null);const cached=this.radioBuffers.get(url);if(cached)return cached;
    const loading=fetch(url).then(response=>{if(!response.ok)throw new Error('Radio voice unavailable');return response.arrayBuffer();}).then(bytes=>ctx.decodeAudioData(bytes)).catch(()=>{this.radioBuffers.delete(url);return null;});this.radioBuffers.set(url,loading);return loading;
  }
  async playGuidance(audioPath:string):Promise<void>{
    if(this.settings.voice===0)return;
    const ctx=this.ctx;if(!ctx)return;
    const generation=++this.guidanceGeneration;
    this.guidanceSource?.stop();this.guidanceSource=null;this.guidanceError=null;
    if(ctx.state==='suspended'){
      try{await ctx.resume();}catch(error){this.guidanceError='resume';console.warn(`[GameAudio] unable to resume guidance audio: ${audioPath}`,error);return;}
      if(generation!==this.guidanceGeneration)return;
    }
    let loading=this.guidanceBuffer.get(audioPath);
    if(!loading){
      loading=fetch(audioPath).then(response=>{if(!response.ok)throw new Error('Guidance audio unavailable');return response.arrayBuffer();}).then(bytes=>ctx.decodeAudioData(bytes)).catch(error=>{
        this.guidanceBuffer.delete(audioPath);this.guidanceError='unavailable';console.warn(`[GameAudio] guidance audio unavailable: ${audioPath}`,error);return null;
      });
      this.guidanceBuffer.set(audioPath,loading);
    }
    const buffer=await loading;
    if(generation!==this.guidanceGeneration||!buffer||ctx.state!=='running'||this.settings.voice===0)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=this.settings.voice*.8;source.connect(gain);gain.connect(ctx.destination);
    this.guidanceSource=source;
    source.onended=()=>{if(this.guidanceSource===source)this.guidanceSource=null;source.disconnect();gain.disconnect();};
    source.start();
  }
  private radioHiss(start:number,generation:number,finish?:()=>void){
    const ctx=this.ctx;if(!ctx||ctx.state!=='running'||!this.settings.sfx)return 0;
    if(!this.radioStaticBuffer){const samples=radioStaticSamples(ctx.sampleRate);this.radioStaticBuffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);this.radioStaticBuffer.copyToChannel(samples,0);}
    const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.radioStaticBuffer;gain.gain.value=this.settings.sfx*.23;source.connect(gain);gain.connect(ctx.destination);this.radioSources.set(source,gain);
    source.onended=()=>{this.radioSources.delete(source);source.disconnect();gain.disconnect();if(generation===this.radioGeneration)finish?.();};source.start(start);return RADIO_STATIC_DURATION;
  }
  async radioSquelch(){
    if(this.radioPending>0||this.radioQueue.length){this.radioQueue.push({kind:'squelch'});void this.startNextRadio();return;}
    await this.startRadioSquelch();
  }
  private async startRadioSquelch(){
    const generation=++this.radioGeneration;this.radioPending=1;
    if(this.ctx?.state==='suspended'){try{await this.ctx.resume();}catch{if(generation===this.radioGeneration){this.radioPending=0;void this.startNextRadio();}return;}if(generation!==this.radioGeneration)return;}
    if(this.radioHiss((this.ctx?.currentTime??0)+.01,generation,()=>{this.radioPending=0;void this.startNextRadio();}))return;
    this.radioPending=0;void this.startNextRadio();
  }
  private startNextRadio():Promise<void>{
    if(this.radioPending>0)return Promise.resolve();
    const queued=this.radioQueue[0];if(!queued||queued.kind==='voice'&&queued.missionRadio&&this.missionRadioPaused)return Promise.resolve();
    const next=this.radioQueue.shift()!;
    if(next.kind==='squelch')return this.startRadioSquelch();
    return this.startRadioTransmission(next.replies,next.profile,next.radioCueId);
  }
  private finishMissionRadio(generation:number){
    const cue=this.missionRadioCue;if(!cue||cue.generation!==generation)return;this.missionRadioCue=null;this.missionMusicRadioEnded(cue.id);
  }
  private radioVoiceEnded(generation:number){
    if(generation!==this.radioGeneration)return;
    this.radioPending=Math.max(0,this.radioPending-1);
    if(this.radioPending===0){this.finishMissionRadio(generation);if(this.radioHiss(this.ctx?.currentTime??0,generation,()=>{this.radioPending=0;void this.startNextRadio();}))this.radioPending=1;else void this.startNextRadio();}
  }
  private radioTts(replies:readonly {personId?:string;line:{ja:string;en:string}}[],generation:number,profile:VoiceProfile){
    const delay=this.radioHiss((this.ctx?.currentTime??0)+.01,generation);
    const speak=()=>{
      this.radioSpeechTimer=undefined;if(generation!==this.radioGeneration)return;
      if(!('speechSynthesis'in window)){this.radioPending=1;this.radioVoiceEnded(generation);return;}
      for(const reply of replies){const u=this.utterance(reply.line[this.settings.locale],profile,reply.personId);let ended=false;
        const finish=()=>{if(!ended){ended=true;this.radioVoiceEnded(generation);}};u.onend=finish;u.onerror=finish;speechSynthesis.speak(u);}
    };
    if(delay)this.radioSpeechTimer=setTimeout(speak,(delay+.01)*1000);else speak();
  }
  sayRadio(replies:readonly RadioReply[],profile:VoiceProfile='young',radioCueId?:string):Promise<void>{
    if(!replies.length)return Promise.resolve();
    if(this.radioPending>0||this.radioQueue.length){this.radioQueue.push({kind:'voice',replies,profile,radioCueId});void this.startNextRadio();return Promise.resolve();}
    return this.startRadioTransmission(replies,profile,radioCueId);
  }
  private async startRadioTransmission(replies:readonly RadioReply[],profile:VoiceProfile,radioCueId?:string){
    this.occupiedUtterance=null;this.afterOccupied=null;
    const generation=++this.radioGeneration;this.missionRadioCue=radioCueId?{id:radioCueId,generation}:null;this.radioPending=replies.length;this.lastSpeech=performance.now();
    this.cancelSpeech();
    if(this.ctx?.state==='suspended'){try{await this.ctx.resume();}catch{if(generation===this.radioGeneration){this.radioPending=0;this.missionRadioCue=null;void this.startNextRadio();}return;}if(generation!==this.radioGeneration)return;}
    if(!this.settings.voice){
      const start=this.ctx?.currentTime??0,duration=this.radioHiss(start,generation);this.radioPending=duration?1:0;
      if(duration)this.radioHiss(start+duration+.03,generation,()=>{this.radioPending=0;this.finishMissionRadio(generation);void this.startNextRadio();});else{this.finishMissionRadio(generation);void this.startNextRadio();}return;
    }
    const locale=this.settings.locale,clips=replies.map(reply=>RADIO_VOICE_CLIPS[radioVoiceKey(locale,reply.personId??'',reply.line[locale])]);
    if(!this.ctx||clips.some(clip=>!clip)){this.radioTts(replies,generation,profile);return;}
    const ctx=this.ctx,buffers=await Promise.all(clips.map(clip=>this.loadRadioBuffer(clip.url)));
    if(generation!==this.radioGeneration)return;
    if(!this.settings.voice||ctx.state!=='running'){this.radioPending=0;this.finishMissionRadio(generation);void this.startNextRadio();return;}
    if(buffers.some(buffer=>!buffer)){this.radioTts(replies,generation,profile);return;}
    const opening=ctx.currentTime+.03,start=opening+this.radioHiss(opening,generation);
    buffers.forEach((buffer,index)=>{
      const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=this.settings.voice/Math.sqrt(buffers.length);source.connect(gain);gain.connect(ctx.destination);this.radioSources.set(source,gain);
      source.onended=()=>{this.radioSources.delete(source);source.disconnect();gain.disconnect();this.radioVoiceEnded(generation);};
      source.start(start+index*RADIO_RESPONSE_STAGGER_SECONDS);
    });
  }
  sayReady(){
    if(this.radioPending>0||!('speechSynthesis'in window)||!this.settings.voice)return;
    this.cancelSpeech();this.lastSpeech=performance.now();
    // Keep the word intact so the synthesizer can pronounce its initial sound
    // and transitions naturally, using the existing female voice.
    const japanese=this.settings.locale==='ja',u=this.utterance(japanese?'レディー。':'Ready.','solemn');
    u.pitch=japanese?.82:.68;u.rate=.88;this.speakSystem(u);
  }
  loadMusic(file:File){this.stopMusic();this.missionMusic=null;this.musicOwner='manual';this.musicError=null;this.url=URL.createObjectURL(file);this.music=new Audio(this.url);this.music.loop=true;this.music.volume=this.settings.music;return this.musicPaused?Promise.resolve():this.music.play();}
  pause(preserveOccupied=false,preserveCollapse=false){if(!preserveCollapse){for(const source of this.collapseSources)source.stop();this.collapseSources.clear();}this.guidanceGeneration++;this.guidanceSource?.stop();this.guidanceSource=null;this.updateBuildingInterior(null,true);for(const source of this.gausShots)source.stop();this.gausShots.clear();for(const source of this.fireSources)source.stop();this.fireSources.clear();this.referenceLastAt.clear();this.zWaspStep=0;this.zWaspLast=-1;this.pauseMusic();for(const source of this.deathSources)source.stop();this.deathSources.clear();this.wind.pause();this.stopRadio();this.updateDrive(null,0,0,true);this.music?.pause();if(!preserveOccupied||!this.occupiedUtterance){this.occupiedUtterance=null;this.afterOccupied=null;this.cancelSpeech();}}
  resume(){this.musicPaused=false;this.musicFailed=false;if(this.music)this.music.volume=this.musicVolume;this.playCurrentMusic();}
}
