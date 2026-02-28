import { create } from "zustand";
import type { ResolutionTier } from "@/engine/types";

// ─── Geometry Cache Types ───────────────────────────────────────

export interface GeometryCacheState {
  /** Current mesh vertex positions */
  positions: Float32Array | null;
  /** Current mesh normals */
  normals: Float32Array | null;
  /** Current mesh indices */
  indices: Uint32Array | null;
  /** Current mesh UVs */
  uvs: Float32Array | null;
  /** Current resolution tier */
  resolution: ResolutionTier;
  /** Whether geometry is currently being generated */
  isGenerating: boolean;
  /** Generation timestamp for cache invalidation */
  generationTimestamp: number;
}

export interface GeometryCacheActions {
  /** Update the cached mesh data */
  setMeshData: (data: {
    positions: Float32Array;
    normals: Float32Array;
    indices: Uint32Array;
    uvs: Float32Array;
    resolution: ResolutionTier;
  }) => void;
  /** Set the generation status */
  setIsGenerating: (value: boolean) => void;
  /** Clear the cache */
  clearCache: () => void;
}

export type GeometryCacheStore = GeometryCacheState & GeometryCacheActions;

// ─── Store Creation ─────────────────────────────────────────────

export const useGeometryCacheStore = create<GeometryCacheStore>()((set) => ({
  // State
  positions: null,
  normals: null,
  indices: null,
  uvs: null,
  resolution: "editing",
  isGenerating: false,
  generationTimestamp: 0,

  // Actions
  setMeshData: (data) =>
    set({
      positions: data.positions,
      normals: data.normals,
      indices: data.indices,
      uvs: data.uvs,
      resolution: data.resolution,
      generationTimestamp: Date.now(),
    }),

  setIsGenerating: (value) => set({ isGenerating: value }),

  clearCache: () =>
    set({
      positions: null,
      normals: null,
      indices: null,
      uvs: null,
      generationTimestamp: 0,
    }),
}));
