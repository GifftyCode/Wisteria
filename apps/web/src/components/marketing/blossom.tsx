/** The five-petal flower used by the logo and as a marker around the site. */
export function Blossom({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="16" cy="8.5" rx="5" ry="7.5" className="fill-plum/55" transform={`rotate(${angle} 16 16)`} />
      ))}
      <circle cx="16" cy="16" r="3.5" className="fill-iris" />
    </svg>
  );
}
