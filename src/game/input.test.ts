import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readInput,resetIffFromKey} from './input.ts';
import {Simulation,makeUnit} from './simulation/simulation.ts';
import {KEYBOARD_AIM_RAMP,MANUAL_AIM,manualAimFor} from './simulation/movement.ts';
import {defaults,validateSettings} from './settings.ts';
import {MISSION} from './content/mission-1-1.ts';
test('short arrow taps start at the keyboard ramp and stop when released',()=>{
 for(const kind of [null,'union-sentry','merc-assault','merc-meson-tower'] as const){
  const s=new Simulation();s.units=[];s.human={x:0,z:0};
  if(kind){const unit=makeUnit('manual',kind,0,0,false);s.units=[unit];assert.ok(s.board());}
  const before={yaw:s.yaw,aim:s.aim,pitch:s.pitch},settings=defaults(),profile=manualAimFor(kind??undefined);
  const yawRate=!kind?MANUAL_AIM.infantryYaw:kind==='merc-meson-tower'?MANUAL_AIM.towerYaw:profile.vehicleYaw,step=KEYBOARD_AIM_RAMP.start/60;
  s.tick(1/60,readInput(settings,new Set(['ArrowRight','ArrowUp'])));const tapped={yaw:s.yaw,aim:s.aim,pitch:s.pitch};
  assert.ok(Math.abs(tapped.aim-before.aim-yawRate*step)<1e-8);assert.ok(Math.abs(tapped.pitch-before.pitch-profile.pitch*step)<1e-8);
  s.tick(1/60,readInput(settings,new Set()));assert.equal(s.yaw,tapped.yaw);assert.equal(s.aim,tapped.aim);assert.equal(s.pitch,tapped.pitch);
  s.tick(1/60,readInput(settings,new Set(['ArrowLeft','ArrowDown'])));assert.ok(Math.abs(s.yaw-before.yaw)<1e-8);assert.ok(Math.abs(s.aim-before.aim)<1e-8);assert.ok(Math.abs(s.pitch-before.pitch)<1e-8);
  s.tick(1/60,readInput(settings,new Set()));s.tick(1/60,readInput(settings,new Set(['ArrowRight','ArrowUp'])));
  assert.ok(Math.abs(s.aim-before.aim-yawRate*step)<1e-8);assert.ok(Math.abs(s.pitch-before.pitch-profile.pitch*step)<1e-8);
  if(kind==='merc-meson-tower'){assert.equal(tapped.yaw,before.yaw);assert.equal(s.speed,0);}
 }
});
test('up/down arrows only pitch, left/right turn, PageUp/Down remain aliases and Enter stops',()=>{
 const s=new Simulation();s.human={...MISSION.vehicle};s.board();const settings=defaults();
 for(let i=0;i<30;i++)s.tick(1/60,readInput(settings,new Set(['ArrowRight','ArrowUp'])));
 assert.ok(s.yaw>0);assert.ok(s.pitch>0);assert.equal(s.throttle,0);
 for(let i=0;i<60;i++)s.tick(1/60,readInput(settings,new Set(['ArrowLeft','ArrowDown'])));
 assert.ok(s.yaw<0);assert.ok(s.pitch<0);assert.equal(s.throttle,0);
 s.pitch=0;s.tick(.05,readInput(settings,new Set(['PageUp'])));assert.ok(s.pitch>0);s.tick(.05,readInput(settings,new Set(['PageDown'])));s.tick(.05,readInput(settings,new Set(['PageDown'])));assert.ok(s.pitch<0);
 s.throttle=1;s.tick(.05,readInput(settings,new Set(['NumpadEnter'])));assert.equal(s.throttle,0);assert.ok(s.events.some(e=>e.type==='stop'));
 assert.ok(readInput(settings,new Set(['Enter'])).stop);assert.equal(readInput(settings,new Set(['Space'])).stop,false);assert.ok(readInput(settings,new Set(['Space'])).center);
});
test('old key settings migrate Q and pitch actions while preserving valid custom keys',()=>{
 const old=defaults();delete old.bindings.targetCursor;delete old.bindings.lookUp;delete old.bindings.lookDown;old.bindings.forward='KeyH';
 const settings=validateSettings(old);assert.equal(settings.bindings.forward,'KeyH');assert.equal(settings.bindings.targetCursor,'KeyQ');assert.equal(settings.bindings.lookUp,'PageUp');assert.equal(settings.bindings.lookDown,'PageDown');assert.equal(settings.bindings.kneel,'KeyK');
});
test('Y restores the mission IFF for the pilot and passenger without changing the carrier',()=>{
 const s=new Simulation();s.human={...MISSION.vehicle};assert.ok(s.board());const carrier=s.mounted!;
 s.changeIff('7777');assert.equal(resetIffFromKey('KeyN',s),false);assert.equal(s.iff,'7777');
 assert.equal(resetIffFromKey('KeyY',s),true);assert.equal(s.iff,s.mission.initialIff);assert.equal(carrier.iff,s.mission.initialIff);
 s.changeIff('7777');s.mounted=null;s.passenger=carrier;const carrierIff=carrier.iff;
 assert.equal(resetIffFromKey('KeyY',s),true);assert.equal(s.iff,s.mission.initialIff);assert.equal(carrier.iff,carrierIff);
 const old=defaults();old.bindings.fire1='KeyY';old.bindings.forward='KeyH';
 const migrated=validateSettings(old);assert.equal(migrated.bindings.forward,'KeyH');assert.notEqual(migrated.bindings.fire1,'KeyY');
});
test('player vehicle GASHR setting defaults to immunity and accepts only booleans',()=>{
 assert.equal(defaults().playerGashrVulnerable,false);
 assert.equal(validateSettings({playerGashrVulnerable:true}).playerGashrVulnerable,true);
 assert.equal(validateSettings({playerGashrVulnerable:'true'}).playerGashrVulnerable,false);
 assert.equal(validateSettings({}).playerGashrVulnerable,false);
});

