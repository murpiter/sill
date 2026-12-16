import { useCallback, useEffect, useState } from "react";
import { PROGRAM_DAYS, programState, soon, type LocalStore, type SillEvent } from "@sill/core";
import { PROGRAM } from "./program-days";

/** Thirty days of one practice and one small thing; days done fill in, missed days cost nothing. */
export function Program({ store }: { store: LocalStore }) {
  const [events, setEvents] = useState<SillEvent[]>();
  const [now, setNow] = useState(Date.now);

  const load = useCallback(async () => {
    const loaded = await soon(store.list(0));
    setNow(Date.now());
    setEvents((prev) => loaded ?? prev ?? []);
  }, [store]);

  useEffect(() => {
    void load();
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [load]);

  if (!events) return <main className="threshold" aria-busy="true" />;
  const state = programState(events, now);
  const today = PROGRAM[state.day - 1];

  const finish = () => {
    const done: SillEvent = { type: "day_done", at: Date.now() };
    setNow(done.at);
    setEvents((prev) => [...(prev ?? []), done]);
    store.append(done).catch(() => undefined);
  };

  return (
    <main className="threshold program">
      <section className="panel">
        <p className="line">{state.finished ? "Thirty days, done" : `Day ${state.day}`}</p>
        <ol className="path" aria-label={`${state.done} of ${PROGRAM_DAYS} days done`}>
          {Array.from({ length: PROGRAM_DAYS }, (_, i) => (
            <li key={i} className={i < state.done ? "done" : i === state.done ? "today" : ""} />
          ))}
        </ol>
        <p className="sub">Missed days don’t erase anything. We just carry on from where you are.</p>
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
