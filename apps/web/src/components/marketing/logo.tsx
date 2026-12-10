import { brand } from "@/lib/brand";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-2xl font-semibold">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        {[0, 72, 144, 216, 288].map((angle) => (
          <ellipse key={angle} cx="16" cy="8.5" rx="5" ry="7.5" className="fill-plum/55" transform={`rotate(${angle} 16 16)`} />
        ))}
        <circle cx="16" cy="16" r="3.5" className="fill-iris" />
      </svg>
      {brand.name}
    </span>
  );
}
