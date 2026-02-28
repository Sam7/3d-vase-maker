import { useEffect, useRef, useCallback } from "react";
import { useModelStore } from "@/stores/model-store";
import { useGeometryCacheStore } from "@/stores/geometry-cache";
import { generateVaseMesh } from "@/engine/generators/pipeline";
import type { ResolutionTier } from "@/engine/types";
import { RESOLUTION_PRESETS } from "@/engine/types";

/**
 * Facade hook: React ↔ Engine interface.
 *
 * Multi-resolution strategy:
 * - Editing: immediate (low quality during interaction)
 * - Preview: 50ms debounce after param change
 * - Final: 500ms idle after last change
 */
export function useGeometry() {
  const params = useModelStore((s) => s.params);
  const setMeshData = useGeometryCacheStore((s) => s.setMeshData);
  const setIsGenerating = useGeometryCacheStore((s) => s.setIsGenerating);
  const currentResolution = useGeometryCacheStore((s) => s.resolution);

  const previewTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const finalTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const generate = useCallback(
    (tier: ResolutionTier) => {
      const config = RESOLUTION_PRESETS[tier];
      try {
        setIsGenerating(true);
        const mesh = generateVaseMesh(params, config);
        setMeshData({
          positions: mesh.positions,
          normals: mesh.normals,
          indices: mesh.indices,
          uvs: mesh.uvs,
          resolution: tier,
        });
      } catch {
        // Silently fail on invalid params during editing
      } finally {
        setIsGenerating(false);
      }
    },
    [params, setMeshData, setIsGenerating],
  );

  // Multi-resolution: regenerate on param change
  useEffect(() => {
    // Immediate: editing quality
    generate("editing");

    // Debounced: preview quality
    clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(() => {
      generate("preview");
    }, 50);

    // Debounced: final quality
    clearTimeout(finalTimerRef.current);
    finalTimerRef.current = setTimeout(() => {
      generate("final");
    }, 500);

    return () => {
      clearTimeout(previewTimerRef.current);
      clearTimeout(finalTimerRef.current);
    };
  }, [generate]);

  return { resolution: currentResolution };
}
