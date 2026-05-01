import { z } from 'zod';

const featureRowSchema = z
  .object({
    uuid: z.string().optional(),
    uid: z.string().optional(),
    name: z.string().optional(),
  })
  .passthrough();

export const featureListSchema = z.array(featureRowSchema).transform((rows) =>
  rows.map((row) => {
    const uuid = row.uuid ?? row.uid;
    if (!uuid) throw new Error('Feature descriptor missing uuid/uid');
    return { uuid, name: row.name, raw: row };
  }),
);

export type FeatureDescriptorParsed = z.infer<typeof featureListSchema>[number];

export const featureActiveStateSchema = z.object({
  active: z.boolean(),
});

export type FeatureActiveStateParsed = z.infer<typeof featureActiveStateSchema>;
