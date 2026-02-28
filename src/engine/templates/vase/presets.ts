import type { TemplatePreset } from "../../types";

/**
 * Curated vase presets matching the mockup template cards.
 * Each preset is a partial override of the default vase params.
 */
export const VASE_PRESETS: TemplatePreset[] = [
  {
    id: "pear-shaped",
    name: "Pear-Shaped Vase",
    params: {
      controlPoints: [
        { x: 25, y: 0 },
        { x: 40, y: 30 },
        { x: 35, y: 60 },
        { x: 15, y: 100 },
        { x: 20, y: 130 },
      ],
      crossSectionMode: "default",
      transformMode: "none",
      effectType: "none",
    },
  },
  {
    id: "vertical-spiral-bowl",
    name: "Vertical Spiral Bowl",
    params: {
      controlPoints: [
        { x: 30, y: 0 },
        { x: 45, y: 20 },
        { x: 50, y: 40 },
        { x: 50, y: 60 },
      ],
      crossSectionMode: "default",
      transformMode: "twist",
      twistAngle: 180,
      effectType: "strip",
      stripStyle: "single",
      stripDensity: 15,
    },
  },
  {
    id: "voronoi-pen-holder",
    name: "Voronoi Square Pen Holder",
    params: {
      controlPoints: [
        { x: 25, y: 0 },
        { x: 25, y: 40 },
        { x: 25, y: 80 },
        { x: 25, y: 100 },
      ],
      crossSectionMode: "polygon",
      edgeNumber: 4,
      effectType: "voronoi",
    },
  },
  {
    id: "double-spiral-pedestal",
    name: "Double Spiral Pedestal Vase",
    params: {
      controlPoints: [
        { x: 30, y: 0 },
        { x: 15, y: 30 },
        { x: 15, y: 60 },
        { x: 30, y: 80 },
        { x: 20, y: 120 },
      ],
      transformMode: "twist",
      twistAngle: 360,
      effectType: "strip",
      stripStyle: "double",
      stripDensity: 20,
    },
  },
  {
    id: "twisted-polygon-urn",
    name: "Twisted Polygon Urn",
    params: {
      controlPoints: [
        { x: 20, y: 0 },
        { x: 35, y: 40 },
        { x: 30, y: 80 },
        { x: 10, y: 100 },
      ],
      crossSectionMode: "polygon",
      edgeNumber: 6,
      transformMode: "twist",
      twistAngle: 90,
    },
  },
  {
    id: "low-poly-pot",
    name: "Low Poly Pot Vase",
    params: {
      controlPoints: [
        { x: 30, y: 0 },
        { x: 35, y: 30 },
        { x: 30, y: 60 },
        { x: 25, y: 80 },
      ],
      crossSectionMode: "polygon",
      edgeNumber: 8,
      effectType: "lowPoly",
    },
  },
  {
    id: "spiral-hydria",
    name: "Spiral Hydria Vase",
    params: {
      controlPoints: [
        { x: 20, y: 0 },
        { x: 35, y: 30 },
        { x: 25, y: 70 },
        { x: 15, y: 90 },
        { x: 20, y: 110 },
      ],
      vaseMode: "spiral",
      vaseModeValue: 50,
      transformMode: "twist",
      twistAngle: 270,
    },
  },
];
