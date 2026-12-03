import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder.js';
import {Mesh} from '@babylonjs/core/Meshes/mesh.js';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData.js';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode.js';
import {Scene} from '@babylonjs/core/scene.js';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import {Color3} from '@babylonjs/core/Maths/math.color.js';
import type {Base} from '../content/missions/types.ts';

type Building=Base['buildings'][number];
type Rgb=[number,number,number];

// Card pixels of the building only, excluding the green UI text. Image x is 0 at the
// viewer's left. Height is 0 at the shared baseline and 1 at the spire tip.
// A two-pixel dark crack on the spire's right shoulder is closed; it is not a gap in the mass.
// 649/223 is that pixel frame.
export const DARKEN_POWER_ASPECT=649/223;
export const DARKEN_POWER_PROFILE:readonly [number,number][]=[
 [0.000,0.034],[0.005,0.075],[0.046,0.205],[0.063,0.339],[0.125,0.429],[0.133,0.435],[0.142,0.464],
 [0.194,0.489],[0.205,0.492],[0.262,0.515],[0.272,0.468],[0.313,0.242],[0.329,0.166],[0.349,0.148],
 [0.384,0.199],[0.407,0.166],[0.421,0.149],[0.465,0.190],[0.486,0.214],[0.557,0.565],[0.568,0.610],
 [0.576,0.595],[0.586,0.717],[0.606,0.880],[0.613,0.916],[0.622,1.000],[0.628,0.968],[0.637,0.824],
 [0.642,0.785],[0.648,0.684],[0.650,0.670],[0.660,0.581],[0.724,0.274],[0.741,0.199],[0.836,0.131],
 [0.863,0.164],[0.890,0.199],[0.926,0.149],[0.946,0.119],[1.000,0.045],
];

const rust:Rgb=[.49,.25,.10],dark:Rgb=[.25,.14,.05],stone:Rgb=[.42,.41,.38],recess:Rgb=[.18,.10,.04];
const faceGold:Rgb=[.78,.64,.23],spireGold:Rgb=[.65,.49,.16],tip:Rgb=[.27,.26,.18],rightGold:Rgb=[.67,.59,.19];
const tone=(u:number,v:number):Rgb=>{
 if(u>.58&&u<.66&&v>.9)return tip;
 if(u>.56&&u<.68&&v>.55)return spireGold;
 if(u>.1&&u<.3&&v>.07&&v<.26)return faceGold;
 if(u>.84&&u<.94&&v>.1&&v<.22)return rightGold;
 if(v<.1)return Math.floor(u*11)%2?recess:stone;
 if(u<.34&&v>.2)return rust;
 if(u>.33&&u<.52&&v<.25)return stone;
 return dark;
};
const scale=(rgb:Rgb,k:number):Rgb=>[rgb[0]*k,rgb[1]*k,rgb[2]*k];

