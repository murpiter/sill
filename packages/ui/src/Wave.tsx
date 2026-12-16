import { useEffect, useState } from "react";
import { PULLS, type FeedId, type Pull } from "@sill/core";
import { BREATH_SECONDS, breathingIn } from "@sill/scenes";
import { SceneCanvas } from "./SceneCanvas";
import { WAVE_SCENE } from "./waveScene";

const CUES = [
  "A pull is like a wave. Let’s just watch it come in.",
  "Where do you feel it? Hands, chest, stomach?",
  "Nothing to do with it. It rises…",
  "…and it falls, like every wave.",
  "Give it a name, quietly: bored, tired, restless.",
  "You’re here, and you’re okay.",
];

const PULL_LABELS: Record<Pull, string> = {
  bored: "Bored",
  tired: "Tired",
  lonely: "Lonely",
  avoiding: "Putting something off",
  habit: "Habit",
  anxious: "Anxious",
};

interface Props {
  feed: FeedId;
  /** The wave has passed; `then` is what the person chose to do next. */
  onFinish: (pull: Pull | undefined, then: "small" | "open") => void;
  onLeave: () => void;
}

/** About a minute of riding the pull out, then an optional note on what pulled. */
export function Wave({ feed, onFinish, onLeave }: Props) {
  const [since] = useState(() => performance.now());
  const [seconds, setSeconds] = useState(0);
  const [pull, setPull] = useState<Pull>();
  const passed = seconds >= CUES.length * BREATH_SECONDS;

  useEffect(() => {
    if (passed) return;
    const t = setTimeout(() => setSeconds((performance.now() - since) / 1000), 250);
    return () => clearTimeout(t);
  }, [seconds, passed, since]);

  return (
    <main className="threshold">
      <SceneCanvas scene={WAVE_SCENE} since={since} />
      <section className="panel" aria-live="polite">
        {passed ? (
          <>
            <p className="line">The wave has passed. What pulled you?</p>
            <div className="chips" role="group" aria-label="What pulled you">
              {PULLS.map((p) => (
                <button key={p} className="chip" aria-pressed={pull === p} onClick={() => setPull(pull === p ? undefined : p)}>
                  {PULL_LABELS[p]}
                </button>
              ))}
            </div>
            <p className="sub">You can skip this. Your answer stays on this device.</p>
            <div className="actions">
              <button className="primary" autoFocus onClick={() => onFinish(pull, "small")}>Something small instead</button>
              <button className="quiet" onClick={() => onFinish(pull, "open")}>Open {feed} anyway</button>
            </div>
          </>
        ) : (
          <>
            <p className="line">{CUES[Math.floor(seconds / BREATH_SECONDS)]}</p>
            <p className="sub" aria-hidden="true">{breathingIn(seconds) ? "Breathe in with the wave…" : "…and out, as it settles."}</p>
            <div className="actions">
              <button className="quiet" autoFocus onClick={onLeave}>Enough, go back</button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
