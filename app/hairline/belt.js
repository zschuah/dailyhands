import { HL } from "./kernel.js";

/**
 * Belt: a block on the left sends word envelopes through a slot, along a belt
 * and into an open tray while the pointer is over the figure. One pass; the
 * belt runs down and stops when the pointer leaves or the words run out.
 */
const {
  Cam, clamp, disposer, facing, fit, mk, open, pointer, poly, prism, proj, put,
  rad, seg, solid, spring, stepS, register,
} = HL;

const T = 16, W = 48, BH = 7, BW = 17, GAP = 30, X0 = W - 11, XE = W + 96, LIFT = 1.2;
const TX0 = XE + 3, TX1 = XE + 47, TY = 24, RIM = 5, KEEP = 5, HOP = 560;
const RANGE = [30, 45, 60];
const DEFAULT_WORDS = ["Deaf", "How", "Light (Colour)", "Where"];
const BODY = HL.rrect(-10, -14, 10, 14, 2, 4).map((q) => [q.u, q.v]);
const FLAP = [[-8.6, -12.6], [2.4, 0], [-8.6, 12.6]];
const HAND = [[-0.9,-25],[0.7,-24.9],[2.1,-23.5],[9.4,-8.2],[11.2,-4.9],[13.2,-2.2],[13.6,-2.4],[14.1,-5.7],[14.8,-8.2],[15.9,-10.5],[16.9,-11.7],[18,-12.5],[19.1,-13.1],[20.7,-13.2],[21.9,-12.6],[22.7,-11.4],[22.6,-9.1],[21.2,-3.5],[20.7,-0.8],[20.6,3],[21,6.3],[20.9,10.3],[20.5,12.6],[19.6,15.8],[18.8,17.4],[17.6,19.1],[15.1,21.5],[13.1,22.9],[11.4,23.8],[8,24.9],[4.4,25],[2.2,24.5],[-1.2,23],[-3.7,21.2],[-7.1,17.8],[-11.8,11.8],[-21.4,1.4],[-22.3,0.2],[-22.7,-0.6],[-22.5,-2.2],[-21.8,-3],[-20.8,-3.5],[-19.6,-3.3],[-16.7,-1.1],[-9.1,5.3],[-8.5,5.3],[-8.1,4.7],[-9.1,3.1],[-18.1,-8.4],[-20,-11.3],[-20.3,-11.9],[-20.3,-12.9],[-19.9,-13.7],[-19.3,-14.4],[-18,-14.9],[-16.8,-14.6],[-15.6,-13.5],[-4.3,-0.5],[-3.8,-0.5],[-3.5,-0.8],[-3.3,-1.1],[-3.5,-1.6],[-9.8,-12.7],[-13.2,-19.3],[-13.5,-20.3],[-13,-21.7],[-12.2,-22.4],[-11.1,-22.9],[-9.7,-22.8],[-8.6,-21.9],[2.1,-4.5],[2.7,-3.9],[3.2,-4.1],[3.3,-4.8],[-2.9,-21.8],[-2.9,-23.1],[-2.5,-23.9],[-1.7,-24.6]];
const ARCS = [[[11.9,-24.8],[11.5,-19.1],[14,-13.5]],[[10.1,-27],[13.5,-21.3],[14.2,-15.7]],[[-22.8,4.6],[-20.1,10.1],[-19.9,15.3]],[[-23.1,7.1],[-21.3,12.7],[-18,17.9]]];

/** A rounded footprint as a ring of samples {u, v, nu, nv}, smooth at the corners. */
function rr(x0, y0, x1, y1, r, n = 16) {
  const out = [];
  for (const [cu, cv, a0] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180], [x1 - r, y0 + r, 270]])
    for (let k = 0; k <= n; k++) {
      const a = rad(a0 + (90 * k) / n), c = Math.cos(a), s = Math.sin(a);
      out.push({ u: cu + r * c, v: cv + r * s, nu: c, nv: s });
    }
  return out;
}

