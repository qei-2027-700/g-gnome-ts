import type {VehicleKind} from '../content/vehicles.ts';
import {freshParts,type PartState,type BodyPart} from '../simulation/parts.ts';
import {partColor} from './part-color.ts';
export function hologramSvg(kind:VehicleKind,parts:PartState=freshParts(),crewName='',crewColor='#baff9e'):string {
 const heavy=kind.endsWith('-tactical'),merc=kind==='merc-sentry'||kind==='scorp-sentry';
 const paths:Record<BodyPart,string>={
  hull:heavy?'M54 48h52v10H54z M63 58h34v12H63z M48 65h64v8H48z':merc?'M53 45h54v19l-14 8H67l-14-8z M70 49h20v14H70z':'M55 44l10-7h30l10 7-8 24H63z M68 65l12 10 12-10',
  cockpit:heavy?'M57 20h46l-7 25H64z M55 16h50v5H55z':merc?'M51 10h58v36H51z M55 15h50l-4 23H59z M48 8h64v5H48z':'M67 39h26v20H67z M70 42h20v11H70z',
  leftWeapon:heavy?'M17 11h23l6 11v15H18z M20 16h18v12H20z M39 23h19v5H39z':merc?'M19 35l7-7h23v21H24l-5-6z M27 49v12h7V49':'M22 26l8-8h17l10 10-6 17H24z M25 29h26 M34 45v12h6V45',
  rightWeapon:heavy?'M120 11h23l-1 26h-28V22z M123 16h17v12h-17z M102 23h19v5h-19z':merc?'M111 28h23l7 7v8l-5 6h-25z M126 49v12h7V49':'M103 28l10-10h17l8 8-2 19h-27z M109 29h26 M120 45v12h6V45',
  leftLeg:heavy?'M48 67h19l-5 15 2 17H39V81z M40 84h23 M40 93h23 M34 99h33v7H34z':merc?'M52 54h18l-8 23 2 18H39V81l8-11z M42 80h19 M40 86h22 M36 96h30v7H36z':'M35 43h18l7 23-7 17v14H30V82l8-17z M32 83h20 M32 91h20 M27 97h29v6H27z',
  rightLeg:heavy?'M93 67h19l9 14v18H96l2-17z M97 84h23 M97 93h23 M93 99h33v7H93z':merc?'M90 54h18l5 16 8 11v14H96l2-18z M99 80h19 M98 86h22 M94 96h30v7H94z':'M107 43h18l-3 22 8 17v15h-23V83l-7-17z M108 83h20 M108 91h20 M104 97h29v6h-29z'

 };
 if(kind==='union-tactical')Object.assign(paths,{
 leftLeg:'M49 59h15l-5 22 1 18H44V80z M45 84h14 M44 93h15 M40 99h24v7H40z',
 rightLeg:'M96 59h15l5 21v19h-16l1-18z M101 84h14 M101 93h15 M96 99h24v7H96z'
 });
 if(kind==='scorp-sentry')Object.assign(paths,{
  hull:'M56 22h48l-8 36H64z',
  cockpit:'M62 24h36l-5 16H67z',
  leftWeapon:'M18 18h20v18H34v30H22V36H18z',
  rightWeapon:'M122 18h20v18h-4v30H126V36h-4z',
  leftLeg:'M70 56 L56 90 L42 104 H60 L70 90 L78 58z M40 102h24l-6 6H36z',
  rightLeg:'M90 56 L104 90 L118 104 H100 L90 90 L82 58z M96 102h24l6 6h-22z'
 });
 if(kind==='scorp-tactical')Object.assign(paths,{
  hull:'M62 30h36l7 22-10 13H65L55 52z M70 35h20v23H70z M75 62h10v7H75z',
  cockpit:'M67 8h26l5 17-7 6H69l-7-6z M70 12h20v12H70z M74 7V3h12v4 M72 28h16',
  leftWeapon:'M55 30l-14 2-9 11 2 25 10 4 14-16z M39 37l-2 24 7 3 8-24z M37 73l-3 8 10 3 5-10z',
  rightWeapon:'M105 30l14 2 9 11-2 25-10 4-14-16z M121 37l2 24-7 3-8-24z M123 73l3 8-10 3-5-10z',
  leftLeg:'M64 63h14l-8 18-13 4-5-8z M57 82l13-4-6 12-8 5-6-5z M52 91l-5 10-12 2v4h31v-6l-10-4z M39 101v5 M47 101v5',
  rightLeg:'M82 63h14l12 14-5 8-13-4z M90 78l13 4 7 8-6 5-8-5z M104 97l-10 4v6h31v-4l-12-2-5-10z M113 101v5 M121 101v5'
 });
 if(kind==='union-sentry')Object.assign(paths,{
 hull:'M43 31l24 22h26l24-22-5-5-24 19H72L48 26z M64 57h32l-8 15H72z',
 cockpit:'M65 45h30v18H65z M69 48h22v10H69z',
 leftWeapon:'M61 64h14v12H61z M64 76v8h7v-8',
 rightWeapon:'M85 64h14v12H85z M88 76v8h7v-8',
 leftLeg:'M18 18l8-7h22l9 10v18H20z M23 24h29 M30 39h14l3 33-5 17v11H28V82l5-17z M28 83h16 M27 92h17 M22 100h28v6H22z',
 rightLeg:'M103 21l9-10h22l8 7-2 21h-37z M108 24h29 M116 39h14l-3 26 5 17v18h-14V89l-5-17z M116 83h16 M116 92h17 M110 100h28v6h-28z'
 });
 if(kind==='darken-sentry')Object.assign(paths,{
  hull:'M56 48h48l8 20-8 12H56l-8-12z M64 72h32v8H64z',
  cockpit:'M64 12h32l-6 34H70z M76 5l4-3 4 3v6H76z',
  leftWeapon:'M14 14h24v32H14z M18 18h6v5H18z M28 18h6v5H28z M18 26h6v5H18z M28 26h6v5H28z',
  rightWeapon:'M122 14h24v32h-24z M126 18h6v5h-6z M136 18h6v5h-6z M126 26h6v5h-6z M136 26h6v5h-6z',
  leftLeg:'M50 64h14l-1 20-3 14H50V84z M46 98h20l-3 8H48z',
  rightLeg:'M96 64h14l1 20 3 14h-12V84z M94 98h20l3 8h-18z'
 });
 if(kind==='darken-tactical')Object.assign(paths,{
  hull:'M74 22h12v46H74z',
  cockpit:'M76 12h8v12H76z',
  leftWeapon:'M14 18h36v46H14z M18 26h28v3H18z M18 36h28v3H18z M18 46h28v3H18z',
  rightWeapon:'M110 18h36v46h-36z M114 26h28v3h-28z M114 36h28v3h-28z M114 46h28v3h-28z',
  leftLeg:'M22 62h16v32H28V78H22z M16 94h32v8H16z',
  rightLeg:'M122 62h16v32h-10V78h-6z M112 94h32v8h-32z'
 });
 if(kind.endsWith('-asv'))Object.assign(paths,{
 hull:'M42 42h76l9 29-10 13H43L33 71z M48 49h64v22H48z',
 cockpit:'M59 25h42l8 18H51z M65 30h30v10H65z',
 leftWeapon:'M43 30h12v26H43z M46 15h6v15',rightWeapon:'M105 30h12v26h-12z M108 15h6v15',
 leftLeg:'M19 40h21v57H19z M24 45v47 M34 45v47 M19 54h21 M19 67h21 M19 80h21',
 rightLeg:'M120 40h21v57h-21z M125 45v47 M135 45v47 M120 54h21 M120 67h21 M120 80h21'
 });
 if(kind==='darken-asv')Object.assign(paths,{
  hull:'M64 16h32l20 34H44z M66 52h28v22H66z',
  cockpit:'M76 12h14v6H76z',
  leftWeapon:'M76 38h4v7H76z',rightWeapon:'M84 38h4v7H84z',
  leftLeg:'M14 34h22v64H14z M18 42v50 M30 42v50 M14 50h22 M14 66h22 M14 82h22',
  rightLeg:'M124 34h22v64h-22z M128 42v50 M140 42v50 M124 50h22 M124 66h22 M124 82h22'
 });
 if(kind==='scorp-asv')Object.assign(paths,{
 hull:'M39 45l22-17h38l22 17-9 10H48z M55 40h50l-8 13H63z',
 cockpit:'M65 22h30l8 12H57z M70 14h20l8 8H62z',
 leftWeapon:'M53 19h12v9H53z M56 11h6v8',rightWeapon:'M95 19h12v9H95z M98 11h6v8',
 leftLeg:'M17 42h31v51H17z M21 48h23 M21 55h23 M21 62h23 M21 69h23 M21 76h23 M21 83h23',
 rightLeg:'M112 42h31v51h-31z M116 48h23 M116 55h23 M116 62h23 M116 69h23 M116 76h23 M116 83h23'
 });
 if(kind==='merc-cruiser')Object.assign(paths,{hull:'M69 35h22l4 20H65z',cockpit:'M67 10h26l-5 27H72z',leftWeapon:'M61 27h8v18h-8z',rightWeapon:'M91 27h8v18h-8z',leftLeg:'M68 45L25 27l-9 67h5l10-59 36 21M70 50L53 72l-3 34h5l4-31 15-17',rightLeg:'M92 45l43-18 9 67h-5l-10-59-36 21M90 50l17 22 3 34h-5l-4-31-15-17'});
 if(kind==='merc-aip'||kind==='union-aip'||kind==='scorp-aip')Object.assign(paths,{hull:'M12 77L80 44 148 77 80 89Z',cockpit:'M61 61L72 43H88L99 61 80 70Z',leftWeapon:'M35 69h10v12H35Z',rightWeapon:'M115 69h10v12h-10Z',leftLeg:'',rightLeg:''});
 if(kind==='union-aip')Object.assign(paths,{
  hull:'M8 77L28 68 51 65 63 57H97L109 65 132 68 152 77 143 82 111 79 96 91H64L49 79 17 82Z M54 71H106V81H54Z',
  cockpit:'M64 56L72 46H88L96 56 92 71H68Z M72 49H88V64H72Z',
  leftWeapon:'M28 68L45 65 57 70 53 85 36 83Z M45 80h13v8H45Z',
  rightWeapon:'M132 68L115 65 103 70 107 85 124 83Z M102 80h13v8h-13Z',
 });
 if(kind==='merc-assault'||kind==='scorp-assault')Object.assign(paths,{
 hull:'M42 57l38-9 38 9-12 15H54z M54 57h52v9H54z',
 cockpit:'M64 39h32l8 14H56z M69 43h22v7H69z',
 leftWeapon:'M32 33h22v9H32z M29 37H16v6h24',rightWeapon:'M106 33h22v9h-22z M120 37h24v6h-13',
 leftLeg:'M55 57L24 12 9 101h9l12-68 23 31 M65 65L43 24 29 105h8l10-58 15 24',
 rightLeg:'M105 57l31-45 15 89h-9l-12-68-23 31 M95 65l22-41 14 81h-8l-10-58-15 24'
 });
 if(kind==='union-assault')Object.assign(paths,{
  hull:'M46 40h68v14H46z',
  cockpit:'M64 28h32v16H64z',
  leftWeapon:'M70 46h8v8H70z',rightWeapon:'M82 46h8v8H82z',
  leftLeg:'M38 38L30 104 M54 58L50 104',
  rightLeg:'M122 38L130 104 M106 58L110 104'
 });
 if(kind==='scorp-assault')Object.assign(paths,{
  hull:'M40 61L80 51 120 61 109 72H51Z M56 59h48v9H56z',
  cockpit:'M77 28L84 52H76L66 54 55 48Z M66 49l-17 9 8 4 22-7',
  leftWeapon:'M76 20l4-7 4 7v27h-8z M73 23h14',rightWeapon:'M83 21l5 6v21h-7z',
  leftLeg:'M54 61L39 48 25 53 16 97 M51 64L36 61 25 70 21 101 M57 68L42 74 37 85 34 105',
  rightLeg:'M106 61l15-13 14 5 9 44 M109 64l15-3 11 9 4 31 M103 68l15 6 5 11 3 20'
 });
 if(kind==='merc-meson-tower'||kind==='darken-meson-tower')Object.assign(paths,{hull:'M68 59h24l11 43H57Z M75 74h10v8H75Z M69 88h7v10h-7Z',cockpit:'M39 23h82l-8 23-22 16H69L47 46Z M39 23h82v5H39Z M60 19l9-9h22l9 9Z M51 32h58 M59 48h42',leftWeapon:'M77 8h6v18H77z',rightWeapon:'',leftLeg:'M55 101h50v4H55Z',rightLeg:''});
 if(kind==='scorp-meson-tower')Object.assign(paths,{hull:'M55 38H105L96 100H64Z M65 43V89M95 43V89',cockpit:'M28 25H132V38H28Z M32 20H128V25H32Z',leftWeapon:'M78 2h4v30H78z',rightWeapon:'',leftLeg:'M62 61L34 101H47L70 67Z',rightLeg:'M90 67L113 101H126L98 61Z'});
 if(kind.endsWith('-popup-turret')||kind.endsWith('-sweep-turret'))Object.assign(paths,{hull:'M34 81H126V102H34Z M45 78H115V83H45Z',cockpit:'M47 54H113V80H47Z M51 50H109V56H51Z',leftWeapon:'M77 29H83V57H77Z M75 26H85V33H75Z',rightWeapon:'',leftLeg:'',rightLeg:''});
 if(kind.endsWith('-sweep-turret'))Object.assign(paths,{leftWeapon:'M70 29H76V57H70Z M68 26H78V33H68Z',rightWeapon:'M84 29H90V57H84Z M82 26H92V33H82Z'});
 if(kind==='scorp-rocket-tower')Object.assign(paths,{
  hull:'M64 29h32l-5 59H69z M70 34h20l-2 42H72z M68 47h24 M70 60h20 M72 73h16 M74 85h12',
  cockpit:'M45 15h70l11 10-7 9H41l-7-9z M52 12h56l-3-6H55z M41 23h78 M49 29h62 M61 15v12 M80 14v14 M99 15v12',
  leftWeapon:'M45 30h20l-3 38-13 6-9-8z M49 37h12l-2 20H47z M43 45h19 M43 55h18',
  rightWeapon:'M95 30h20l5 36-9 8-13-6z M99 37h12l2 20h-12z M98 45h19 M99 55h18',
  leftLeg:'M68 69L40 101h15l21-25z M40 101h19v5H36v-3z M49 91l14-13',
  rightLeg:'M92 69l28 32h-15L84 76z M101 101h19l4 2v3h-23z M97 78l14 13'
 });
 if(kind==='merc-rocket-tower')Object.assign(paths,{
  hull:'M65 48H95L92 91 108 103H52L68 91Z M64 61H96 M62 76H98 M59 90H101',
  cockpit:'M57 47L48 39 53 33 60 31 64 25H96L100 31 107 33 112 39 103 47 97 55H63Z M52 28H108V33H52Z',
  leftWeapon:'M52 11H79V28H52Z M57 15h5v5h-5z M68 15h5v5h-5z M57 22h5v4h-5z M68 22h5v4h-5z',
  rightWeapon:'M81 11H108V28H81Z M87 15h5v5h-5z M98 15h5v5h-5z M87 22h5v4h-5z M98 22h5v4h-5z',
  leftLeg:'M54 100h27v5H54z M59 90l10 11',
  rightLeg:'M79 100h27v5H79z M91 90l10 11'
 });
 if(kind==='union-rocket-tower')Object.assign(paths,{
  hull:'M56 102L60 45H100L104 102Z M66 78H94 M72 102V82H88V102',
  cockpit:'M46 20H114L119 48H41Z M51 17H109 M60 30H100 M64 38h8m8 0h8m8 0h8 M78 11h4v8',
  leftWeapon:'M58 49h18v20H58z M61 51h12',rightWeapon:'M84 49h18v20H84z M87 51h12',
  leftLeg:'',rightLeg:''
 });
 if(kind==='union-meson-tower')Object.assign(paths,{
  hull:'M56 102L60 45H100L104 102Z M66 78H94 M72 102V82H88V102 M70 62h20v8H70z',
  cockpit:'M46 20H114L119 48H41Z M51 17H109 M60 30H100 M64 38h8m8 0h8m8 0h8',
  leftWeapon:'M73 5h14v11H73z',rightWeapon:'',
  leftLeg:'',rightLeg:''
 });
 if(kind==='darken-rocket-tower')Object.assign(paths,{
  hull:'M32 104L62 56L54 40H74L66 30H98L108 40H116L98 56L128 104Z M73 34h4v20h-4z',
  cockpit:'M70 28L80 6L96 28Z',
  leftWeapon:'',rightWeapon:'M86 12h16v16H86z',
  leftLeg:'M38 100h8v4H38z',rightLeg:'M114 100h8v4H114z'
 });
 const labelY=kind==='scorp-asv'?27:kind.endsWith('-asv')?35:kind==='scorp-rocket-tower'||kind==='merc-rocket-tower'||kind==='darken-rocket-tower'?30:heavy?33:merc?29:50;
 const safeName=crewName.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!)),labelWidth=Math.min(144,crewName.length*5+8);
 const label=crewName?`<g data-role="crew-name"><rect x="${80-labelWidth/2}" y="${labelY-9}" width="${labelWidth}" height="12" fill="#001006"/><text x="80" y="${labelY}" text-anchor="middle" font-family="monospace" font-size="9" fill="${crewColor}" textLength="${labelWidth-6}" lengthAdjust="spacingAndGlyphs">${safeName}</text></g>`:'';
 const fillOpacity=kind==='scorp-tactical'||kind==='scorp-rocket-tower'||kind==='merc-rocket-tower'?'.26':'.08';
 const draw=(part:BodyPart)=>`<path data-part="${part}" d="${paths[part]}" fill="${partColor(parts[part])}" fill-opacity="${fillOpacity}" stroke="${partColor(parts[part])}" stroke-width="1.6" stroke-linejoin="round"/>`;
 const rotatingGun=kind.endsWith('-asv')||kind.endsWith('-aip');
 return `<svg viewBox="0 0 160 110" aria-hidden="true"><g data-hologram-chassis>${draw('leftLeg')}${draw('rightLeg')}${rotatingGun?draw('hull')+draw('cockpit'):''}</g><g data-hologram-torso>${rotatingGun?'':draw('hull')+draw('cockpit')}${rotatingGun?'':draw('leftWeapon')+draw('rightWeapon')}</g>${rotatingGun?`<g data-hologram-turret>${draw('leftWeapon')}${draw('rightWeapon')}</g>`:''}${label}</svg>`;
}

