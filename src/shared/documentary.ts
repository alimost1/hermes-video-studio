import { z } from "zod";
const short = z.string().trim().min(1).max(52);
const cue = z.string().trim().min(1).max(100).optional();
const place = z.object({
  name: short,
  lat: z.number().min(-85).max(85),
  lon: z.number().min(-180).max(180),
  cue,
});
const event = z.object({ date: short, label: short, cue });
export const visualSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("cover") }),
  z.object({ kind: z.literal("map"), places: z.array(place).min(2).max(3) }),
  z.object({
    kind: z.literal("timeline"),
    events: z.array(event).min(3).max(5),
  }),
  z.object({
    kind: z.literal("insert"),
    drawing: z.enum(["document", "radio", "calendar", "clock"]),
    intertitle: short,
    cue,
  }),
  z.object({
    kind: z.literal("archive"),
    tag: short.refine((s) => {
      const n = s.split(/\s+/).length;
      return n >= 2 && n <= 4;
    }, "A photo caption requires 2–4 words."),
  }),
  z.object({ kind: z.literal("note") }),
  z.object({ kind: z.literal("closing") }),
]);
export const evidenceSchema = z.object({
  date: short.optional(),
  stamp: z.string().trim().min(1).max(20).optional(),
  counters: z
    .array(
      z.object({
        value: z.number().nonnegative().max(1e12),
        label: short,
        cue,
      }),
    )
    .max(4)
    .optional(),
});
export type Visual = z.infer<typeof visualSchema>;
