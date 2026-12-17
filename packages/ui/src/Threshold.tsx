import { useEffect, useRef, useState } from "react";
import type { FeedId, LocalStore } from "@sill/core";
import { SceneCanvas } from "./SceneCanvas";
import { singleClick } from "./singleClick";
import { useThreshold } from "./useThreshold";
import { Wave } from "./Wave";
import { World } from "./World";
import { WORLDS_BY_ID } from "./worlds";

interface Props {
  feed: FeedId;
  store: LocalStore;
  /** Called once the feed may open: a pass is active or the person chose to open it. */
  onProceed?: () => void;
}

export function Threshold({ feed, store, onProceed }: Props) {
  const { scene, decision, phase, left, total, today, world, passMinutes, changeMind, openAnyway, rideWave, leaveWave, finishWave, enterWorld, finishWorld, leaveWorld } =
    useThreshold(feed, store);
  /** Hides the worlds on offer: chosen "just sit", or back from a finished world. */
  const [resting, setResting] = useState(false);
  const after = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (phase === "changed") after.current?.focus();
  }, [phase, resting]);
  const proceeded = useRef(false);

  useEffect(() => {
    if ((phase === "allowed" || phase === "opened") && !proceeded.current) {
      proceeded.current = true;
      onProceed?.();
    }
  }, [phase, onProceed]);

  if (phase === "wave") return <Wave feed={feed} onFinish={(pull, then) => void finishWave(pull, then)} onLeave={leaveWave} />;
  if (phase === "world" && world) {
    return (
      <World
        world={WORLDS_BY_ID[world]}
        onDone={() => {
          setResting(true);
          return finishWorld();
        }}
        onLeave={leaveWorld}
      />
    );
  }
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
        {phase === "changed" && (
          <>
            <p className="line" ref={after} tabIndex={-1}>{scene.after}</p>
            {!resting && (
              <>
                <p className="sub">Want to do something instead of the feed?</p>
                <div className="worlds">
                  {Object.values(WORLDS_BY_ID).map((w) => (
                    <button key={w.id} className="world-choice" onClick={singleClick(() => enterWorld(w.id))}>
                      <span className="seal" style={{ background: w.seal }} aria-hidden="true" />
                      <span><b>{w.title}</b><small>{w.takes}</small></span>
                    </button>
                  ))}
                </div>
                <button className="quiet" onClick={singleClick(() => setResting(true))}>Just sit for a while</button>
              </>
            )}
          </>
        )}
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
