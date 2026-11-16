"use client";

import { cn } from "@compooss/ui";

type Props<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  /** Undefined leaves every option unselected. */
  value: T | undefined;
  onChange: (value: T) => void;
  className?: string;
  itemClassName?: string;
};

/** A row of buttons that picks one value, like a segmented control. */
export function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
  itemClassName,
}: Props<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("flex flex-wrap gap-2", className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-sm border px-3 py-2 text-[13px] font-medium transition-colors",
            value === option.value
              ? "border-primary bg-primary/10 text-primary"
              : "border-border bg-secondary text-foreground hover:border-primary/50",
            itemClassName,
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
