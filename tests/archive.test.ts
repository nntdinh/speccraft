import { expect, it, onTestFinished } from "vitest";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

function setup() {
  const cwd = mkdtempSync(join(tmpdir(), "spec-archive-"));
  onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_"))), GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: join(cwd, "no-config") };
  const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
  git("init", "-q");
  git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit", "--allow-empty", "-m", "task");
  const sha = git("rev-parse", "HEAD");
  const root = join(cwd, ".speccraft");
  const active = join(root, "changes", "demo");
  const dest = join(root, "archive", "demo");
  mkdirSync(active, { recursive: true });
  writeFileSync(join(root, "config.yaml"), "projectName: demo");
  writeFileSync(join(active, "SUMMARY.md"), "accepted " + sha);
  const run = (slug = "demo", revision = sha, approval = "--accepted") =>
    spawnSync(process.execPath, [resolve("plugin/skills/speccraft-implement/archive.mjs"), slug, revision, approval], { cwd, env, encoding: "utf8" });
  return { active, dest, root, run, cwd, env, sha };
}

it("moves only the accepted change once", () => {
  const { run, active, dest } = setup();
  const summary = readFileSync(join(active, "SUMMARY.md"), "utf8");
  expect(run().status).toBe(0);
  expect(existsSync(active)).toBe(false);
  expect(run().status).toBe(1);
  expect(readFileSync(join(dest, "SUMMARY.md"), "utf8")).toBe(summary);
});

it("rejects invalid inputs, absent acceptance, stale HEAD and collisions", () => {
  const { run, active, dest } = setup();
  for (const slug of ["", "../demo", "Demo"]) expect(run(slug).status).toBe(1);
  expect(run("demo", "0".repeat(40)).status).toBe(1);
  expect(run("demo", undefined, "").status).toBe(1);
  mkdirSync(dest, { recursive: true });
  expect(run().status).toBe(1);
  expect(existsSync(active)).toBe(true);
});

it("refuses a linked archive root", () => {
  const { run, active, root } = setup();
  symlinkSync(join(root, "changes"), join(root, "archive"), "junction");
  expect(run().status).toBe(1);
  expect(existsSync(active)).toBe(true);
});

it("allows only one concurrent archive of the same change", async () => {
  const { cwd, env, sha, root, active, dest } = setup();
  mkdirSync(join(root, "archive"));
  const archive = () => new Promise((done, reject) => {
    spawn(process.execPath, [resolve("plugin/skills/speccraft-implement/archive.mjs"), "demo", sha, "--accepted"],
      { cwd, env, stdio: "ignore" }).once("error", reject).once("exit", done);
  });
  expect((await Promise.all([archive(), archive()])).sort()).toEqual([0, 1]);
  expect(existsSync(active)).toBe(false);
  expect(existsSync(join(dest, "SUMMARY.md"))).toBe(true);
});
