/** The arrow drawn over dropdowns, so they look the same in every browser. */
export function Chevron() {
  return (
    <svg
      viewBox="0 0 12 8"
      aria-hidden="true"
      className="pointer-events-none absolute right-4 top-1/2 w-3 -translate-y-1/2 fill-none stroke-plum stroke-2"
    >
      <path d="M1 1.5 6 6.5l5-5" />
    </svg>
  );
}
