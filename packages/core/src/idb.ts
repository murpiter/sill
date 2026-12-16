import type { LocalStore, SillEvent } from "./events";

const EVENTS = "events";
const META = "meta";
const HISTORY_KEY = "sceneHistory";

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
  });
}

function result<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export class IdbStore implements LocalStore {
  private db: Promise<IDBDatabase>;

  constructor(factory: IDBFactory = indexedDB, name = "sill") {
    this.db = new Promise((resolve, reject) => {
      const open = factory.open(name, 1);
      open.onupgradeneeded = () => {
        open.result.createObjectStore(EVENTS, { autoIncrement: true }).createIndex("at", "at");
        open.result.createObjectStore(META);
      };
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
      open.onblocked = () => reject(new Error("IndexedDB is blocked by another tab"));
    });
  }

  private async tx(stores: string[], mode: IDBTransactionMode) {
    return (await this.db).transaction(stores, mode);
  }

  async append(event: SillEvent) {
    const tx = await this.tx([EVENTS], "readwrite");
    tx.objectStore(EVENTS).add(event);
    await done(tx);
  }

  async list(since = 0) {
    const tx = await this.tx([EVENTS], "readonly");
    const index = tx.objectStore(EVENTS).index("at");
    return (await result(index.getAll(IDBKeyRange.lowerBound(since)))) as SillEvent[];
  }

  async getSceneHistory() {
    const tx = await this.tx([META], "readonly");
    const v: unknown = await result(tx.objectStore(META).get(HISTORY_KEY));
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  }

  async setSceneHistory(ids: string[]) {
    const tx = await this.tx([META], "readwrite");
    tx.objectStore(META).put(ids, HISTORY_KEY);
    await done(tx);
  }

  async eraseAll() {
    const tx = await this.tx([EVENTS, META], "readwrite");
    tx.objectStore(EVENTS).clear();
    tx.objectStore(META).clear();
    await done(tx);
  }
}
