import { useCallback, useEffect, useRef, useState } from "react";
import { PROGRAM_DAYS, keepsakes, programState, soon, type LocalStore, type SillEvent } from "@sill/core";
import { WORLDS_BY_ID } from "./worlds";
import { PROGRAM } from "./program-days";

/** Thirty days of one practice and one small thing; days done fill in, missed days cost nothing. */
export function Program({ store }: { store: LocalStore }) {
  const [stored, setStored] = useState<SillEvent[]>();
  /** Days marked on this page; kept apart so a slow or failed read never takes them back. */
  const [marked, setMarked] = useState<SillEvent[]>([]);
  const [now, setNow] = useState(Date.now);
  const heading = useRef<HTMLHeadingElement>(null);

  const load = useCallback(async () => {
    const loaded = await soon(store.list(0));
    setNow(Date.now());
    setStored((prev) => loaded ?? prev ?? []);
  }, [store]);

  useEffect(() => {
    void load();
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [load]);

  useEffect(() => {
    const midnight = new Date(now).setHours(24, 0, 0, 0);
    const t = setTimeout(() => void load(), midnight - now + 1000);
    return () => clearTimeout(t);
  }, [now, load]);

  if (!stored) return <main className="threshold" aria-busy="true" />;
  const state = programState([...stored, ...marked], now);
  const today = PROGRAM[state.day - 1];
  const sill = keepsakes(stored);

  const finish = () => {
    const done: SillEvent = { type: "day_done", at: Date.now() };
    setNow(done.at);
    setMarked((prev) => [...prev, done]);
    store.append(done).catch(() => undefined);
    heading.current?.focus();
  };

  return (
    <main className="threshold">
      <section className="panel">
        <h1 className="line" ref={heading} tabIndex={-1}>{state.finished ? "Thirty days, done" : `Day ${state.day}`}</h1>
        <ol className="path" role="img" aria-label={`${state.done} of ${PROGRAM_DAYS} days done`}>
          {Array.from({ length: PROGRAM_DAYS }, (_, i) => (
            <li key={i} aria-hidden="true" className={i < state.done ? "done" : i === state.done && !state.doneToday ? "today" : ""} />
          ))}
        </ol>
        <p className="sub">Missed days don’t erase anything. We just carry on from where you are.</p>
        {sill.length > 0 && (
          <div className="sill">
            <span id="sill-label">On your sill:</span>
            <ul aria-labelledby="sill-label">
              {sill.map(([id, count]) => (
                <li key={id}>
                  <span className="seal" style={{ background: WORLDS_BY_ID[id].seal }} aria-hidden="true" />
                  {WORLDS_BY_ID[id].title}{count > 1 ? ` ×${count}` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
        {today && (
          <>
            <article className="card">
              <span className="tag">Practice · 2 minutes</span>
              <h2>{today.practice.title}</h2>
              <p className="sub">{today.practice.text}</p>
            </article>
            <article className="card">
              <span className="tag">Small thing</span>
              <h2>{today.thing.title}</h2>
              <p className="sub">{today.thing.text}</p>
            </article>
          </>
        )}
        {!state.finished && (
          <button className="primary" onClick={finish} disabled={state.doneToday}>
            {state.doneToday ? "Done for today. See you tomorrow" : "Done for today"}
          </button>
        )}
      </section>
    </main>
  );
}