test('legacy Space stop migrates to Enter while Space centers without stopping or speaking',()=>{
 const old=defaults();delete old.bindings.center;old.bindings.stop='Space';old.bindings.forward='KeyH';
 const settings=validateSettings(old);assert.equal(settings.bindings.stop,'Enter');assert.equal(settings.bindings.center,'Space');assert.equal(settings.bindings.forward,'KeyH');
 const s=new Simulation();s.human={...MISSION.vehicle};s.board();s.mounted!.yaw=.7;s.mounted!.aim=1.1;s.pitch=.3;s.throttle=.8;s.speed=10;s.selected=s.units[1].id;s.tracking=true;s.events=[];
 s.tick(.01,readInput(settings,new Set(['Space'])));
 assert.equal(s.pitch,0);assert.equal(s.mounted!.aim,s.mounted!.yaw);assert.equal(s.throttle,.8);assert.ok(s.speed>0);assert.equal(s.tracking,false);assert.equal(s.selected,s.units[1].id);assert.ok(!s.events.some(e=>e.type==='stop'));
 s.tick(.01,readInput(settings,new Set(['Enter'])));assert.equal(s.throttle,0);assert.equal(s.events.filter(e=>e.type==='stop').length,1);
});
test('centering on foot resets pitch and preserves facing',()=>{
 const s=new Simulation();s.pitch=-.4;s.humanYaw=1;s.tick(.01,readInput(defaults(),new Set(['Space'])));assert.equal(s.pitch,0);assert.equal(s.humanYaw,1);assert.ok(!s.events.some(e=>e.type==='stop'));
});
test('new weapon slots preserve saved fire bindings that already use digits 3 and 4',()=>{
 const old=defaults();delete old.bindings.fire3;delete old.bindings.fire4;old.bindings.fire1='Digit3';old.bindings.fire2='Digit4';const settings=validateSettings(old);
 assert.equal(settings.bindings.fire1,'Digit3');assert.equal(settings.bindings.fire2,'Digit4');assert.notEqual(settings.bindings.fire3,'Digit3');assert.notEqual(settings.bindings.fire4,'Digit4');assert.equal(new Set(Object.values(settings.bindings)).size,Object.keys(settings.bindings).length);
 const input=readInput(settings,new Set([settings.bindings.fire3,settings.bindings.fire4]));assert.equal(input.fire3,true);assert.equal(input.fire4,true);assert.equal(input.fire1,false);assert.equal(input.fire2,false);
});

