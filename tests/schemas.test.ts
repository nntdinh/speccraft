import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { SpecCraftConfigSchema } from "../src/schemas/config.js";
import { ChangeManifestSchema } from "../src/schemas/change.js";
import { DesignTokensSchema } from "../src/schemas/tokens.js";

describe("SpecCraft Schemas", () => {
  it("parses valid config with defaults", () => {
    const cfg = SpecCraftConfigSchema.parse({ projectName: "demo-app" });
    expect(cfg.docsRoot).toBe("docs");
    expect(cfg.rulesRoot).toBe(".speccraft/rules");
    expect(cfg.architectureStyle).toBe("modular-monolith");
    expect(cfg.uiIntegration).toBe("design-as-code");
    expect(cfg.targets).toEqual(["antigravity"]);
    expect(cfg.pillars.modules).toBe("modules");
    expect(cfg.preview.enabled).toBe(true);
    expect(cfg.preview.buildCommand).toBe("docker compose up -d --build");
    expect(cfg.contextBoundary.denyGlobs).toContain(".speccraft/archive/**");
    expect(cfg.conventions.maxDocLinesPerFile).toBe(250);
  });

  it("rejects non-kebab-case change IDs", () => {
    expect(() =>
      ChangeManifestSchema.parse({
        id: "Add_User_Profile",
        title: "Add User Profile",
        createdAt: "2026-11-30T00:00:00Z",
        updatedAt: "2026-11-30T00:00:00Z",
      })
    ).toThrow();
  });

  it("validates starter design tokens.json template", () => {
    const tokensPath = path.resolve("templates/docs/design/tokens.json");
    const raw = JSON.parse(readFileSync(tokensPath, "utf8"));
    const parsed = DesignTokensSchema.parse(raw);
    expect(parsed.colors.primary).toBe("#2563EB");
  });
});

describe("Antigravity Plugin Bundle Integrity", () => {
  it("has valid plugin.json and required fields", () => {
    const manifestPath = path.resolve("plugin/plugin.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    expect(manifest.name).toBe("speccraft");
    expect(manifest.suggestedPrompts).toHaveLength(5);
  });

  it("contains unified router + lifecycle & constitution/arch skills with valid YAML frontmatter", () => {
    const skillsDir = path.resolve("plugin/skills");
    const expected = [
      "speccraft",
      "speccraft-onboard",
      "speccraft-quick",
      "speccraft-explore",
      "speccraft-propose",
      "speccraft-ui-sync",
      "speccraft-review",
      "speccraft-implement",
      "speccraft-sync",
      "speccraft-devops",
      "speccraft-constitution",
      "speccraft-arch-backend",
      "speccraft-arch-frontend",
    ];
    for (const skill of expected) {
      const skillFile = path.join(skillsDir, skill, "SKILL.md");
      expect(existsSync(skillFile)).toBe(true);
      const content = readFileSync(skillFile, "utf8");
      expect(content.startsWith("---")).toBe(true);
      expect(content).toContain(`name: ${skill}`);
      expect(content).toContain("description:");
    }
  });

  it("contains valid workflow.json manifests matching Python entry scripts", () => {
    const wfDir = path.resolve("plugin/workflows");
    const manifests = readdirSync(wfDir).filter((f) =>
      f.endsWith(".workflow.json")
    );
    expect(manifests.length).toBe(4);
    for (const m of manifests) {
      const parsed = JSON.parse(readFileSync(path.join(wfDir, m), "utf8"));
      expect(parsed.name).toBeTruthy();
      expect(existsSync(path.join(wfDir, parsed.entry))).toBe(true);
    }
  });
});
