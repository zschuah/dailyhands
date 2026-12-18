import { HL } from "./kernel.js";

/**
 * Terrain: one pillar per Unit on a square 6 × 6 plinth (Units 1–36).
 * Heights encode state; the pointer raises a falloff field on top of rest
 * heights and names the targeted Unit (or rest).
 */
const {
  Cam, clamp, disposer, facing, fit, flatDot, hull, mk, place, pointer, prism,
  proj, put, register, ringAt, rings, solid, spring, stepS, unproj,
} = HL;

const CELL = 14, FOOT = CELL - 3, GAP = CELL - FOOT, COLS = 6, ROWS = 6;
const EXT = COLS * CELL, DEPTH = ROWS * CELL, MARGIN = 5, PB = 3;
const H_COMPLETED = 14, H_CURRENT = 7, H_LOCKED = 1.1;
const PEAK = 8, RANGE = [2, 3, 4];
const SWEEP_PEAK = 16, SWEEP_RADIUS = 5;
const SWEEP_MS = 1200, SWEEP_PAD = CELL * 2;

const COUNTS = [
  21, 19, 11, 16, 13, 17, 24, 22, 32, 53, 57, 56,
  24, 18, 13, 22, 29, 18, 18, 18, 21, 20, 38, 43,
  21, 27, 26, 24, 14, 25, 22, 18, 21, 24, 40, 37,
];
const DEFAULT_PILLARS = COUNTS.map((count, i) => ({
  unit: i + 1, label: `Unit ${i + 1}`, count,
  finished: i < 2, current: i === 2, available: i <= 2,
  row: Math.floor(i / COLS), col: i % COLS, span: 1, level: Math.floor(i / 12) + 1,
}));

