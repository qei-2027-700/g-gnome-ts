import {DARKEN_TACTICAL_HUNCH,DARKEN_TACTICAL_TORSO_Y,pitchDarkenTactical,SCORP_SENTRY_SPLAY,VEHICLES,type VehicleKind,type VehicleSpec} from '../content/vehicles.ts';
import {VEHICLE_SHAPES,mercAssaultLegPose,scorpAssaultLegPose,unionAssaultLegPose} from '../content/vehicle-shapes.ts';
export const PART_DAMAGE_THRESHOLDS={yellow:.6,critical:.25} as const;
export const PARTS=['hull','cockpit','leftWeapon','rightWeapon','leftLeg','rightLeg'] as const;
export type BodyPart=typeof PARTS[number];
export type PartState=Record<BodyPart,number>;
export type Point={x:number;y:number;z:number};
type PartBox={part:BodyPart;x:number;y:number;z:number;w:number;h:number;d:number;upper:boolean;segment?:{from:Point;to:Point}};
type Body={kind:VehicleKind;x:number;z:number;yaw:number;aim:number;aimPitch?:number;hoverHeight?:number;spec?:VehicleSpec};
export const freshParts=():PartState=>({hull:1,cockpit:1,leftWeapon:1,rightWeapon:1,leftLeg:1,rightLeg:1});
export const mobilityMultiplier=(parts:PartState)=>.2+.8*(parts.leftLeg+parts.rightLeg)/2;
// Prototype boxes follow the procedural models; original hit zones/HP await measurement.
const durability:Record<BodyPart,number>={hull:.6,cockpit:.3,leftWeapon:.35,rightWeapon:.35,leftLeg:.35,rightLeg:.35};
const MERC_AIP_UPPER_TURRET_DURABILITY=.1;
export function applyPartDamage(parts:PartState,part:BodyPart,damage:number,armor:number,weakSpot=false){parts[part]=Math.max(0,parts[part]-damage/(armor*(weakSpot?MERC_AIP_UPPER_TURRET_DURABILITY:durability[part])));}
export function mercAipUpperTurret(body:Body,point:Point){
 if(body.kind!=='merc-aip')return false;
 const shape=VEHICLE_SHAPES[body.kind],height=(body.spec??VEHICLES[body.kind]).height,top=(body.hoverHeight??(body.spec??VEHICLES[body.kind]).hoverHeight??0)+height*.6+shape.weapon.y+shape.weapon.h/2;
 const c=Math.cos(body.aim),s=Math.sin(body.aim),dx=point.x-body.x,dz=point.z-body.z,x=dx*c-dz*s,z=dx*s+dz*c;
 return point.y>=top&&Math.abs(Math.abs(x)-shape.weapon.x)<=shape.weapon.w/2+1.7&&Math.abs(z-shape.weapon.z)<=shape.weapon.d/2+1.7;
}
function spiderBoxes(kind:'merc-assault'|'scorp-assault'|'union-assault'){
 const shape=VEHICLE_SHAPES[kind].spider;
 return [-1,1].flatMap(side=>(kind==='scorp-assault'?[-1,0,1]:[-1,1]).flatMap(front=>{
  const {hip,knee,foot}=kind==='scorp-assault'?scorpAssaultLegPose(side,front):kind==='union-assault'?unionAssaultLegPose(side,front):mercAssaultLegPose(side,front);
  return ([[hip,knee,shape.upperWidth],[knee,foot,shape.lowerWidth]] as const).map(([from,to,width])=>({
   part:(side<0?'leftLeg':'rightLeg') as BodyPart,x:(from.x+to.x)/2,y:(from.y+to.y)/2,z:(from.z+to.z)/2,
   w:width+shape.step,h:Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z)+width,d:width+shape.step,upper:false,
   segment:{from,to}
  }));
 }));
}
function scorpSentryLegs():PartBox[]{
 const shape=VEHICLE_SHAPES['scorp-sentry'],width=shape.leg?.w??.62,hipY=shape.legHip??3.95,drop=hipY-.225,out=drop*Math.tan(SCORP_SENTRY_SPLAY),z=shape.leg?.z??0;
 return ([-1,1] as const).map(side=>{
  const from={x:side*shape.legX,y:hipY,z},to={x:side*(shape.legX+out),y:.225,z};
  return {part:(side<0?'leftLeg':'rightLeg') as BodyPart,x:(from.x+to.x)/2,y:(from.y+to.y)/2,z,w:width,h:Math.hypot(to.x-from.x,to.y-from.y)+width,d:Math.max(width,shape.leg?.d??width),upper:false,segment:{from,to}};
 });
}
function boxes(body:Body):PartBox[]{const h=(body.spec??VEHICLES[body.kind]).height,shape=VEHICLE_SHAPES[body.kind],leg='leg' in shape?shape.leg:undefined,torsoY=body.kind==='darken-tactical'?DARKEN_TACTICAL_TORSO_Y:h*.6;
 if(body.kind==='darken-rocket-tower')return [
  {part:'hull',x:0,y:4.55,z:0,w:9.1,h:8.9,d:5.6,upper:false},
  {part:'cockpit',x:0,y:10.5,z:0,w:4.6,h:3.2,d:2.9,upper:false},
  {part:'leftWeapon',x:-.16,y:10.3,z:1.5,w:.55,h:1.7,d:.55,upper:false},
  {part:'rightWeapon',x:-.84,y:10.3,z:1.5,w:.95,h:1.7,d:.55,upper:false},
  {part:'leftLeg',x:-3.2,y:.55,z:0,w:1.6,h:1.1,d:2.2,upper:false},
  {part:'rightLeg',x:3.2,y:.55,z:0,w:1.6,h:1.1,d:2.2,upper:false}
 ];
 return [
 {part:'cockpit' as const,x:0,...shape.cockpit,y:torsoY+shape.cockpit.y,upper:!('track' in shape)},
 ...('gunHousing' in shape?[{part:'leftWeapon' as const,x:0,...shape.gunHousing,y:torsoY+shape.gunHousing.y,upper:true}]:[]),
 ...('roof' in shape?[{part:'cockpit' as const,x:0,...shape.roof,y:torsoY+shape.roof.y,upper:true}]:[]),
 {part:'hull' as const,x:0,...shape.hull,d:body.kind==='merc-aip'?4:shape.hull.d,y:torsoY+shape.hull.y,upper:!('track' in shape)&&body.kind!=='merc-meson-tower'&&body.kind!=='darken-meson-tower'&&body.kind!=='scorp-meson-tower'&&body.kind!=='scorp-rocket-tower'&&body.kind!=='merc-rocket-tower'},
 // The center plate hangs below the wedge, between the tracks. Same extents as the skirt mesh.
 ...('track' in shape&&body.kind==='darken-asv'?[(()=>{const top=torsoY+shape.hull.y-shape.hull.h/2,bottom=shape.track.y-shape.track.h*.15,inner=shape.legX-shape.track.w/2;return {part:'hull' as const,x:0,y:(top+bottom)/2,z:shape.hull.z+.12,w:inner*2-.72,h:top-bottom,d:shape.hull.d*.68,upper:false};})()]:[]),
 ...([-1,1] as const).map(side=>{const upright=body.kind==='darken-tactical'?pitchDarkenTactical(shape.weapon.y,shape.weapon.z):null;return {part:(side<0?'leftWeapon':'rightWeapon') as BodyPart,...shape.weapon,x:side*shape.weapon.x,y:upright?upright.y:torsoY+shape.weapon.y,z:upright?upright.z:shape.weapon.z,upper:!upright&&body.kind!=='scorp-rocket-tower'&&body.kind!=='merc-rocket-tower'};}),
 ...(body.kind==='merc-aip'?([-1,1] as const).map(side=>({part:'cockpit' as const,x:side*shape.weapon.x,y:torsoY+shape.weapon.y+shape.weapon.h/2+.15,z:shape.weapon.z,w:shape.weapon.w,h:.3,d:shape.weapon.d*.7,upper:true})):[]),
 ...('chinWeapon' in shape?([-1,1] as const).map(side=>({part:(side<0?'leftWeapon':'rightWeapon') as BodyPart,...shape.chinWeapon,x:side*shape.chinWeapon.x,y:torsoY+shape.chinWeapon.y,upper:true})):[]),
 ...('shoulder' in shape?([-1,1] as const).map(side=>({part:(side<0?'leftLeg':'rightLeg') as BodyPart,...shape.shoulder,x:side*shape.shoulder.x,y:torsoY+shape.shoulder.y,upper:false})):[]),
 ...('upperLeg' in shape?([-1,1] as const).map(side=>({part:(side<0?'leftLeg':'rightLeg') as BodyPart,...shape.upperLeg,x:side*shape.legX,upper:false})):[]),
 ...('brace' in shape?([-1,1] as const).map(side=>({part:'hull' as const,...shape.brace,x:side*shape.brace.x,y:torsoY+shape.brace.y,upper:true})):[]),
 ...(body.kind==='scorp-sentry'?scorpSentryLegs():'spider' in shape?spiderBoxes(body.kind as 'merc-assault'|'scorp-assault'|'union-assault'):([-1,1] as const).map(side=>({part:(side<0?'leftLeg':'rightLeg') as BodyPart,x:side*shape.legX,y:'track' in shape?shape.track.y:'support' in shape?shape.support.y:leg?.y??h*.25,z:'track' in shape?shape.track.z:'support' in shape?shape.support.z:leg?.z??.4,w:'track' in shape?shape.track.w:'support' in shape?shape.support.w:leg?.w??1.5,h:'track' in shape?shape.track.h:'support' in shape?shape.support.h:leg?.h??h*.5,d:'track' in shape?shape.track.d:'support' in shape?shape.support.d:leg?.d??2,upper:false})))
 ];}