test('ASV external arrows steer the whole chassis while the turret keeps its relative bearing',async()=>{
 const {MISSION_3_3}=await import('./content/missions/mission-3-3.ts');const s=new Simulation('Easy',MISSION_3_3),u=s.mounted!,settings=defaults();
 for(let i=0;i<30;i++)s.tick(1/60,readInput(settings,new Set(['ArrowRight','ArrowDown']),false,true));assert.ok(u.yaw>0);assert.equal(u.aim,u.yaw);assert.ok(s.pitch<0);assert.equal(s.throttle,0);
 const yaw=u.yaw;s.tick(.05,readInput(settings,new Set(['KeyD']),false,true));assert.ok(u.yaw>yaw);assert.equal(u.aim,u.yaw);
});

test('old arrow movement bindings migrate without losing custom fire keys; arrows look and W/S move',async()=>{
 const old=defaults();old.bindings.forward='ArrowUp';old.bindings.back='ArrowDown';old.bindings.fire1='Digit3';old.bindings.fire3='Digit1';const settings=validateSettings(old);assert.equal(settings.bindings.forward,'KeyW');assert.equal(settings.bindings.back,'KeyS');assert.equal(settings.bindings.fire1,'Digit3');
 const {MISSION_3_3}=await import('./content/missions/mission-3-3.ts');
 for(const s of [new Simulation(),new Simulation('Easy',MISSION_3_3)]){const before={x:s.player.x,z:s.player.z};for(let i=0;i<30;i++)s.tick(1/60,readInput(settings,new Set(['ArrowUp'])));assert.ok(s.pitch>0);assert.deepEqual({x:s.player.x,z:s.player.z},before);assert.equal(s.throttle,0);const pitch=s.pitch;s.tick(.05,readInput(settings,new Set()));assert.equal(s.pitch,pitch);s.tick(.05,readInput(settings,new Set(['Space'])));assert.equal(s.pitch,0);for(let i=0;i<120;i++)s.tick(1/60,readInput(settings,new Set(['KeyW'])));assert.ok(s.player.z>before.z);}
});
test('external W/S retain movement while up/down arrows only change pitch',async()=>{
 const {MISSION_3_3}=await import('./content/missions/mission-3-3.ts');const s=new Simulation('Easy',MISSION_3_3);for(let i=0;i<120;i++)s.tick(1/60,readInput(defaults(),new Set(['KeyW']),false,true));assert.ok(s.player.z>5);const before=s.pitch,throttle=s.throttle;s.tick(.05,readInput(defaults(),new Set(['ArrowUp']),false,true));assert.ok(s.pitch>before);assert.equal(s.throttle,throttle);
});

test('external horizontal arrows turn and vertical arrows pitch without moving on every chassis',async()=>{
 const {makeUnit}=await import('./simulation/simulation.ts');
 for(const kind of ['union-sentry','merc-sentry','union-asv','scorp-asv'] as const)for(const key of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD']){
  const s=new Simulation();s.units=[makeUnit('own',kind,0,0,false)];s.human={x:0,z:0};s.board();const u=s.mounted!;s.aimBy(.3);s.lookBy(.2);
  for(let i=0;i<60;i++)s.tick(1/60,readInput(defaults(),new Set([key]),false,true));
  assert.ok(Math.abs((u.aim-u.yaw)-(u.spec.torsoLimit===0?0:.3))<1e-9,`${kind}/${key}: upper body relative bearing`);if(key==='ArrowUp')assert.ok(s.pitch>.2);else if(key==='ArrowDown')assert.ok(s.pitch<.2);else assert.equal(s.pitch,.2);
  if(key==='ArrowLeft'||key==='KeyA'){assert.ok(u.yaw<0);assert.equal(u.x,0);assert.equal(u.z,0);}
  else if(key==='ArrowRight'||key==='KeyD'){assert.ok(u.yaw>0);assert.equal(u.x,0);assert.equal(u.z,0);}
  else{assert.equal(u.yaw,0);assert.equal(u.x,0);assert.equal(u.z,0);assert.equal(s.throttle,0);}
 }
});
test('turning and advancing in external view changes the path while the turret follows the chassis',async()=>{
 const {makeUnit}=await import('./simulation/simulation.ts');const s=new Simulation();s.units=[makeUnit('own','union-asv',0,0,false)];s.human={x:0,z:0};s.board();
 for(let i=0;i<120;i++)s.tick(1/60,readInput(defaults(),new Set(['KeyW','ArrowRight']),false,true));
 assert.ok(s.player.x>1);assert.ok(Math.hypot(s.player.x,s.player.z)>1);assert.ok(s.yaw>0);assert.equal(s.mounted!.aim,s.mounted!.yaw);assert.equal(s.pitch,0);
});

