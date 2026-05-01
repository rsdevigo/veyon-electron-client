import { create } from 'zustand';

type IntervalHandle = ReturnType<typeof setInterval>;

interface PollEntry {
  timer: IntervalHandle;
}

export interface SessionTimersStoreState {
  framebufferPolls: Record<string, PollEntry>;

  /** One repeating timer per logical key (e.g. host id). Replaces any existing timer for that key. */
  startInterval: (key: string, intervalMs: number, onTick: () => void) => void;
  stopInterval: (key: string) => void;
  stopAllIntervals: () => void;
}

export const useSessionTimersStore = create<SessionTimersStoreState>((set, get) => ({
  framebufferPolls: {},

  startInterval: (key, intervalMs, onTick) => {
    get().stopInterval(key);
    const timer = setInterval(onTick, intervalMs);
    set((s) => ({
      framebufferPolls: { ...s.framebufferPolls, [key]: { timer } },
    }));
  },

  stopInterval: (key) => {
    const entry = get().framebufferPolls[key];
    if (entry) clearInterval(entry.timer);
    set((s) => {
      const framebufferPolls = { ...s.framebufferPolls };
      delete framebufferPolls[key];
      return { framebufferPolls };
    });
  },

  stopAllIntervals: () => {
    Object.values(get().framebufferPolls).forEach((e) => clearInterval(e.timer));
    set({ framebufferPolls: {} });
  },
}));
