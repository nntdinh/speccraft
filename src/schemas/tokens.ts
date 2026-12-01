import { z } from "zod";

const TokenGroupSchema = z.record(z.string(), z.union([z.string(), z.number()]));

export const DesignTokensSchema = z.object({
  version: z.string().default("1.0.0"),
  colors: TokenGroupSchema,
  typography: z.object({
    fontSans: z.string(),
    fontMono: z.string().optional(),
    scale: TokenGroupSchema.optional(),
  }),
  spacing: TokenGroupSchema.optional(),
  radii: TokenGroupSchema.optional(),
});

export type DesignTokens = z.infer<typeof DesignTokensSchema>;
