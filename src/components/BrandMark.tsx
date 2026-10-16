/** Chip-style "AI" mark used in the header. */
export function BrandMark({ size = 48 }: { size?: number }) {
  const pins = [14, 24, 34]
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      {pins.map((p) => (
        <g key={p} stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round">
          <line x1={p} y1="3" x2={p} y2="9" />
          <line x1={p} y1="39" x2={p} y2="45" />
          <line x1="3" y1={p} x2="9" y2={p} />
          <line x1="39" y1={p} x2="45" y2={p} />
        </g>
      ))}
      <rect x="9" y="9" width="30" height="30" rx="5" fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="2.5" />
      <text
        x="24"
        y="29.5"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontSize="15"
        fontWeight="400"
        fill="var(--color-accent)"
      >
        AI
      </text>
    </svg>
  )
}
