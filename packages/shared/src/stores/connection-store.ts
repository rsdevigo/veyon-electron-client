import { create } from 'zustand';

import { persistHostProfiles } from '../persistence/host-profiles.js';
import type { HostApiCache, HostCacheInvalidateSlice } from '../types/host-cache.js';
import type { HostConnectionId, HostRuntimeSession, PersistedHostProfile } from '../types/host-connection.js';

export interface ConnectionStoreState {
  profiles: PersistedHostProfile[];
  runtimeByHost: Record<HostConnectionId, HostRuntimeSession>;
  cacheByHost: Record<HostConnectionId, HostApiCache>;

  hydrateProfiles: (profiles: PersistedHostProfile[]) => void;

  upsertProfile: (profile: PersistedHostProfile) => Promise<void>;
  removeProfile: (id: HostConnectionId) => Promise<void>;

  setHostRuntime: (id: HostConnectionId, patch: Partial<HostRuntimeSession>) => void;
  resetHostRuntime: (id: HostConnectionId) => void;

  setHostCache: (id: HostConnectionId, patch: Partial<HostApiCache>) => void;
  mergeHostCache: (id: HostConnectionId, partial: Partial<HostApiCache>) => void;
  invalidateHostCache: (id: HostConnectionId, keys?: HostCacheInvalidateSlice[]) => void;

  getProfile: (id: HostConnectionId) => PersistedHostProfile | undefined;
  getConnectionUid: (id: HostConnectionId) => string | undefined;
}

function emptyCache(): HostApiCache {
  return { lastFetchedAt: {} };
}

async function writeProfiles(profiles: PersistedHostProfile[]): Promise<void> {
  await persistHostProfiles(profiles);
}

function fetchedAtKeyForSlice(slice: HostCacheInvalidateSlice): keyof HostApiCache['lastFetchedAt'] {
  if (slice === 'screenLockActive' || slice === 'inputLockActive') return 'screenLock';
  return slice;
}

export const useConnectionStore = create<ConnectionStoreState>((set, get) => ({
  profiles: [],
  runtimeByHost: {},
  cacheByHost: {},

  hydrateProfiles: (profiles) => {
    set({
      profiles: [...profiles].sort((a, b) => b.updatedAt - a.updatedAt),
    });
  },

  upsertProfile: async (profile) => {
    const next = [...get().profiles.filter((p) => p.id !== profile.id), profile].sort(
      (a, b) => b.updatedAt - a.updatedAt,
    );
    set({ profiles: next });
    await writeProfiles(next);
    set((s) => ({
      cacheByHost: {
        ...s.cacheByHost,
        [profile.id]: s.cacheByHost[profile.id] ?? emptyCache(),
      },
    }));
  },

  removeProfile: async (id) => {
    const next = get().profiles.filter((p) => p.id !== id);
    set((s) => {
      const runtimeByHost = { ...s.runtimeByHost };
      const cacheByHost = { ...s.cacheByHost };
      delete runtimeByHost[id];
      delete cacheByHost[id];
      return { profiles: next, runtimeByHost, cacheByHost };
    });
    await writeProfiles(next);
  },

  setHostRuntime: (id, patch) =>
    set((s) => ({
      runtimeByHost: {
        ...s.runtimeByHost,
        [id]: {
          status: 'disconnected',
          ...s.runtimeByHost[id],
          ...patch,
        },
      },
    })),

  resetHostRuntime: (id) =>
    set((s) => {
      const runtimeByHost = { ...s.runtimeByHost };
      delete runtimeByHost[id];
      return { runtimeByHost };
    }),

  setHostCache: (id, patch) =>
    set((s) => {
      const prev = s.cacheByHost[id] ?? emptyCache();
      return {
        cacheByHost: {
          ...s.cacheByHost,
          [id]: {
            ...prev,
            ...patch,
            lastFetchedAt: { ...prev.lastFetchedAt, ...patch.lastFetchedAt },
          },
        },
      };
    }),

  mergeHostCache: (id, partial) =>
    set((s) => {
      const prev = s.cacheByHost[id] ?? emptyCache();
      return {
        cacheByHost: {
          ...s.cacheByHost,
          [id]: {
            ...prev,
            ...partial,
            lastFetchedAt: {
              ...prev.lastFetchedAt,
              ...(partial.lastFetchedAt ?? {}),
            },
          },
        },
      };
    }),

  invalidateHostCache: (id, keys) =>
    set((s) => {
      const prev = s.cacheByHost[id];
      if (!prev) return s;
      if (!keys?.length) {
        const cacheByHost = { ...s.cacheByHost };
        delete cacheByHost[id];
        return { cacheByHost };
      }
      const next: HostApiCache = { ...prev, lastFetchedAt: { ...prev.lastFetchedAt } };
      for (const slice of keys) {
        if (slice === 'user') {
          delete next.user;
          delete next.lastFetchedAt.user;
        }
        if (slice === 'session') {
          delete next.session;
          delete next.lastFetchedAt.session;
        }
        if (slice === 'features') {
          delete next.features;
          delete next.lastFetchedAt.features;
        }
        if (slice === 'screenLockActive') {
          delete next.screenLockActive;
          delete next.lastFetchedAt[fetchedAtKeyForSlice(slice)];
        }
        if (slice === 'inputLockActive') {
          delete next.inputLockActive;
        }
      }
      return { cacheByHost: { ...s.cacheByHost, [id]: next } };
    }),

  getProfile: (id) => get().profiles.find((p) => p.id === id),

  getConnectionUid: (id) => get().runtimeByHost[id]?.connectionUid,
}));
