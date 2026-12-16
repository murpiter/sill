import { useCallback, useEffect, useState } from "react";
import { PROGRAM_DAYS, programState, soon, type LocalStore, type ProgramState } from "@sill/core";
import { PROGRAM } from "./program-days";

/** Thirty days of one practice and one small thing; days done fill in, missed days cost nothing. */
export function Program({ store }: { store: LocalStore }) {
  const [state, setState] = useState<ProgramState>();

  const load = useCallback(async () => {
    setState(programState((await soon(store.list(0))) ?? [], Date.now()));
  }, [store]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!state) return <main className="threshold" aria-busy="true" />;
  const today = PROGRAM[state.day - 1];
  const done = state.day - 1 + (state.finished ? 1 : 0);

  const finish = async () => {
    await soon(store.append({ type: "day_done", day: state.day, at: Date.now() }));
    await load();
  };

  return (
    <main className="threshold program">
      <section className="panel">
        <p className="line">{state.finished ? "Thirty days, done" : `Day ${state.day}`}</p>
        <ol className="path" aria-label={`${done} of ${PROGRAM_DAYS} days done`}>
          {Array.from({ length: PROGRAM_DAYS }, (_, i) => (
            <li key={i} className={i < done ? "done" : i === done ? "today" : ""} />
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
          <button className="primary" onClick={() => void finish()} disabled={state.doneToday}>
            {state.doneToday ? "Done for today. See you tomorrow" : "Done for today"}
          </button>
        )}
      </section>
    </main>
  );
}
