import { useEffect, useRef } from "react";
import type { FeedId, LocalStore } from "@sill/core";
import { SceneCanvas } from "./SceneCanvas";
import { useThreshold } from "./useThreshold";
import { Wave } from "./Wave";

interface Props {
  feed: FeedId;
  store: LocalStore;
  /** Called once the feed may open: a pass is active or the person chose to open it. */
  onProceed?: () => void;
}

export function Threshold({ feed, store, onProceed }: Props) {
  const { scene, decision, phase, left, total, today, passMinutes, changeMind, openAnyway, rideWave, leaveWave, finishWave } = useThreshold(feed, store);
  const proceeded = useRef(false);

  useEffect(() => {
    if ((phase === "allowed" || phase === "opened") && !proceeded.current) {
      proceeded.current = true;
      onProceed?.();
    }
  }, [phase, onProceed]);

  if (phase === "wave") return <Wave feed={feed} onFinish={(pull, then) => void finishWave(pull, then)} onLeave={leaveWave} />;
  if (phase === "loading") return <main className="threshold" aria-busy="true" />;
  if (phase === "allowed") {
    return (
      <main className="threshold">
        <section className="panel"><p className="line">Go gently. Your time with {feed} is still open.</p></section>
      </main>
    );
  }

  return (
    <main className="threshold">
      <SceneCanvas key={scene.id} scene={scene} />
      <section className="panel" aria-live="polite">
        {phase === "changed" && <p className="line">{scene.after}</p>}
        {phase === "small" && (
          <>
            <p className="line">Good. Something small, then.</p>
            {today && <p className="sub">{today.thing.title}: {today.thing.text}</p>}
          </>
        )}
        {phase === "opened" && <p className="line">Go gently. I’ll tap on the window in {passMinutes} minutes.</p>}
        {(phase === "pausing" || phase === "ready") && (
          <>
            <p className="line">{scene.line}</p>
            {decision?.action === "pause" && decision.offerWave && (
              <>
                <p className="sub">The pull is strong today. Want to ride it out together for a minute?</p>
                <button className="quiet" onClick={rideWave}>Ride the wave</button>
              </>
            )}
            <div className="breath" role="progressbar" aria-label="Pause" aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - left}>
              <span style={{ transform: `scaleX(${1 - left / total})` }} />
            </div>
            <div className="actions">
              <button className="primary" autoFocus onClick={changeMind}>I changed my mind</button>
              <button className="quiet" onClick={openAnyway} disabled={phase !== "ready"}>
                Open {feed} anyway{phase === "pausing" ? ` · ${left}` : ""}
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
