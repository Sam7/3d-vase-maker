"use client";

import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

interface ParamToggleProps {
  label: string;
  options: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
}

export function ParamToggle({ label, options, value, onChange }: ParamToggleProps) {
  const handleChange = (newValue: string) => {
    // ToggleGroup may return empty string on deselect; ignore it
    if (newValue) {
      onChange(newValue);
    }
  };

  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-[var(--muted-foreground)]">{label}</Label>
      <ToggleGroup
        type="single"
        value={value}
        onValueChange={handleChange}
        className="justify-start flex-wrap gap-1"
        aria-label={label}
      >
        {options.map((opt) => (
          <ToggleGroupItem
            key={opt.value}
            value={opt.value}
            className="h-7 px-2.5 text-xs"
          >
            {opt.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
