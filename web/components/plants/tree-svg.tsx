import {
  TREE_BRANCHES,
  TREE_FOLIAGE,
  TREE_HEIGHT,
  TREE_LEAVES,
  TREE_TWIGS,
} from './tree-data'

export { TREE_HEIGHT, TREE_CENTER_X, TREE_LIMBS, TREE_BRANCHES } from './tree-data'

/** Lush stick tree — thick trunk, full branches, canopy clusters. */
export function TreeIllustration({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 100 ${TREE_HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="acre-trunk-fill" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0d4a28" />
          <stop offset="50%" stopColor="#15703e" />
          <stop offset="100%" stopColor="#0d4a28" />
        </linearGradient>
        <radialGradient id="acre-leaf-cluster" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#9fe0b3" />
          <stop offset="55%" stopColor="#41d869" />
          <stop offset="100%" stopColor="#15703e" stopOpacity={0.9} />
        </radialGradient>
      </defs>

      <g data-tree-root opacity={0.75}>
        <path
          d="M50 540 Q38 552 28 556 M50 540 Q62 552 72 556"
          fill="none"
          stroke="#6b4f2a"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path
          d="M46 542 Q34 550 24 554 M54 542 Q66 550 76 554"
          fill="none"
          stroke="#4a3520"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {/* Tapered trunk fill */}
      <path
        data-tree-trunk-fill
        d="M44 24 Q42 280 46 540 L54 540 Q58 280 56 24 Z"
        fill="url(#acre-trunk-fill)"
        opacity={0.4}
      />

      <path
        d="M50 18 Q48 280 50 542"
        fill="none"
        stroke="#0a2416"
        strokeWidth="11"
        strokeLinecap="round"
        opacity={0.22}
      />
      <path
        data-tree-trunk
        d="M50 18 Q49 280 50 542"
        fill="none"
        stroke="#15703e"
        strokeWidth="8"
        strokeLinecap="round"
      />

      {TREE_BRANCHES.map((d, i) => (
        <g key={i} data-branch-index={i}>
          <path
            data-tree-branch
            d={d}
            fill="none"
            stroke="#1c8049"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d={d}
            fill="none"
            stroke="#41d869"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {TREE_TWIGS[i] && (
            <path
              data-tree-twig
              d={TREE_TWIGS[i]}
              fill="none"
              stroke="#41d869"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
        </g>
      ))}

      {TREE_FOLIAGE.map((f, i) => (
        <ellipse
          key={`foliage-${i}`}
          data-tree-leaf
          data-tree-foliage
          cx={f.cx}
          cy={f.cy}
          rx={f.rx}
          ry={f.ry}
          fill="url(#acre-leaf-cluster)"
          opacity={0.92}
        />
      ))}

      {TREE_LEAVES.map((leaf, i) => (
        <circle
          key={`leaf-${i}`}
          data-tree-leaf
          cx={leaf.cx}
          cy={leaf.cy}
          r={leaf.r}
          fill="#9fe0b3"
          opacity={0.95}
        />
      ))}
    </svg>
  )
}
