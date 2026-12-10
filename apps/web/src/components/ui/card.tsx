import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-card bg-petal p-6 shadow-soft ${className}`} {...props} />;
}
