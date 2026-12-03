import type {River,Terrain} from './types.ts';

// Source pixels use the full 786 × 738 briefing screenshot. The field scale is
// provisional: the source gives no distance bar or cardinal direction.
export const MAP_4_3_SOURCE={x:24,y:42,width:386,height:390,metersPerPixel:6.75} as const;
export const map43PixelToWorld=(x:number,y:number)=>({x:(x-220)*6.75,z:(100-y)*6.75+860});
export const MAP_4_3_POINTS={
 start:map43PixelToWorld(220,100),
 northBridge:map43PixelToWorld(197,150),
 eastBridge:map43PixelToWorld(290,221),
 westBridge:map43PixelToWorld(115,258),
 southBridge:map43PixelToWorld(222,312),
 waypoint1:map43PixelToWorld(307,230),
 waypoint2:map43PixelToWorld(68,250),
 waypoint3:map43PixelToWorld(316,385),
} as const;

// Each bridge keeps its own lava path. Points follow the orange bands, rather
// than the neighboring dark contour lines in the briefing image.
const channel=(bridgeId:string,bridge:[number,number],pixels:readonly [number,number][]):River=>{
 const at=map43PixelToWorld(...bridge),path=pixels.map(([x,y])=>map43PixelToWorld(x,y));
 return {bridgeId,x:at.x,z:at.z,width:60.75,length:0,bridgeZ:at.z,bridgeWidth:74.25,surface:'lava',path};
};
const peak=(x:number,y:number,width:number,depth:number,height:number)=>({...map43PixelToWorld(x,y),width:width*6.75,depth:depth*6.75,height:height*2.25});

export const MAP_4_3_TERRAIN:Pick<Terrain,'rivers'|'peaks'>={
 rivers:[
  channel('war-north-bridge',[197,150],[[273,109],[270,94],[251,84],[219,87],[194,93],[176,111],[177,132],[197,150],[224,159],[248,174],[266,191],[255,167],[250,148],[263,135],[273,120],[273,109]]),
  channel('war-east-bridge',[290,221],[[298,267],[315,267],[333,250],[339,225],[335,202],[317,186],[288,181],[266,191],[282,204],[290,221],[301,245],[298,267],[295,300],[303,330],[298,355],[293,373],[265,384],[244,379]]),
  channel('war-west-bridge',[115,258],[[177,132],[162,157],[166,180],[145,202],[128,224],[115,258],[124,288],[99,317],[85,347],[62,347],[52,324],[47,290],[48,250],[55,222],[75,205],[101,204],[122,207],[143,188],[157,160],[177,132]]),
  channel('war-south-bridge',[222,312],[[124,288],[145,290],[164,281],[184,297],[222,312],[251,334],[260,357],[262,365],[244,379],[218,382],[190,369],[175,344]]),
 ],
 peaks:[
  peak(151,87,38,37,115),peak(222,72,42,28,105),peak(201,124,31,19,100),peak(296,89,34,44,110),
  peak(365,163,34,44,125),peak(383,262,25,64,115),peak(371,351,38,67,130),
  peak(171,219,43,48,120),peak(230,210,38,45,130),peak(188,267,52,48,125),peak(254,267,43,42,125),
  peak(61,290,28,61,120),peak(86,375,43,36,120),peak(257,344,44,30,110),peak(261,411,70,28,100),
 ],
};