test('held custom keys and mouse repeat at weapon intervals while releases and presses keep weapon cooldowns',async()=>{
 const {MISSION_2_4}=await import('./content/missions/mission-2-4.ts');const {weaponMountCount}=await import('./content/weapons.ts');const settings=defaults();settings.bindings.fire1='KeyH';settings.bindings.fire2='KeyK';settings.bindings.fire3='KeyL';
 for(const [key,weapon] of [['KeyH','DASY'],['KeyK','SAG5T'],['KeyL','RAID']] as const){const s=new Simulation('Easy',MISSION_2_4),count=()=>s.events.filter(e=>e.type==='shot'&&e.unit===s.mounted&&e.weapon===weapon).length,times:number[]=[];
  for(let i=0;i<300;i++){const before=count();s.tick(1/60,readInput(settings,new Set([key])));if(count()>before)times.push(s.time);}const interval=weapon==='DASY'?s.weapons.guns.DASY.interval:weapon==='SAG5T'?s.weapons.missiles.SAG5T.interval:Math.max(.5,s.weapons.lasers.RAID.interval);assert.ok(times.length>=2,weapon);for(let i=1;i<times.length;i++)assert.ok(times[i]-times[i-1]>=interval-1e-8&&times[i]-times[i-1]<interval+1/60+1e-8,weapon);
  for(let i=0;i<120;i++)s.tick(1/60,readInput(settings,new Set()));const before=count();s.tick(1/60,readInput(settings,new Set([key])));assert.equal(count(),before+weaponMountCount(s.mounted!.kind,weapon));s.tick(1/60,readInput(settings,new Set()));s.tick(1/60,readInput(settings,new Set([key])));assert.equal(count(),before+weaponMountCount(s.mounted!.kind,weapon),'repress cannot bypass weapon cooldown');
 }
 const mouse=new Simulation('Easy',MISSION_2_4);for(let i=0;i<120;i++)mouse.tick(1/60,readInput(settings,new Set(),true));const mouseShots=mouse.events.filter(e=>e.type==='shot'&&e.weapon==='DASY').length;assert.ok(mouseShots>0);assert.equal(mouse.mounted!.ammunition.DASY,300-mouseShots/weaponMountCount(mouse.mounted!.kind,'DASY'));
});
test('holding a firearm while boarding does not trigger another shot from the new chassis',async()=>{
 const {MISSION_2_4}=await import('./content/missions/mission-2-4.ts');const s=new Simulation('Easy',MISSION_2_4),u=s.mounted!,keys=new Set(['Digit1']),settings=defaults();s.eject('ground');s.units=[u];s.human={x:0,z:-10};
 s.tick(1/60,readInput(settings,keys));assert.equal(s.events.filter(e=>e.type==='shot').length,1);s.human={x:0,z:0};s.board();for(let i=0;i<120;i++)s.tick(1/60,readInput(settings,keys));assert.equal(u.ammunition.DASY,300);s.tick(1/60,readInput(settings,new Set()));s.tick(1/60,readInput(settings,keys));assert.equal(u.ammunition.DASY,299);
});