// Enclose all shared part boxes, including weapons and wide legs. A rotation-safe
// horizontal radius keeps both the body and its turning upper assembly outside walls.
export function buildingClearance(body:Body){
 return Math.max(...boxes(body).map(b=>b.segment?Math.max(Math.hypot(b.segment.from.x,b.segment.from.z),Math.hypot(b.segment.to.x,b.segment.to.z))+Math.max(b.w,b.d)/2:Math.hypot(Math.abs(b.x)+b.w/2,Math.abs(b.z)+b.d/2)))+.1;
}
export function intersectParts(body:Body,from:Point,to:Point,padding=0){
 let best:{part:BodyPart;t:number;point:Point}|null=null;
 for(const box of boxes(body)){
  const yaw=body.kind==='darken-rocket-tower'?body.yaw:body.kind==='union-rocket-tower'||body.kind==='union-meson-tower'&&box.part!=='leftWeapon'&&box.part!=='rightWeapon'?0:box.upper&&(body.spec??VEHICLES[body.kind]).torsoLimit!==0?body.aim:(body.spec??VEHICLES[body.kind]).category==='tower'?0:body.yaw,c=Math.cos(yaw),s=Math.sin(yaw);
  const local=(p:Point)=>{let y=p.y,z=(p.x-body.x)*s+(p.z-body.z)*c;if((body.kind==='merc-meson-tower'||body.kind==='darken-meson-tower'||body.kind==='scorp-meson-tower'||body.kind==='union-meson-tower')&&(box.part==='leftWeapon'||box.part==='rightWeapon')){const pivot=(body.spec??VEHICLES[body.kind]).height*.6+VEHICLE_SHAPES[body.kind].weapon.y,pitch=body.aimPitch??0,relative=y-pivot;y=pivot+relative*Math.cos(pitch)-z*Math.sin(pitch);z=relative*Math.sin(pitch)+z*Math.cos(pitch);}if(body.kind==='darken-tactical'&&box.upper){const dy=y-DARKEN_TACTICAL_TORSO_Y,c=Math.cos(DARKEN_TACTICAL_HUNCH),s=Math.sin(DARKEN_TACTICAL_HUNCH),ly=dy*c+z*s,lz=-dy*s+z*c;y=DARKEN_TACTICAL_TORSO_Y+ly;z=lz;}const point={x:(p.x-body.x)*c-(p.z-body.z)*s-box.x,y:y-box.y,z:z-box.z};
    if(box.segment){const a=box.segment.from,b=box.segment.to,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,length=Math.hypot(dx,dy,dz),flat=Math.hypot(dx,dz),ux=dz/flat,uz=-dx/flat,vx=dy*uz/length,vy=(dz*ux-dx*uz)/length,vz=-dy*ux/length;return {x:point.x*ux+point.z*uz,y:(point.x*dx+point.y*dy+point.z*dz)/length,z:point.x*vx+point.y*vy+point.z*vz};}
    return point;};
  const altitude=body.hoverHeight??((body.spec??VEHICLES[body.kind]) as VehicleSpec).hoverHeight??0;const a=local({...from,y:from.y-altitude}),b=local({...to,y:to.y-altitude});let near=0,far=1;
  for(const [axis,half] of [['x',box.w/2+padding],['y',box.h/2+padding],['z',box.d/2+padding]] as const){const delta=b[axis]-a[axis];if(Math.abs(delta)<1e-9){if(Math.abs(a[axis])>half){far=-1;break;}}else{const t1=(-half-a[axis])/delta,t2=(half-a[axis])/delta;near=Math.max(near,Math.min(t1,t2));far=Math.min(far,Math.max(t1,t2));}}
  if(near<=far&&near>=0&&near<=1&&(!best||near<best.t))best={part:box.part,t:near,point:{x:from.x+(to.x-from.x)*near,y:from.y+(to.y-from.y)*near,z:from.z+(to.z-from.z)*near}};
 }
 if(best&&(best.part==='leftWeapon'||best.part==='rightWeapon')&&mercAipUpperTurret(body,best.point))best.part='cockpit';
 return best;
}

