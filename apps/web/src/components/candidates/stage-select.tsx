"use client";

import { Chevron } from "@/components/ui/chevron";
import { stageOptions, type Stage } from "@/content/candidates";

export function StageSelect({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: Stage;
  disabled?: boolean;
  onChange: (stage: Stage) => void;
}) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as Stage)}
        className="w-full appearance-none rounded-full border border-lilac bg-petal py-2 pl-4 pr-10 text-sm font-semibold outline-none focus:border-plum focus:ring-4 focus:ring-lilac"
      >
        {stageOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Chevron />
    </div>
  );
}
