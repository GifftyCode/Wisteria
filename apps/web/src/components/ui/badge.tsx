import type { ComponentProps } from "react";

const tones = {
  lilac: "bg-lilac",
  blush: "bg-blush",
  sage: "bg-sage",
  honey: "bg-honey",
};

export type BadgeTone = keyof typeof tones;

type BadgeProps = ComponentProps<"span"> & { tone?: BadgeTone };

export function Badge({ tone = "lilac", className = "", ...props }: BadgeProps) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-xs font-semibold text-ink ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
