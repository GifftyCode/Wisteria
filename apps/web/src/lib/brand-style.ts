import type { CSSProperties } from "react";

/** Recolours everything inside an element: buttons, links, tints and focus rings. */
export function brandStyle(colour: string | null) {
  if (!colour) return undefined;
  return {
    "--color-plum": colour,
    "--color-iris": `color-mix(in srgb, ${colour} 75%, black)`,
    "--color-lilac": `color-mix(in srgb, ${colour} 13%, white)`,
  } as CSSProperties;
}
