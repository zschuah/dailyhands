import type { Options } from "roughjs/bin/core";
import { BARBELL, BARBELL_PALETTE } from "./barbell";
import { CAP, CAP_PALETTE } from "./graduationCap";
import {
  ARC_OPTIONS,
  CREASE_OPTIONS,
  HAND_OUTLINE,
  MOTION_ARCS,
  OUTLINE_OPTIONS,
  PALETTE,
  SHADE_FILL_OPTIONS,
  SHADE_PATCHES,
  THUMB_CREASE,
  YELLOW_FILL_OPTIONS,
} from "./wave";

// Canvas box shared by every figure's shape data.
export const HAND_SIZE = 240;

const ICON_STROKE_BASE: Options = {
  strokeWidth: 4.5,
  roughness: 1.4,
  bowing: 1,
};

const ICON_FILL_BASE: Options = {
  fillStyle: "hachure",
  fillWeight: 2.4,
  hachureGap: 3.2,
  hachureAngle: -38,
  roughness: 1.3,
  bowing: 1.2,
  stroke: "none",
};

export type StrokeShape =
  | { kind: "path"; d: string }
  | { kind: "curve"; points: [number, number][] };

export type StrokePart = {
  shape: StrokeShape;
  options: Options;
  color: string;
  width: number;
  weight?: number;
};

export type FillPart = {
  clipPath: string;
  options: Options;
  color: string;
  width: number;
};

export type Beat =
  | { kind: "stroke"; duration: number; parts: StrokePart[] }
  | { kind: "fill"; duration: number; parts: FillPart[] };

export type SketchSpec = {
  label: string;
  beats: Beat[];
};

export type SketchFigure = "hand" | "cap" | "barbell";

export const HAND_SKETCH: SketchSpec = {
  label: "wave",
  beats: [
    {
      kind: "stroke",
      duration: 900,
      parts: [
        {
          shape: { kind: "path", d: HAND_OUTLINE },
          options: OUTLINE_OPTIONS,
          color: PALETTE.outline,
          width: OUTLINE_OPTIONS.strokeWidth ?? 4,
          weight: 0.8,
        },
        {
          shape: { kind: "path", d: THUMB_CREASE },
          options: CREASE_OPTIONS,
          color: PALETTE.outline,
          width: CREASE_OPTIONS.strokeWidth ?? 3,
          weight: 0.2,
        },
      ],
    },
    {
      kind: "fill",
      duration: 650,
      parts: [
        {
          clipPath: HAND_OUTLINE,
          options: YELLOW_FILL_OPTIONS,
          color: PALETTE.yellow,
          width: YELLOW_FILL_OPTIONS.fillWeight ?? 2,
        },
      ],
    },
    {
      kind: "fill",
      duration: 200,
      parts: SHADE_PATCHES.map((clipPath, index) => ({
        clipPath,
        options: {
          ...SHADE_FILL_OPTIONS,
          seed: (SHADE_FILL_OPTIONS.seed ?? 0) + index,
        },
        color: PALETTE.shade,
        width: SHADE_FILL_OPTIONS.fillWeight ?? 2,
      })),
    },
    {
      kind: "stroke",
      duration: 250,
      parts: MOTION_ARCS.map((points, index) => ({
        shape: { kind: "curve" as const, points },
        options: { ...ARC_OPTIONS, seed: (ARC_OPTIONS.seed ?? 0) + index },
        color: PALETTE.arc,
        width: ARC_OPTIONS.strokeWidth ?? 6,
      })),
    },
  ],
};

const ICON_STROKE_MS = 1000;
const ICON_FILL_MS = 1000;

