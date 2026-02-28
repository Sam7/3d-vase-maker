"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { ParamSlider } from "./param-slider";
import { ParamToggle } from "./param-toggle";
import { useModelStore } from "@/stores/model-store";
import type { ParamGroup, ParamField } from "@/engine/types";

interface SectionRendererProps {
  group: ParamGroup;
}

export function SectionRenderer({ group }: SectionRendererProps) {
  const [open, setOpen] = useState(true);
  const params = useModelStore((s) => s.params);
  const setParam = useModelStore((s) => s.setParam);

  const isFieldVisible = (field: ParamField): boolean => {
    if (!field.visibleWhen) return true;
    const currentValue = params[field.visibleWhen.field as keyof typeof params];
    return currentValue === field.visibleWhen.value;
  };

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center justify-between w-full py-2 px-1 text-sm font-medium text-[var(--foreground)] hover:text-[var(--primary)] transition-colors">
        <span>{group.label}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "" : "-rotate-90"}`}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-3 px-1 pb-2">
        {group.fields.map((field) => {
          if (!isFieldVisible(field)) return null;

          switch (field.type) {
            case "slider":
              return (
                <ParamSlider
                  key={field.key}
                  label={field.label}
                  value={params[field.key as keyof typeof params] as number}
                  min={field.min ?? 0}
                  max={field.max ?? 100}
                  step={field.step ?? 1}
                  onChange={(value) => setParam(field.key as keyof typeof params, value as never)}
                />
              );
            case "toggle":
              return (
                <ParamToggle
                  key={field.key}
                  label={field.label}
                  options={field.options ?? []}
                  value={params[field.key as keyof typeof params] as string}
                  onChange={(value) => setParam(field.key as keyof typeof params, value as never)}
                />
              );
            default:
              return null;
          }
        })}
      </CollapsibleContent>
    </Collapsible>
  );
}
