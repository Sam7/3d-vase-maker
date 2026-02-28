"use client";

import { useRef, useEffect, useCallback } from "react";
import { Stage, Layer, Circle, Line } from "react-konva";
import type Konva from "konva";
import { useModelStore } from "@/stores/model-store";
import { useUIStore } from "@/stores/ui-store";
import { evaluateSpline } from "@/engine/spline";
import type { Vec2 } from "@/engine/types";

// Editor dimensions
const EDITOR_WIDTH = 280;
const EDITOR_HEIGHT = 400;

// Mapping: editor space → param space
const MARGIN = 20;
const DRAW_WIDTH = EDITOR_WIDTH - MARGIN * 2;
const DRAW_HEIGHT = EDITOR_HEIGHT - MARGIN * 2;

// Param space ranges
const RADIUS_MIN = 0;
const RADIUS_MAX = 50;
const HEIGHT_MIN = 0;
const HEIGHT_MAX = 150;

function paramToEditor(point: Vec2): { x: number; y: number } {
  const x = MARGIN + (point.x / RADIUS_MAX) * DRAW_WIDTH;
  const y = EDITOR_HEIGHT - MARGIN - (point.y / HEIGHT_MAX) * DRAW_HEIGHT;
  return { x, y };
}

function editorToParam(x: number, y: number): Vec2 {
  const px = Math.max(RADIUS_MIN, Math.min(RADIUS_MAX, ((x - MARGIN) / DRAW_WIDTH) * RADIUS_MAX));
  const py = Math.max(HEIGHT_MIN, Math.min(HEIGHT_MAX, ((EDITOR_HEIGHT - MARGIN - y) / DRAW_HEIGHT) * HEIGHT_MAX));
  return { x: px, y: py };
}

export function SplineEditor() {
  const controlPoints = useModelStore((s) => s.params.controlPoints);
  const splineMode = useModelStore((s) => s.params.splineMode);
  const setParam = useModelStore((s) => s.setParam);
  const selectedIndex = useUIStore((s) => s.selectedControlPointIndex);
  const setSelectedControlPoint = useUIStore((s) => s.setSelectedControlPoint);

  // Generate curve points for display
  const curvePoints = evaluateSpline(controlPoints, splineMode, 80);
  const editorCurve = curvePoints.flatMap((p) => {
    const ep = paramToEditor(p);
    return [ep.x, ep.y];
  });

  // Convert control points to editor space
  const editorControlPoints = controlPoints.map(paramToEditor);

  const handleDragMove = useCallback(
    (index: number, e: Konva.KonvaEventObject<DragEvent>) => {
      const node = e.target;
      const newParam = editorToParam(node.x(), node.y());
      const newPoints = [...controlPoints];
      newPoints[index] = newParam;
      setParam("controlPoints", newPoints);
    },
    [controlPoints, setParam],
  );

  const handleDragEnd = useCallback(() => {
    // Undo boundary is captured on drag end via zustand temporal
  }, []);

  const handleDoubleClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      // Add new control point at click position
      const stage = e.target.getStage();
      if (!stage) return;
      const pos = stage.getPointerPosition();
      if (!pos) return;

      const newParam = editorToParam(pos.x, pos.y);

      // Insert sorted by height
      const newPoints = [...controlPoints, newParam].sort((a, b) => a.y - b.y);
      setParam("controlPoints", newPoints);
    },
    [controlPoints, setParam],
  );

  const handlePointRightClick = useCallback(
    (index: number, e: Konva.KonvaEventObject<PointerEvent>) => {
      e.evt.preventDefault();
      if (controlPoints.length <= 2) return; // Need at least 2 points
      const newPoints = controlPoints.filter((_, i) => i !== index);
      setParam("controlPoints", newPoints);
      setSelectedControlPoint(null);
    },
    [controlPoints, setParam, setSelectedControlPoint],
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs text-[var(--muted-foreground)] px-1">
        Double-click to add point. Right-click to remove.
      </div>
      <div className="border border-[var(--border)] rounded-md overflow-hidden bg-[hsl(var(--card))]">
        <Stage
          width={EDITOR_WIDTH}
          height={EDITOR_HEIGHT}
          onDblClick={handleDoubleClick}
        >
          <Layer>
            {/* Grid lines */}
            {[...Array(5)].map((_, i) => {
              const y = MARGIN + (i / 4) * DRAW_HEIGHT;
              return (
                <Line
                  key={`hgrid-${i}`}
                  points={[MARGIN, y, EDITOR_WIDTH - MARGIN, y]}
                  stroke="#333"
                  strokeWidth={0.5}
                />
              );
            })}
            {[...Array(5)].map((_, i) => {
              const x = MARGIN + (i / 4) * DRAW_WIDTH;
              return (
                <Line
                  key={`vgrid-${i}`}
                  points={[x, MARGIN, x, EDITOR_HEIGHT - MARGIN]}
                  stroke="#333"
                  strokeWidth={0.5}
                />
              );
            })}

            {/* Center axis */}
            <Line
              points={[MARGIN, MARGIN, MARGIN, EDITOR_HEIGHT - MARGIN]}
              stroke="#555"
              strokeWidth={1}
              dash={[4, 4]}
            />

            {/* Spline curve */}
            <Line
              points={editorCurve}
              stroke="#7c3aed"
              strokeWidth={2}
              lineCap="round"
              lineJoin="round"
            />

            {/* Control points */}
            {editorControlPoints.map((ep, index) => (
              <Circle
                key={index}
                x={ep.x}
                y={ep.y}
                radius={selectedIndex === index ? 7 : 5}
                fill={selectedIndex === index ? "#a78bfa" : "#7c3aed"}
                stroke={selectedIndex === index ? "#fff" : "#c4b5fd"}
                strokeWidth={selectedIndex === index ? 2 : 1}
                draggable
                onDragMove={(e) => handleDragMove(index, e)}
                onDragEnd={handleDragEnd}
                onClick={() => setSelectedControlPoint(index)}
                onTap={() => setSelectedControlPoint(index)}
                onContextMenu={(e) => handlePointRightClick(index, e)}
              />
            ))}
          </Layer>
        </Stage>
      </div>
    </div>
  );
}
