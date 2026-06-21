/** Crop emoji + gradient for Kaggle-style catalog cards */
export const CROP_VISUAL: Record<string, { emoji: string; gradient: string }> = {
  tomato: { emoji: '🍅', gradient: 'from-red-500/20 to-orange-400/10' },
  lettuce: { emoji: '🥬', gradient: 'from-green-500/20 to-emerald-400/10' },
  pepper: { emoji: '🫑', gradient: 'from-lime-500/20 to-yellow-400/10' },
  bell_pepper: { emoji: '🫑', gradient: 'from-lime-500/20 to-yellow-400/10' },
  corn: { emoji: '🌽', gradient: 'from-yellow-500/20 to-amber-400/10' },
  wheat: { emoji: '🌾', gradient: 'from-amber-500/20 to-yellow-300/10' },
  rice: { emoji: '🍚', gradient: 'from-stone-400/20 to-amber-200/10' },
  apple: { emoji: '🍎', gradient: 'from-red-400/20 to-rose-300/10' },
  banana: { emoji: '🍌', gradient: 'from-yellow-400/20 to-lime-300/10' },
  grape: { emoji: '🍇', gradient: 'from-purple-500/20 to-violet-400/10' },
  strawberry: { emoji: '🍓', gradient: 'from-red-400/20 to-pink-300/10' },
  carrot: { emoji: '🥕', gradient: 'from-orange-500/20 to-amber-300/10' },
  potato: { emoji: '🥔', gradient: 'from-amber-600/20 to-yellow-400/10' },
  broccoli: { emoji: '🥦', gradient: 'from-green-600/20 to-emerald-400/10' },
  cucumber: { emoji: '🥒', gradient: 'from-green-500/20 to-lime-300/10' },
  eggplant: { emoji: '🍆', gradient: 'from-purple-600/20 to-violet-400/10' },
  watermelon: { emoji: '🍉', gradient: 'from-green-500/20 to-red-400/10' },
  pumpkin: { emoji: '🎃', gradient: 'from-orange-500/20 to-amber-400/10' },
  default: { emoji: '🌱', gradient: 'from-green/15 to-leaf-soft/10' },
}

export function cropVisual(slug: string) {
  return CROP_VISUAL[slug] ?? CROP_VISUAL.default
}

export const STATUS_STYLE: Record<
  string,
  { label: string; bg: string; text: string; dot: string }
> = {
  ready: { label: 'Harvest now', bg: 'bg-ok/15', text: 'text-green', dot: 'bg-ok' },
  overdue: { label: 'Overdue', bg: 'bg-alert/15', text: 'text-alert', dot: 'bg-alert' },
  soon: { label: 'Coming up', bg: 'bg-gold/15', text: 'text-gold-deep', dot: 'bg-gold' },
  growing: { label: 'Growing', bg: 'bg-green/10', text: 'text-green', dot: 'bg-leaf' },
  at_risk: { label: 'Yield at risk', bg: 'bg-alert/10', text: 'text-alert', dot: 'bg-alert' },
}

export const CATEGORY_LABEL: Record<string, string> = {
  fruit: 'Fruit',
  fruit_veg: 'Fruit vegetable',
  vegetable: 'Vegetable',
  leafy: 'Leafy green',
  root: 'Root crop',
  grain: 'Grain',
  legume: 'Legume',
  berry: 'Berry',
  herb: 'Herb',
  melon: 'Melon',
  squash: 'Squash',
  bulb: 'Bulb',
  citrus: 'Citrus',
  tree_nut: 'Tree nut',
  oilseed: 'Oilseed',
  fiber: 'Fiber',
  cash_crop: 'Cash crop',
  fungi: 'Fungi',
  spice: 'Spice',
  forage: 'Forage',
}
