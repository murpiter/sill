import { DEFAULT_SETTINGS, type FeedId, type LocalStore } from "@sill/core";
import { useThreshold } from "./useThreshold";

export function Threshold({ feed, store }: { feed: FeedId; store: LocalStore }) {
  const { scene, decision, phase, left, changeMind, openAnyway } = useThreshold(feed, store);

  if (phase === "loading") return <main className="threshold" aria-busy="true" />;
  if (phase === "allowed") {
    return (
      <main className="threshold">
        <section className="panel"><p className="line">Go gently. Your time with {feed} is still open.</p></section>
      </main>
    );
  }

  const total = decision?.action === "pause" ? decision.seconds : DEFAULT_SETTINGS.pauseSeconds;

  return (
    <main className="threshold">
      <figure className="scene"><img src={scene.image} alt={scene.alt} /></figure>
      <section className="panel" aria-live="polite">
        {phase === "changed" && <p className="line">Good choice. The crow nods and settles back on its branch.</p>}
        {phase === "opened" && <p className="line">Go gently. I’ll tap on the window in {DEFAULT_SETTINGS.passMinutes} minutes.</p>}
        {(phase === "pausing" || phase === "ready") && (
          <>
            <p className="line">{scene.line}</p>
            {decision?.action === "pause" && decision.offerWave && (
              <p className="sub">The pull is strong today. Want to ride it out together for a minute?</p>
            )}
            <div className="breath" role="progressbar" aria-label="Pause" aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - left}>
              <span style={{ transform: `scaleX(${1 - left / total})` }} />
            </div>
            <div className="actions">
              <button className="primary" onClick={changeMind}>I changed my mind</button>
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
