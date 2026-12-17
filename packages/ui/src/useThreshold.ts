import { useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS as settings, decide, lookbackStart, passUntil, programState, soon, type Decision, type FeedId, type LocalStore, type Pull, type WorldId } from "@sill/core";
import { RECENT_SCENES, pickScene, season, timeOfDay } from "@sill/scenes";
import { PROGRAM, type ProgramDay } from "./program-days";
import { SCENES, type Scene } from "./scenes";

export type Phase = "loading" | "allowed" | "pausing" | "ready" | "wave" | "changed" | "world" | "small" | "opened";

/** One visit to the Threshold: decides, records the attempt once, runs the pause. Slow or failing storage still shows the pause. */
export function useThreshold(feed: FeedId, store: LocalStore) {
  const started = useRef(false);
  const [scene, setScene] = useState<Scene>(SCENES[0]);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [left, setLeft] = useState(settings.pauseSeconds);
  const [today, setToday] = useState<ProgramDay>();
  const [world, setWorld] = useState<WorldId>();

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void (async () => {
      const now = Date.now();
      const [events, history] = await Promise.all([soon(store.list(lookbackStart(now, settings))), soon(store.getSceneHistory())]);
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

  const enterWorld = (id: WorldId) => {
    if (phase !== "changed") return;
    setWorld(id);
    setPhase("world");
  };

  /** Resolves once the world is stored, or has failed to be. */
  const finishWorld = async () => {
    if (phase === "world" && world) await store.append({ type: "world_done", world, at: Date.now() }).catch(() => undefined);
  };

  const leaveWorld = () => {
    if (phase === "world") setPhase("changed");
  };

  const waveStart = useRef(0);
  const rideWave = () => {
    if (phase !== "pausing" && phase !== "ready") return;
    waveStart.current = performance.now();
    setPhase("wave");
  };

  /** Time spent with the wave counts towards the pause. */
  const leaveWave = () => {
    if (phase !== "wave") return;
    const rest = Math.max(0, left - Math.floor((performance.now() - waveStart.current) / 1000));
    setLeft(rest);
    setPhase(rest > 0 ? "pausing" : "ready");
  };

  const finishing = useRef(false);
  const finishWave = async (pull: Pull | undefined, then: "small" | "open") => {
    if (phase !== "wave" || finishing.current) return;
    finishing.current = true;
    const at = Date.now();
    store.append(pull ? { type: "wave_done", at, pull } : { type: "wave_done", at }).catch(() => undefined);
    if (then === "open") return open();
    setPhase("small");
    store.append({ type: "changed_mind", feed, at }).catch(() => undefined);
    setToday(PROGRAM[programState((await soon(store.list(0))) ?? [], at).day - 1]);
  };

  const openAnyway = () => {
    if (phase === "ready") void open();
  };

  const opening = useRef(false);
  /** The pass is stored before "opened" so that whoever opens the feed next already sees it. */
  const open = async () => {
    if (opening.current) return;
    opening.current = true;
    const at = Date.now();
    await soon(store.append({ type: "opened_anyway", feed, at, passUntil: passUntil(at, settings) }));
    setPhase("opened");
  };

  const total = decision?.action === "pause" ? decision.seconds : settings.pauseSeconds;
  return { scene, decision, phase, left, total, today, world, passMinutes: settings.passMinutes, changeMind, openAnyway, rideWave, leaveWave, finishWave, enterWorld, finishWorld, leaveWorld };
}