test('only the four confirmed special chassis bypass the full-charge wait for held laser fire',async()=>{
 const {LASER_HOLD_FIRE_HAWCS,allowsLaserHoldFire}=await import('./content/weapons.ts');
 for(const kind of LASER_HOLD_FIRE_HAWCS){assert.ok(allowsLaserHoldFire(kind,'RAID'));assert.ok(allowsLaserHoldFire(kind,'FIL-30'));assert.equal(allowsLaserHoldFire(kind,'DASY'),false);assert.equal(allowsLaserHoldFire(kind,'SAG5T'),false);
 }
 for(const kind of ['merc-tactical','union-tactical','scorp-tactical','union-sentry','merc-sentry','scorp-sentry'])assert.equal(allowsLaserHoldFire(kind,'RAID'),false);
});
test('Darken TD HOMP11 fires rapidly with held 1 key or mouse before READY',()=>{
 const s=new Simulation(),unit=makeUnit('darken-td','darken-tactical',0,0,false),settings=defaults();s.units=[unit];s.human={x:0,z:0};assert.ok(s.board());unit.laserCharge=0;
 const count=()=>s.events.filter(e=>e.type==='shot'&&e.weapon==='HOMP11').length;
 const times:number[]=[];for(let i=0;i<75;i++){const before=count();s.tick(1/60,readInput(settings,new Set(['Digit1'])));if(count()>before)times.push(s.time);}
 assert.ok(times.length>=3&&times.length<=4);assert.equal(count(),times.length*2);
 for(let i=1;i<times.length;i++)assert.ok(times[i]-times[i-1]>=.4-1e-8&&times[i]-times[i-1]<.4+1/60+1e-8);
 const before=count();for(let i=0;i<30;i++)s.tick(1/60,readInput(settings,new Set()));assert.equal(count(),before);
 s.tick(1/60,readInput(settings,new Set(),true));assert.equal(count(),before+2);
});
test('Union Assault P2MEC repeats while held at the weapon interval',()=>{
 const s=new Simulation(),unit=makeUnit('lion','union-assault',0,0,false),settings=defaults();
 s.units=[unit];s.human={x:0,z:0};assert.ok(s.board());unit.laserCharge=0;
 const count=()=>s.events.filter(e=>e.type==='shot'&&e.weapon==='P2MEC').length;
 const times:number[]=[];
 for(let i=0;i<200;i++){const before=count();s.tick(1/60,readInput(settings,new Set(['Digit1'])));if(count()>before)times.push(s.time);}
 assert.ok(times.length>=3);
 assert.equal(count(),times.length*2);
 for(let i=1;i<times.length;i++)assert.ok(times[i]-times[i-1]>=.6-1e-8&&times[i]-times[i-1]<.6+1/60+1e-8);
 const before=count();
 for(let i=0;i<40;i++)s.tick(1/60,readInput(settings,new Set()));
 assert.equal(count(),before);
});

test('ordinary held lasers wait for full moving recharge while the confirmed exception uses its own interval',async()=>{
 const {MISSION_2_4}=await import('./content/missions/mission-2-4.ts');
 for(const rapid of [false,true]){const s=new Simulation('Easy',MISSION_2_4),u=s.mounted!;if(rapid)u.kind='merc-assault';s.throttle=.6;const charges:number[]=[],times:number[]=[];
  for(let i=0;i<180;i++){const before=s.events.filter(e=>e.type==='shot'&&e.weapon==='RAID').length,charge=u.laserCharge;s.tick(1/60,readInput(defaults(),new Set(['Digit3'])));if(s.events.filter(e=>e.type==='shot'&&e.weapon==='RAID').length>before){charges.push(charge);times.push(s.time);}}
  assert.ok(times.length>=2);if(rapid)assert.ok(charges.slice(1).some(charge=>charge<.9));else{assert.ok(charges.slice(1).every(charge=>charge===1));assert.ok(times[1]-times[0]>=1.39);}
 }
});


