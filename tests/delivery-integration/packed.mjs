// Run after npm run build. Set SPECCRAFT_CLI to test an installed tarball instead.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, readdirSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const cli = resolve(process.env.SPECCRAFT_CLI || join(root, "dist/cli/index.js"));
const flow = "scripts/git-flow.mjs";

function project(t) {
  const cwd = mkdtempSync(join(tmpdir(), "speccraft-delivery-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true, maxRetries: 3 }));
  const env = { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_ALLOW_PROTOCOL: "file" };
  // Never inherit hooks, signing settings or a parent repository's index.
  for (const key of Object.keys(env)) {
    if (/^GIT_(DIR|COMMON_DIR|WORK_TREE|INDEX_FILE|OBJECT_DIRECTORY|CONFIG.*)$/.test(key)) delete env[key];
  }
  env.GIT_CONFIG_GLOBAL = join(cwd, "no-global-config");
  env.GIT_CONFIG_NOSYSTEM = "1";
  function run(command, args, fail = false) {
    const result = spawnSync(command, args, { cwd, env, encoding: "utf8", timeout: 30000 });
    if (result.error) throw result.error;
    assert.equal(result.status, fail ? 1 : 0, [args.join(" "), result.stdout, result.stderr].join("\n"));
    return result;
  }
  const node = (...args) => run(process.execPath, args).stdout.trim();
  const fail = (...args) => {
    const { stdout, stderr } = run(process.execPath, args, true);
    assert.doesNotMatch(stdout + stderr, /<style>|NEIGHBOR|SECRET_SAMPLE/);
    return stdout + stderr;
  };
  const git = (...args) => run("git", args).stdout.trim();
  const read = path => readFileSync(join(cwd, path), "utf8");
  const write = (path, value) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), value);
  };
  return { cwd, node, fail, git, read, write };
}

test("only install-plugin is public, user instructions survive re-install", t => {
  const { cwd, node, fail, read, write, git } = project(t);
  for (const cmd of ["init","plan","onboard","preview","status","archive","devops","component","rule","validate","context"]) {
    assert.match(fail(cli, cmd), /unknown command/);
  }
  assert.match(fail(cli,"install-plugin","--webkit","--dest",join(cwd,"agent")), /unknown option/);
  write("agent/AGENTS.md", "My rules");
  const install = () => node(cli, "install-plugin", "--target", "codex", "--dest", join(cwd,"agent"));
  install();
  install();
  assert.match(read("agent/AGENTS.md"), /My rules/);
  assert.match(read("agent/skills/speccraft-fixbug/SKILL.md"), /name: speccraft-fixbug/);
  git("init");
  git("-c","user.name=Demo","-c","user.email=test@example.org","commit","--allow-empty","-m","task");
  write(".speccraft/config.yaml","projectName: demo");
  write(".speccraft/changes/demo/PLAN.md","Accepted");
  node("agent/skills/speccraft-implement/archive.mjs","demo",git("rev-parse","HEAD"),"--accepted");
  assert.equal(read(".speccraft/archive/demo/PLAN.md"),"Accepted");
  assert.equal(read("agent/AGENTS.md").match(/speccraft:start/g).length,1);
});

