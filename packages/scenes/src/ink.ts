import type { Point, Rgb } from "./layers";

export type Ctx = CanvasRenderingContext2D;
export const INK = "rgb(22,21,18)";
export const WARM: Rgb = [255, 190, 110];
/** A lit window or lamp. */
export const LIT = "#f2b766";
/** Red ink, as in the seal and the crow's scarf. */
export const RED = "#b23a2e";

/** A soft round light at `px, py` in pixels; it adds light by default, or tints like ink on paper. The fill is left as it was. */
export function glow(x: Ctx, px: number, py: number, R: number, [r, g, b]: Rgb, a: number, blend: GlobalCompositeOperation = "lighter") {
  const grad = x.createRadialGradient(px, py, 0, px, py, R);
  grad.addColorStop(0, `rgba(${r},${g},${b},${a})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  const fill = x.fillStyle;
  x.globalAlpha = 1;
  x.globalCompositeOperation = blend;
  x.fillStyle = grad;
  x.fillRect(px - R, py - R, 2 * R, 2 * R);
  x.globalCompositeOperation = "source-over";
  x.fillStyle = fill;
}

/** An outer stroke and a lighter core, like a loaded brush: width and ink of each. */
const BRUSH = [[1, 0.72], [0.55, 0.36]] as const;

/** A tapered stalk segment between two points. */
export function segment(x: Ctx, [x0, y0]: Point, [x1, y1]: Point, w0: number, w1: number, ink = 1) {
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

/** A round dab of ink, or of `color`, at `px, py` in pixels. The fill is left as it was. */
export function dot(x: Ctx, px: number, py: number, r: number, a: number, color = INK) {
  const fill = x.fillStyle;
  x.globalAlpha = a;
  x.fillStyle = color;
  x.beginPath();
  x.arc(px, py, r, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = fill;
}
