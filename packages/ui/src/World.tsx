import { useEffect, useMemo, useRef, useState } from "react";
import { SceneCanvas } from "./SceneCanvas";
import type { World as WorldData } from "./worlds";

interface Props {
  world: WorldData;
  /** The last step is done; called once. */
  onDone: () => void;
  /** Back from the first step, or closed at the end. */
  onLeave: () => void;
}

/** A small world in steps, at the person's own pace; the painting warms as they go. */
export function World({ world, onDone, onLeave }: Props) {
  const [since] = useState(() => performance.now());
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLParagraphElement>(null);
  const last = world.steps.length - 1;
  const current = world.steps[step];
  const shown = done ? last : step;
  const painting = useMemo(() => world.painting(shown), [world, shown]);

  useEffect(() => heading.current?.focus(), [step, done]);

  const next = () => {
    if (step < last) return setStep(step + 1);
    setDone(true);
    onDone();
  };

  return (
    <main className="threshold world">
      <SceneCanvas scene={painting} since={since} />
      <section className="panel">
        {done ? (
          <>
            <p className="line" ref={heading} tabIndex={-1}>You’re here. And so is the world.</p>
            <p className="sub">{world.keepsake}</p>
            <div className="actions">
              <button className="primary" onClick={onLeave}>Close</button>
              <a className="quiet button" href="?">See your 30 days</a>
            </div>
          </>
        ) : (
          current && (
            <>
              <div className="tag">
                <span>{world.title}</span>
                <span className="dots" role="img" aria-label={`Step ${step + 1} of ${world.steps.length}`}>
                  {world.steps.map((s, i) => <span key={s.title} className={i <= step ? "on" : ""} />)}
                </span>
              </div>
              <p className="line" ref={heading} tabIndex={-1}>{current.title}</p>
              <p className="sub">{current.text}</p>
              <div className="row">
                <button className="quiet" onClick={() => (step === 0 ? onLeave() : setStep(step - 1))}>Back</button>
                <button className="primary" onClick={next}>{step === last ? "Done" : "Next"}</button>
              </div>
            </>
          )
        )}
      </section>
    </main>
  );
}
