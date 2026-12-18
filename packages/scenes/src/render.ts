import { LIGHT, SWAY, breathPhase, flicker, makeDrops, makeFlakes, stepDrops, stepFlakes, type Layer, type Point, type Rgb } from "./layers";
import type { TimeOfDay } from "./time";

type Ctx = CanvasRenderingContext2D;
type Draw = (x: Ctx, w: number, h: number, t: number, dt: number) => void;

function glow(x: Ctx, w: number, h: number, [cx, cy]: Point, radius: number, [r, g, b]: Rgb, a: number) {
  const R = radius * w;
  const grad = x.createRadialGradient(cx * w, cy * h, 0, cx * w, cy * h, R);
  grad.addColorStop(0, `rgba(${r},${g},${b},${a})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.globalCompositeOperation = "lighter";
  x.fillStyle = grad;
  x.fillRect(cx * w - R, cy * h - R, 2 * R, 2 * R);
  x.globalCompositeOperation = "source-over";
}

function layer(l: Layer, random: () => number): Draw {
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
      return (x, w, h, t) => glow(x, w, h, l.at, l.radius, l.color, l.strength * flicker(t, seed));
    }
    case "mist":
      return (x, w, h, t) =>
        l.rows.forEach((y, i) => glow(x, w, h, [((t * (0.008 + i * 0.004)) % 1.6) - 0.3, y], 0.35, [245, 242, 235], 0.22));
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
          glow(x, w, h, [f.x + Math.sin(t * 0.3 + f.s) * 0.03, f.y + Math.cos(t * 0.4 + f.s) * 0.03], 0.01, [255, 230, 150], a);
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
  }
}

export interface Stage {
  /** Draws one frame; `t` is seconds since the scene started. */
  frame(t: number): void;
}

/** A painting with a slow camera drift that its living layers move with, and the light of the hour. */
export function createStage(x: Ctx, painting: CanvasImageSource, layers: readonly Layer[], time: TimeOfDay, random = Math.random): Stage {
  const draws = layers.map((l) => layer(l, random));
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
