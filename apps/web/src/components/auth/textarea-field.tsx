import type { ComponentProps } from "react";

type TextareaFieldProps = ComponentProps<"textarea"> & { label: string; name: string; hint?: string; error?: string };

export function TextareaField({ label, name, hint, error, ...props }: TextareaFieldProps) {
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${name}-note` : undefined}
        className="w-full rounded-2xl border border-lilac bg-petal px-4 py-3 leading-relaxed outline-none transition-colors duration-200 focus:border-plum focus:ring-4 focus:ring-lilac aria-invalid:border-[#a33b62]"
        {...props}
      />
      {note && (
        <p id={`${name}-note`} className={`mt-1.5 text-sm ${error ? "text-[#a33b62]" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
