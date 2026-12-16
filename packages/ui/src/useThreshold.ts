import { useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS as settings, decide, lookbackStart, passUntil, type Decision, type FeedId, type LocalStore } from "@sill/core";
import { RECENT_SCENES, pickScene, season, timeOfDay } from "@sill/scenes";
import { SCENES, type Scene } from "./scenes";

const READ_TIMEOUT_MS = 500;

/** Resolves to null if the read fails or takes too long. */
function read<T>(p: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((r) => (timer = setTimeout(() => r(null), READ_TIMEOUT_MS)));
  return Promise.race([p.catch(() => null), timeout]).finally(() => clearTimeout(timer));
}

export type Phase = "loading" | "allowed" | "pausing" | "ready" | "changed" | "opened";

/** One visit to the Threshold: decides, records the attempt once, runs the pause. Slow or failing storage still shows the pause. */
export function useThreshold(feed: FeedId, store: LocalStore) {
  const started = useRef(false);
  const [scene, setScene] = useState<Scene>(SCENES[0]);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [left, setLeft] = useState(settings.pauseSeconds);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const now = Date.now();
      const [events, history] = await Promise.all([read(store.list(lookbackStart(now, settings))), read(store.getSceneHistory())]);
      const d = decide(events ?? [], feed, now, settings);
      setDecision(d);
      if (d.action === "allow") return setPhase("allowed");

      const date = new Date(now);
      const next = pickScene(SCENES, { time: timeOfDay(date), season: season(date), history: history ?? [], random: Math.random }) ?? SCENES[0];
      setScene(next);
      setLeft(d.seconds);
      setPhase("pausing");
      store.append({ type: "attempt", feed, at: now }).catch(() => undefined);
      if (history) store.setSceneHistory([...history, next.id].slice(-RECENT_SCENES)).catch(() => undefined);
    })();
  }, [feed, store]);

  useEffect(() => {
    if (phase !== "pausing") return;
    if (left <= 0) return setPhase("ready");
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, phase]);

  const changeMind = async () => {
    if (phase !== "pausing" && phase !== "ready") return;
    setPhase("changed");
    await store.append({ type: "changed_mind", feed, at: Date.now() }).catch(() => undefined);
  };

  const opening = useRef(false);
  /** The pass is stored before "opened" so that whoever opens the feed next already sees it. */
  const openAnyway = async () => {
    if (phase !== "ready" || opening.current) return;
    opening.current = true;
    const at = Date.now();
    await store.append({ type: "opened_anyway", feed, at, passUntil: passUntil(at, settings) }).catch(() => undefined);
    setPhase("opened");
  };

  const total = decision?.action === "pause" ? decision.seconds : settings.pauseSeconds;
  return { scene, decision, phase, left, total, passMinutes: settings.passMinutes, changeMind, openAnyway };
}
