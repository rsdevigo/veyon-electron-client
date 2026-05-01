/** Credentials for {@link AuthMethodUid.AuthKeys}. */
export interface AuthKeysCredentials {
  keyname: string;
  keydata: string;
}

/** Credentials for {@link AuthMethodUid.AuthLDAP}. */
export interface AuthLdapCredentials {
  username: string;
  password: string;
}

/** Credentials for {@link AuthMethodUid.AuthLogon}. */
export interface AuthLogonCredentials {
  username: string;
  password: string;
}

/** Credentials for {@link AuthMethodUid.AuthSimple}. */
export interface AuthSimpleCredentials {
  password: string;
}

export type AuthCredentials =
  | AuthKeysCredentials
  | AuthLdapCredentials
  | AuthLogonCredentials
  | AuthSimpleCredentials
  | Record<string, unknown>;

export interface AuthenticateRequest {
  method: string;
  credentials: AuthCredentials;
}

export interface AuthMethodInfo {
  uid: string;
  name?: string;
  /** Original server payload when not a plain UUID string. */
  raw?: unknown;
}

export interface AuthMethodsResponse {
  methods: AuthMethodInfo[];
}

export interface AuthenticateResponse {
  connectionUid: string;
  validUntil: number;
}
