/**
 * Veyon Web API error codes (response body `error.code`).
 * @see https://docs.veyon.io/en/latest/developer/webapi.html
 */
export enum VeyonErrorCode {
  NoError = 0,
  InvalidData = 1,
  InvalidConnection = 2,
  InvalidFeature = 3,
  InvalidCredentials = 4,
  AuthenticationMethodNotAvailable = 5,
  AuthenticationFailed = 6,
  ConnectionLimitReached = 7,
  ConnectionTimedOut = 8,
  UnsupportedImageFormat = 9,
  FramebufferNotAvailable = 10,
  FramebufferEncodingError = 11,
  ProtocolMismatch = 12,
}
