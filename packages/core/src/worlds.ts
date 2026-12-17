import type { SillEvent, WorldId } from "./events";

/** What each finished world left on the sill, in the order first earned. */
export function keepsakes(events: readonly SillEvent[]): [WorldId, number][] {
  const counts = new Map<WorldId, number>();
  for (const e of events) if (e.type === "world_done") counts.set(e.world, (counts.get(e.world) ?? 0) + 1);
  return [...counts];
}
