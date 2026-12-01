import { z } from "zod";

export const ChangeStatusSchema = z.enum([
  "draft",
  "in-review",
  "approved",
  "implementing",
  "synced",
]);

export const ChangeModeSchema = z.enum(["quick", "standard", "swarm"]);

export const VerificationTierSchema = z.object({
  unitTdd: z.boolean().default(true),
  uiSmoke: z.boolean().default(true),
  integration: z.boolean().default(false),
  load: z.boolean().default(false),
  dockerPreview: z.boolean().default(true),
});

export const PillarsAffectedSchema = z.object({
  product: z.array(z.string()).default([]),
  architecture: z.array(z.string()).default([]),
  design: z.array(z.string()).default([]),
  modules: z.array(z.string()).default([]),
});

export const SwarmStatusSchema = z.enum([
  "planned",
  "running",
  "paused",
  "completed",
]);

export const SwarmStateSchema = z.object({
  dashboardPath: z.string().default("swarm-dashboard.md"),
  sessionId: z.string().optional(),
  status: SwarmStatusSchema.default("planned"),
});

export const ChangeManifestSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*$/, "Change id must be lowercase kebab-case"),
  title: z.string().min(1),
  status: ChangeStatusSchema.default("draft"),
  mode: ChangeModeSchema.default("standard"),
  shardedTasks: z.boolean().default(false),
  modulesAffected: z.array(z.string()).default([]),
  pillarsAffected: PillarsAffectedSchema.default({}),
  verification: VerificationTierSchema.default({}),
  swarm: SwarmStateSchema.optional(),
  owners: z.array(z.string()).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type ChangeManifest = z.infer<typeof ChangeManifestSchema>;
export type ChangeStatus = z.infer<typeof ChangeStatusSchema>;
export type ChangeMode = z.infer<typeof ChangeModeSchema>;
export type SwarmStatus = z.infer<typeof SwarmStatusSchema>;
