import type { AxiosInstance } from 'axios';
import { VEYON_CONNECTION_UID_HEADER } from '../constants/headers.js';
import { userInfoSchema } from '../schemas/user.js';
import type { UserInfo } from '../types/user.js';

export async function getUser(http: AxiosInstance, connectionUid: string): Promise<UserInfo> {
  const res = await http.get('/user', {
    headers: { [VEYON_CONNECTION_UID_HEADER]: connectionUid },
  });
  return userInfoSchema.parse(res.data);
}
