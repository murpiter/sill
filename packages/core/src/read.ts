const READ_TIMEOUT_MS = 500;

/** Resolves to null if the read fails or takes too long, so a stuck store never blocks the pause. */
export function readSoon<T>(p: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((r) => (timer = setTimeout(() => r(null), READ_TIMEOUT_MS)));
  return Promise.race([p.catch(() => null), timeout]).finally(() => clearTimeout(timer));
}
