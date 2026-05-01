import { createVeyonClient, FeatureUid } from '@veyon/api-client';

import type { CacheFetchKey } from '@veyon/shared';
import { useConnectionStore } from '@veyon/shared';

/** Fetches `/user`, `/session`, feature list and lock states into the connection cache. */
export async function refreshHostSnapshot(hostId: string): Promise<void> {
  const store = useConnectionStore.getState();
  const profile = store.getProfile(hostId);
  const uid = store.getConnectionUid(hostId);
  if (!profile || !uid) return;

  const conn = createVeyonClient({ baseURL: profile.baseUrl }).withConnection(uid);
  const now = Date.now();

  const [user, session, features, screenLock, inputLock] = await Promise.all([
    conn.getUser().catch(() => undefined),
    conn.getSession().catch(() => undefined),
    conn.listFeatures().catch(() => undefined),
    conn.getFeatureState(FeatureUid.ScreenLock).catch(() => undefined),
    conn.getFeatureState(FeatureUid.InputDevicesLock).catch(() => undefined),
  ]);

  const lastFetchedAt: Partial<Record<CacheFetchKey, number>> = {};
  if (user) lastFetchedAt.user = now;
  if (session) lastFetchedAt.session = now;
  if (features) lastFetchedAt.features = now;
  if (screenLock !== undefined || inputLock !== undefined) {
    lastFetchedAt.screenLock = now;
  }

  store.mergeHostCache(hostId, {
    user,
    session,
    features,
    screenLockActive: screenLock?.active,
    inputLockActive: inputLock?.active,
    lastFetchedAt,
  });
}