test('HAWC horizontal look is shared across all chassis and preserves sensitivity, vertical tuning and release',()=>{
 for(const kind of ['union-sentry','union-tactical','merc-sentry','merc-tactical','merc-assault','scorp-sentry','scorp-tactical','merc-cruiser','darken-sentry','darken-tactical','merc-meson-tower'] as const){
  const s=new Simulation(),u=makeUnit('own',kind,0,0,false);s.units=[u];s.human={x:0,z:0};assert.ok(s.board());const settings=defaults();
  const tapFrames=Math.round(KEYBOARD_AIM_RAMP.rise*60),pitchRate=kind==='merc-assault'?.825:.55;
  s.tick(1/60,readInput(settings,new Set(['ArrowRight','ArrowUp'])));
  assert.ok(Math.abs(u.aim-1.5/60*KEYBOARD_AIM_RAMP.start)<1e-8);assert.ok(Math.abs(s.pitch-pitchRate/60*KEYBOARD_AIM_RAMP.start)<1e-8);
  for(let i=1;i<tapFrames;i++){const aim=u.aim,pitch=s.pitch;s.tick(1/60,readInput(settings,new Set(['ArrowRight','ArrowUp'])));assert.ok(Math.abs(u.aim-aim-1.5/60*KEYBOARD_AIM_RAMP.start)<1e-8);assert.ok(Math.abs(s.pitch-pitch-pitchRate/60*KEYBOARD_AIM_RAMP.start)<1e-8);}
  const cruisingAim=u.aim,cruisingPitch=s.pitch;
  for(let i=0;i<30;i++)s.tick(1/60,readInput(settings,new Set(['ArrowRight','ArrowUp'])));
  assert.ok(Math.abs(u.aim-cruisingAim-.75)<1e-8);assert.ok(Math.abs(s.pitch-cruisingPitch-(kind==='merc-assault'?.4125:.275))<1e-8);
  const aim=s.aim,pitch=s.pitch;s.tick(1/60,readInput(settings,new Set()));assert.equal(s.aim,aim);assert.equal(s.pitch,pitch);
  s.aimMouseBy(40,20,2);const yawScale=kind==='merc-meson-tower'?.0025:.005,pitchScale=kind==='merc-assault'?.00375:.0025;assert.ok(Math.abs(s.aim-aim-40*yawScale*2)<1e-8);assert.ok(Math.abs(s.pitch-pitch+20*pitchScale*2)<1e-8);assert.equal(s.speed,0);
 }
});


