import { z } from 'zod';

export const sessionInfoSchema = z.object({
  sessionId: z.number(),
  sessionUptime: z.number(),
  sessionClientAddress: z.string(),
  sessionClientName: z.string(),
  sessionHostName: z.string(),
});

export type SessionInfoParsed = z.infer<typeof sessionInfoSchema>;
