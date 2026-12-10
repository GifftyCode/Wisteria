"use client";

import { useState, type ComponentProps } from "react";

type FieldProps = ComponentProps<"input"> & { label: string; name: string; hint?: string; error?: string };

export function Field({ label, name, hint, error, type = "text", ...props }: FieldProps) {
  const [revealed, setRevealed] = useState(false);
  const password = type === "password";
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={password && revealed ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${name}-note` : undefined}
          className={`w-full rounded-2xl border border-lilac bg-petal px-4 py-3 outline-none transition-colors duration-200 focus:border-plum focus:ring-4 focus:ring-lilac aria-invalid:border-[#a33b62] ${password ? "pr-20" : ""}`}
          {...props}
        />
        {password && (
          <button
            type="button"
            onClick={() => setRevealed((shown) => !shown)}
            aria-pressed={revealed}
            aria-label="Show password"
            className="absolute inset-y-0 right-2 my-auto h-8 rounded-full px-3 text-xs font-semibold text-plum hover:bg-lilac"
          >
            {revealed ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {note && (
        <p id={`${name}-note`} className={`mt-1.5 text-sm ${error ? "text-[#a33b62]" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
