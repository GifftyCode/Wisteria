import type { ComponentProps } from "react";

const variants = {
  primary: "bg-plum text-white hover:bg-iris",
  secondary: "border border-plum text-plum hover:bg-lilac",
  ghost: "text-plum hover:bg-lilac",
};

type Variant = keyof typeof variants;

/** Shared so that links can look like buttons without nesting interactive elements. */
export function buttonClasses(variant: Variant = "primary", className = "") {
  return `inline-block rounded-full px-6 py-3 text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`;
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant };

export function Button({ variant, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses(variant, className)} {...props} />;
}
