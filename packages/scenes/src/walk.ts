import { INK, LIT, RED, WARM, dot, glow, segment, type Ctx } from "./ink";
import type { Point } from "./layers";

/** How far a walk to the corner has come, each 0..1: the open door, steps out, the corner lamp, steps back, and the birds. */
export type Walk = {
  door: number;
  out: number;
  lamp: number;
  back: number;
  birds: number;
};

export const INDOORS: Walk = { door: 0, out: 0, lamp: 0, back: 0, birds: 0 };

/** The middle of the path and its width there, `p` 0 at your door to 1 at the corner, in units of the height. */
export function pathAt(p: number): readonly [x: number, y: number, width: number] {
  const q = 1 - p;
  return [q * q * 1.0 + 2 * q * p * 1.24 + p * p * 1.33, q * q * 0.87 + 2 * q * p * 0.84 + p * p * 0.645, 0.085 * (1 - p * 0.72)];
}

const STEPS = 14;
const LAMP: Point = [1.393, 0.432];
const EAVE: Point = [1.43, 0.465];
const CROW: Point = [1.462, 0.432];

/** A street from your door to a corner with a lamp, drawn in ink; leaves, berries and pebbles fall differently for every sequence of `random`. */
export function walkDrawing(random: () => number) {
  const leaves = Array.from({ length: 46 }, () => ({ angle: random() * Math.PI * 2, r: Math.sqrt(random()), size: random(), ink: random() }));
  const berries = Array.from({ length: 7 }, () => ({ angle: random() * Math.PI * 2, r: Math.sqrt(random()) }));
  const pebbles = Array.from({ length: 16 }, () => ({ p: random(), side: random() < 0.5 ? -1 : 1, rx: random(), ry: random() }));
  const stems = Array.from({ length: 10 }, () => random());

  return (x: Ctx, h: number, t: number, walk: Walk, still: boolean) => {
    const at = (px: number, py: number): Point => [px * h, py * h];
    const line = (x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, ink = 1) => segment(x, at(x0, y0), at(x1, y1), w0 * h, w1 * h, ink);
    const dab = (px: number, py: number, r: number, a: number, color?: string) => dot(x, px * h, py * h, r * h, a, color);
    const light = (px: number, py: number, r: number, a: number) => glow(x, px * h, py * h, r * h, WARM, a, "source-over");
    x.save();
    x.fillStyle = INK;
    x.strokeStyle = INK;

    line(0.88, 0.86, 0.88, 0.6, 0.012, 0.01, 1.1);
    line(0.95, 0.86, 0.95, 0.62, 0.01, 0.009, 1);
    line(0.87, 0.6, 0.96, 0.62, 0.01, 0.01, 1.1);
    line(0.885, 0.866, 0.945, 0.866, 0.006, 0.006, 0.75);
    if (walk.door > 0) {
      light(0.915, 0.74, 0.05, 0.4 * walk.door);
      x.globalAlpha = 0.5 * walk.door;
      x.fillStyle = LIT;
      x.fillRect(0.9 * h, 0.64 * h, 0.04 * h, 0.2 * h);
      x.fillStyle = INK;
    }
    line(0.962, 0.655, 0.975, 0.655, 0.003, 0.003, 1.1);
    dab(0.975, 0.665, 0.005, 0.8);
    dab(0.975, 0.667, 0.0025, 0.3 + 0.6 * walk.door, LIT);
    if (walk.door > 0) light(0.975, 0.667, 0.03, 0.4 * walk.door);

    [[0.968, 1], [0.992, 0.8]].forEach(([px = 0, k = 1], n) => {
      const top = 0.86 - 0.03 * k;
      line(px - 0.011 * k, top, px + 0.011 * k, top, 0.004, 0.004, 1.1);
      line(px - 0.008 * k, 0.86, px + 0.008 * k, 0.86, 0.004, 0.004, 1);
      line(px - 0.011 * k, top, px - 0.008 * k, 0.86, 0.003, 0.003, 1);
      line(px + 0.011 * k, top, px + 0.008 * k, 0.86, 0.003, 0.003, 1);
      for (let j = 0; j < 5; j++) {
        const angle = -Math.PI / 2 + (j - 2) * 0.35;
        const length = 0.03 * k * (0.7 + (stems[n * 5 + j] ?? 0) * 0.4);
        line(px, top, px + Math.cos(angle) * length, top + Math.sin(angle) * length, 0.0035, 0.001, 1);
      }
      for (let j = 0; j < 3; j++) {
        const angle = -Math.PI / 2 + (j - 1) * 0.5;
        dab(px + Math.cos(angle) * 0.032 * k, top + Math.sin(angle) * 0.032 * k, 0.0045 * k, 0.85, RED);
      }
    });

    for (let i = 0; i < 11; i++) {
      const [fx, base] = [1.0 + i * 0.026, 0.7 - i * 0.004];
      line(fx, base, fx, base - 0.045, 0.004, 0.003, 0.85);
      dab(fx, base - 0.047, 0.002, 0.6);
    }
    for (const dy of [0.012, 0.032]) line(1.0, 0.7 - dy, 1.26, 0.66 - dy, 0.0025, 0.0025, 0.65);

    line(1.15, 0.67, 1.155, 0.5, 0.012, 0.007, 1);
    line(1.153, 0.56, 1.12, 0.5, 0.006, 0.003, 1);
    line(1.154, 0.54, 1.19, 0.48, 0.006, 0.003, 1);
    line(1.155, 0.5, 1.15, 0.44, 0.005, 0.002, 1);
    for (const l of leaves) dab(1.155 + Math.cos(l.angle) * l.r * 0.078, 0.47 + Math.sin(l.angle) * l.r * 0.052, 0.006 + l.size * 0.006, 0.18 + l.ink * 0.22);
    for (const b of berries) dab(1.155 + Math.cos(b.angle) * b.r * 0.06, 0.47 + Math.sin(b.angle) * b.r * 0.04, 0.004, 0.75, RED);

    x.globalAlpha = 0.45;
    x.lineWidth = 0.004 * h;
    for (const side of [-1, 1]) {
      x.beginPath();
      for (let i = 0; i <= 30; i++) {
        const [px, py, width] = pathAt(i / 30);
        const [sx, sy] = at(px + side * width * 0.5, py + side * width * 0.12);
        if (i === 0) x.moveTo(sx, sy);
        else x.lineTo(sx, sy);
      }
      x.stroke();
    }
    for (const s of pebbles) {
      const [px, py, width] = pathAt(s.p);
      x.globalAlpha = 0.35;
      x.beginPath();
      x.ellipse((px + s.side * width * 0.62) * h, (py + s.side * width * 0.15) * h, (0.004 + s.rx * 0.004) * h, (0.0025 + s.ry * 0.002) * h, 0, 0, Math.PI * 2);
      x.fill();
    }

    line(0.86, 0.86, 1.0, 0.865, 0.008, 0.004, 0.7);
    line(1.33, 0.645, 1.53, 0.64, 0.007, 0.003, 0.7);
    line(1.42, 0.64, 1.42, 0.47, 0.009, 0.008, 1);
    line(1.4, 0.48, 1.53, 0.4, 0.011, 0.006, 1.1);
    line(1.505, 0.415, 1.505, 0.38, 0.012, 0.011, 1.1);
    for (let j = 0; j < 4; j++) {
      const age = ((still ? 0 : t * 0.08) + j * 0.25) % 1;
      glow(x, (1.505 + Math.sin(age * 5 + j) * 0.012) * h, (0.37 - age * 0.12) * h, (0.01 + age * 0.02) * h, [22, 21, 18], 0.16 * (1 - age), "source-over");
    }
    x.globalAlpha = 0.8;
    x.fillRect(1.455 * h, 0.53 * h, 0.03 * h, 0.035 * h);
    if (walk.lamp > 0) {
      x.globalAlpha = 0.8 * walk.lamp;
      x.fillStyle = LIT;
      x.fillRect(1.459 * h, 0.535 * h, 0.022 * h, 0.025 * h);
      x.fillStyle = INK;
    }
    crow(x, at(...CROW), 0.011 * h);

    line(1.36, 0.645, 1.365, 0.42, 0.007, 0.004, 1.1);
    line(1.365, 0.42, 1.395, 0.415, 0.004, 0.003, 1.1);
    const [lx, ly] = at(...LAMP);
    x.globalAlpha = 0.8;
    x.beginPath();
    x.moveTo(lx - 0.008 * h, ly);
    x.lineTo(lx + 0.008 * h, ly);
    x.lineTo(lx, ly - 0.012 * h);
    x.fill();
    if (walk.lamp > 0) {
      light(LAMP[0], LAMP[1] + 0.006, 0.08, 0.45 * walk.lamp);
      dot(x, lx, ly + 0.004 * h, 0.004 * h, walk.lamp, LIT);
    }

    const garland = (p: number): Point => [LAMP[0] + (EAVE[0] - LAMP[0]) * p, LAMP[1] - 0.014 + (EAVE[1] - LAMP[1] + 0.014) * p + 0.03 * p * (1 - p)];
    x.globalAlpha = 0.4;
    x.lineWidth = 0.0015 * h;
    x.beginPath();
    for (let i = 0; i <= 8; i++) {
      const [gx, gy] = at(...garland(i / 8));
      if (i === 0) x.moveTo(gx, gy);
      else x.lineTo(gx, gy);
    }
    x.stroke();
    for (let i = 1; i < 8; i++) {
      const [gx, gy] = garland(i / 8);
      dab(gx, gy, 0.0028, 0.35);
      if (walk.lamp > 0) {
        dab(gx, gy, 0.0028, 0.95 * walk.lamp, LIT);
        light(gx, gy, 0.012, 0.5 * walk.lamp);
      }
    }

    for (const [amount, out] of [[walk.out, true], [walk.back, false]] as const) {
      for (let i = 0; i < STEPS; i++) {
        const shown = Math.min(1, Math.max(0, amount * STEPS - i));
        if (shown === 0) continue;
        const p = (i + 0.5) / STEPS;
        const [px, py, width] = pathAt(out ? p : 1 - p);
        const off = (out ? 0.18 : -0.18) * width + (i % 2 ? 0.06 : -0.06) * width;
        const size = width * 0.09 * h;
        x.globalAlpha = 0.55 * shown;
        x.beginPath();
        x.ellipse((px + off) * h, (py + off * 0.24) * h, size * 0.55, size, -0.9, 0, Math.PI * 2);
        x.fill();
      }
    }

    if (walk.birds > 0.01) {
      x.globalAlpha = 0.7 * walk.birds;
      x.lineWidth = 0.003 * h;
      for (const [bx, by, k] of [[1.12, 0.25, 1], [1.18, 0.22, 0.8]] as const) {
        const flap = still ? 0.5 : (Math.sin(t * 3 + bx * 9) + 1) / 2;
        const [cx, cy] = at(bx + (still ? 0 : Math.sin(t * 0.2) * 0.01), by);
        const s = 0.018 * h * k;
        x.beginPath();
        x.moveTo(cx - s, cy - s * 0.3 * flap);
        x.quadraticCurveTo(cx - s * 0.4, cy - s * 0.5, cx, cy);
        x.quadraticCurveTo(cx + s * 0.4, cy - s * 0.5, cx + s, cy - s * 0.3 * flap);
        x.stroke();
      }
    }
    x.restore();
  };
}