export const CAP_SKETCH: SketchSpec = {
  label: "Graduation cap",
  beats: [
    {
      kind: "stroke",
      duration: ICON_STROKE_MS,
      parts: [
        {
          shape: { kind: "path", d: CAP.board },
          options: { ...ICON_STROKE_BASE, stroke: CAP_PALETTE.boardOutline, seed: 101 },
          color: CAP_PALETTE.boardOutline,
          width: ICON_STROKE_BASE.strokeWidth ?? 4,
        },
        {
          shape: { kind: "path", d: CAP.base },
          options: { ...ICON_STROKE_BASE, stroke: CAP_PALETTE.baseOutline, seed: 103 },
          color: CAP_PALETTE.baseOutline,
          width: ICON_STROKE_BASE.strokeWidth ?? 4,
        },
        {
          shape: { kind: "path", d: CAP.bevelLeft },
          options: { ...ICON_STROKE_BASE, stroke: CAP_PALETTE.bevelOutline, seed: 105 },
          color: CAP_PALETTE.bevelOutline,
          width: (ICON_STROKE_BASE.strokeWidth ?? 4) - 1,
        },
        {
          shape: { kind: "path", d: CAP.bevelRight },
          options: { ...ICON_STROKE_BASE, stroke: CAP_PALETTE.bevelOutline, seed: 107 },
          color: CAP_PALETTE.bevelOutline,
          width: (ICON_STROKE_BASE.strokeWidth ?? 4) - 1,
        },
        {
          shape: { kind: "path", d: CAP.button },
          options: { ...ICON_STROKE_BASE, stroke: CAP_PALETTE.buttonOutline, seed: 109 },
          color: CAP_PALETTE.buttonOutline,
          width: ICON_STROKE_BASE.strokeWidth ?? 4,
        },
        {
          shape: { kind: "path", d: CAP.tassel },
          options: { ...ICON_STROKE_BASE, stroke: CAP_PALETTE.tasselOutline, seed: 111 },
          color: CAP_PALETTE.tasselOutline,
          width: (ICON_STROKE_BASE.strokeWidth ?? 4) - 1,
        },
        {
          shape: { kind: "path", d: CAP.knotLine },
          options: { ...ICON_STROKE_BASE, stroke: CAP_PALETTE.tasselOutline, seed: 113 },
          color: CAP_PALETTE.tasselOutline,
          width: 2.5,
        },
        ...CAP.fringeStrands.map((d, index) => ({
          shape: { kind: "path" as const, d },
          options: { ...ICON_STROKE_BASE, stroke: CAP_PALETTE.tasselOutline, seed: 115 + index },
          color: CAP_PALETTE.tasselOutline,
          width: 2.5,
        })),
      ],
    },
    {
      kind: "fill",
      duration: ICON_FILL_MS,
      parts: [
        {
          clipPath: CAP.base,
          options: { ...ICON_FILL_BASE, fill: CAP_PALETTE.base, seed: 131 },
          color: CAP_PALETTE.base,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: CAP.darkBand,
          options: { ...ICON_FILL_BASE, fill: CAP_PALETTE.darkBand, seed: 133 },
          color: CAP_PALETTE.darkBand,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: CAP.board,
          options: { ...ICON_FILL_BASE, fill: CAP_PALETTE.board, seed: 135 },
          color: CAP_PALETTE.board,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: CAP.bevelLeft,
          options: { ...ICON_FILL_BASE, fill: CAP_PALETTE.bevel, seed: 137 },
          color: CAP_PALETTE.bevel,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: CAP.bevelRight,
          options: { ...ICON_FILL_BASE, fill: CAP_PALETTE.bevel, seed: 139 },
          color: CAP_PALETTE.bevel,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: CAP.button,
          options: { ...ICON_FILL_BASE, fill: CAP_PALETTE.button, seed: 141 },
          color: CAP_PALETTE.button,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: CAP.tassel,
          options: { ...ICON_FILL_BASE, fill: CAP_PALETTE.tassel, seed: 143 },
          color: CAP_PALETTE.tassel,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
      ],
    },
  ],
};

export const BARBELL_SKETCH: SketchSpec = {
  label: "Barbell",
  beats: [
    {
      kind: "stroke",
      duration: ICON_STROKE_MS,
      parts: [
        {
          shape: { kind: "path", d: BARBELL.bar },
          options: { ...ICON_STROKE_BASE, stroke: BARBELL_PALETTE.barOutline, seed: 201 },
          color: BARBELL_PALETTE.barOutline,
          width: ICON_STROKE_BASE.strokeWidth ?? 4,
        },
        {
          shape: { kind: "path", d: BARBELL.outerLeft },
          options: { ...ICON_STROKE_BASE, stroke: BARBELL_PALETTE.plateOutline, seed: 203 },
          color: BARBELL_PALETTE.plateOutline,
          width: ICON_STROKE_BASE.strokeWidth ?? 4,
        },
        {
          shape: { kind: "path", d: BARBELL.outerRight },
          options: { ...ICON_STROKE_BASE, stroke: BARBELL_PALETTE.plateOutline, seed: 205 },
          color: BARBELL_PALETTE.plateOutline,
          width: ICON_STROKE_BASE.strokeWidth ?? 4,
        },
        {
          shape: { kind: "path", d: BARBELL.innerLeft },
          options: { ...ICON_STROKE_BASE, stroke: BARBELL_PALETTE.plateOutline, seed: 207 },
          color: BARBELL_PALETTE.plateOutline,
          width: ICON_STROKE_BASE.strokeWidth ?? 4,
        },
        {
          shape: { kind: "path", d: BARBELL.innerRight },
          options: { ...ICON_STROKE_BASE, stroke: BARBELL_PALETTE.plateOutline, seed: 209 },
          color: BARBELL_PALETTE.plateOutline,
          width: ICON_STROKE_BASE.strokeWidth ?? 4,
        },
      ],
    },
    {
      kind: "fill",
      duration: ICON_FILL_MS,
      parts: [
        {
          clipPath: BARBELL.bar,
          options: { ...ICON_FILL_BASE, fill: BARBELL_PALETTE.bar, seed: 211 },
          color: BARBELL_PALETTE.bar,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: BARBELL.outerLeft,
          options: { ...ICON_FILL_BASE, fill: BARBELL_PALETTE.plate, seed: 213 },
          color: BARBELL_PALETTE.plate,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: BARBELL.innerLeft,
          options: { ...ICON_FILL_BASE, fill: BARBELL_PALETTE.plate, seed: 215 },
          color: BARBELL_PALETTE.plate,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: BARBELL.innerRight,
          options: { ...ICON_FILL_BASE, fill: BARBELL_PALETTE.plate, seed: 217 },
          color: BARBELL_PALETTE.plate,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
        {
          clipPath: BARBELL.outerRight,
          options: { ...ICON_FILL_BASE, fill: BARBELL_PALETTE.plate, seed: 219 },
          color: BARBELL_PALETTE.plate,
          width: ICON_FILL_BASE.fillWeight ?? 2,
        },
      ],
    },
  ],
};

export const SKETCHES: Record<SketchFigure, SketchSpec> = {
  hand: HAND_SKETCH,
  cap: CAP_SKETCH,
  barbell: BARBELL_SKETCH,
};
