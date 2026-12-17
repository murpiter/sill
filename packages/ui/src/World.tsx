import { useEffect, useMemo, useRef, useState } from "react";
import { soon } from "@sill/core";
import { SceneCanvas } from "./SceneCanvas";
import { singleClick } from "./singleClick";
import type { World as WorldData } from "./worlds";

interface Props {
  world: WorldData;
  /** The last step is done; called once. Resolves when it is stored. */
  onDone: () => Promise<void>;
  /** Back from the first step, or closed at the end. */
  onLeave: () => void;
}

/** A small world in steps, at the person's own pace; the painting warms as they go. */
export function World({ world, onDone, onLeave }: Props) {
  const [since] = useState(() => performance.now());
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 32));
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const heading = useRef<HTMLParagraphElement>(null);
  const last = world.steps.length - 1;
  const current = world.steps[step];
  const painting = useMemo(() => ({ ...world.painting, layers: world.layers(last === 0 ? 1 : step / last) }), [world, step, last]);
  const saved = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => heading.current?.focus(), [step, done]);

  const next = () => {
    if (step < last) return setStep(step + 1);
    setDone(true);
    saved.current = onDone();
  };

  return (
    <main className="threshold world">
      <SceneCanvas scene={painting} since={since} seed={seed} />
      <section className="panel">
        {done ? (
          <>
            <p className="line" ref={heading} tabIndex={-1}>You’re here. And so is the world.</p>
            <p className="sub">{world.keepsake}</p>
            <div className="actions">
              <button className="primary" onClick={singleClick(onLeave)}>Close</button>
              <a
                className="quiet button"
                href="?"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  singleClick(() => void soon(saved.current).then(() => location.replace("?")))(e);
                }}
              >
                See your 30 days
              </a>
            </div>
          </>
        ) : (
          current && (
            <>
              <div className="tag">
                <span>{world.title}</span>
                <span className="dots" role="img" aria-label={`Step ${step + 1} of ${world.steps.length}`}>
                  {world.steps.map((_, i) => <span key={i} className={i <= step ? "on" : ""} />)}
                </span>
              </div>
              <p className="line" ref={heading} tabIndex={-1}>{current.title}</p>
              <p className="sub">{current.text}</p>
              <div className="row">
                <button className="quiet" onClick={singleClick(() => (step === 0 ? onLeave() : setStep(step - 1)))}>Back</button>
                <button className="primary" onClick={singleClick(next)}>{step === last ? "Done" : "Next"}</button>
              </div>
            </>
          )
        )}
      </section>
    </main>
  );
}
