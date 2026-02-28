"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Pencil, Download } from "lucide-react";
import { useModelStore } from "@/stores/model-store";

export function TopBar() {
  const projectTitle = useModelStore((s) => s.projectTitle);
  const setProjectTitle = useModelStore((s) => s.setProjectTitle);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(projectTitle);

  const handleEditStart = () => {
    setEditValue(projectTitle);
    setIsEditing(true);
  };

  const handleEditConfirm = () => {
    if (editValue.trim()) {
      setProjectTitle(editValue.trim());
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleEditConfirm();
    if (e.key === "Escape") setIsEditing(false);
  };

  return (
    <div className="h-full flex items-center justify-between px-4 gap-4">
      {/* Left: Project title */}
      <div className="flex items-center gap-2 min-w-0">
        {isEditing ? (
          <Input
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleEditConfirm}
            onKeyDown={handleKeyDown}
            className="h-7 w-48 text-sm"
            autoFocus
            aria-label="Project title"
          />
        ) : (
          <button
            onClick={handleEditStart}
            className="flex items-center gap-1.5 text-sm font-medium text-[var(--foreground)] hover:text-[var(--primary)] transition-colors"
            aria-label="Edit project title"
          >
            <span className="truncate">{projectTitle}</span>
            <Pencil className="h-3.5 w-3.5 shrink-0 opacity-60" />
          </button>
        )}
      </div>

      {/* Center: Credit */}
      <Badge variant="secondary" className="shrink-0">
        Credit: 70
      </Badge>

      {/* Right: Export */}
      <Button size="sm" className="shrink-0 gap-1.5">
        <Download className="h-4 w-4" />
        Export
      </Button>
    </div>
  );
}
