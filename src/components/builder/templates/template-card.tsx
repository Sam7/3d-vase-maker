"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useModelStore } from "@/stores/model-store";
import { useUIStore } from "@/stores/ui-store";
import type { TemplatePreset } from "@/engine/types";

interface TemplateCardProps {
  preset: TemplatePreset;
}

export function TemplateCard({ preset }: TemplateCardProps) {
  const loadPreset = useModelStore((s) => s.loadPreset);
  const closeModal = useUIStore((s) => s.closeModal);

  const handleSelect = () => {
    loadPreset(preset.id, preset.params);
    closeModal();
  };

  return (
    <Card
      className="cursor-pointer hover:border-[var(--primary)] transition-colors group"
      onClick={handleSelect}
      role="button"
      aria-label={`Load ${preset.name} template`}
    >
      <CardContent className="p-3 space-y-2">
        {/* Thumbnail placeholder */}
        <div className="aspect-square rounded-md bg-[var(--muted)] flex items-center justify-center overflow-hidden">
          <span className="text-3xl opacity-50">🏺</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium group-hover:text-[var(--primary)] transition-colors">
            {preset.name}
          </span>
          <Badge variant="outline" className="text-[10px]">
            vase
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
