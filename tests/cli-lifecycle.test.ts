import { describe, it, expect, afterEach } from "vitest";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { initProject, createChange } from "../src/core/scaffold.js";
import { validateWorkspace } from "../src/core/validator.js";
import { getWorkspaceStatus } from "../src/core/status.js";
import { archiveChange } from "../src/core/archive.js";
import {
  appendRule,
  getWorkerRulePaths,
  listRules,
} from "../src/core/rules.js";
import { buildScopedContext } from "../src/core/context.js";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "speccraft-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

describe("SpecCraft End-to-End Lifecycle", () => {
  it("runs init -> new (standard) -> validate -> status -> archive", () => {
    const cwd = makeTempDir();

    const initRes = initProject({
      cwd,
      projectName: "acme-app",
      uiIntegration: "stitch",
      targets: ["antigravity", "claude", "cursor"],
    });
    expect(initRes.createdFiles.length).toBeGreaterThan(5);
    expect(existsSync(path.join(cwd, "docs/design/DESIGN.md"))).toBe(true);
    expect(existsSync(path.join(cwd, "docs/architecture/SYSTEM.md"))).toBe(true);
    expect(existsSync(path.join(cwd, "docs/modules/README.md"))).toBe(true);
    expect(existsSync(path.join(cwd, "docs/modules/_template/MODULE.md"))).toBe(
      true
    );
    expect(existsSync(path.join(cwd, ".speccraft/rules/constitution.md"))).toBe(
      true
    );
    expect(
      existsSync(path.join(cwd, ".speccraft/rules/backend-architecture.md"))
    ).toBe(true);
    expect(
      existsSync(path.join(cwd, ".speccraft/rules/frontend-architecture.md"))
    ).toBe(true);
    expect(existsSync(path.join(cwd, ".speccraft/archive/README.md"))).toBe(
      true
    );
    expect(existsSync(path.join(cwd, ".cursorignore"))).toBe(true);
    expect(existsSync(path.join(cwd, ".agents/skills/speccraft/SKILL.md"))).toBe(
      true
    );
    expect(existsSync(path.join(cwd, ".agents/workflows/review_change.py"))).toBe(
      true
    );
    expect(existsSync(path.join(cwd, ".claude/commands/speccraft.md"))).toBe(
      true
    );
    expect(
      existsSync(path.join(cwd, ".claude/commands/speccraft-constitution.md"))
    ).toBe(true);
    expect(existsSync(path.join(cwd, ".cursor/rules/speccraft.mdc"))).toBe(true);

    const changeRes = createChange({
      cwd,
      slug: "add-user-profile",
      mode: "standard",
      modules: ["users"],
    });
    expect(changeRes.manifest.mode).toBe("standard");
    expect(changeRes.manifest.modulesAffected).toEqual(["users"]);
    expect(changeRes.manifest.verification.dockerPreview).toBe(true);
    expect(existsSync(path.join(changeRes.changeDir, "ui-spec.md"))).toBe(true);
    expect(existsSync(path.join(changeRes.changeDir, "tech-design.md"))).toBe(
      true
    );

    // Draft change with TODO placeholders should pass with warnings (no errors)
    const valDraft = validateWorkspace(cwd, "add-user-profile");
    expect(valDraft.valid).toBe(true);
    expect(valDraft.warnings.length).toBeGreaterThan(0);

    // Check status
    const status = getWorkspaceStatus(cwd);
    expect(status.activeChanges).toHaveLength(1);
    expect(status.activeChanges[0].tasksTotal).toBe(7);
    expect(status.activeChanges[0].tasksDone).toBe(0);

    // Archiving with unchecked tasks should throw unless --force
    expect(() =>
      archiveChange({ cwd, slug: "add-user-profile" })
    ).toThrow(/unchecked task/i);

    // Mark all tasks complete
    const tasksPath = path.join(changeRes.changeDir, "tasks.md");
    const updatedTasks = readFileSync(tasksPath, "utf8").replaceAll(
      "- [ ]",
      "- [x]"
    );
    writeFileSync(tasksPath, updatedTasks, "utf8");

    const archRes = archiveChange({ cwd, slug: "add-user-profile" });
    expect(archRes.tasksDone).toBe(7);
    expect(existsSync(path.join(cwd, archRes.archivedPath))).toBe(true);
    expect(getWorkspaceStatus(cwd).archivedCount).toBe(1);
  });

  it("supports swarm mode with sharded tasks/*.md and flags broken doc refs", () => {
    const cwd = makeTempDir();
    initProject({ cwd, projectName: "swarm-app" });

    const res = createChange({
      cwd,
      slug: "rebuild-checkout",
      mode: "swarm",
      modules: ["checkout", "billing"],
    });
    expect(res.manifest.shardedTasks).toBe(true);
    expect(res.manifest.swarm?.dashboardPath).toBe("swarm-dashboard.md");
    expect(existsSync(path.join(res.changeDir, "swarm-dashboard.md"))).toBe(
      true
    );
    expect(existsSync(path.join(res.changeDir, "tasks/backend.md"))).toBe(true);
    expect(existsSync(path.join(res.changeDir, "tasks/frontend.md"))).toBe(true);
    expect(existsSync(path.join(res.changeDir, "tasks/qa.md"))).toBe(true);

    // Verify worker shards embed mandatory rule headers
    const backendShard = readFileSync(
      path.join(res.changeDir, "tasks/backend.md"),
      "utf8"
    );
    expect(backendShard).toContain("backend-architecture.md");
    expect(backendShard).toContain("constitution.md");

    const frontendShard = readFileSync(
      path.join(res.changeDir, "tasks/frontend.md"),
      "utf8"
    );
    expect(frontendShard).toContain("frontend-architecture.md");

    const status = getWorkspaceStatus(cwd);
    expect(status.activeChanges[0].shardedTasks).toBe(true);
    expect(status.activeChanges[0].hasSwarmDashboard).toBe(true);
    expect(status.activeChanges[0].swarmStatus).toBe("planned");
    expect(status.activeChanges[0].modulesAffected).toEqual([
      "checkout",
      "billing",
    ]);
    expect(status.activeChanges[0].tasksTotal).toBe(7);

    // Verify scoped context isolation for workers
    const beCtx = buildScopedContext(cwd, "rebuild-checkout", "backend");
    expect(beCtx.allowedFiles).toContain(".speccraft/rules/constitution.md");
    expect(beCtx.allowedFiles).toContain(
      ".speccraft/rules/backend-architecture.md"
    );
    expect(beCtx.allowedFiles).not.toContain(
      ".speccraft/rules/frontend-architecture.md"
    );
    expect(beCtx.allowedFiles).toContain(
      ".speccraft/changes/rebuild-checkout/swarm-dashboard.md"
    );
    expect(beCtx.forbiddenGlobs).toContain(".speccraft/archive/**");

    // Introduce a broken doc reference in change.yaml
    const manifestPath = path.join(res.changeDir, "change.yaml");
    const broken = readFileSync(manifestPath, "utf8").replace(
      "docs/architecture/SYSTEM.md",
      "docs/architecture/NON_EXISTENT.md"
    );
    writeFileSync(manifestPath, broken, "utf8");

    const val = validateWorkspace(cwd, "rebuild-checkout");
    expect(val.valid).toBe(false);
    expect(
      val.errors.some((e) => e.message.includes("NON_EXISTENT.md"))
    ).toBe(true);
  });

  it("supports lightweight quick mode without bloated pillar files and archives cleanly", () => {
    const cwd = makeTempDir();
    initProject({ cwd, projectName: "quick-app" });

    const res = createChange({
      cwd,
      slug: "fix-login-typo",
      summary: "Fix typo on login button label and update button padding",
      mode: "quick",
      modules: ["auth"],
    });
    expect(existsSync(path.join(res.changeDir, "proposal.md"))).toBe(true);
    expect(existsSync(path.join(res.changeDir, "tasks.md"))).toBe(true);
    expect(existsSync(path.join(res.changeDir, "tech-design.md"))).toBe(false);
    expect(existsSync(path.join(res.changeDir, "ui-spec.md"))).toBe(false);

    const proposalText = readFileSync(
      path.join(res.changeDir, "proposal.md"),
      "utf8"
    );
    expect(proposalText).toContain(
      "Fix typo on login button label and update button padding"
    );
    expect(proposalText).toContain("Living Docs to Update (`./docs`)");

    const tasksPath = path.join(res.changeDir, "tasks.md");
    const tasksText = readFileSync(tasksPath, "utf8");
    expect(tasksText).toContain("Update affected Living Docs in `./docs`");

    const val = validateWorkspace(cwd, "fix-login-typo");
    expect(val.valid).toBe(true);

    // Complete quick tasks & archive
    writeFileSync(tasksPath, tasksText.replaceAll("- [ ]", "- [x]"), "utf8");
    const archRes = archiveChange({ cwd, slug: "fix-login-typo" });
    expect(archRes.tasksDone).toBe(4);
    expect(existsSync(path.join(cwd, archRes.archivedPath))).toBe(true);
  });

  it("manages general, backend, and frontend project rules and maps them to swarm roles", () => {
    const cwd = makeTempDir();
    initProject({ cwd, projectName: "rules-app" });

    const rules = listRules(cwd);
    expect(rules).toHaveLength(3);
    expect(rules.every((r) => r.exists)).toBe(true);

    appendRule(cwd, "general", "Use strict TypeScript everywhere.");
    appendRule(cwd, "backend", "Never import another module's Prisma models directly.");
    appendRule(cwd, "frontend", "Use design tokens from docs/design/tokens.json.");

    expect(
      readFileSync(path.join(cwd, ".speccraft/rules/constitution.md"), "utf8")
    ).toContain("Use strict TypeScript everywhere.");
    expect(
      readFileSync(
        path.join(cwd, ".speccraft/rules/backend-architecture.md"),
        "utf8"
      )
    ).toContain("Never import another module's Prisma models directly.");
    expect(
      readFileSync(
        path.join(cwd, ".speccraft/rules/frontend-architecture.md"),
        "utf8"
      )
    ).toContain("Use design tokens from docs/design/tokens.json.");

    expect(getWorkerRulePaths(cwd, "backend")).toEqual([
      ".speccraft/rules/constitution.md",
      ".speccraft/rules/backend-architecture.md",
    ]);
    expect(getWorkerRulePaths(cwd, "frontend")).toEqual([
      ".speccraft/rules/constitution.md",
      ".speccraft/rules/frontend-architecture.md",
    ]);
  });
});
