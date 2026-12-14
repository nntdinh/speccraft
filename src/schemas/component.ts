import { z } from "zod";

export const ComponentMetadataSchema = z.object({
  name: z.string().trim().min(1).regex(/^[^|\r\n<>]+$/),
  status: z.enum(["used", "planned"]),
  source: z.string().trim().min(1).optional(),
}).refine(value => value.status === "planned" || !!value.source);
export type ComponentMetadata = z.infer<typeof ComponentMetadataSchema>;

export const ComponentRegistrySchema = z.object({
  version: z.literal(1),
  source: z.object({
    size: z.string(), mtimeNs: z.string(), ctimeNs: z.string(), dev: z.string(), ino: z.string(),
  }).strict(),
  components: z.array(z.object({
    tag: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    offset: z.number().int().nonnegative().safe(),
    length: z.number().int().positive().safe(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
  }).strict()).min(1),
}).strict().refine(({source, components}) => {
  const seen = new Set<string>();
  let end = 0;
  for (const item of components) {
    if (seen.has(item.tag) || item.offset < end) return false;
    seen.add(item.tag);
    end = item.offset + item.length;
  }
  return end <= Number(source.size);
});
export type ComponentRegistry = z.infer<typeof ComponentRegistrySchema>;
