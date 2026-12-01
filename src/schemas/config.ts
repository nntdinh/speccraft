import { z } from "zod";

export const TargetAgentSchema = z.enum([
  "antigravity",
  "claude",
  "cursor",
  "codex",
]);

export const UiIntegrationSchema = z.enum([
  "design-as-code",
  "stitch",
  "figma",
]);

export const ArchitectureStyleSchema = z.enum([
  "modular-monolith",
  "layered",
  "microservices",
]);

export const PreviewUrlSchema = z.object({
  label: z.string().min(1),
  url: z.string().min(1),
});

export const PreviewConfigSchema = z.object({
  enabled: z.boolean().default(true),
  composeFile: z.string().default("docker-compose.yml"),
  buildCommand: z.string().default("docker compose up -d --build"),
  downCommand: z.string().default("docker compose down"),
  healthcheckUrl: z.string().default("http://localhost:3000"),
  urls: z
    .array(PreviewUrlSchema)
    .default([{ label: "App Preview", url: "http://localhost:3000" }]),
});

export const ContextBoundarySchema = z.object({
  denyGlobs: z
    .array(z.string())
    .default([".speccraft/archive/**"]),
  requireActiveSlugForChanges: z.boolean().default(true),
});

export const SpecCraftConfigSchema = z.object({
  version: z.string().default("0.1.0"),
  projectName: z.string().min(1),
  docsRoot: z.string().min(1).default("docs"),
  changesRoot: z.string().min(1).default(".speccraft/changes"),
  archiveRoot: z.string().min(1).default(".speccraft/archive"),
  rulesRoot: z.string().min(1).default(".speccraft/rules"),
  architectureStyle: ArchitectureStyleSchema.default("modular-monolith"),
  uiIntegration: UiIntegrationSchema.default("design-as-code"),
  targets: z.array(TargetAgentSchema).min(1).default(["antigravity"]),
  pillars: z
    .object({
      product: z.string().default("product"),
      architecture: z.string().default("architecture"),
      design: z.string().default("design"),
      modules: z.string().default("modules"),
    })
    .default({}),
  preview: PreviewConfigSchema.default({}),
  contextBoundary: ContextBoundarySchema.default({}),
  conventions: z
    .object({
      maxDocLinesPerFile: z.number().int().positive().default(250),
      defaultMode: z.enum(["quick", "standard", "swarm"]).default("standard"),
    })
    .default({}),
});

export type SpecCraftConfig = z.infer<typeof SpecCraftConfigSchema>;
export type TargetAgent = z.infer<typeof TargetAgentSchema>;
export type UiIntegration = z.infer<typeof UiIntegrationSchema>;
export type ArchitectureStyle = z.infer<typeof ArchitectureStyleSchema>;
export type PreviewConfig = z.infer<typeof PreviewConfigSchema>;
