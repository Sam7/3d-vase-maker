"use client";

import dynamic from "next/dynamic";
import { TopBar } from "./top-bar/top-bar";
import { LeftToolbar } from "./left-toolbar/left-toolbar";
import { InspectorPanel } from "./inspector/inspector-panel";
import { TemplateModal } from "./templates/template-modal";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

const ViewportCanvas = dynamic(
  () => import("./viewport/viewport-canvas").then((m) => m.ViewportCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="h-full flex items-center justify-center text-[var(--muted-foreground)]">
        <span className="text-sm">Loading 3D viewport…</span>
      </div>
    ),
  },
);

export function BuilderShell() {
  useKeyboardShortcuts();

  return (
    <div className="h-screen w-screen grid grid-cols-[48px_1fr_320px] grid-rows-[48px_1fr] overflow-hidden bg-[var(--background)]">
      {/* Top bar spans full width */}
      <div className="col-span-3 border-b border-[var(--border)]">
        <TopBar />
      </div>

      {/* Left toolbar */}
      <div className="border-r border-[var(--border)] overflow-y-auto">
        <LeftToolbar />
      </div>

      {/* Center viewport */}
      <div className="relative bg-[var(--background)] overflow-hidden">
        <ViewportCanvas />
      </div>

      {/* Right inspector panel */}
      <div className="border-l border-[var(--border)] overflow-hidden">
        <InspectorPanel />
      </div>

      {/* Template modal (portal) */}
      <TemplateModal />
    </div>
  );
}