// Whole occupied HAWC contact is fatal to infantry, including a swept crossing.
export function sweptVehicleContact(body:Body,previous:{x:number;z:number},from:Point,to:Point,prone=false){
 const spec=(body.spec??VEHICLES[body.kind]) as VehicleSpec,hover=spec.category==='hovercraft',shape=VEHICLE_SHAPES[body.kind],h=spec.height,radius=prone?.65:.35,humanHalf=prone?.35:.9,c=Math.cos(body.yaw),s=Math.sin(body.yaw);
 const top=hover?(body.hoverHeight??spec.hoverHeight??0)+h*.6+Math.max(shape.hull.y+shape.hull.h/2,shape.cockpit.y+shape.cockpit.h/2):h;
 const local=(p:Point,origin:{x:number;z:number})=>({x:(p.x-origin.x)*c-(p.z-origin.z)*s,y:p.y+humanHalf-top/2,z:(p.x-origin.x)*s+(p.z-origin.z)*c});
 const a=local(from,previous),b=local(to,body);let near=0,far=1;
 for(const [axis,half] of [['x',(hover?shape.hull.w/2:body.kind.endsWith('-tactical')?3.45:2.95)+radius],['y',(hover?Math.max(0,top):h)/2+humanHalf],['z',(hover?shape.hull.d/2:2.1)+radius]] as const){
  const delta=b[axis]-a[axis];if(Math.abs(delta)<1e-9){if(Math.abs(a[axis])>half)return false;}else{const t1=(-half-a[axis])/delta,t2=(half-a[axis])/delta;near=Math.max(near,Math.min(t1,t2));far=Math.min(far,Math.max(t1,t2));if(near>far)return false;}
 }
 return near<=far;
}


// Conservative horizontal envelopes for the current procedural HAWC models.
export const vehicleRadius=(kind:VehicleKind)=>kind==='scorp-rocket-tower'||kind==='merc-rocket-tower'||kind==='darken-rocket-tower'||kind==='union-rocket-tower'||kind==='union-meson-tower'?5.7:kind.endsWith('-tactical')?4.1:3.5;
export function vehicleContactFraction(body:Body,to:{x:number;z:number},other:Body):number|null{
 const dx=to.x-body.x,dz=to.z-body.z,ox=body.x-other.x,oz=body.z-other.z;
 const radius=vehicleRadius(body.kind)+vehicleRadius(other.kind),a=dx*dx+dz*dz,b=ox*dx+oz*dz,c=ox*ox+oz*oz-radius*radius;
 if(a<1e-12)return null;
 if(c<=1e-8)return b>=0?null:0; // Let touching/overlapping vehicles retreat.
 const discriminant=b*b-a*c;if(discriminant<0)return null;
 const t=(-b-Math.sqrt(discriminant))/a;return t>=0&&t<=1?t:null;
}
