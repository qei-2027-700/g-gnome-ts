import {Scene} from '@babylonjs/core/scene.js';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder.js';
import {Mesh} from '@babylonjs/core/Meshes/mesh.js';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial.js';
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture.js';
import {Texture} from '@babylonjs/core/Materials/Textures/texture.js';
import {Color3} from '@babylonjs/core/Maths/math.color.js';
import type {Terrain} from '../content/missions/types.ts';
const fract=(v:number)=>v-Math.floor(v);
const hash=(x:number,y:number,seed:number)=>fract(Math.sin(x*127.1+y*311.7+seed*73.3)*43758.5453);
function noise(x:number,y:number,seed:number){const ix=Math.floor(x),iy=Math.floor(y),fx=fract(x),fy=fract(y),u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return (hash(ix,iy,seed)*(1-u)+hash(ix+1,iy,seed)*u)*(1-v)+(hash(ix,iy+1,seed)*(1-u)+hash(ix+1,iy+1,seed)*u)*v;}
function texture(scene:Scene,name:string,size:number,pixel:(x:number,y:number)=>number[]){const pixels=new Uint8Array(size*size*3);for(let y=0;y<size;y++)for(let x=0;x<size;x++)pixels.set(pixel(x/size,y/size).map(v=>Math.max(0,Math.min(255,v))),3*(y*size+x));const t=RawTexture.CreateRGBTexture(pixels,size,size,scene,true,false,Texture.BILINEAR_SAMPLINGMODE);t.name=name;t.wrapU=Texture.WRAP_ADDRESSMODE;t.wrapV=Texture.WRAP_ADDRESSMODE;return t;}
export function grassTexture(scene:Scene,seed:number,greenOnly=false){const t=texture(scene,'mottled-grass',256,(x,y)=>{const patches=noise(x*20,y*20,seed),fine=noise(x*110,y*110,seed+1),soil=!greenOnly&&patches>.72;return soil?[75+fine*35,72+fine*25,37+fine*18]:[20+patches*65+fine*20,60+patches*125+fine*30,15+fine*32];});t.uScale=45;t.vScale=45;return t;}
export function snowTexture(scene:Scene,seed:number){const t=texture(scene,'wind-swept-snow',256,(x,y)=>{const n=noise(x*60,y*25,seed),ripple=Math.sin(y*220+noise(x*12,y*8,seed)*6)*2;return [223+n*22+ripple,232+n*18+ripple,238+n*16+ripple];});t.uScale=36;t.vScale=36;return t;}
// Grassland boulders used a green sandstone tint. Rocks read as brown and ochre, not grass.
export function boulderColor(x:number,y:number,seed:number){const n=noise(x*16,y*12,seed),grit=noise(x*64,y*52,seed+4),ochre=n>.46;return ochre?[168+grit*36,132+grit*28,68+grit*16]:[118+grit*22,74+grit*14,38+grit*8];}
export function boulderTexture(scene:Scene,seed:number){const t=texture(scene,'boulder-ochre',64,(x,y)=>boulderColor(x,y,seed));t.uScale=2;t.vScale=2;return t;}
export function volcanicTexture(scene:Scene,seed:number){const t=texture(scene,'mottled-volcanic-ground',256,(x,y)=>{
 const broad=noise(x*9,y*9,seed),patch=noise(x*27,y*27,seed+7),grain=noise(x*115,y*115,seed+17);
 if(broad>.61&&patch>.43)return [90+grain*65,85+grain*62,76+grain*55];
 if(patch>.67)return [68+grain*45,43+grain*30,25+grain*18];
 return [24+broad*34+grain*20,22+broad*31+grain*17,20+broad*27+grain*14];
});t.uScale=32;t.vScale=32;return t;}
export function overcastSky(scene:Scene,seed:number,snow=false,amber=false){
 const paint=new StandardMaterial('overcast-sky',scene);paint.disableLighting=true;paint.backFaceCulling=false;paint.disableDepthWrite=true;paint.fogEnabled=false;
 paint.emissiveTexture=texture(scene,'layered-clouds',256,(x,y)=>{const longitude=x*Math.PI*2,a=Math.cos(longitude),b=Math.sin(longitude);let cloud=0,weight=.55;for(let i=0;i<5;i++){const f=3*Math.pow(2,i);cloud+=noise(a*f+y*5,b*f+y*(40+f*2),seed+i)*weight;weight*=.5;}const light=25+(cloud-.25)*200;return amber?[165+light*.4,100+light*.45,20+light*.25]:snow?[153+light*.32,155+light*.33,157+light*.36]:[light*.83,light*.94,light*1.08];});paint.emissiveColor=Color3.Black();paint.diffuseColor=Color3.Black();
 const sky=MeshBuilder.CreateSphere('storm-cloud-dome',{diameter:2400,segments:32,sideOrientation:Mesh.BACKSIDE},scene);sky.material=paint;sky.infiniteDistance=true;sky.isPickable=false;sky.applyFog=false;
}
export function rockyMountains(scene:Scene,terrain:Terrain){
 const snow=terrain.biome==='snow',volcanic=terrain.biome==='volcanic';const paint=new StandardMaterial(snow?'snow-mountain':volcanic?'basalt-mountain':'ochre-mountain',scene);paint.diffuseColor=Color3.FromHexString(snow?'#e8f0f4':volcanic?'#85827c':'#b8a16b');paint.specularColor=Color3.Black();
 const rockTexture=texture(scene,'mountain-strata',128,(x,y)=>{const v=noise(x*(snow?7:42),y*(snow?5:9),terrain.seed)*.55+noise(x*(snow?18:90),y*(snow?15:70),terrain.seed+3)*.45;return snow?(v>.43?[205+v*45,218+v*35,229+v*25]:[40+v*60,57+v*70,76+v*80]):volcanic?[48+v*95,47+v*91,43+v*78]:[105+v*85,86+v*73,55+v*58];});rockTexture.uScale=snow?2:6;rockTexture.vScale=snow?2:6;paint.diffuseTexture=rockTexture;paint.backFaceCulling=false;
 const mountain=(x:number,z:number,i:number,peak?:{width:number;depth:number;height:number},subdivisions=24)=>{const width=peak?.width??220+(i%3)*65,depth=peak?.depth??230+(i%4)*35,h=peak?.height??terrain.ridgeHeight+(i%4)*terrain.ridgeVariation;
 const mesh=MeshBuilder.CreateGround('rocky-mountain',{width,height:depth,subdivisions,updatable:true},scene),v=mesh.getVerticesData('position')!,colors:number[]=[];
 for(let j=0;j<v.length;j+=3){const nx=v[j]/(width*.5),nz=v[j+2]/(depth*.5),edge=Math.max(0,1-Math.sqrt(nx*nx+nz*nz)),crag=.77+.23*noise(nx*8+i,nz*8,terrain.seed);v[j+1]=Math.pow(edge,.8)*h*crag-3;const c=.72+.28*noise(nx*21,nz*24,terrain.seed+i);colors.push(c,snow?c:c*.94,snow?c:c*.8,1);}mesh.updateVerticesData('position',v);mesh.createNormals(true);mesh.setVerticesData('color',colors);mesh.position.set(x,0,z);mesh.material=paint;mesh.isPickable=false;return mesh;};
 for(let i=0;i<9;i++){const z=terrain.minZ-40+i*155,width=220+(i%3)*65;mountain(-terrain.halfWidth-width/2-10-(i%2)*70,z,i);const rightIndex=i+11,rightWidth=220+(rightIndex%3)*65;mountain(terrain.halfWidth+rightWidth/2+10+(i%2)*70,z,rightIndex);}
 for(let i=0;i<6;i++){const index=i+22,depth=230+(index%4)*35;mountain(-550+i*220,terrain.maxZ+depth/2+10+(i%2)*100,index);}
 // Many ridge ellipses share one mesh and a coarser grid. Movement and shots still use each ellipse.
 const peaks=terrain.peaks??[],dense=peaks.length>80,drawn:Mesh[]=[];
 for(const [i,peak] of peaks.entries()){const span=Math.max(peak.width,peak.depth),mesh=mountain(peak.x,peak.z,i+60,peak,dense?span>=120?8:4:24);if(dense)drawn.push(mesh);}
 if(drawn.length>1){const merged=Mesh.MergeMeshes(drawn,true,true);if(merged){merged.name='rocky-mountain';merged.isPickable=false;}}
 const cliffs=(terrain.cliffs??[]).filter(cliff=>cliff.surface!=='deck');
 if(cliffs.length){
  const cliffPaint=new StandardMaterial('cliff-strata',scene);cliffPaint.diffuseColor=Color3.White();cliffPaint.specularColor=Color3.Black();
  cliffPaint.diffuseTexture=texture(scene,'cliff-strata',128,(x,y)=>{const n=noise(x*32,y*24,terrain.seed),moss=y<.35&&n>.3;return snow?(n>.46?[225+n*25,232+n*20,239+n*15]:[29+n*60,44+n*65,65+n*70]):volcanic?[48+n*87,47+n*83,44+n*72]:moss?[38+n*40,90+n*65,20+n*25]:[123+n*62,103+n*50,60+n*36];});
  const needsSlope=cliffs.some(cliff=>cliff.surface==='slope'),needsPlateau=cliffs.some(cliff=>cliff.surface==='plateau');
  const slopePaint=needsSlope?new StandardMaterial('map-slope',scene):null;
  if(slopePaint){slopePaint.diffuseColor=Color3.FromHexString(volcanic||terrain.rockySlopeTexture?'#ffffff':snow?'#e8f0f4':'#a9c98e');slopePaint.specularColor=Color3.Black();
   if(volcanic)slopePaint.diffuseTexture=cliffPaint.diffuseTexture;
   else if(terrain.rockySlopeTexture)slopePaint.diffuseTexture=texture(scene,'map-slope-grass-rock',128,(x,y)=>{const grit=noise(x*35,y*22,terrain.seed),bands=noise(x*8,y*9,terrain.seed+7),green=Math.max(0,Math.min(1,(y-.12)*2.1+grit*.5));return [45+green*(90+bands*65)+grit*30,105+green*(11+bands*32)+grit*55,25+green*(12+bands*28)+grit*23];});}
  const plateauPaint=needsPlateau?new StandardMaterial('map-plateau',scene):null;
  if(plateauPaint){plateauPaint.diffuseColor=Color3.FromHexString('#568168');plateauPaint.specularColor=Color3.Black();}
  for(const cliff of cliffs){
   const wall=MeshBuilder.CreateBox(cliff.id,{width:cliff.width,height:cliff.height,depth:cliff.depth,updatable:cliff.surface==='slope'},scene);
   if(cliff.surface==='slope'){
    const vertices=wall.getVerticesData('position')!;
    for(let i=0;i<vertices.length;i+=3)if(vertices[i+1]>0){vertices[i]*=.64;vertices[i+2]*=.64;}
    wall.updateVerticesData('position',vertices);wall.createNormals(true);
   }
   wall.position.set(cliff.x,cliff.height/2,cliff.z);wall.material=cliff.surface==='slope'?slopePaint!:cliff.surface==='plateau'?plateauPaint!:cliffPaint;wall.isPickable=false;wall.metadata={terrainObstacle:cliff.id};
  }
 }
 // Small distant trees suggest scale without changing battlefield collision geometry.
 const leaves=new StandardMaterial('valley-shrub',scene);leaves.diffuseColor=Color3.FromHexString('#344a25');for(let i=0;i<(snow||volcanic?0:18);i++){const x=Math.sin(i*17.3)*240,z=90+i*42;if(Math.abs(x)<45)continue;const bush=MeshBuilder.CreateSphere('valley-shrub',{diameter:4+(i%3),segments:4},scene);bush.position.set(x,2,z);bush.scaling.y=1.2;bush.material=leaves;bush.isPickable=false;}
}
