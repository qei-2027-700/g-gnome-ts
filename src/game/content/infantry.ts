// Midtones read from the 2026-11-19 LAB plates. Exact original RGB is unmeasured.
// Merc blue, white, black, and gray stay the earlier specified values.
// The Bendian plate shows a light face and white boots, so those two replace the gray-face and black-boot placeholders.
export const UNION_INFANTRY_PALETTE={armor:'#f3f1ec',visor:'#1c1a18',band:'#8f765b',seam:'#5c5a56',rifle:'#d5d2cc',rifleDark:'#3a3836'} as const;
export const MERC_INFANTRY_PALETTE={blue:'#234c85',white:'#e2e6ec',black:'#141b24',gray:'#7e8895',face:'#d3ac7c',chevron:'#c4a15c',boot:'#f4f1ec'} as const;
export const SCORP_INFANTRY_PALETTE={armor:'#3d7a45',pale:'#6e9178',dark:'#1c3a22',emblem:'#5ed24a',orange:'#d4702a',face:'#6a1a12',helmet:'#2a1814',foot:'#6b4030',rifle:'#8a887c'} as const;
// No Darken plate was in that set. Olive armor reuses the shared human volumes.
export const DARKEN_INFANTRY_PALETTE={armor:'#8d8658',dark:'#3a3c30',visor:'#1a1c16',rifle:'#2c2e26'} as const;