function yawProjection(angle:number){
 const facing=Number.isFinite(angle)?angle:0,cosine=Math.cos(facing),sine=Math.sin(facing),side=.28*sine,offset=80*(1-cosine)-55*side+10*sine;
 return `matrix(${cosine.toFixed(4)} 0 ${side.toFixed(4)} 1 ${offset.toFixed(4)} 0)`;
}

export function updateHologramPose(root:ParentNode,yaw:number,aim:number){
 root.querySelector('[data-hologram-chassis]')?.setAttribute('transform',yawProjection(0));
 const turn=yawProjection(aim-yaw);
 root.querySelector('[data-hologram-torso]')?.setAttribute('transform',turn);
 root.querySelector('[data-hologram-turret]')?.setAttribute('transform',turn);
}

type PoseUnit={id:string;yaw:number;aim:number};
type Pose={yaw:number;aim:number};
export class HologramPoseSnapshots{
 target:Pose|null=null;
 self:Pose|null=null;
 private selected:PoseUnit|null=null;
 private mounted:PoseUnit|null=null;
 private cockpit=false;
 select(target:PoseUnit|null){this.selected=target;this.target=target?{yaw:target.yaw,aim:target.aim}:null;}
 capture(target:PoseUnit|null,mounted:PoseUnit|null,cockpit:boolean){
  const entered=cockpit&&!this.cockpit,selfUnit=cockpit?mounted:null;
  const targetChanged=entered||target!==this.selected||!!target&&(!this.target||target.yaw!==this.target.yaw||target.aim!==this.target.aim);
  const selfChanged=entered||selfUnit!==this.mounted||!!selfUnit&&(!this.self||selfUnit.yaw!==this.self.yaw||selfUnit.aim!==this.self.aim);
  if(targetChanged)this.select(target);
  if(selfChanged){this.mounted=selfUnit;this.self=selfUnit?{yaw:selfUnit.yaw,aim:selfUnit.aim}:null;}
  this.cockpit=cockpit;
  return {targetChanged,selfChanged};
 }
}


export function infantryHologramSvg(name='',nameColor='#baff9e'){
 const safeName=name.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
 return `<svg viewBox="0 0 100 132" aria-label="${safeName||'歩兵'}"><g stroke="#72ff75" fill="none" stroke-width="3"><circle cx="50" cy="20" r="10"/><path d="M35 36H65L70 70H30ZM35 70L30 110M65 70L70 110M35 38L15 65M65 38L85 65"/></g>${name?`<text data-role="person-name" x="50" y="127" text-anchor="middle" font-family="monospace" font-size="11" fill="${nameColor}">${safeName}</text>`:''}</svg>`;
}