function mount({ stage, svg, read, words = DEFAULT_WORDS, onWord }, value) {
  const bag = disposer();
  let speed = value;
  const C = Cam(45, 0.5, 1.55);
  fit(C, [
    [W, W, 0], [-W, -W, T + 4], [W, -W, 0], [-W, W, 0],
    [TX1, -TY, 0], [TX1, TY, 0], [TX0, -TY, RIM],
  ], 200, 160);
  const P = proj(C), front = facing(C);
  const ring = (r, z) => r.map((q) => P(q.u, q.v, z));
  const frontRun = (r) => {
    const n = r.length, f = r.map(front);
    let s = f.findIndex((v, i) => v && !f[(i + n - 1) % n]);
    if (s < 0) return r;
    const o = [];
    for (let k = 0; k < n && f[(s + k) % n]; k++) o.push(r[(s + k) % n]);
    return o;
  };

  const g = mk("g", {}, svg);

  // the block: a rounded slab, its inset panel and a raised waving-hand mark
  const block = mk("g", {}, g);
  put(solid(block), prism(P, front, rr(-W, -W, W, W, 14), rr(-W + 2.5, -W + 2.5, W - 2.5, W - 2.5, 11.5), 0, T));
  mk("path", { class: "nf lo", d: poly(ring(rr(-W + 10, -W + 10, W - 10, W - 10, 8), T)) }, block);
  ARCS.forEach(([a, b, c]) => mk("path", { class: "nf sil", d: open(Array.from({ length: 11 }, (_, i) => { const t = i / 10, u = 1 - t; return P(u*u*a[0]+2*u*t*b[0]+t*t*c[0], u*u*a[1]+2*u*t*b[1]+t*t*c[1], T + 0.05); })) }, block));
  const RH = 4, base = HAND.map(([x, y]) => P(x, y, T)), top = HAND.map(([x, y]) => P(x, y, T + RH)), up = top[0][1] - base[0][1];
  const area = base.reduce((a, p, i) => { const q = base[(i + 1) % base.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0);
  const faces = base.map((p, i) => { const q = base[(i + 1) % base.length], ex = q[0] - p[0]; return (area > 0 ? ex : -ex) > 0; });
  let walls = "", turns = "";
  base.forEach((p, i) => { const j = (i + 1) % base.length, q = base[j];
    if (faces[i]) walls += poly([p, q, [q[0], q[1] + up], [p[0], p[1] + up]]);
    if (faces[i] !== faces[(i + base.length - 1) % base.length]) turns += seg(p, top[i]);
  });
  mk("path", { class: "sil", d: poly(base) }, block);
  mk("path", { class: "fo", d: walls }, block);
  mk("path", { class: "sil nf", d: turns }, block);
  const hand = mk("path", { class: "sil hi", d: poly(top) }, block);

  // the slot at the block's front and the belt that runs from it to the tray
  mk("path", { class: "sil", d: poly([[-BW - 3, 0], [BW + 3, 0], [BW + 3, BH + 4], [-BW - 3, BH + 4]].map(([y, z]) => P(W, y, z))) }, block);
  mk("path", { class: "lo", d: seg(P(W, -BW - 1, BH + 2), P(W, BW + 1, BH + 2)) }, block);
  const belt = mk("g", {}, g);
  put(solid(belt), prism(P, front, rr(W, -BW, XE, BW, 3, 4), null, 0, BH));
  const slats = Array.from({ length: Math.ceil((XE - W) / 12) + 1 }, () => mk("path", { class: "lo" }, belt));
  const onBelt = mk("g", {}, g);

  // the tray: an open box whose near walls are drawn again over what lies in it
  const tray = mk("g", {}, g);
  const outer = rr(TX0, -TY, TX1, TY, 5), inner = rr(TX0 + 3, -TY + 3, TX1 - 3, TY - 3, 2.5);
  put(solid(tray), prism(P, front, outer, null, 0, RIM));
  mk("path", { class: "nf lo", d: poly(ring(inner, RIM)) }, tray);
  const inTray = mk("g", {}, g);
  const lip = mk("g", {}, g), of = frontRun(outer), inf = frontRun(inner);
  mk("path", { class: "fo", d: poly([...ring(of, 0), ...ring(of, RIM).reverse()]) + poly([...ring(of, RIM), ...ring(inf, RIM).reverse()]) }, lip);
  mk("path", { class: "sil nf", d: open(ring(of, 0)) + seg(ring(of, 0)[0], ring(of, RIM)[0]) + seg(ring(of, 0)[of.length - 1], ring(of, RIM)[of.length - 1]) + open(ring(of, RIM)) }, lip);
  mk("path", { class: "nf lo", d: open(ring(inf, RIM)) }, lip);

  /** An envelope: its lift, body and flap seam, drawn at (x, y, z) turned by h. */
  const envelope = (parent) => {
    const grp = mk("g", {}, parent);
    return { grp, under: mk("path", { class: "lo" }, grp), body: mk("path", { class: "sil" }, grp), flap: mk("path", { class: "nf lo" }, grp) };
  };
  function paint(L, x, y, z, h, slot) {
    const c = Math.cos(h), s = Math.sin(h), at = (pts) => pts.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]);
    const hide = slot && x + 10 <= W;
    const on = (pts, zz) => (hide ? "" : pts.map(([px, py]) => P(slot ? Math.max(px, W) : px, py, zz)));
    L.under.setAttribute("d", hide ? "" : poly(on(at(BODY), z - LIFT)));
    L.body.setAttribute("d", hide ? "" : poly(on(at(BODY), z)));
    L.flap.setAttribute("d", hide ? "" : open(on(at(FLAP), z)));
  }

  let s = 0, nextWord = words.length ? 1 : 0, landed = 0, hover = false, done = !words.length;
  let currentWord = null;
  const vel = spring(0, { k: 30, c: 11 });
  vel.t = speed;
  const jitter = (k) => [((k * 37) % 11) - 5, ((k * 53) % 13) - 6, rad(((k * 29) % 17) - 8)];
  const riding = words.length ? [{ e: 0, word: words[0], ...envelope(onBelt) }] : [];
  const hopping = [], lying = [];

  const trayAt = (L, d, n) => {
    const [jx, jy, jh] = jitter(L.k), f = clamp(1 - d / (KEEP - 1), 0, 1);
    return [(TX0 + TX1) / 2 + jx * f, jy * f, LIFT + 0.6 + Math.max(0, Math.min(n, KEEP) - 1 - d) * 1.2, jh * f];
  };
  const settle = (L, to, k) => { L.at = L.at ? L.at.map((v, i) => v + (to[i] - v) * k) : to; return to.some((v, i) => Math.abs(v - L.at[i]) > 0.02); };
  function lit() {
    [...riding, ...hopping, ...lying].forEach((L) => L.body.classList.toggle("hi", false));
    hand.classList.toggle("hi", !hover || done);
    if (hover && !done && riding.length) riding[riding.length - 1].body.classList.toggle("hi", true);
  }

  function frame(dt, now) {
    let moving = stepS(vel, dt);
    s += vel.x * dt;
    if (!done && nextWord < words.length) {
      const last = riding[riding.length - 1];
      if (!last || s - last.e >= GAP) {
        riding.push({ e: last ? last.e + GAP : s, word: words[nextWord++], ...envelope(onBelt) });
        lit();
      }
    }
    while (riding.length && X0 + s - riding[0].e >= XE - 4) {
      const L = riding.shift();
      onBelt.removeChild(L.grp); inTray.append(L.grp);
      Object.assign(L, { k: landed++, t0: now, x0: XE - 4 });
      hopping.push(L);
    }
    const slatPh = ((s % 12) + 12) % 12;
    slats.forEach((el, k) => {
      const x = W + slatPh + k * 12, hw = (BW - 2) * clamp(Math.min(x - W, XE - x) / 8, 0, 1);
      el.setAttribute("d", hw > 0.3 ? seg(P(x, -hw, BH), P(x, hw, BH)) : "");
    });
    riding.forEach((L) => paint(L, X0 + s - L.e, 0, BH + LIFT, 0, true));
    hopping.slice().forEach((L) => {
      const p = clamp((now - L.t0) / HOP, 0, 1), e = p * p * (3 - 2 * p), [tx, ty, tz, th] = trayAt(L, 0, lying.length + 1);
      L.at = [L.x0 + (tx - L.x0) * e, ty * e, BH + LIFT + (tz - BH - LIFT) * e + 7 * Math.sin(Math.PI * e), th * e];
      if (p < 1) { moving = true; return; }
      hopping.splice(hopping.indexOf(L), 1);
      lying.push(L);
      if (lying.length > KEEP) lying.shift().grp.remove();
      currentWord = L.word;
      if (onWord) onWord(L.word);
      read.textContent = hover ? L.word : "rest";
    });
    const n = lying.length, k = 1 - Math.exp(-dt * 7);
    lying.forEach((L, i) => { if (settle(L, trayAt(L, n - 1 - i, n), k)) moving = true; });
    [...hopping, ...lying].forEach((L) => paint(L, L.at[0], L.at[1], L.at[2], L.at[3], false));
    if (!done && nextWord >= words.length && !riding.length && !hopping.length) {
      done = true;
      vel.t = 0;
      lit();
    }
    if (!done) moving = true;
    return moving;
  }

  read.textContent = "rest";
  const B = register(stage, frame);
  bag.add(B.unregister);

  function run(on) {
    if (on === hover) return;
    hover = on;
    read.textContent = on ? (currentWord || "running") : "rest";
    lit();
  }
  bag.add(pointer(stage, { move: () => run(true), leave: () => run(false) }));
  bag.add(() => svg.replaceChildren());
  lit();

  return {
    set: (v) => { speed = v; vel.t = v; if (!done) B.wake(); },
    destroy: bag.dispose,
  };
}

const belt = {
  name: "belt",
  means: "A block sends word envelopes along a belt into a tray, one pass at a time.",
  rules: [4, 6, 7, 8, 9],
  range: [30, 45, 60],
  tour: [[120, 150], [220, 170], [300, 190], null],
  mount,
};

export default belt;
export { belt };
