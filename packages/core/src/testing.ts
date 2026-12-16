import type { LocalStore, SillEvent } from "./events";

export class MemoryStore implements LocalStore {
  private events: SillEvent[] = [];
  private history: string[] = [];

  async append(event: SillEvent) {
    this.events = [...this.events, event].sort((a, b) => a.at - b.at);
  }
  async list(since = 0) {
    return this.events.filter((e) => e.at >= since);
  }
  async getSceneHistory() {
    return [...this.history];
  }
  async setSceneHistory(ids: string[]) {
    this.history = [...ids];
  }
  async eraseAll() {
    this.events = [];
    this.history = [];
  }
}