test('HAWC mouse look carries past upper-body limits without slowing or moving forward',()=>{
 for(const kind of ['union-sentry','merc-tactical','merc-assault','merc-sentry','merc-cruiser'] as const){
  const s=new Simulation(),u=makeUnit('own',kind,0,0,false);s.units=[u];s.human={x:0,z:0};assert.ok(s.board());const start={x:u.x,z:u.z};
  s.aimMouseBy(400,0);assert.ok(Math.abs(s.aim-2)<1e-8);assert.ok(Math.abs(Math.atan2(Math.sin(u.aim-u.yaw),Math.cos(u.aim-u.yaw)))<=u.spec.torsoLimit+1e-8);
  if(u.spec.torsoLimit===0)assert.equal(u.yaw,u.aim);else if(u.spec.torsoLimit<Math.PI)assert.ok(u.yaw>0);else assert.equal(u.yaw,0);
  s.aimMouseBy(-800,0);assert.ok(Math.abs(s.aim+2)<1e-8);s.tick(1/60,readInput(defaults(),new Set()));assert.ok(Math.abs(s.aim+2)<1e-8);assert.deepEqual({x:u.x,z:u.z},start);assert.equal(s.speed,0);
 }
});
test('Shift plus horizontal arrows swivels a free upper body, turns a fixed hull, and does not boost',()=>{
 const settings=defaults(),held=(keys:string[])=>readInput(settings,new Set(keys));
 const flexible=new Simulation(),hawk=makeUnit('own','union-tactical',0,0,false);flexible.units=[hawk];flexible.human={x:0,z:0};assert.ok(flexible.board());
 for(let i=0;i<90;i++)flexible.tick(1/60,held(['ShiftLeft','ArrowRight']));
 assert.equal(hawk.yaw,0);assert.ok(Math.abs(angleOf(hawk.aim-hawk.yaw)-hawk.spec.torsoLimit)<1e-6);assert.equal(hawk.x,0);assert.equal(hawk.z,0);assert.equal(flexible.throttle,0);assert.equal(flexible.events.some(e=>e.type==='boost'),false);
 const heldAim=hawk.aim;flexible.tick(1/60,held([]));assert.equal(hawk.aim,heldAim);flexible.tick(1/60,held(['ShiftRight','ArrowLeft']));assert.ok(hawk.aim<heldAim);assert.equal(hawk.yaw,0);
 flexible.tick(.01,held(['Space']));assert.equal(hawk.aim,hawk.yaw);
 const plain=new Simulation(),plainHawk=makeUnit('plain','union-tactical',0,0,false);plain.units=[plainHawk];plain.human={x:0,z:0};assert.ok(plain.board());plain.tick(1/60,held(['ArrowRight']));assert.ok(plainHawk.yaw>0);assert.equal(plainHawk.aim,plainHawk.yaw);
 const fixed=new Simulation(),sentry=makeUnit('fixed','union-sentry',0,0,false);fixed.units=[sentry];fixed.human={x:0,z:0};assert.ok(fixed.board());
 for(let i=0;i<30;i++)fixed.tick(1/60,held(['ShiftLeft','ArrowRight']));assert.ok(sentry.yaw>0);assert.equal(sentry.aim,sentry.yaw);assert.equal(fixed.throttle,0);assert.equal(fixed.events.some(e=>e.type==='boost'),false);
 const spinner=new Simulation(),asv=makeUnit('asv','union-asv',0,0,false);spinner.units=[asv];spinner.human={x:0,z:0};assert.ok(spinner.board());
 for(let i=0;i<180;i++)spinner.tick(1/60,held(['ShiftLeft','ArrowRight']));assert.equal(asv.yaw,0);assert.ok(asv.aim>Math.PI);assert.equal(spinner.throttle,0);
 const towerSim=new Simulation(),tower=makeUnit('tower','merc-meson-tower',0,0,false);towerSim.units=[tower];towerSim.human={x:0,z:0};assert.ok(towerSim.board());
 towerSim.tick(1/60,held(['ShiftLeft','ArrowRight']));assert.equal(tower.yaw,0);assert.ok(tower.aim>0);assert.equal(towerSim.speed,0);assert.equal(towerSim.throttle,0);
 const boost=new Simulation(),boosted=makeUnit('boost','union-tactical',0,0,false);boost.units=[boosted];boost.human={x:0,z:0};assert.ok(boost.board());boost.tick(1/60,held(['ShiftLeft']));assert.equal(boost.throttle,1);assert.ok(boost.events.some(e=>e.type==='boost'));
 const foot=new Simulation();foot.units=[];foot.human={x:0,z:0};foot.tick(1/60,held(['ShiftLeft','ArrowRight']));assert.equal(foot.throttle,1);assert.ok(foot.events.some(e=>e.type==='boost'));
});
function angleOf(value:number){return Math.atan2(Math.sin(value),Math.cos(value));}
test('all mobile chassis share horizontal keyboard and mouse look speed while infantry remains unchanged',()=>{
 for(const kind of ['darken-sentry','union-asv','scorp-asv','darken-asv','union-aip','merc-aip','darken-aip'] as const){
  const s=new Simulation();s.units=[makeUnit('own',kind,0,0,false)];s.human={x:0,z:0};assert.ok(s.board());const settings=defaults();
  const tapFrames=Math.round(KEYBOARD_AIM_RAMP.rise*60);
  s.tick(1/60,readInput(settings,new Set(['ArrowRight'])));assert.ok(Math.abs(s.aim-1.5/60*KEYBOARD_AIM_RAMP.start)<1e-8,`${kind} keyboard tap`);
  for(let i=1;i<tapFrames;i++){const aim=s.aim;s.tick(1/60,readInput(settings,new Set(['ArrowRight'])));assert.ok(Math.abs(s.aim-aim-1.5/60*KEYBOARD_AIM_RAMP.start)<1e-8,`${kind} keyboard tap`);}
  const cruising=s.aim;
  for(let i=0;i<30;i++)s.tick(1/60,readInput(settings,new Set(['ArrowRight'])));
  assert.ok(Math.abs(s.aim-cruising-.75)<1e-8,`${kind} keyboard cruise`);const aim=s.aim;
  s.aimMouseBy(40,0);assert.ok(Math.abs(s.aim-aim-.2)<1e-8,`${kind} mouse horizontal look`);assert.equal(s.speed,0);
 }
 const infantry=new Simulation();infantry.units=[];infantry.human={x:0,z:0};
 const tapFrames=Math.round(KEYBOARD_AIM_RAMP.rise*60);
 infantry.tick(1/60,readInput(defaults(),new Set(['ArrowRight'])));assert.ok(Math.abs(infantry.aim-MANUAL_AIM.infantryYaw/60*KEYBOARD_AIM_RAMP.start)<1e-8);
 for(let i=1;i<tapFrames;i++){const aim=infantry.aim;infantry.tick(1/60,readInput(defaults(),new Set(['ArrowRight'])));assert.ok(Math.abs(infantry.aim-aim-MANUAL_AIM.infantryYaw/60*KEYBOARD_AIM_RAMP.start)<1e-8);}
 const cruising=infantry.aim;
 for(let i=0;i<30;i++)infantry.tick(1/60,readInput(defaults(),new Set(['ArrowRight'])));
 assert.ok(Math.abs(infantry.aim-cruising-.9)<1e-8);const aim=infantry.aim;infantry.aimMouseBy(40,0);assert.ok(Math.abs(infantry.aim-aim-.1)<1e-8);
});

