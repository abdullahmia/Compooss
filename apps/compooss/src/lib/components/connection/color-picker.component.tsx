"use client";

import { CONNECTION_COLORS, type ConnectionColor } from "@compooss/types";
import { cn } from "@compooss/ui";

type Props = {
  value?: string;
  onChange: (color: string | undefined) => void;
};

const COLOR_NAMES: Record<ConnectionColor, string> = {
  "#ef4444": "Red",
  "#f97316": "Orange",
  "#eab308": "Yellow",
  "#22c55e": "Green",
  "#3b82f6": "Blue",
  "#8b5cf6": "Purple",
  "#ec4899": "Pink",
  "#64748b": "Slate",
};

const SWATCH =
  "h-5 w-5 shrink-0 rounded-full outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

export const ColorPicker: React.FC<Props> = ({ value, onChange }) => {
  // Rings in the swatch's own color, offset by the card behind it.
  const ring = (color: string) => ({
    boxShadow: `0 0 0 2px hsl(var(--card)), 0 0 0 4px ${color}`,
  });

  return (
    <div role="radiogroup" aria-label="Color" className="flex items-center gap-2">
      <button
        type="button"
        role="radio"
        aria-checked={!value}
        aria-label="No color"
        title="No color"
        onClick={() => onChange(undefined)}
        className={cn(
          SWATCH,
          "border border-dashed border-muted-foreground/60",
        )}
        style={!value ? ring("hsl(var(--muted-foreground))") : undefined}
      />
      {CONNECTION_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={COLOR_NAMES[color]}
          title={COLOR_NAMES[color]}
          onClick={() => onChange(color)}
          className={SWATCH}
          style={{
            backgroundColor: color,
            ...(value === color && ring(color)),
          }}
        />
      ))}
    </div>
  );
};
