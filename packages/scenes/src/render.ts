import { LIGHT, SWAY, breathPhase, flicker, makeDrops, makeFlakes, stepDrops, stepFlakes, type Layer, type Point, type Rgb, type Spot } from "./layers";
import { grove } from "./bamboo";
import { POLES, crossarm, wireAt } from "./call";
import { shownAt } from "./motion";
import { inkTree, type Bud, type Dab } from "./inkTree";
import type { Season, TimeOfDay } from "./time";

type Ctx = CanvasRenderingContext2D;
const INK = "rgb(22,21,18)";
type Draw = (x: Ctx, w: number, h: number, t: number, dt: number) => void;

/** A soft round light at `px, py` in pixels; it adds light by default, or tints like ink on paper. */
function glow(x: Ctx, px: number, py: number, R: number, [r, g, b]: Rgb, a: number, blend: GlobalCompositeOperation = "lighter") {
  const grad = x.createRadialGradient(px, py, 0, px, py, R);
  grad.addColorStop(0, `rgba(${r},${g},${b},${a})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.globalAlpha = 1;
  x.globalCompositeOperation = blend;
  x.fillStyle = grad;
  x.fillRect(px - R, py - R, 2 * R, 2 * R);
  x.globalCompositeOperation = "source-over";
}

/** Seconds the newest part of an ink drawing takes to appear. */
export const INK_SECONDS = 2.6;

const BUDS: Record<Season, readonly [Rgb, Rgb]> = {
  winter: [[176, 42, 38], [200, 70, 60]],
  spring: [[226, 170, 170], [240, 200, 196]],
  summer: [[60, 72, 58], [92, 104, 80]],
  autumn: [[178, 120, 52], [150, 80, 40]],
};

/** Draws the dabs that appear as their part grows from `from` to `to`. */
function dabs(x: Ctx, list: readonly Dab[], h: number, from: number, to: number) {
  x.fillStyle = INK;
  for (const d of list) {
    if (d.at > to || (d.at <= from && from > 0)) continue;
    x.globalAlpha = d.ink * 0.55;
    x.beginPath();
    x.arc(d.x * h, d.y * h, Math.max(0.6, d.r * h), 0, Math.PI * 2);
    x.fill();
  }
}

/** An outer stroke and a lighter core, like a loaded brush: width and ink of each. */
const BRUSH = [[1, 0.72], [0.55, 0.36]] as const;

/** A tapered stalk segment between two points. */
function segment(x: Ctx, [x0, y0]: Point, [x1, y1]: Point, w0: number, w1: number, ink = 1) {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l];
  for (const [k, alpha] of BRUSH) {
    x.globalAlpha = alpha * ink;
    x.beginPath();
    x.moveTo(x0 + (nx * w0 * k) / 2, y0 + (ny * w0 * k) / 2);
    x.quadraticCurveTo((x0 + x1) / 2 + nx * w0 * 0.42 * k, (y0 + y1) / 2 + ny * w0 * 0.42 * k, x1 + (nx * w1 * k) / 2, y1 + (ny * w1 * k) / 2);
    x.lineTo(x1 - (nx * w1 * k) / 2, y1 - (ny * w1 * k) / 2);
    x.quadraticCurveTo((x0 + x1) / 2 - nx * w0 * 0.42 * k, (y0 + y1) / 2 - ny * w0 * 0.42 * k, x0 - (nx * w0 * k) / 2, y0 - (ny * w0 * k) / 2);
    x.fill();
  }
}

function bambooLeaf(x: Ctx, [px, py]: Point, angle: number, length: number, ink: number) {
  const [dx, dy] = [Math.cos(angle) * length, Math.sin(angle) * length];
  x.globalAlpha = ink;
  x.beginPath();
  x.moveTo(px, py);
  x.quadraticCurveTo(px + dx * 0.5 - dy * 0.18, py + dy * 0.5 + dx * 0.18, px + dx, py + dy);
  x.quadraticCurveTo(px + dx * 0.5 + dy * 0.12, py + dy * 0.5 - dx * 0.12, px, py);
  x.fill();
}

const WIRE_LIGHTS = 5;
const GRASS = [[1.1, 0.86], [1.18, 0.855], [1.21, 0.85], [1.5, 0.6]] as const;

const WARM: Rgb = [255, 190, 110];

/** A small warm light with a halo. */
function lamp(x: Ctx, px: number, py: number, h: number, a: number) {
  if (a <= 0) return;
  glow(x, px, py, 0.02 * h, WARM, 0.7 * a, "source-over");
  x.globalAlpha = 0.9 * a;
  x.fillStyle = "#f2b766";
  x.beginPath();
  x.arc(px, py, 0.0035 * h, 0, Math.PI * 2);
  x.fill();
}

/** A small house in ink standing at `foot`, `size` tall, its window lit by `lit` 0..1. */
function house(x: Ctx, h: number, [fx, fy]: Spot, size: number, lit: number) {
  const at = (dx: number, dy: number): Point => [(fx + dx * size) * h, (fy - dy * size) * h];
  const roof = 0.012 * (size / 0.1) * h;
  x.fillStyle = INK;
  segment(x, at(-0.62, 0.55), at(0, 0.95), roof, roof / 2, 0.8);
  segment(x, at(0, 0.95), at(0.62, 0.55), roof / 2, roof, 0.8);
  for (const side of [-0.5, 0.5]) segment(x, at(side, 0.5), at(side, 0), 0.007 * h, 0.008 * h, 0.65);
  const [wx, wy] = at(-0.14, 0.42);
  const [ww, wh] = [0.28 * size * h, 0.22 * size * h];
  x.globalAlpha = 0.85;
  x.fillRect(wx, wy, ww, wh);
  if (lit <= 0) return;
  x.globalAlpha = lit;
  x.fillStyle = "#f2b766";
  x.fillRect(wx + ww * 0.12, wy + wh * 0.14, ww * 0.76, wh * 0.72);
  glow(x, wx + ww / 2, wy + wh / 2, 0.6 * size * h, WARM, 0.42 * lit, "source-over");
}

/** A thin new moon, `a` 0..1 risen. */
function moon(x: Ctx, h: number, a: number) {
  const [mx, my, r] = [1.2 * h, 0.2 * h, 0.035 * h];
  x.save();
  x.beginPath();
  x.arc(mx, my, r, 0, Math.PI * 2);
  x.clip();
  x.globalAlpha = 0.75 * a;
  x.beginPath();
  x.rect(mx - 2 * r, my - 2 * r, 4 * r, 4 * r);
  x.arc(mx + 0.45 * r, my - 0.28 * r, 0.94 * r, 0, Math.PI * 2);
  x.fill("evenodd");
  x.restore();
}

/** An off-screen picture to keep finished drawing in. */
const surface = (w: number, h: number) =>
  typeof OffscreenCanvas === "undefined" ? Object.assign(document.createElement("canvas"), { width: w, height: h }) : new OffscreenCanvas(w, h);

function drawBud(x: Ctx, bud: Bud, h: number, color: string, blossom: boolean) {
  const [bx, by, br] = [bud.x * h, bud.y * h, bud.r * h];
  x.globalAlpha = 0.75;
  x.fillStyle = color;
  if (!blossom) {
    x.beginPath();
    x.ellipse(bx, by, br * 1.3, br * 0.7, bud.tint * 3, 0, Math.PI * 2);
    x.fill();
    return;
  }
  for (let j = 0; j < 5; j++) {
    const angle = j * 1.256 + bud.tint;
    x.beginPath();
    x.arc(bx + Math.cos(angle) * br * 0.7, by + Math.sin(angle) * br * 0.7, br * 0.55, 0, Math.PI * 2);
    x.fill();
  }
  x.globalAlpha = 0.8;
  x.fillStyle = "rgb(42,26,20)";
  x.beginPath();
  x.arc(bx, by, Math.max(0.6, br * 0.18), 0, Math.PI * 2);
  x.fill();
}

function seal(x: Ctx, h: number) {
  const s = 0.075 * h;
  const [sx, sy] = [1.36 * h, 0.68 * h];
  x.globalAlpha = 0.85;
  x.fillStyle = "rgb(168,50,44)";
  x.fillRect(sx, sy, s, s);
  x.globalAlpha = 1;
  x.strokeStyle = "rgb(239,230,212)";
  x.lineWidth = s * 0.08;
  x.strokeRect(sx + s * 0.24, sy + s * 0.18, s * 0.52, s * 0.5);
  x.beginPath();
  x.moveTo(sx + s * 0.5, sy + s * 0.18);
  x.lineTo(sx + s * 0.5, sy + s * 0.68);
  x.moveTo(sx + s * 0.14, sy + s * 0.8);
  x.lineTo(sx + s * 0.86, sy + s * 0.8);
  x.stroke();
}

function layer(l: Layer, random: () => number, still: boolean): Draw {
  switch (l.kind) {
    case "snow": {
      const flakes = makeFlakes(l.count, random);
      return (x, w, h, t, dt) => {
        stepFlakes(flakes, dt, random);
        x.fillStyle = "rgb(240,244,250)";
        for (const f of flakes) {
          x.globalAlpha = 0.3 + f.size * 0.6;
          x.beginPath();
          x.arc((f.x + Math.sin(t * 0.6 + f.phase) * SWAY) * w, f.y * h, (f.size * 2.4 * w) / 900, 0, Math.PI * 2);
          x.fill();
        }
        x.globalAlpha = 1;
      };
    }
    case "steam": {
      const seeds = Array.from({ length: 24 }, (_, i) => ({ offset: (i / 24) * 6, phase: random() * 6 }));
      const [sx, sy] = l.at;
      const strength = l.strength ?? 1;
      return (x, w, h, t) => {
        x.fillStyle = "rgb(243,238,228)";
        for (const s of seeds) {
          const a = ((t + s.offset) % 6) / 6;
          x.globalAlpha = Math.sin(a * Math.PI) * 0.16 * strength;
          x.beginPath();
          const px = sx + Math.sin(a * 5 + s.phase + t * 0.4) * 0.02 * a;
          x.ellipse(px * w, (sy - a * 0.24) * h, (0.008 + a * 0.02) * w, (0.012 + a * 0.02) * w, 0, 0, Math.PI * 2);
          x.fill();
        }
        x.globalAlpha = 1;
      };
    }
    case "glow": {
      const seed = random() * 6;
      return (x, w, h, t) => glow(x, l.at[0] * w, l.at[1] * h, l.radius * w, l.color, l.strength * flicker(t, seed));
    }
    case "mist":
      return (x, w, h, t) =>
        l.rows.forEach((y, i) => glow(x, (((t * (0.008 + i * 0.004)) % 1.6) - 0.3) * w, y * h, 0.35 * w, [245, 242, 235], 0.22));
    case "glints": {
      const [x0, y0, x1, y1] = l.area;
      const pts = Array.from({ length: l.count }, () => ({ x: x0 + random() * (x1 - x0), y: y0 + random() * (y1 - y0), s: random() * 9 }));
      return (x, w, h, t) => {
        x.fillStyle = "rgb(255,244,214)";
        for (const p of pts) {
          x.globalAlpha = Math.max(0, Math.sin(t * 1.7 + p.s * 4)) * 0.7;
          x.fillRect(p.x * w, p.y * h, w / 500, w / 1400);
        }
        x.globalAlpha = 1;
      };
    }
    case "fireflies": {
      const [x0, y0, x1, y1] = l.area;
      const flies = Array.from({ length: l.count }, () => ({ x: x0 + random() * (x1 - x0), y: y0 + random() * (y1 - y0), s: random() * 9 }));
      return (x, w, h, t) => {
        for (const f of flies) {
          const a = 0.2 + 0.3 * Math.max(0, Math.sin(t * 1.3 + f.s));
          glow(x, (f.x + Math.sin(t * 0.3 + f.s) * 0.03) * w, (f.y + Math.cos(t * 0.4 + f.s) * 0.03) * h, 0.01 * w, [255, 230, 150], a);
        }
      };
    }
    case "breath":
      return (x, w, h, t) => {
        const p = breathPhase(t);
        const crest = (l.low + (l.high - l.low) * p) * h;
        const band = x.createLinearGradient(0, crest - h * 0.08, 0, crest + h * 0.05);
        band.addColorStop(0, "rgba(235,232,222,0)");
        band.addColorStop(0.6, `rgba(235,232,222,${0.1 + p * 0.12})`);
        band.addColorStop(1, "rgba(235,232,222,0)");
        x.fillStyle = band;
        x.fillRect(0, crest - h * 0.08, w, h * 0.13);
      };
    case "rain": {
      const [x0, y0, x1, y1] = l.area;
      const drops = makeDrops(l.count, random);
      return (x, w, h, _t, dt) => {
        stepDrops(drops, dt, random);
        x.save();
        x.beginPath();
        x.rect(x0 * w, y0 * h, (x1 - x0) * w, (y1 - y0) * h);
        x.clip();
        if (l.hole) {
          const [cx, cy, rx, ry] = l.hole;
          x.beginPath();
          x.rect(0, 0, w, h);
          x.ellipse(cx * w, cy * h, rx * w, ry * h, 0, 0, Math.PI * 2);
          x.clip("evenodd");
        }
        x.strokeStyle = "rgba(214,224,232,0.32)";
        x.lineWidth = Math.max(1, w / 1100);
        x.beginPath();
        for (const d of drops) {
          const px = (x0 + d.x * (x1 - x0)) * w;
          const py = (y0 + d.y * (y1 - y0)) * h;
          x.moveTo(px, py);
          x.lineTo(px - w * 0.004, py + h * 0.035);
        }
        x.stroke();
        x.restore();
      };
    }
    case "ripples": {
      const [x0, y0, x1, y1] = l.area;
      const rings = Array.from({ length: l.count }, () => ({ x: random(), y: random(), age: random() }));
      return (x, w, h, _t, dt) => {
        x.save();
        x.lineWidth = Math.max(1, w / 1400);
        for (const r of rings) {
          r.age += dt * 0.7;
          if (r.age > 1) Object.assign(r, { x: random(), y: random(), age: 0 });
          x.strokeStyle = `rgba(225,232,236,${(1 - r.age) * 0.35})`;
          x.beginPath();
          x.ellipse((x0 + r.x * (x1 - x0)) * w, (y0 + r.y * (y1 - y0)) * h, w * 0.012 * r.age + 1, h * 0.006 * r.age + 1, 0, 0, Math.PI * 2);
          x.stroke();
        }
        x.restore();
      };
    }
    case "inkTree": {
      const tree = inkTree(random);
      const strokes = [tree.ground, tree.trunk, tree.branches];
      const [a, b] = BUDS[l.season].map(([r, g, bl]) => `rgb(${r},${g},${bl})`) as [string, string];
      const blossoms = l.season === "winter" || l.season === "spring";
      /** Adds what appears as the drawing moves from `from` to `to`, where part n grows between n - 1 and n. */
      const paint = (x: Ctx, h: number, from: number, to: number) => {
        const span = (part: number) => [from, to].map((v) => Math.min(1, Math.max(0, v - part + 1))) as [number, number];
        x.save();
        strokes.forEach((list, i) => {
          const [f, t] = span(i + 1);
          if (t > f) dabs(x, list, h, f, t);
        });
        const [f, t] = span(4).map((v) => Math.round(tree.buds.length * v));
        for (const bud of tree.buds.slice(f, t)) drawBud(x, bud, h, bud.tint < 0.5 ? a : b, blossoms);
        if (span(5)[1] === 1 && span(5)[0] < 1) seal(x, h);
        x.restore();
      };
      let start: number | undefined;
      let cache: { w: number; h: number; ctx: Ctx | null; image: CanvasImageSource; drawn: number } | undefined;
      return (x, w, h, t) => {
        start ??= t;
        const reached = l.parts - 1 + (still ? 1 : Math.min(1, (t - start) / INK_SECONDS));
        if (cache?.w !== w || cache.h !== h) {
          const image = surface(w, h);
          cache = { w, h, ctx: image.getContext("2d") as Ctx | null, image, drawn: 0 };
        }
        if (cache.ctx && reached > cache.drawn) paint(cache.ctx, h, cache.drawn, reached);
        cache.drawn = Math.max(cache.drawn, reached);
        x.drawImage(cache.image, 0, 0);
      };
    }
    case "call":
      return (x, _w, h, t) => {
        const now = still ? l.to : shownAt(l, t);
        x.save();
        x.fillStyle = INK;
        x.strokeStyle = INK;
        segment(x, [0.86 * h, 0.86 * h], [1.53 * h, 0.85 * h], 0.012 * h, 0.003 * h, 0.75);
        x.globalAlpha = 0.4;
        x.lineWidth = 0.005 * h;
        x.beginPath();
        x.moveTo(1.12 * h, 0.86 * h);
        x.bezierCurveTo(1.24 * h, 0.84 * h, 1.3 * h, 0.6 * h, 1.42 * h, 0.6 * h);
        x.lineTo(1.53 * h, 0.6 * h);
        x.stroke();
        for (const [gx, gy] of GRASS) {
          segment(x, [gx * h, gy * h], [(gx - 0.006) * h, (gy - 0.025) * h], 0.003 * h, 0.0008 * h, 0.7);
          segment(x, [(gx + 0.004) * h, gy * h], [(gx + 0.01) * h, (gy - 0.02) * h], 0.003 * h, 0.0008 * h, 0.6);
        }
        if (now.moon > 0.01) moon(x, h, now.moon);
        for (const pole of POLES) {
          const [[px, py], [ax, ay]] = [pole, crossarm(pole)];
          segment(x, [px * h, py * h], [(px + 0.002) * h, (ay - 0.01) * h], 0.008 * h, 0.005 * h);
          segment(x, [(ax - 0.025) * h, (ay + 0.0015) * h], [(ax + 0.025) * h, (ay - 0.0015) * h], 0.004 * h, 0.004 * h, 0.9);
        }
        x.globalAlpha = 0.6;
        x.lineWidth = 0.0022 * h;
        x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const [wx, wy] = wireAt(i / 40);
          if (i === 0) x.moveTo(wx * h, wy * h);
          else x.lineTo(wx * h, wy * h);
        }
        x.stroke();
        house(x, h, [0.95, 0.86], 0.14, now.mine);
        house(x, h, [1.47, 0.6], 0.08, now.theirs);
        for (const [amount, away] of [[now.out, true], [now.back, false]] as const) {
          for (let i = 0; i < WIRE_LIGHTS; i++) {
            const shown = Math.min(1, Math.max(0, amount * WIRE_LIGHTS - i));
            if (shown === 0) continue;
            const run = still ? (i + 0.25) / WIRE_LIGHTS : (t * 0.12 + i / WIRE_LIGHTS) % 1;
            const [wx, wy] = wireAt(away ? run : 1 - run);
            lamp(x, wx * h, (wy - 0.004) * h, h, still ? 1 : shown * Math.sin(run * Math.PI));
          }
        }
        x.restore();
      };
    case "bamboo": {
      const stalks = grove(random);
      return (x, _w, h, t) => {
        const pose = still ? l.to : shownAt(l, t);
        const sway = still ? 0 : (breathPhase(t) - 0.5) * 0.024;
        x.save();
        x.fillStyle = INK;
        x.strokeStyle = INK;
        for (const s of stalks) {
          let [ax, ay] = [s.root[0] * h, s.root[1] * h];
          let angle = -Math.PI / 2;
          const length = s.segment * (1 + pose.reach * 0.14) * h;
          const bend = pose.lean * 0.03 + pose.fold * 0.035 + sway + (still ? 0 : Math.sin(t * 0.7 + s.phase) * 0.004);
          for (let i = 0; i < s.joints.length; i++) {
            angle += bend * (1 + i * 0.15);
            const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
            const [bx, by] = [ax + cos * length, ay + sin * length];
            const width = s.width * h * (1 - (i / s.joints.length) * 0.45);
            const [gx, gy] = [cos * length * 0.04, sin * length * 0.04];
            segment(x, [ax + gx, ay + gy], [bx - gx, by - gy], width, width * 0.9);
            x.globalAlpha = 0.9;
            x.lineWidth = width * 0.22;
            x.beginPath();
            x.moveTo(bx + sin * width * 0.65 - gx, by - cos * width * 0.65 - gy);
            x.quadraticCurveTo(bx + gx / 2, by + gy / 2, bx - sin * width * 0.65 - gx, by + cos * width * 0.65 - gy);
            x.stroke();
            for (const leaf of s.joints[i] ?? []) {
              const shake = still ? 0 : pose.flutter * Math.sin(t * 9 + leaf.phase) * 0.25 + Math.sin(t * 0.9 + leaf.phase) * 0.05;
              bambooLeaf(x, [bx, by], angle + leaf.angle + shake, leaf.length * h, leaf.ink);
            }
            [ax, ay] = [bx, by];
          }
        }
        segment(x, [0.9 * h, 0.865 * h], [1.5 * h, 0.86 * h], 0.01 * h, 0.003 * h, 0.6);
        x.restore();
      };
    }
  }
}

export interface Stage {
  /** Draws one frame; `t` is seconds since the scene started. */
  frame(t: number): void;
}

/** A painting with a slow camera drift that its living layers move with, and the light of the hour. */
export function createStage(x: Ctx, painting: CanvasImageSource, layers: readonly Layer[], time: TimeOfDay, random = Math.random, still = false): Stage {
  const draws = layers.map((l) => layer(l, random, still));
  const [r, g, b, a] = LIGHT[time];
  let last = 0;
  return {
    frame(t) {
      const dt = Math.min(Math.max(t - last, 0), 0.05);
      last = t;
      const { width: w, height: h } = x.canvas;
      const s = 1.06 + 0.03 * Math.sin(t / 14);
      x.save();
      x.translate((w - w * s) / 2 + Math.sin(t / 19) * w * 0.012, (h - h * s) / 2);
      x.scale(s, s);
      x.drawImage(painting, 0, 0, w, h);
      for (const d of draws) d(x, w, h, t, dt);
      x.restore();
      if (a > 0) {
        x.fillStyle = `rgba(${r},${g},${b},${a})`;
        x.fillRect(0, 0, w, h);
      }
    },
  };
}
