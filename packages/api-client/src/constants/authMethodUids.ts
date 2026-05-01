/** Known authentication method UUIDs from the Veyon Web API documentation. */
export const AuthMethodUid = {
  AuthKeys: '0c69b301-81b4-42d6-8fae-128cdd113314',
  /** Veyon >= 5 */
  AuthLDAP: '6f0a491e-c1c6-4338-8244-f823b0bf8670',
  AuthLogon: '63611f7c-b457-42c7-832e-67d0f9281085',
  /** Veyon >= 5 */
  AuthSimple: '73430b14-ef69-4c75-a145-ba635d1cc676',
} as const;

export type AuthMethodUidKey = keyof typeof AuthMethodUid;
