import type { ComponentProps } from "react";

const variants = {
  primary: "bg-plum text-white hover:bg-iris",
  secondary: "border border-plum text-plum hover:bg-lilac",
  ghost: "text-plum hover:bg-lilac",
};

type ButtonProps = ComponentProps<"button"> & { variant?: keyof typeof variants };

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`rounded-full px-6 py-3 text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
