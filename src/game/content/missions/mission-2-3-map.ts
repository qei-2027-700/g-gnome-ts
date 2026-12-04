import type {Cliff,Terrain} from './types.ts';

// The 12 px cells trace the dark exterior and pale ridge bands as blocked terrain.
const MAP_ROWS=[
 '#######..######.......######.##',
 '##############........#########',
 '#############..#######.########',
 '#############..#....##..#######',
 '###########...##....##....#####',
 '##########...##.....###......##',
 '#########.......##.....###...##',
 '#########........#.......##...#',
 '#########..................##.#',
 '########.......#####..#....##.#',
 '#########..###..#..####....##.#',
 '########...................##.#',
 '########...................##.#',
 '######...##....#########.####.#',
 '######..##....##..............#',
 '####...##.....##.............##',
 '......##.....###..#############',
 '......#......##..##############',
 '.######..#...##..##############',
 '..###....##...##..#############',
 '..........#...##..#############',
 '..........#...##....###########',
 '..####....##...###...##########',
 '.######...##....###..##########',
 '.....###..##......##.##########',
 '.....###...##.....##..#########',
 '###...##...#########.##########',
 '###...##.....#####...##########',
 '####..###..........############',
 '####...###.......##############',
 '#####...#####...###############',
 '######....##...################',
 '#######........################',
] as const;

export const MAP_2_3_SOURCE={imageWidth:802,imageHeight:752,x:40,y:40,width:378,height:398,step:12,metersPerPixel:4} as const;
export const map23PixelToWorld=(px:number,py:number)=>({x:(px-229)*4,z:(239-py)*4});
export const MAP_2_3_POINTS={
 start:map23PixelToWorld(245,88),
 waypoint1:map23PixelToWorld(132,315),
 thane:map23PixelToWorld(145,350),
 commArray:map23PixelToWorld(216,332),
 kylie:map23PixelToWorld(257,92),
 mercTd:map23PixelToWorld(185,145),
 powerPlant:map23PixelToWorld(345,178),
 rocketTower:map23PixelToWorld(331,166),
 mercA:map23PixelToWorld(244,330),
 mercB:map23PixelToWorld(250,338),
 mercC:map23PixelToWorld(244,348),
 // Use the passable western strip, west of waypoint 1.
 mercWestAsv:map23PixelToWorld(51,294),
 mercWestTdA:map23PixelToWorld(51,301),
 mercWestTdB:map23PixelToWorld(51,308),
 barrier:map23PixelToWorld(337,171),
} as const;

type Run={left:number;right:number;top:number};
function tracedCliffs():Cliff[]{
 const active=new Map<string,Run>(),cliffs:Cliff[]=[];
 const finish=(run:Run,bottom:number)=>{
  const left=MAP_2_3_SOURCE.x+run.left*MAP_2_3_SOURCE.step,right=MAP_2_3_SOURCE.x+run.right*MAP_2_3_SOURCE.step;
  const top=MAP_2_3_SOURCE.y+run.top*MAP_2_3_SOURCE.step,low=MAP_2_3_SOURCE.y+bottom*MAP_2_3_SOURCE.step;
  cliffs.push({id:`2-3-ridge-${cliffs.length+1}`,...map23PixelToWorld((left+right)/2,(top+low)/2),width:(right-left)*MAP_2_3_SOURCE.metersPerPixel,depth:(low-top)*MAP_2_3_SOURCE.metersPerPixel,height:96,surface:'slope'});
 };
 for(let row=0;row<=MAP_ROWS.length;row++){
  const line=MAP_ROWS[row],runs=new Set<string>();
  if(line)for(let col=0;col<line.length;){
   if(line[col]==='.'){col++;continue;}
   let right=col+1;while(right<line.length&&line[right]==='#')right++;
   const key=`${col}:${right}`;runs.add(key);
   if(!active.has(key))active.set(key,{left:col,right,top:row});
   col=right;
  }
  for(const [key,run] of active)if(!runs.has(key)){finish(run,row);active.delete(key);}
 }
 return cliffs;
}

export const MAP_2_3_RIDGES=tracedCliffs();
export const MISSION_2_3_TERRAIN:Terrain={
 biome:'snow',weather:'clear',ridgeStyle:'rocky',halfWidth:756,minZ:-796,maxZ:796,ridgeHeight:105,ridgeVariation:25,seed:23,
 cliffs:MAP_2_3_RIDGES,
};
