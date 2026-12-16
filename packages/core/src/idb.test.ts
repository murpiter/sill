import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { IdbStore } from "./idb";

describe("IdbStore", () => {
  it("filters events by time and erases events and scene history together", async () => {
    const st = new IdbStore(indexedDB, `t-${Math.random()}`);
    await st.append({ type: "attempt", feed: "tiktok", at: 30 });
    await st.append({ type: "changed_mind", feed: "tiktok", at: 10 });
    await st.setSceneHistory(["a", "b"]);
    expect((await st.list()).map((e) => e.at)).toEqual([10, 30]);
    expect((await st.list(20)).map((e) => e.type)).toEqual(["attempt"]);
    expect(await st.getSceneHistory()).toEqual(["a", "b"]);
    await st.eraseAll();
    expect(await st.list()).toEqual([]);
    expect(await st.getSceneHistory()).toEqual([]);
  });
});
