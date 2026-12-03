import type {Cliff} from './types.ts';

// Source: assets/map/4-6/map4-6.png (908 x 868). The map panel is
// x=27..471, y=47..491. North is provisionally image-up; 4 units/pixel is
// an unmeasured scale shared by all landmarks and terrain in this mission.
export const MAP_4_6_SOURCE={x:27,y:47,width:444,height:444,step:12,metersPerPixel:4} as const;
export const map46PixelToWorld=(x:number,y:number)=>({x:(x-249)*4,z:(269-y)*4});
export const MAP_4_6_POINTS={
 start:map46PixelToWorld(235,182),
 waypoint1:map46PixelToWorld(235,182),
 sheridanPlaza:map46PixelToWorld(175,390),
 bridge:map46PixelToWorld(166,439),
 bridgeApproach:map46PixelToWorld(166,411),
 bridgeExit:map46PixelToWorld(166,477),
} as const;
// The orange winding band south of waypoint 1 is treated as lava. The bridge
// position and its width are provisional because the mission map hides its deck.
export const MAP_4_6_LAVA={bridgeId:'sheridan-bridge',...MAP_4_6_POINTS.bridge,width:44,length:0,bridgeZ:MAP_4_6_POINTS.bridge.z,bridgeWidth:68,surface:'lava' as const,
 path:[[80,405],[91,427],[133,436],[166,439],[208,432],[247,442],[284,456],[332,456]].map(([x,y])=>map46PixelToWorld(x!,y!))};

// The bright cream ridge cores, sampled in 12-pixel cells from the original
// panel. The dark red ground and brown interiors remain open. The markers are
// excluded below: their overlaid pixels do not establish the ground colour.
const ROWS=[
 '.....................................',
 '.....................................',
 '....................#.#..##..........',
 '....................#......####..##..',
 '....................#......#..######.',
 '....................#................',
 '................###.#..####..........',
 '................#......##..#.........',
 '...............#.......#..........#..',
 '...............##......#.......#.##..',
 '......................##....#####....',
 '...............#...####.....####.....',
 '............#..#...##.......#.##.....',
 '...........#####...#......##.........',
 '...........#####...#......#..........',
 '.........##........#......#..........',
 '..........#.......##......#..........',
 '..........##...###...................',
 '..........#...##..........#..........',
 '........####..##........###..........',
 '........##....##.......##............',
 '........##..##........##.............',
 '....#####...##.........##............',
 '...###......#..........###...........',
 '............#........#####...........',
 '...............#.....##..............',
 '....#######...##....###..............',
 '....####.....###.#####...............',
 '.......#......#####..................',
 '.......####..#####...................',
 '..#..........#.......................',
 '.##..................................',
 '.##..................................',
 '..###...........#....................',
 '.#######........##...................',
 '..#..###..#...####...................',
 '..........#.....#....................',
] as const;

type Run={left:number;right:number;top:number};
const clearMarker=(x:number,y:number)=>
 Math.hypot(x-166,y-459)<21||Math.hypot(x-235,y-182)<16;
function ridgeSlopes():Cliff[]{
 const active=new Map<string,Run>(),cliffs:Cliff[]=[];
 const finish=(run:Run,bottom:number)=>{
  const left=27+run.left*12,right=27+run.right*12;
  const top=47+run.top*12,low=47+bottom*12;
  cliffs.push({id:`4-6-ridge-${cliffs.length+1}`,...map46PixelToWorld((left+right)/2,(top+low)/2),width:(right-left)*4,depth:(low-top)*4,height:72,surface:'slope'});
 };
 for(let row=0;row<=ROWS.length;row++){
  const line=ROWS[row],runs=new Set<string>();
  if(line)for(let col=0;col<line.length;){
   const px=27+(col+.5)*12,py=47+(row+.5)*12;
   if(line[col]!== '#' || clearMarker(px,py)){col++;continue;}
   let right=col+1;
   while(right<line.length&&line[right]==='#'&&!clearMarker(27+(right+.5)*12,py))right++;
   const key=`${col}:${right}`;runs.add(key);
   if(!active.has(key))active.set(key,{left:col,right,top:row});
   col=right;
  }
  for(const [key,run] of active)if(!runs.has(key)){finish(run,row);active.delete(key);}
 }
 return cliffs;
}
export const MAP_4_6_RIDGES=ridgeSlopes();
