"use client";

import dynamic from "next/dynamic";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { SectionRenderer } from "./section-renderer";
import { VASE_PARAM_SCHEMA } from "@/engine/templates/vase";
import { useModelStore } from "@/stores/model-store";

const SplineEditor = dynamic(
  () =>
    import("../spline-editor/spline-editor").then((m) => m.SplineEditor),
  { ssr: false, loading: () => <div className="h-[400px]" /> },
);

export function InspectorPanel() {
  const bodyShapeMode = useModelStore((s) => s.params.bodyShapeMode);

  return (
    <div className="h-full flex flex-col">
      {/* Panel header */}
      <div className="px-4 py-3 border-b border-[var(--border)] shrink-0">
        <h2 className="text-sm font-semibold text-[var(--foreground)]">
          Shape & Surface
        </h2>
      </div>

      {/* Scrollable sections */}
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-1">
          {VASE_PARAM_SCHEMA.groups.map((group, index) => (
            <div key={group.key}>
              <SectionRenderer group={group} />
              {/* Show spline editor after Body Shape when in draw mode */}
              {group.key === "bodyShape" && bodyShapeMode === "draw" && (
                <div className="py-2">
                  <SplineEditor />
                </div>
              )}
              {index < VASE_PARAM_SCHEMA.groups.length - 1 && (
                <Separator className="my-2" />
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
