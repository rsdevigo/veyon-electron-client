import { z } from 'zod';

export const userInfoSchema = z.object({
  login: z.string(),
  fullName: z.string(),
});

export type UserInfoParsed = z.infer<typeof userInfoSchema>;
