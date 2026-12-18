import type { Pt, Spring } from "./kernel.js";

export type PillarSpec = {
  unit: number;
  label: string;
  lesson?: string;
  count: number;
  finished: boolean;
  current: boolean;
  available: boolean;
  row: number;
  col: number;
  span: number;
  level: number;
};

export type TerrainRead = {
  textContent: string;
};

export type TerrainFigure = {
  name: string;
  means: string;
  rules: number[];
  range: [number, number, number];
  tour: (Pt | null)[];
  mount: (
    host: {
      stage: Element;
      svg: SVGElement;
      read: TerrainRead;
      pillars?: PillarSpec[];
      frame?: { top: number; height: number };
      selected?: string;
      onSelect?: (lesson: string) => void;
      flourish?: boolean;
    },
    value: number,
  ) => { set: (value: number) => void; destroy: () => void };
};

export const terrain: TerrainFigure;
export default terrain;
