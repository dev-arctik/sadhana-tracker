// src/lib/memory.ts
// A small store that lives in memory only: one state, a way to change parts of it, and the screens that listen.
export function createMemory<State extends object>(empty: State) {
  const listeners = new Set<() => void>();
  let state = empty;

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getState: () => state,

    set(change: Partial<State>) {
      state = { ...state, ...change };
      listeners.forEach((listener) => listener());
    },
  };
}
