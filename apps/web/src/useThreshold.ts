import { useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS as settings, decide, lookbackStart, passUntil, type Decision, type FeedId, type LocalStore } from "@sill/core";
import { pickScene, season, timeOfDay } from "@sill/scenes";
import { SCENES, type Scene } from "./scenes";

const HISTORY_SIZE = 12;

export type Phase = "loading" | "allowed" | "pausing" | "ready" | "changed" | "opened";

/** One visit to the Threshold: decides, records the attempt once, runs the pause. Storage failures still show the pause. */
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
      const d = decide(await store.list(lookbackStart(now, settings)), feed, now, settings);
      setDecision(d);
      if (d.action === "allow") return setPhase("allowed");

      const attempt = store.append({ type: "attempt", feed, at: now }).catch(() => undefined);
      const history = await store.getSceneHistory().catch(() => []);
      const date = new Date(now);
      const next = pickScene(SCENES, { time: timeOfDay(date), season: season(date), history, random: Math.random }) ?? SCENES[0];
      setScene(next);
      setLeft(d.seconds);
      await Promise.all([attempt, store.setSceneHistory([...history, next.id].slice(-HISTORY_SIZE))]);
    })()
      .catch(() => undefined)
      .finally(() => setPhase((p) => (p === "loading" ? "pausing" : p)));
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

  const openAnyway = async () => {
    if (phase !== "ready") return;
    setPhase("opened");
    const at = Date.now();
    await store.append({ type: "opened_anyway", feed, at, passUntil: passUntil(at, settings) }).catch(() => undefined);
  };

  const total = decision?.action === "pause" ? decision.seconds : settings.pauseSeconds;
  return { scene, decision, phase, left, total, passMinutes: settings.passMinutes, changeMind, openAnyway };
}
