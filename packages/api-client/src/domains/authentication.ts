import type { AxiosInstance } from 'axios';
import { VEYON_CONNECTION_UID_HEADER } from '../constants/headers.js';
import { authMethodsResponseSchema, authenticateResponseSchema } from '../schemas/authentication.js';
import type {
  AuthMethodsResponse,
  AuthenticateRequest,
  AuthenticateResponse,
} from '../types/authentication.js';

export async function getAuthMethods(
  http: AxiosInstance,
  host: string,
): Promise<AuthMethodsResponse> {
  const res = await http.get(`/authentication/${encodeURIComponent(host)}`);
  const parsed = authMethodsResponseSchema.parse(res.data);
  return {
    methods: parsed.methods.map((m) => ({
      uid: m.uid,
      ...(m.name !== undefined ? { name: m.name } : {}),
      raw: m.raw,
    })),
  };
}

export async function authenticate(
  http: AxiosInstance,
  host: string,
  body: AuthenticateRequest,
): Promise<AuthenticateResponse> {
  const res = await http.post(`/authentication/${encodeURIComponent(host)}`, body);
  return authenticateResponseSchema.parse(res.data);
}

export async function closeConnection(http: AxiosInstance, connectionUid: string): Promise<void> {
  await http.delete('/authentication', {
    headers: { [VEYON_CONNECTION_UID_HEADER]: connectionUid },
  });
}
