import type { ComponentProps } from "react";

type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  error?: string;
};

export function SelectField({ label, name, options, placeholder, error, ...props }: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={name}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-note` : undefined}
          className="w-full rounded-2xl border border-lilac bg-petal py-3 pl-4 pr-11 appearance-none outline-none transition-colors duration-200 focus:border-plum focus:ring-4 focus:ring-lilac aria-invalid:border-[#a33b62]"
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <svg viewBox="0 0 12 8" aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 w-3 -translate-y-1/2 fill-none stroke-plum stroke-2">
          <path d="M1 1.5 6 6.5l5-5" />
        </svg>
      </div>
      {error && (
        <p id={`${name}-note`} className="mt-1.5 text-sm text-[#a33b62]">
          {error}
        </p>
      )}
    </div>
  );
}
