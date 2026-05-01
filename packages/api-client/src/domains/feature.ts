import type { AxiosInstance } from 'axios';
import { VEYON_CONNECTION_UID_HEADER } from '../constants/headers.js';
import { featureActiveStateSchema, featureListSchema } from '../schemas/feature.js';
import type { FeatureDescriptor, FeatureStateBody } from '../types/feature.js';

const connectionHeader = (connectionUid: string) => ({
  [VEYON_CONNECTION_UID_HEADER]: connectionUid,
});

export async function listFeatures(
  http: AxiosInstance,
  connectionUid: string,
): Promise<FeatureDescriptor[]> {
  const res = await http.get('/feature', { headers: connectionHeader(connectionUid) });
  const parsed = featureListSchema.parse(res.data);
  return parsed.map((row) => ({
    uuid: row.uuid,
    ...(row.name !== undefined ? { name: row.name } : {}),
    raw: row.raw,
  }));
}

export async function setFeatureState(
  http: AxiosInstance,
  connectionUid: string,
  featureUid: string,
  body: FeatureStateBody,
): Promise<void> {
  await http.put(`/feature/${encodeURIComponent(featureUid)}`, body, {
    headers: connectionHeader(connectionUid),
  });
}

export async function getFeatureState(
  http: AxiosInstance,
  connectionUid: string,
  featureUid: string,
): Promise<{ active: boolean }> {
  const res = await http.get(`/feature/${encodeURIComponent(featureUid)}`, {
    headers: connectionHeader(connectionUid),
  });
  return featureActiveStateSchema.parse(res.data);
}
