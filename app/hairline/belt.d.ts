import type { Pt } from "./kernel.js";

export type BeltRead = {
  textContent: string;
};

export type BeltFigure = {
  name: string;
  means: string;
  rules: number[];
  range: [number, number, number];
  tour: (Pt | null)[];
  mount: (
    host: {
      stage: Element;
      svg: SVGElement;
      read: BeltRead;
      words?: string[];
      frame?: { top: number; height: number };
      onWord?: (word: string) => void;
    },
    value: number,
  ) => { set: (value: number) => void; destroy: () => void };
};

export const belt: BeltFigure;
export default belt;
