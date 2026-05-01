import { z } from 'zod';

const validUntilSchema = z.union([z.number(), z.string()]).transform((v) => {
  if (typeof v === 'number') return v;
  const asNum = Number(v);
  if (!Number.isNaN(asNum)) return asNum;
  const parsed = Date.parse(v);
  return Number.isNaN(parsed) ? 0 : parsed;
});

/** Raw authenticate JSON may use kebab-case or camelCase for the connection id. */
export const authenticateResponseSchema = z
  .object({
    'connection-uid': z.string().optional(),
    connectionUid: z.string().optional(),
    validUntil: validUntilSchema,
  })
  .transform((row) => {
    const connectionUid = row['connection-uid'] ?? row.connectionUid;
    if (!connectionUid) {
      throw new Error('Missing connection-uid in authenticate response');
    }
    return { connectionUid, validUntil: row.validUntil };
  });

export type AuthenticateResponseParsed = z.infer<typeof authenticateResponseSchema>;

const methodObjectSchema = z
  .object({
    uid: z.string().optional(),
    uuid: z.string().optional(),
    name: z.string().optional(),
  })
  .passthrough();

export const authMethodsResponseSchema = z
  .object({
    methods: z.array(z.union([z.string(), methodObjectSchema])),
  })
  .transform((row) => ({
    methods: row.methods.map((m): { uid: string; name?: string; raw: unknown } => {
      if (typeof m === 'string') return { uid: m, raw: m };
      const uid = m.uid ?? m.uuid;
      if (!uid) throw new Error('Auth method entry missing uid');
      return { uid, name: m.name, raw: m };
    }),
  }));

export type AuthMethodsResponseParsed = z.infer<typeof authMethodsResponseSchema>;
