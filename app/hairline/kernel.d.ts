export type Pt = [number, number];
export type RingSample = { u: number; v: number; nu: number; nv: number };
export type Ring = RingSample[];
export type Camera = { az: number; k: number; S: number; ox: number; oy: number };
export type Project = (x: number, y: number, z: number) => Pt;
export type Solid = {
  g: SVGGElement;
  sil: SVGPathElement;
  cr: SVGPathElement;
};
export type Spring = {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
  m: number;
  eps: number;
};
export type PointerHandlers = {
  move: (p: Pt, e?: Event) => void;
  down?: (p: Pt, e?: Event) => void;
  leave: (e?: Event) => void;
};
export type FrameBoard = {
  wake: () => void;
  unregister: () => void;
};
export type Disposer = {
  add: (fn: () => void) => void;
  dispose: () => void;
};

export interface HLKernel {
  Cam: (azDeg: number, k: number, S: number) => Camera;
  clamp: (v: number, a: number, b: number) => number;
  disposer: () => Disposer;
  facing: (C: Camera) => (q: RingSample) => boolean;
  fit: (C: Camera, points: [number, number, number][], cx: number, cy: number) => void;
  flatDot: (parent: Element, C: Camera, r: number, cls: string) => SVGElement;
  hull: (points: Pt[]) => Pt[];
  open: (points: Pt[]) => string;
  place: (el: Element, point: Pt) => void;
  poly: (points: Pt[]) => string;
  rad: (deg: number) => number;
  rrect: (u0: number, v0: number, u1: number, v1: number, r: number, n?: number) => Ring;
  seg: (a: Pt, b: Pt) => string;
  inject: (root: Document | DocumentFragment | ShadowRoot) => void;
  mk: (tag: string, attrs: Record<string, string | number> | null, parent?: Element) => SVGElement;
  pointer: (stage: Element, handlers: PointerHandlers) => () => void;
  prism: (
    P: Project,
    front: (q: RingSample) => boolean,
    ring: Ring,
    inner: Ring | null,
    z0: number,
    z1: number,
  ) => { sil: string; crease: string };
  proj: (C: Camera) => Project;
  put: (el: Solid, paths: { sil: string; crease: string }) => void;
  register: (stage: Element, tick: (dt: number, now: number) => boolean) => FrameBoard;
  ringAt: (P: Project, ring: Ring, z: number) => Pt[];
  rings: (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    r: number,
    b: number,
  ) => [Ring, Ring];
  solid: (parent: Element) => Solid;
  spring: (x: number, opts?: { k?: number; c?: number; m?: number; eps?: number }) => Spring;
  stepS: (sp: Spring, dt: number) => boolean;
  unproj: (C: Camera, sx: number, sy: number, z: number) => Pt;
}

export const HL: HLKernel;