/** The crow from the sill, sitting with its red scarf, `s` its size in pixels. */
function crow(x: Ctx, [cx, cy]: Point, s: number) {
  x.globalAlpha = 0.9;
  x.beginPath();
  x.ellipse(cx, cy - s * 0.9, s * 0.75, s * 1.05, -0.25, 0, Math.PI * 2);
  x.fill();
  x.beginPath();
  x.arc(cx - s * 0.25, cy - s * 2.05, s * 0.5, 0, Math.PI * 2);
  x.fill();
  x.beginPath();
  x.moveTo(cx - s * 0.7, cy - s * 2.1);
  x.lineTo(cx - s * 1.25, cy - s * 1.95);
  x.lineTo(cx - s * 0.7, cy - s * 1.85);
  x.moveTo(cx + s * 0.4, cy - s * 0.2);
  x.lineTo(cx + s * 1.2, cy + s * 0.3);
  x.lineTo(cx + s * 0.5, cy + s * 0.1);
  x.fill();
  x.globalAlpha = 0.95;
  x.fillStyle = RED;
  x.beginPath();
  x.ellipse(cx - s * 0.2, cy - s * 1.55, s * 0.55, s * 0.22, -0.2, 0, Math.PI * 2);
  x.fill();
  x.fillRect(cx - s * 0.05, cy - s * 1.55, s * 0.22, s * 0.7);
  x.fillStyle = INK;
}
