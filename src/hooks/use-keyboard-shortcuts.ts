import { useEffect } from "react";
import { useModelStore } from "@/stores/model-store";
import { useUIStore } from "@/stores/ui-store";

/**
 * Global keyboard shortcuts for the builder.
 *
 * - Ctrl+Z: Undo
 * - Ctrl+Shift+Z / Ctrl+Y: Redo
 * - Escape: Close any open modal
 * - T: Open templates modal
 * - V: Switch to select tool
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      // Don't intercept when typing in inputs
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      const isCtrl = e.ctrlKey || e.metaKey;

      // Ctrl+Z — Undo
      if (isCtrl && !e.shiftKey && e.key === "z") {
        e.preventDefault();
        useModelStore.temporal.getState().undo();
        return;
      }

      // Ctrl+Shift+Z or Ctrl+Y — Redo
      if ((isCtrl && e.shiftKey && e.key === "z") || (isCtrl && e.key === "y")) {
        e.preventDefault();
        useModelStore.temporal.getState().redo();
        return;
      }

      // Escape — close modal
      if (e.key === "Escape") {
        useUIStore.getState().closeModal();
        return;
      }

      // T — open templates
      if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        useUIStore.getState().openModal("templates");
        return;
      }

      // V — select tool
      if (e.key === "v" || e.key === "V") {
        e.preventDefault();
        useUIStore.getState().setActiveTool("select");
        return;
      }

      // Delete/Backspace — remove selected control point
      if (e.key === "Delete" || e.key === "Backspace") {
        const selectedIdx = useUIStore.getState().selectedControlPointIndex;
        if (selectedIdx !== null) {
          const points = useModelStore.getState().params.controlPoints;
          if (points.length > 2) {
            const newPoints = points.filter((_, i) => i !== selectedIdx);
            useModelStore.getState().setParam("controlPoints", newPoints);
            useUIStore.getState().setSelectedControlPoint(null);
          }
        }
        return;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
