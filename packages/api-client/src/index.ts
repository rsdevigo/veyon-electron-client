export {
  createVeyonClient,
  createVeyonHttp,
  type VeyonClient,
  type VeyonClientOptions,
  type VeyonConnection,
} from './client.js';
export {
  VeyonApiError,
  parseVeyonErrorBody,
  tryParseJsonArrayBuffer,
  type VeyonApiErrorPayload,
} from './errors.js';
export { VEYON_CONNECTION_UID_HEADER } from './constants/headers.js';
export { FeatureUid, type FeatureUidKey } from './constants/featureUids.js';
export { AuthMethodUid, type AuthMethodUidKey } from './constants/authMethodUids.js';
export { VeyonErrorCode } from './types/errors.js';
export type {
  AuthCredentials,
  AuthKeysCredentials,
  AuthLdapCredentials,
  AuthLogonCredentials,
  AuthMethodInfo,
  AuthMethodsResponse,
  AuthSimpleCredentials,
  AuthenticateRequest,
  AuthenticateResponse,
} from './types/authentication.js';
export type { FeatureDescriptor, FeatureStateBody } from './types/feature.js';
export type { FramebufferFormat, FramebufferQuery } from './types/framebuffer.js';
export type { UserInfo } from './types/user.js';
export type { SessionInfo } from './types/session.js';
export {
  getAuthMethods,
  authenticate,
  closeConnection,
} from './domains/authentication.js';
export {
  listFeatures,
  setFeatureState,
  getFeatureState,
} from './domains/feature.js';
export { getFramebuffer } from './domains/framebuffer.js';
export { getUser } from './domains/user.js';
export { getSession } from './domains/session.js';
export {
  authenticateResponseSchema,
  authMethodsResponseSchema,
} from './schemas/authentication.js';
export { featureActiveStateSchema, featureListSchema } from './schemas/feature.js';
export { userInfoSchema } from './schemas/user.js';
export { sessionInfoSchema } from './schemas/session.js';
