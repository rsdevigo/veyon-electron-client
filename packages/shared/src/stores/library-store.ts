import { create } from 'zustand';

import { persistApiServers } from '../persistence/api-servers.js';
import { persistPrivateKeyEntries } from '../persistence/private-key-entries.js';
import type { PersistedApiServer, PrivateKeyEntry } from '../types/library.js';

export interface LibraryStoreState {
  apiServers: PersistedApiServer[];
  privateKeyEntries: PrivateKeyEntry[];

  hydrateApiServers: (servers: PersistedApiServer[]) => void;
  hydratePrivateKeyEntries: (entries: PrivateKeyEntry[]) => void;

  upsertApiServer: (server: PersistedApiServer) => Promise<void>;
  removeApiServer: (id: string) => Promise<void>;

  upsertPrivateKeyEntry: (entry: PrivateKeyEntry) => Promise<void>;
  removePrivateKeyEntry: (id: string) => Promise<void>;

  getApiServer: (id: string) => PersistedApiServer | undefined;
  getPrivateKeyEntry: (id: string) => PrivateKeyEntry | undefined;
}

async function writeApiServers(servers: PersistedApiServer[]): Promise<void> {
  await persistApiServers(servers);
}

async function writePrivateKeyEntries(entries: PrivateKeyEntry[]): Promise<void> {
  await persistPrivateKeyEntries(entries);
}

export const useLibraryStore = create<LibraryStoreState>((set, get) => ({
  apiServers: [],
  privateKeyEntries: [],

  hydrateApiServers: (servers) => {
    set({
      apiServers: [...servers].sort((a, b) => b.updatedAt - a.updatedAt),
    });
  },

  hydratePrivateKeyEntries: (entries) => {
    set({
      privateKeyEntries: [...entries].sort((a, b) => b.updatedAt - a.updatedAt),
    });
  },

  upsertApiServer: async (server) => {
    const next = [...get().apiServers.filter((s) => s.id !== server.id), server].sort(
      (a, b) => b.updatedAt - a.updatedAt,
    );
    set({ apiServers: next });
    await writeApiServers(next);
  },

  removeApiServer: async (id) => {
    const next = get().apiServers.filter((s) => s.id !== id);
    set({ apiServers: next });
    await writeApiServers(next);
  },

  upsertPrivateKeyEntry: async (entry) => {
    const next = [...get().privateKeyEntries.filter((e) => e.id !== entry.id), entry].sort(
      (a, b) => b.updatedAt - a.updatedAt,
    );
    set({ privateKeyEntries: next });
    await writePrivateKeyEntries(next);
  },

  removePrivateKeyEntry: async (id) => {
    const next = get().privateKeyEntries.filter((e) => e.id !== id);
    set({ privateKeyEntries: next });
    await writePrivateKeyEntries(next);
  },

  getApiServer: (id) => get().apiServers.find((s) => s.id === id),

  getPrivateKeyEntry: (id) => get().privateKeyEntries.find((e) => e.id === id),
}));
