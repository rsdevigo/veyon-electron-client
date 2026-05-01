import type { AxiosInstance } from 'axios';
import { VEYON_CONNECTION_UID_HEADER } from '../constants/headers.js';
import { sessionInfoSchema } from '../schemas/session.js';
import type { SessionInfo } from '../types/session.js';

export async function getSession(http: AxiosInstance, connectionUid: string): Promise<SessionInfo> {
  const res = await http.get('/session', {
    headers: { [VEYON_CONNECTION_UID_HEADER]: connectionUid },
  });
  return sessionInfoSchema.parse(res.data);
}
