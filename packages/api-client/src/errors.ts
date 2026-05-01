import type { AxiosResponse } from 'axios';
import { responseBodyToUint8Array } from './binary.js';
import { VeyonErrorCode } from './types/errors.js';

export interface VeyonApiErrorPayload {
  code: number;
  message: string;
  httpStatus: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function parseVeyonErrorBody(data: unknown): { code: number; message: string } | null {
  if (!isRecord(data)) return null;
  const err = data.error;
  if (!isRecord(err)) return null;
  const code = err.code;
  const message = err.message;
  if (typeof code !== 'number') return null;
  return {
    code,
    message: typeof message === 'string' ? message : '',
  };
}

export function tryParseJsonArrayBuffer(ab: ArrayBuffer): unknown {
  try {
    const text = new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(ab));
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/**
 * Thrown when the API returns `{"error":{"code":...,"message":...}}` or on unexpected HTTP status.
 */
export class VeyonApiError extends Error {
  readonly code: number;
  readonly httpStatus: number;
  readonly name = 'VeyonApiError';

  constructor(payload: VeyonApiErrorPayload) {
    super(payload.message || `Veyon API error (${payload.code})`);
    this.code = payload.code;
    this.httpStatus = payload.httpStatus;
  }

  get veyonErrorCode(): VeyonErrorCode | undefined {
    if (
      this.code >= VeyonErrorCode.NoError &&
      this.code <= VeyonErrorCode.ProtocolMismatch
    ) {
      return this.code as VeyonErrorCode;
    }
    return undefined;
  }
}

export function throwIfApiErrorInResponse(response: AxiosResponse): void {
  const { data, status, headers } = response;
  const contentType =
    typeof headers['content-type'] === 'string' ? headers['content-type'] : undefined;

  const binary = responseBodyToUint8Array(data);
  if (binary) {
    const shouldTryJsonError =
      contentType?.includes('application/json') === true ||
      (status < 200 || status >= 300);
    if (shouldTryJsonError) {
      try {
        const text = new TextDecoder('utf-8', { fatal: false }).decode(binary);
        const parsed = JSON.parse(text) as unknown;
        const apiErr = parseVeyonErrorBody(parsed);
        if (apiErr) {
          throw new VeyonApiError({
            code: apiErr.code,
            message: apiErr.message,
            httpStatus: status,
          });
        }
      } catch (e) {
        if (e instanceof VeyonApiError) throw e;
      }
    }
    if (status >= 200 && status < 300) return;
    throw new VeyonApiError({
      code: VeyonErrorCode.InvalidData,
      message: `Unexpected HTTP ${String(status)} for binary response`,
      httpStatus: status,
    });
  }

  const apiErr = parseVeyonErrorBody(data);
  if (apiErr) {
    throw new VeyonApiError({
      code: apiErr.code,
      message: apiErr.message,
      httpStatus: status,
    });
  }

  if (status < 200 || status >= 300) {
    throw new VeyonApiError({
      code: VeyonErrorCode.InvalidData,
      message: `HTTP ${String(status)}`,
      httpStatus: status,
    });
  }
}
