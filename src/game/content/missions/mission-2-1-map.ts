import type {Terrain} from './types.ts';

// Source: assets/map/2-1/sc- 2026-12-03 23.11.21.png (399 x 399 px).
// The image has no scale or compass. Four world metres per pixel is provisional.
// These ellipses approximate the visible pale ridge bands; dark areas remain traversable
// until their terrain type can be confirmed from a play view.
export const MAP_2_1_SOURCE={width:399,height:399,metersPerPixel:4} as const;
export const map21PixelToWorld=(px:number,py:number)=>({x:(px-200)*4,z:(200-py)*4});

export const MAP_2_1_POINTS={
 player:map21PixelToWorld(85,47),
 hawk:map21PixelToWorld(89,51),
 kylieHawk:map21PixelToWorld(91,63),
 kylie:map21PixelToWorld(94,66),
 waypoint1:map21PixelToWorld(244,305),
 enemy1:map21PixelToWorld(225,337),
 enemy2:map21PixelToWorld(274,345),
 waypoint2:map21PixelToWorld(87,330),
 tower:map21PixelToWorld(103,345),
 power:map21PixelToWorld(122,297),
 armory:map21PixelToWorld(132,326),
 unionTd:map21PixelToWorld(45,370),
 unionSentry:map21PixelToWorld(60,372),
 rendezvous:map21PixelToWorld(55,370),
} as const;

// Pixel-space ellipse centres and full diameters, traced along the pale contours.
// Separate ellipses retain the openings around the start, central clearing, and south route.
const RIDGES=[
 [49,55,35,52],[53,93,44,34],[82,101,46,33],[112,82,44,30],
 [154,55,110,24],[214,52,64,30],[269,70,74,32],[334,70,70,30],
 [355,94,32,62],[314,125,68,26],[259,97,44,35],[236,128,60,30],
 [199,137,36,62],[184,184,31,72],[218,218,40,36],[241,236,62,28],
 [218,266,36,43],[187,254,31,40],
 [95,242,40,72],[72,282,34,76],[52,332,31,70],
 [96,369,59,25],[144,349,37,31],[159,320,32,43],
 [200,357,71,27],[271,375,108,25],[347,368,82,27],
] as const;

export const MISSION_2_1_TERRAIN:Terrain={
 biome:'snow',weather:'overcast',ridgeStyle:'rocky',halfWidth:805,minZ:-805,maxZ:805,
 ridgeHeight:65,ridgeVariation:35,seed:21,
 peaks:RIDGES.map(([px,py,width,depth])=>({...map21PixelToWorld(px,py),width:width*4,depth:depth*4,height:70})),
};
