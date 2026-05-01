import type { AxiosInstance } from 'axios';
import axios from 'axios';
import * as authentication from './domains/authentication.js';
import * as feature from './domains/feature.js';
import * as framebuffer from './domains/framebuffer.js';
import * as session from './domains/session.js';
import * as user from './domains/user.js';
import { throwIfApiErrorInResponse } from './errors.js';
import type { AuthenticateRequest, AuthMethodsResponse, AuthenticateResponse } from './types/authentication.js';
import type { FeatureDescriptor, FeatureStateBody } from './types/feature.js';
import type { FramebufferQuery } from './types/framebuffer.js';
import type { SessionInfo } from './types/session.js';
import type { UserInfo } from './types/user.js';

export interface VeyonClientOptions {
  baseURL: string;
  /** Default request timeout in ms (framebuffer requests use a higher internal timeout). */
  timeout?: number;
}

export interface VeyonConnection {
  listFeatures(): Promise<FeatureDescriptor[]>;
  setFeatureState(featureUid: string, body: FeatureStateBody): Promise<void>;
  getFeatureState(featureUid: string): Promise<{ active: boolean }>;
  getFramebuffer(params?: FramebufferQuery): Promise<ArrayBuffer>;
  getUser(): Promise<UserInfo>;
  getSession(): Promise<SessionInfo>;
}

export interface VeyonClient {
  withConnection(connectionUid: string): VeyonConnection;
  authentication: {
    getAuthMethods(host: string): Promise<AuthMethodsResponse>;
    authenticate(host: string, body: AuthenticateRequest): Promise<AuthenticateResponse>;
    closeConnection(connectionUid: string): Promise<void>;
  };
}

/**
 * Shared Axios instance with `validateStatus: () => true` and response validation
 * that throws {@link VeyonApiError} when the body contains `error.code`.
 */
export function createVeyonHttp(baseURL: string, options?: { timeout?: number }): AxiosInstance {
  const http = axios.create({
    baseURL,
    timeout: options?.timeout ?? 30_000,
    validateStatus: () => true,
  });
  http.interceptors.response.use((response) => {
    throwIfApiErrorInResponse(response);
    return response;
  });
  return http;
}

export function createVeyonClient(options: VeyonClientOptions): VeyonClient {
  const http = createVeyonHttp(options.baseURL, { timeout: options.timeout });
  return {
    withConnection(connectionUid: string): VeyonConnection {
      return {
        listFeatures: () => feature.listFeatures(http, connectionUid),
        setFeatureState: (featureUid, body) =>
          feature.setFeatureState(http, connectionUid, featureUid, body),
        getFeatureState: (featureUid) => feature.getFeatureState(http, connectionUid, featureUid),
        getFramebuffer: (params) => framebuffer.getFramebuffer(http, connectionUid, params),
        getUser: () => user.getUser(http, connectionUid),
        getSession: () => session.getSession(http, connectionUid),
      };
    },
    authentication: {
      getAuthMethods: (host: string) => authentication.getAuthMethods(http, host),
      authenticate: (host: string, body: AuthenticateRequest) =>
        authentication.authenticate(http, host, body),
      closeConnection: (connectionUid: string) =>
        authentication.closeConnection(http, connectionUid),
    },
  };
}
