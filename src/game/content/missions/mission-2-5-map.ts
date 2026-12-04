import type {Cliff,Terrain} from './types.ts';

// Source: assets/map/2-5/sc- 2026-12-03 23.15.13.png (806×762 px)
// Map panel bounds: x=22..410, y=38..440.
// No compass or scale bar visible. Right=east, up=north assumed; 1 px = provisional 4 m.
// Pixel origin (map centre): (216, 239).
// Transform: worldX = (pixelX - 216) × 4,  worldZ = (239 - pixelY) × 4
//
// Landmark positions read from the original image:
//   Yellow X (player start, true north) : pixel (241,  72)  → world ( 100,  668)
//   Green ① (waypoint 1)                : pixel (183, 243)  → world (−132,  −16)
//   Green ○ (waypoint 2 / elevator)      : pixel (192, 302)  → world ( −96, −252)
//
// Player starts aboard Merc ASV at the northern yellow X.
// Kylie starts in Union TD HAWK nearby.
// IFF starts at Merc code 5031 (enemy). Entering the popup-turret-control
// facility and pressing Y changes IFF so popup turrets become friendly.
//
// South-west route from start triggers Merc reinforcements
// (Merc Hawk Cruiser + Merc Assault HAWK + Merc ASV).
// South-east route reaches waypoint 1 and the popup turret cluster.
//
// Colour regions (provisional):
//   Bright/mid green islands  → passable ground (snowy plateau)
//   Dark blue / navy exterior → impassable rock walls
//   Pale-blue contour bands   → ridge slopes (impassable)
//   White streaks             → ridge crests (impassable)
//
// All coordinates are provisional; original metric scale is unknown.

// 12 px cells tracing the dark exterior + pale ridge bands as blocked terrain.
// Map cell grid origin: pixel (22, 38), 12 px per cell.
// '#' = blocked (dark exterior, pale ridge or white crest)
// '.' = passable (green plateau or open valley)
const MAP_ROWS=[
 '######.....######',
 '#####.......#####',
 '####.........####',
 '####..#...#..####',
 '####..##.##..####',
 '###....###....###',
 '###.............#',
 '###..............',
 '##...............',
 '#...............#',
 '#...............#',
 '#....##.........#',
 '#....##...........',
 '.....##...#.......',
 '.....#....##......',
 '......#....##.....',
 '......#.....#.....',
 '.......#....##....',
 '.......##....#....',
 '........#....#....',
 '........##...##...',
 '.........#....#...',
 '.........##....#..',
 '#.........#....##.',
 '##.........##..###',
 '##..........####.#',
 '###.............##',
 '###..............#',
 '####..............',
 '#####.............',
 '######...........#',
 '#######..........#',
 '########.........#',
] as const;

export const MAP_2_5_SOURCE={imageWidth:806,imageHeight:762,x:22,y:38,width:388,height:402,step:12,metersPerPixel:4} as const;
export const map25PixelToWorld=(px:number,py:number)=>({x:(px-216)*4,z:(239-py)*4} as const);

export const MAP_2_5_POINTS={
 // Player start: northern yellow X, aboard Merc ASV
 start:              map25PixelToWorld(241,  72),
 // Kylie: Union TD HAWK, just east of player at start
 kylie:              map25PixelToWorld(258,  78),
 // Waypoint 1: green ① marker (south-east route reaches popup cluster here)
 waypoint1:          map25PixelToWorld(183, 243),
 // Waypoint 2 / elevator: green ○ marker
 elevator:           map25PixelToWorld(192, 302),
 // Thane: on foot near elevator
 thane:              map25PixelToWorld(192, 315),
 // Popup turret control facility (between start and waypoint 1 on south-east route)
 popupControl:       map25PixelToWorld(183, 215),
 // Popup turrets flanking the control facility (provisional)
 popupA:             map25PixelToWorld(165, 210),
 popupB:             map25PixelToWorld(200, 210),
 popupC:             map25PixelToWorld(165, 230),
 popupD:             map25PixelToWorld(200, 230),
 // Merc reinforcement spawn: south-west corridor from start
 // (Merc Hawk Cruiser + Assault HAWK + Merc ASV appear here)
 reinforceCruiser:   map25PixelToWorld(140, 155),
 reinforceAssault:   map25PixelToWorld(155, 165),
 reinforceAsv:       map25PixelToWorld(130, 170),
 // Scout hawk near elevator
 scoutHawk:          map25PixelToWorld(210, 285),
} as const;

type Run={left:number;right:number;top:number};
function tracedCliffs():Cliff[]{
 const active=new Map<string,Run>(),cliffs:Cliff[]=[];
 const finish=(run:Run,bottom:number)=>{
  const left=MAP_2_5_SOURCE.x+run.left*MAP_2_5_SOURCE.step;
  const right=MAP_2_5_SOURCE.x+run.right*MAP_2_5_SOURCE.step;
  const top=MAP_2_5_SOURCE.y+run.top*MAP_2_5_SOURCE.step;
  const low=MAP_2_5_SOURCE.y+bottom*MAP_2_5_SOURCE.step;
  cliffs.push({
   id:`2-5-ridge-${cliffs.length+1}`,
   ...map25PixelToWorld((left+right)/2,(top+low)/2),
   width:(right-left)*MAP_2_5_SOURCE.metersPerPixel,
   depth:(low-top)*MAP_2_5_SOURCE.metersPerPixel,
   height:88,
   surface:'slope',
  });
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

export const MAP_2_5_RIDGES=tracedCliffs();
export const MISSION_2_5_TERRAIN:Terrain={
 biome:'snow',
 weather:'overcast',
 ridgeStyle:'rocky',
 halfWidth:800,
 minZ:-1100,
 maxZ:1100,
 ridgeHeight:110,
 ridgeVariation:30,
 seed:25,
 cliffs:MAP_2_5_RIDGES,
};
