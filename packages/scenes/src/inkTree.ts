/** A position in units of the painting's height; a 16:9 painting is 16/9 wide. */
export type Spot = readonly [x: number, y: number];

/** One dab of the brush: position and radius in units of the painting's height, ink 0..1, and `at`, when it is drawn as its part grows (0..1). */
export interface Dab {
  x: number;
  y: number;
  r: number;
  ink: number;
  at: number;
}

/** A blossom or leaf: position and size in units of the height, `tint` 0..1 picks between two colours. */
export interface Bud {
  x: number;
  y: number;
  r: number;
  tint: number;
}

export interface InkTree {
  ground: Dab[];
  trunk: Dab[];
  branches: Dab[];
  buds: Bud[];
}

/** Where the tree stands. */
const TREE_ROOT: Spot = [1.2, 0.83];

const curve = ([x0, y0]: Spot, [cx, cy]: Spot, [x1, y1]: Spot, n = 24): Spot[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const m = 1 - t;
    return [m * m * x0 + 2 * m * t * cx + t * t * x1, m * m * y0 + 2 * m * t * cy + t * t * y1];
  });

/** Dabs along `pts`, drawn between `from` and `to` of their part's growth. */
function stroke(random: () => number, pts: Spot[], w0: number, w1: number, ink: number, from = 0, to = 1): Dab[] {
  const segments = pts.slice(1).map((b, i) => [pts[i] ?? b, b] as const);
  const len = segments.reduce((sum, [[ax, ay], [bx, by]]) => sum + Math.hypot(bx - ax, by - ay), 0);
  const n = Math.max(8, Math.round(len * 900));
  const dabs: Dab[] = [];
  for (let k = 0; k <= n; k++) {
    const along = k / n;
    const f = along * segments.length;
    const i = Math.min(segments.length - 1, Math.floor(f));
    const segment = segments[i];
    const w = (w0 + (w1 - w0) * along) * (0.85 + random() * 0.3);
    if (!segment || (along > 0.6 && random() < (along - 0.6) * 1.6)) continue;
    const [[ax, ay], [bx, by]] = segment;
    const jitter = () => (random() - 0.5) * w * 0.3;
    dabs.push({ x: ax + (bx - ax) * (f - i) + jitter(), y: ay + (by - ay) * (f - i) + jitter(), r: w / 2, ink: ink * (0.55 + random() * 0.45), at: from + (to - from) * along });
  }
  return dabs;
}

const BRANCH_DEPTH = 2;

/** A tree in ink, a little different for every sequence of `random`. */
export function inkTree(random: () => number): InkTree {
  const [gx, gy] = TREE_ROOT;
  const grass = Array.from({ length: 7 }, () => {
    const x = gx - 0.26 + random() * 0.52;
    return stroke(random, [[x, gy], [x + (random() - 0.5) * 0.02, gy - 0.03 - random() * 0.02]], 0.004, 0.001, 0.6);
  });
  const ground = [...stroke(random, curve([gx - 0.3, gy], [gx, gy - 0.03], [gx + 0.3, gy + 0.005]), 0.012, 0.004, 0.8), ...grass.flat()];

  const lean = (random() - 0.5) * 0.12;
  const top: Spot = [gx + lean, 0.42];
  const spine = curve([gx, gy], [gx - lean * 0.6, 0.6], top);
  const trunk = [
    ...stroke(random, spine.slice(1), 0.042, 0.016, 0.95),
    ...stroke(random, curve([gx + 0.012, gy - 0.01], [gx - lean * 0.4 + 0.01, 0.62], [top[0] + 0.006, top[1] + 0.06]), 0.018, 0.006, 0.5),
  ];

  const branches: Dab[] = [];
  const tips: Spot[] = [];
  const grow = (from: Spot, angle: number, len: number, width: number, depth: number) => {
    const end: Spot = [from[0] + Math.cos(angle) * len, from[1] + Math.sin(angle) * len];
    const bend: Spot = [(from[0] + end[0]) / 2 + (random() - 0.5) * len * 0.35, (from[1] + end[1]) / 2 + (random() - 0.5) * len * 0.35];
    const level = BRANCH_DEPTH - depth;
    branches.push(...stroke(random, curve(from, bend, end, 16), width, width * 0.35, 0.9, level / (BRANCH_DEPTH + 1), (level + 1) / (BRANCH_DEPTH + 1)));
    tips.push(end);
    if (depth === 0) return;
    const forks = random() < 0.5 ? 3 : 2;
    for (let i = 0; i < forks; i++) grow(end, angle + (random() - 0.5) * 1.1, len * (0.55 + random() * 0.2), width * 0.55, depth - 1);
  };
  for (const [along, angle, len] of [[0.55, -2.35, 0.14], [0.62, -0.75, 0.14], [0.78, -2.05, 0.11], [0.82, -1, 0.11], [1, -1.6, 0.1]] as const) {
    const from = spine[Math.round(along * (spine.length - 1))];
    if (from) grow(from, angle + (random() - 0.5) * 0.3, len, 0.018, BRANCH_DEPTH);
  }

  const buds = tips.flatMap(([x, y]) =>
    Array.from({ length: 1 + Math.floor(random() * 3) }, () => ({ x: x + (random() - 0.5) * 0.06, y: y + (random() - 0.5) * 0.05, r: 0.005 + random() * 0.005, tint: random() })),
  );
  return { ground, trunk, branches, buds };
}
