import type { AxiosInstance } from 'axios';
import { responseBodyToArrayBuffer } from '../binary.js';
import { VEYON_CONNECTION_UID_HEADER } from '../constants/headers.js';
import type { FramebufferQuery } from '../types/framebuffer.js';

const connectionHeader = (connectionUid: string) => ({
  [VEYON_CONNECTION_UID_HEADER]: connectionUid,
});

function buildFramebufferQuery(params?: FramebufferQuery): string {
  if (!params) return '';
  const search = new URLSearchParams();
  if (params.format !== undefined) search.set('format', params.format);
  if (params.compression !== undefined) search.set('compression', String(params.compression));
  if (params.quality !== undefined) search.set('quality', String(params.quality));
  if (params.width !== undefined) search.set('width', String(params.width));
  if (params.height !== undefined) search.set('height', String(params.height));
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

/** Longer default for large image payloads. */
const FRAMEBUFFER_TIMEOUT_MS = 120_000;

export async function getFramebuffer(
  http: AxiosInstance,
  connectionUid: string,
  params?: FramebufferQuery,
): Promise<ArrayBuffer> {
  const path = `/framebuffer${buildFramebufferQuery(params)}`;
  const res = await http.get(path, {
    headers: connectionHeader(connectionUid),
    responseType: 'arraybuffer',
    timeout: FRAMEBUFFER_TIMEOUT_MS,
  });
  return responseBodyToArrayBuffer(res.data);
}
