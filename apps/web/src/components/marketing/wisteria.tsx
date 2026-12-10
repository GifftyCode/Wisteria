// Colours are set in globals.css.
const tones = [1, 2, 3, 4, 5].map((n) => `var(--wisteria-${n})`);

// [x, length in blossoms, sway delay in seconds]
const vines = [
  [30, 17, 0],
  [78, 11, -3],
  [122, 14, -6],
  [172, 7, -2],
  [214, 10, -5],
] as const;

/** A decorative hanging wisteria, drawn from circles so it ships no image files. */
export function Wisteria({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 250 330" className={`pointer-events-none ${className}`} aria-hidden="true">
      {vines.map(([x, length, delay]) => (
        <g key={x} className="sway" style={{ animationDelay: `${delay}s`, transformOrigin: `${x}px 0px` }}>
          <path d={`M${x} 0 q 8 ${length * 8} 0 ${length * 16}`} fill="none" style={{ stroke: "var(--wisteria-3)" }} strokeWidth="1.2" />
          {Array.from({ length }, (_, i) => {
            const taper = 1 - i / (length + 3);
            const y = 14 + i * 16;
            return [-1, 1].map((side) => (
              <ellipse
                key={`${i}${side}`}
                cx={x + side * 9 * taper + (i % 3) - 1}
                cy={y + (side > 0 ? 6 : 0)}
                rx={8 * taper + 1}
                ry={10 * taper + 1}
                style={{ fill: tones[(i + (side > 0 ? 2 : 0) + x) % tones.length] }}
                opacity={0.75}
              />
            ));
          })}
        </g>
      ))}
    </svg>
  );
}