test("installed skills onboard existing code and resume one two-file plan", t => {
  const { cwd, node, fail, read, write } = project(t);
  node(cli,"install-plugin","--dest",join(cwd,"agent"));
  const onboard="agent/skills/speccraft-onboard/onboard.mjs";
  const plan="agent/skills/speccraft-plan/plan.mjs";
  write("docs/INDEX.md","Custom index");
  write("compose.yaml","services: {}");
  node(onboard,"Demo","web");
  assert.match(read(".speccraft/config.yaml"), /docker compose/);
  assert.equal(read(".speccraft/design/components.html").match(/<!-- component:/g).length,24);
  assert.equal(readdirSync(join(cwd,".speccraft/rules")).length,4);
  write(".speccraft/rules/constitution.md","Team rules");
  node(onboard);
  assert.equal(read("docs/INDEX.md"),"Custom index");
  assert.equal(read(".speccraft/rules/constitution.md"),"Team rules");
  fail(plan,"../escape","Unsafe");
  node(plan,"sign-in","Đăng nhập");
  const dir=".speccraft/changes/sign-in/";
  assert.deepEqual(readdirSync(join(cwd,dir)).sort(),["CHECKLIST.md","PLAN.md"]);
  const checks=read(dir+"CHECKLIST.md");
  assert.equal(checks.match(/^- \[ \]/gm).length,10);
  assert.match(checks,/^## 5\./m);
  write(dir+"PLAN.md","My approved plan");
  node(plan,"sign-in","Another request");
  assert.equal(read(dir+"PLAN.md"),"My approved plan");
  write(".speccraft/changes/old/change.yaml","old");
  fail(plan,"old","legacy");
});

test("local preview verifies the feature and stops on errors", t => {
  const {cwd, node, fail, write} = project(t);
  node(cli,"install-plugin","--target","codex","--dest",join(cwd,"agent"));
  const preview="agent/skills/speccraft-implement/preview.mjs";
  const address="http://127.0.0.1:38638";
  const args=["--health",address,"--url",address+"/feature","--timeout","3000"];
  write("fail.cjs","process.exit(2)");
  fail(preview,"--build","node fail.cjs",...args);
  write("serve.cjs",`
    const server = require("node:http").createServer((req,res) => {
      res.end("ok");
      if(req.url==="/feature") server.close();
    }).listen(38638,"127.0.0.1");
    setTimeout(()=>server.close(),5000).unref();
  `);
  assert.match(node(preview,"--build","node -v","--start","node serve.cjs",...args),/Ready.*feature/);
  assert.match(fail(preview,"--build","node -v","--url",address+"/missing","--timeout","100"),/unavailable/);
});

const target = ["--remote", "origin", "--branch", "main"];

function repository(t) {
  const fixture = project(t);
  const { git, cwd, read, write, node } = fixture;
  write(flow, readFileSync(join(root,flow),"utf8"));
  const version = "1.2.3";
  const name = "temp-app";
  const versionHook = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).scripts.version;
  write("plugin/plugin.json", JSON.stringify({ version }));
  write("package.json", JSON.stringify({ name, version, scripts: { version: versionHook } }));
  write("package-lock.json", JSON.stringify({ name, version, lockfileVersion: 3, packages: { "": { name, version } } }));
  git("init", "-b", "main");
  git("config", "user.name", "Temporary QA");
  git("config", "user.email", "qa@example.invalid");
  git("config", "core.autocrlf", "false");
  git("init", "--bare", "-b", "main", ".git/remote.git");
  git("remote", "add", "origin", join(cwd, ".git/remote.git"));
  git("add", ".");
  git("commit", "-m", "fixture");
  git("push", "-u", "origin", "main");
  const state = () => [
    git("status", "--porcelain"), git("show-ref"), git("ls-remote", "origin"),
    read("package.json"), read("package-lock.json"), read("plugin/plugin.json"),
  ];
  return { ...fixture, state };
}

test("check and commit-push isolate selected files and reject unsafe inputs", t => {
  const { node, fail, git, write, state } = repository(t);
  write("selected page.html", "<h1>Page</h1>");
  write("other.html", "<p>Not selected</p>");
  write(".env", "SECRET_SAMPLE");
  const args = ["commit-push", ...target, "--message", "Only one file", "--"];
  const before = state();
  assert.match(node(flow, "check"), /1\.2\.3/);
  node(flow, ...args, "selected page.html");
  fail(flow, "commit-push", "--apply", "--branch", "invalid", "--remote", "origin", "--message", "x", "--", "other.html");
  fail(flow, "commit-push", "--apply", ...args.slice(1), ".env");
  assert.deepEqual(state(), before);
  node(flow, "commit-push", "--apply", ...args.slice(1), "selected page.html");
  assert.equal(git("diff", "--name-only", "HEAD~", "HEAD"), "selected page.html");
  assert.equal(git("rev-parse", "HEAD"), git("rev-parse", "origin/main"));
  assert.equal(git("rev-list", "--count", "HEAD"), "2");
});

for (const [kind, next] of Object.entries({ patch: "1.2.4", minor: "1.3.0", major: "2.0.0" })) {
  test("release " + kind + " updates one commit, lockfile, plugin and remote tag", t => {
    const { node, git, read, state } = repository(t);
    const before = state();
    node(flow, "release", kind, ...target);
    assert.deepEqual(state(), before);
    node(flow, "release", kind, ...target, "--apply");
    for (const file of ["package.json", "package-lock.json", "plugin/plugin.json"]) {
      assert.equal(JSON.parse(read(file)).version, next);
    }
    assert.equal(JSON.parse(read("package-lock.json")).packages[""].version, next);
    assert.equal(git("rev-list", "--count", "HEAD"), "2");
    const sha = git("rev-parse", "HEAD");
    for (const ref of ["refs/heads/main", "refs/tags/v" + next + "^{}"]) {
      assert.equal(git("--git-dir=.git/remote.git", "rev-parse", ref), sha);
    }
    assert.equal(git("status", "--porcelain"), "");
  });
}

test("duplicate tag and denied push preserve both remote refs", t => {
  const { cwd, git, fail, write, state } = repository(t);
  git("tag", "v2.0.0");
  const before = state();
  fail(flow, "release", "major", ...target, "--apply");
  assert.deepEqual(state(), before);
  const hook = ".git/remote.git/hooks/pre-receive";
  write(hook, "#!/bin/sh\nexit 1\n");
  chmodSync(join(cwd, hook), 0o755);
  const error = fail(flow, "release", "patch", ...target, "--apply");
  assert.equal(git("ls-remote", "origin"), before[2]);
  assert.match(error, /v1\.2\.4/);
  assert.ok(error.includes(git("rev-parse", "--short", "HEAD")));
});