test('actual Merc Assault RUPP keeps firing both barrels while key or mouse is held, even before moving recharge completes',()=>{
 for(const mouse of [false,true]){
  const s=new Simulation(),u=makeUnit('assault','merc-assault',0,0,false);s.units=[u];s.human={x:0,z:0};s.mission.base=undefined;s.mission.rocks=[];s.mission.terrain.cliffs=[];s.mission.completionEnabled=false;assert.ok(s.board());s.throttle=.6;
  const times:number[]=[],charges:number[]=[];let minimumEnergy=u.energy;
  for(let i=0;i<240;i++){const before=s.events.filter(e=>e.type==='shot'&&e.weapon==='RUPP').length,charge=u.laserCharge;s.tick(1/60,readInput(defaults(),new Set(mouse?[]:['Digit1']),mouse));const after=s.events.filter(e=>e.type==='shot'&&e.weapon==='RUPP').length;if(after>before){assert.equal(after-before,2);times.push(s.time);charges.push(charge);}minimumEnergy=Math.min(minimumEnergy,u.energy);}
  assert.ok(times.length>=4);assert.ok(charges.slice(1).some(charge=>charge<.75));assert.ok(minimumEnergy<u.spec.energy);for(let i=1;i<times.length;i++)assert.ok(times[i]-times[i-1]>=s.weapons.lasers.RUPP.interval-1e-6);
  const shots=s.events.filter(e=>e.type==='shot'&&e.weapon==='RUPP').length;for(let i=0;i<120;i++)s.tick(1/60,readInput(defaults(),new Set()));assert.equal(s.events.filter(e=>e.type==='shot'&&e.weapon==='RUPP').length,shots);
 }
});
test('Merc Assault RUPP hold-fire exception bypasses the shared half-second input floor without bypassing its weapon interval',()=>{
 const s=new Simulation(),u=makeUnit('assault','merc-assault',0,0,false);s.units=[u];s.human={x:0,z:0};s.mission.base=undefined;s.mission.rocks=[];s.mission.terrain.cliffs=[];s.mission.completionEnabled=false;assert.ok(s.board());
 // A short interval isolates the input policy; production weapon performance stays unchanged.
 s.weapons.lasers.RUPP.interval=.2;s.weapons.lasers.RUPP.recharge=3;const times:number[]=[];
 for(let i=0;i<90;i++){const before=s.events.length;s.tick(1/60,readInput(defaults(),new Set(['Digit1'])));if(s.events.slice(before).some(e=>e.type==='shot'&&e.weapon==='RUPP'))times.push(s.time);}
 assert.ok(times.length>=7);for(let i=1;i<times.length;i++){assert.ok(times[i]-times[i-1]>=.2-1e-6);assert.ok(times[i]-times[i-1]<.25);}
});
