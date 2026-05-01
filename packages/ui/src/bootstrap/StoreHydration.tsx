import type { ReactElement, ReactNode } from 'react';
import { useEffect } from 'react';

import {
  loadPersistedApiServers,
  loadPersistedHostProfiles,
  loadPersistedPrivateKeyEntries,
  useConnectionStore,
  useLibraryStore,
} from '@veyon/shared';

export type StoreHydrationProps = {
  children: ReactNode;
};

/** Loads persisted host profiles and libraries from IndexedDB into stores. */
export function StoreHydration({ children }: StoreHydrationProps): ReactElement {
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      loadPersistedHostProfiles(),
      loadPersistedApiServers(),
      loadPersistedPrivateKeyEntries(),
    ]).then(([profiles, apiServers, keyEntries]) => {
      if (cancelled) return;
      useConnectionStore.getState().hydrateProfiles(profiles);
      useLibraryStore.getState().hydrateApiServers(apiServers);
      useLibraryStore.getState().hydratePrivateKeyEntries(keyEntries);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return <>{children}</>;
}
