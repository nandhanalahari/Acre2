/** Stick scan tree — viewBox 100 × 560, trunk center x = 50. */

export const TREE_HEIGHT = 560
export const TREE_CENTER_X = 50

export const TREE_BRANCHES = [
  'M50 95 Q36 92 18 108',
  'M50 195 Q64 192 82 208',
  'M50 295 Q34 292 16 308',
  'M50 395 Q66 392 84 408',
  'M50 495 Q34 492 16 508',
] as const

export const TREE_TWIGS = [
  'M18 108 Q10 102 6 94',
  'M82 208 Q90 202 94 194',
  'M16 308 Q8 302 4 294',
  'M84 408 Q92 402 96 394',
  'M16 508 Q8 502 4 494',
] as const

/** Trunk + branch foliage — cx, cy, rx, ry */
export const TREE_FOLIAGE = [
  { cx: 50, cy: 42, rx: 18, ry: 14 },
  { cx: 6, cy: 88, rx: 12, ry: 10 },
  { cx: 94, cy: 188, rx: 12, ry: 10 },
  { cx: 4, cy: 288, rx: 11, ry: 9 },
  { cx: 96, cy: 388, rx: 11, ry: 9 },
  { cx: 4, cy: 488, rx: 10, ry: 8 },
] as const

export const TREE_LEAVES = [
  { cx: 42, cy: 72, r: 7 },
  { cx: 58, cy: 68, r: 6 },
  { cx: 50, cy: 58, r: 5 },
  { cx: 38, cy: 130, r: 6 },
  { cx: 62, cy: 148, r: 7 },
  { cx: 44, cy: 220, r: 6 },
  { cx: 56, cy: 238, r: 7 },
  { cx: 40, cy: 318, r: 6 },
  { cx: 60, cy: 340, r: 7 },
  { cx: 42, cy: 418, r: 6 },
  { cx: 58, cy: 438, r: 7 },
  { cx: 48, cy: 500, r: 6 },
  { cx: 54, cy: 520, r: 5 },
] as const

/** Side metadata for alternating readout cards. */
export const TREE_LIMBS = TREE_BRANCHES.map((branch, i) => ({
  side: (i % 2 === 0 ? 'left' : 'right') as 'left' | 'right',
  junctionY: [95, 195, 295, 395, 495][i],
  branch,
})) as const
