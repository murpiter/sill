export interface Settings {
  pauseSeconds: number;
  passMinutes: number;
  waveTriggerAttempts: number;
  waveWindowMinutes: number;
}

export const DEFAULT_SETTINGS: Settings = {
  pauseSeconds: 10,
  passMinutes: 10,
  waveTriggerAttempts: 3,
  waveWindowMinutes: 15,
};

const LIMITS: Record<keyof Settings, [number, number]> = {
  pauseSeconds: [6, 30],
  passMinutes: [1, 120],
  waveTriggerAttempts: [2, 20],
  waveWindowMinutes: [1, 240],
};

export function normalizeSettings(input: Partial<Settings> = {}): Settings {
  const out = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(LIMITS) as (keyof Settings)[]) {
    const v = input[key];
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    const [lo, hi] = LIMITS[key];
    out[key] = Math.min(hi, Math.max(lo, Math.round(v)));
  }
  return out;
}