// Local +X is the card face before the root yaw. Image left is local -Z.
// Missions 1-4 and 1-5 are seen from the north, and LAB's front camera sits on +Z.
// Yaw -PI/2 turns the card toward +Z so that view is the elevation, not the extruded end.
// Depth stays a shallow relief and follows the elevation, so the plan is not a rectangle.
// The back face is provisional.
export function makeDarkenPowerPlant(scene:Scene,b:Building,id:string){
 const root=new TransformNode(`facility-${id}`,scene);root.position.set(b.x,0,b.z);root.rotation.y=-Math.PI/2;root.metadata={facilityId:id};
 const facade=Math.min(b.width*.98,b.height*DARKEN_POWER_ASPECT),height=facade/DARKEN_POWER_ASPECT;
 const thickness=Math.min(b.width,b.depth)*.22,frontX=b.depth*.5-Math.max(.6,thickness*.08),slices=5;
 const paint=new StandardMaterial(`darken-power-${id}`,scene);paint.diffuseColor=Color3.White();paint.specularColor=Color3.Black();
 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const add=(x:number,y:number,z:number,rgb:Rgb)=>{const i=positions.length/3;positions.push(x,y,z);colors.push(rgb[0],rgb[1],rgb[2],1);return i;};
 const quad=(a:[number,number,number,Rgb],b:[number,number,number,Rgb],c:[number,number,number,Rgb],d:[number,number,number,Rgb])=>{
  const ia=add(...a),ib=add(...b),ic=add(...c),id=add(...d);indices.push(ia,ib,ic,ia,ic,id);
 };
 const column=(u:number,top:number)=>{
  const z=(u-.5)*facade,yTop=top*height,back=frontX-thickness*(.12+.88*top),front:( [number,number,number] )[]=[],rear:( [number,number,number] )[]=[];
  for(let s=0;s<=slices;s++){const t=s/slices;front.push([frontX,yTop*t,z]);rear.push([back,yTop*t,z]);}
  return {u,top,front,rear};
 };
 const cols=DARKEN_POWER_PROFILE.map(([u,top])=>column(u,top));
 for(let i=0;i<cols.length-1;i++){
  const left=cols[i]!,right=cols[i+1]!;
  for(let s=0;s<slices;s++){
   const color=(col:typeof left,step:number)=>tone(col.u,col.top*step/slices);
   const f=(col:typeof left,step:number):[number,number,number,Rgb]=>[...col.front[step]!,color(col,step)];
   const r=(col:typeof left,step:number):[number,number,number,Rgb]=>[...col.rear[step]!,scale(color(col,step),.62)];
   quad(f(left,s),f(left,s+1),f(right,s+1),f(right,s));
   quad(r(left,s),r(right,s),r(right,s+1),r(left,s+1));
  }
  const top=(col:typeof left,side:'front'|'rear',rgb:Rgb):[number,number,number,Rgb]=>[...col[side][slices]!,rgb];
  const foot=(col:typeof left,side:'front'|'rear'):[number,number,number,Rgb]=>[...col[side][0]!,dark];
  quad(top(left,'rear',scale(tone(left.u,left.top),.7)),top(right,'rear',scale(tone(right.u,right.top),.7)),top(right,'front',scale(tone(right.u,right.top),.7)),top(left,'front',scale(tone(left.u,left.top),.7)));
  quad(foot(left,'front'),foot(right,'front'),foot(right,'rear'),foot(left,'rear'));
 }
 for(const [col,outward] of [[cols[0]!, -1],[cols.at(-1)!, 1]] as const){
  for(let s=0;s<slices;s++){
   const rgb=scale(tone(col.u,col.top*(s+.5)/slices),.7);
   const f=(step:number):[number,number,number,Rgb]=>[...col.front[step]!,rgb],r=(step:number):[number,number,number,Rgb]=>[...col.rear[step]!,rgb];
   if(outward>0)quad(f(s),f(s+1),r(s+1),r(s));
   else quad(f(s),r(s),r(s+1),f(s+1));
  }
 }
 const body=new Mesh('power-plant',scene),data=new VertexData();
 data.positions=positions;data.indices=indices;data.colors=colors;data.normals=[];
 VertexData.ComputeNormals(positions,indices,data.normals);data.applyToMesh(body);
 body.material=paint;body.parent=root;body.metadata={facility:'power-plant',facilityId:id};
 const glowMat=new StandardMaterial(`darken-power-glow-${id}`,scene);
 glowMat.diffuseColor=Color3.FromHexString('#e4e64b');glowMat.emissiveColor=Color3.FromHexString('#9a9a22');glowMat.specularColor=Color3.Black();
 const z0=(.14-.5)*facade,z1=(.27-.5)*facade,y0=.08*height,y1=.23*height;
 const glow=MeshBuilder.CreateBox('darken-power-glow',{width:.12,height:y1-y0,depth:z1-z0},scene);
 glow.position.set(frontX+.08,(y0+y1)/2,(z0+z1)/2);glow.material=glowMat;glow.parent=root;
 return root;
}