function inHull(pts, x, y) {
  let sign = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const cross = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (Math.abs(cross) < 1e-6) continue;
    const s = cross > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

/** The share of full lift at u radii from the pointer (stock Terrain falloff). */
const falloff = (u) =>
  u <= 0 ? 1
    : u <= 0.417 ? 1 - (u / 0.417) * 0.6875
      : u <= 1 ? 0.3125 - ((u - 0.417) / 0.583) * 0.2185
        : 0.094;

function mount({ stage, svg, read, pillars = DEFAULT_PILLARS, onSelect, frame, selected, flourish = false }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-MARGIN, -MARGIN, -PB], [EXT + MARGIN, DEPTH + MARGIN, -PB],
    [EXT + MARGIN, -MARGIN, -PB], [-MARGIN, DEPTH + MARGIN, -PB], [0, 0, H_COMPLETED + Math.max(PEAK, SWEEP_PEAK)]], 200, 160);
  const P = proj(C), front = facing(C);
  let radius = clamp(value, 0.5, 10), over = null, pointerPt = null;
  let pointerTarget = null, sweep = null, intro = flourish;

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-MARGIN, -MARGIN, EXT + MARGIN, DEPTH + MARGIN, 8, 2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));

  // Back-to-front: rows back to front, left to right within a row.
  const ordered = pillars.slice().sort((a, b) => a.row - b.row || a.col - b.col);
  const cols = ordered.map((p) => {
    const x0 = p.col * CELL + GAP / 2, y0 = p.row * CELL + GAP / 2;
    const [ring, inner] = rings(x0, y0, x0 + FOOT, y0 + FOOT, 3, 0.9);
    const hRest = p.finished ? H_COMPLETED : p.current ? H_CURRENT : H_LOCKED;
    const sil = hull(ringAt(P, ring, 0).concat(ringAt(P, ring, hRest)));
    const el = solid(g);
    if (p.finished || p.current) el.sil.classList.add("hi");
    return {
      p, ring, inner, hRest, sil, el,
      cx: (p.col + 0.5) * CELL, cy: (p.row + 0.5) * CELL,
      sp: spring(hRest, { eps: 0.04 }), drawn: NaN,
    };
  });
  const byCell = new Map(cols.map((c) => [`${c.p.col},${c.p.row}`, c]));
  const currentCol = cols.find((c) => c.p.current) ?? null;
  let selectedCol = currentCol;
  if (selected) {
    const match = cols.find((c) => c.p.label === selected);
    if (match) selectedCol = match;
  }
  if (onSelect && selectedCol) onSelect(selectedCol.p.label);

  // The 3 × 3 mark rides the hovered pillar, or the selected one, painted
  // just after its pillar so nearer pillars occlude it.
  const mark = mk("g", {}, g), dots = [];
  for (let k = 0; k < 9; k++) {
    dots.push(flatDot(mark, C, 0.55, k === 4 ? "dot" : "dot m"));
  }
  let markCol = null;

  function drawMark() {
    const target = pointerTarget || selectedCol;
    if (!target) { mark.setAttribute("display", "none"); return; }
    mark.removeAttribute("display");
    if (target !== markCol) { markCol = target; target.el.g.after(mark); }
    const h = Math.max(0.4, target.sp.x);
    for (let k = 0; k < 9; k++) {
      place(dots[k], P(
        target.cx + ((k % 3) - 1) * 2.5,
        target.cy + (Math.floor(k / 3) - 1) * 2.5,
        h,
      ));
    }
  }

  function drawCol(c) {
    const h = Math.max(0.4, c.sp.x);
    if (h === c.drawn) return;
    c.drawn = h;
    put(c.el, prism(P, front, c.ring, c.inner, 0, h));
  }

  function sweepTargets(u) {
    const x = -SWEEP_PAD + (EXT + SWEEP_PAD * 2) * u;
    const y = -SWEEP_PAD + (DEPTH + SWEEP_PAD * 2) * u;
    for (const c of cols) {
      const dx = c.cx - x, dy = c.cy - y;
      c.sp.t = c.hRest + SWEEP_PEAK * falloff(Math.hypot(dx, dy) / (SWEEP_RADIUS * CELL));
    }
  }

  if (flourish) {
    sweep = { t: 0 };
    sweepTargets(0);
  }

  const B = register(stage, (dt) => {
    let moving = !!sweep;
    if (sweep) {
      sweep.t += dt * 1e3;
      const u = Math.min(1, sweep.t / SWEEP_MS);
      sweepTargets(u);
      if (u >= 1) {
        sweep = null;
        for (const c of cols) c.sp.t = c.hRest;
      }
    }
    for (const c of cols) {
      if (stepS(c.sp, dt)) moving = true;
      drawCol(c);
    }
    drawMark();
    if (intro && !sweep && !moving) {
      intro = false;
      if (pointerPt) {
        over = unproj(C, pointerPt[0], pointerPt[1], 0);
        retarget();
        moving = true;
      }
    }
    return moving;
  });
  bag.add(B.unregister);
  if (flourish) B.wake();

  function targetAt(pt, ground) {
    if (pt) {
      for (let k = cols.length - 1; k >= 0; k--) {
        if (inHull(cols[k].sil, pt[0], pt[1])) return cols[k];
      }
    }
    if (ground) {
      const col = Math.floor(ground[0] / CELL), row = Math.floor(ground[1] / CELL);
      if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
        const c = byCell.get(`${col},${row}`);
        if (c) return c;
      }
    }
    return null;
  }

  function retarget() {
    for (const c of cols) {
      if (!over) { c.sp.t = c.hRest; continue; }
      const dx = c.cx - over[0], dy = c.cy - over[1];
      c.sp.t = c.hRest + PEAK * falloff(Math.hypot(dx, dy) / (radius * CELL));
    }
    pointerTarget = targetAt(pointerPt, over);
    read.textContent = pointerTarget ? pointerTarget.p.label : "rest";
    B.wake();
  }

  read.textContent = "rest";
  const track = (pt) => {
    const p = frame
      ? [pt[0], frame.top + pt[1] * (frame.height / 320)]
      : pt;
    pointerPt = p;
    const ground = unproj(C, p[0], p[1], 0);
    if (intro) {
      pointerTarget = targetAt(pointerPt, ground);
      B.wake();
      return;
    }
    over = ground;
    retarget();
  };
  bag.add(pointer(stage, {
    move: track,
    down: (pt) => {
      track(pt);
      if (pointerTarget && pointerTarget !== selectedCol) {
        selectedCol = pointerTarget;
        if (onSelect) onSelect(selectedCol.p.label);
        B.wake();
      }
    },
    leave: () => {
      pointerPt = null;
      if (intro) {
        pointerTarget = null;
        B.wake();
        return;
      }
      over = null;
      retarget();
    },
  }));
  bag.add(() => svg.replaceChildren());

  return {
    set: (v) => { radius = clamp(v, 0.5, 10); if (over) retarget(); },
    destroy: bag.dispose,
  };
}

const terrain = {
  name: "terrain",
  means: "A square terrain of lesson Units: completed Units stand tall, the current Unit is medium, locked ones are low stumps.",
  rules: [1, 3, 5, 6, 9],
  range: [2, 3, 4],
  tour: [[150, 140], [250, 150], [200, 200], null],
  mount,
};

export default terrain;
export { terrain };
