import type { AuthenticateRequest } from '@veyon/api-client';
import { AuthMethodUid } from '@veyon/api-client';

export type CredentialFormFields = {
  username?: string;
  password?: string;
  keyname?: string;
  keydata?: string;
};

export function buildAuthenticateRequest(
  methodUid: string,
  fields: CredentialFormFields,
): AuthenticateRequest {
  if (methodUid === AuthMethodUid.AuthKeys) {
    return {
      method: methodUid,
      credentials: {
        keyname: fields.keyname ?? '',
        keydata: fields.keydata ?? '',
      },
    };
  }
  if (methodUid === AuthMethodUid.AuthLDAP || methodUid === AuthMethodUid.AuthLogon) {
    return {
      method: methodUid,
      credentials: {
        username: fields.username ?? '',
        password: fields.password ?? '',
      },
    };
  }
  if (methodUid === AuthMethodUid.AuthSimple) {
    return {
      method: methodUid,
      credentials: { password: fields.password ?? '' },
    };
  }
  return {
    method: methodUid,
    credentials: { ...fields },
  };
}
