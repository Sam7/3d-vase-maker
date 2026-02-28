"use client";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import {
  Box,
  MousePointer,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useUIStore } from "@/stores/ui-store";
import { useModelStore } from "@/stores/model-store";

interface ToolbarButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}

function ToolbarButton({ icon, label, onClick, active, disabled }: ToolbarButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant={active ? "secondary" : "ghost"}
          size="icon"
          className="h-9 w-9"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right">
        <p>{label}</p>
      </TooltipContent>
    </Tooltip>
  );
}

export function LeftToolbar() {
  const openModal = useUIStore((s) => s.openModal);
  const activeTool = useUIStore((s) => s.activeTool);
  const setActiveTool = useUIStore((s) => s.setActiveTool);

  const undo = () => useModelStore.temporal.getState().undo();
  const redo = () => useModelStore.temporal.getState().redo();

  return (
    <div className="h-full flex flex-col items-center py-2 gap-1">
      {/* Templates */}
      <ToolbarButton
        icon={<Box className="h-4 w-4" />}
        label="Templates"
        onClick={() => openModal("templates")}
      />

      <Separator className="my-1 w-6" />

      {/* Selection tools */}
      <ToolbarButton
        icon={<MousePointer className="h-4 w-4" />}
        label="Select"
        onClick={() => setActiveTool("select")}
        active={activeTool === "select"}
      />

      <Separator className="my-1 w-6" />

      {/* Zoom controls */}
      <ToolbarButton
        icon={<ZoomIn className="h-4 w-4" />}
        label="Zoom In"
        onClick={() => {/* Handled by viewport */}}
      />
      <ToolbarButton
        icon={<ZoomOut className="h-4 w-4" />}
        label="Zoom Out"
        onClick={() => {/* Handled by viewport */}}
      />

      {/* Spacer */}
      <div className="flex-1" />

      {/* Undo/Redo at bottom */}
      <Separator className="my-1 w-6" />
      <ToolbarButton
        icon={<Undo2 className="h-4 w-4" />}
        label="Undo (Ctrl+Z)"
        onClick={undo}
      />
      <ToolbarButton
        icon={<Redo2 className="h-4 w-4" />}
        label="Redo (Ctrl+Shift+Z)"
        onClick={redo}
      />
    </div>
  );
}
