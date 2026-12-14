// Run after npm run build. Set SPECCRAFT_CLI to test an installed tarball instead.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const cli = resolve(process.env.SPECCRAFT_CLI || join(root, "dist/cli/index.js"));
const reader = "scripts/get-component.mjs";
const flow = "scripts/git-flow.mjs";
const ref = ".speccraft/component-ref/";
const source = ref + "all-components.html";
const registry = ref + "registry.json";
const guideline = ".speccraft/rules/design-guideline.md";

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
  const init = (...args) => node(cli, "init", "--yes", "--name", "Delivery", ...args);
  init("--target", "all");
  return { cwd, node, fail, git, read, write, init };
}

test("fresh install, repeat init, custom upgrade and exported skill", t => {
  const { cwd, read, write, init, node } = project(t);
  const templates = [
    ["modules/_template/MODULE.md", "module/MODULE.md"],
    ["architecture/adr/0001-template.md", "adr/0001-template.md"],
    ["design/screens/SCREEN_TEMPLATE.md", "screen/SCREEN_TEMPLATE.md"],
  ];
  init("--target", "all");
  for (const [old, target] of templates) {
    assert.ok(!existsSync(join(cwd, "docs", old)));
    assert.ok(read("templates/" + target).trim());
    write("docs/" + old, "my edited file");
  }
  for (const path of [".agents/skills/speccraft-component-ref/SKILL.md", ".claude/commands/speccraft-component-ref.md"]) {
    assert.match(read(path), /get-component\.mjs/);
  }
  assert.equal(read(guideline).replaceAll("\r\n", "\n"),
    readFileSync(join(root, "templates/rules/design-guideline.md"), "utf8").replaceAll("\r\n", "\n"));
  write(guideline, "Team rules");
  assert.match(node(cli, "rule", "design", "--diff"), /-Team rules/);
  assert.equal(read(guideline), "Team rules");
  write("docs/INDEX.md", "Team index");
  init("--migrate-templates");
  for (const [old] of templates) assert.equal(read("docs/" + old), "my edited file");
  assert.equal(read(guideline), "Team rules");
  assert.equal(read("docs/INDEX.md"), "Team index");
  node(cli, "devops", "--init-git-scripts");
  write(flow, "// edited");
  node(cli, "devops", "--init-git-scripts");
  assert.equal(read(flow), "// edited");
});

function block(tag, status, value) {
  const metadata = { name: "Nút chính", status };
  if (status === "used") metadata.source = "src/page.html";
  return ["<!-- component:" + tag + " -->", "<!-- " + JSON.stringify(metadata) + " -->",
    "<style>." + tag + "{font:inherit}</style>",
    '<button class="' + tag + '">' + value + "</button>",
    "<!-- /component:" + tag + " -->"].join("\n");
}

test("one UTF-8 byte range per get, stable preview and used-only guideline", t => {
  const { node, fail, read, write } = project(t);
  const tag = "button-primary";
  const command = (...args) => node(cli, "component", ...args);
  const all = read(source);
  for (const id of ("header sidebar page-header h1 h2 h3 text dropdown text-input text-area multi-select " +
    "auto-complete button-primary button-secondary popup-menu toastr modal-dialog card table list background border active-state responsive-size").split(" ")) {
    assert.ok(all.includes("<!-- component:" + id + " -->"), id);
  }
  write("src/page.html", "<button>Lưu</button>");
  const original = "Before\n" + read(guideline) + "\nAfter";
  write(guideline, original);
  for (const eol of ["\n", "\r\n"]) {
    const html = ["<!doctype html><html><body>Tiếng Việt 🌱", block("prev", "planned", "NEIGHBOR1"),
      block(tag, "used", "Lưu"), block(tag + "-large", "planned", "NEIGHBOR2"), "</body></html>"].join("\n").replaceAll("\n", eol);
    write(source, html);
    command("sync");
    command("build");
    command("check");
    const guide = read(guideline);
    const region = /<!-- component-ref:start -->[\s\S]*?<!-- component-ref:end -->/;
    assert.equal(guide.replace(region, ""), original.replace(region, ""));
    const rows = guide.match(region)[0].split(/\r?\n/).filter(row => row.includes(tag));
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0].split("|").map(s => s.trim()), ["", "Nút chính", "`button-primary`", ""]);
    assert.doesNotMatch(guide.match(region)[0], /NEIGHBOR|src\/page|button-primary-large|prev|<style>/);
    const index = read(registry);
    assert.doesNotMatch(index, /<style>|NEIGHBOR/);
    const { offset, length } = JSON.parse(index).components.find(item => item.tag === tag);
    const range = Buffer.from(html).subarray(offset, offset + length).toString();
    assert.ok(range.includes("Lưu"));
    assert.doesNotMatch(range, /NEIGHBOR/);
    const preview = read(ref + "index.html");
    command("build");
    assert.equal(read(registry), index);
    assert.equal(read(ref + "index.html"), preview);
    assert.ok(JSON.parse(command("list", "--json")).includes(tag));
    const traced = (...args) => {
      write("ranges.log", "");
      const result = node("--import", new URL("./watch-range.mjs", import.meta.url).href, ...args);
      let position = offset;
      for (const line of read("ranges.log").trim().split("\n")) {
        const [start, bytes] = JSON.parse(line);
        assert.equal(start, position);
        position += bytes;
      }
      assert.equal(position, offset + length);
      return result;
    };
    const snippet = traced(reader, tag);
    assert.match(snippet, /<style>.*<\/style>[\s\S]+Lưu/);
    assert.ok(preview.includes(snippet));
    assert.doesNotMatch(snippet, /NEIGHBOR|component:|source|status/);
    assert.equal(traced(cli, "component", "get", tag), snippet);
    const json = JSON.parse(command("get", tag, "--json"));
    assert.equal(json.tag, tag);
    assert.equal(json.html.trim(), snippet);
    fail(reader, "button");
    write(source, html.replace("Nút chính", "Tùy chọn").replace('"name":"Nút chính","status":"used"', '"name":"Lưu","status":"used"'));
    command("sync");
    assert.match(read(guideline).match(region)[0], /Lưu/);
    write(source, html.replace("Lưu", "Mưu"));
    fail(reader, tag);
    fail(cli, "component", "check");
    write(source, html.replace('"used"', '"planned"').replace(',"source":"src/page.html"', ''));
    command("sync");
    assert.doesNotMatch(read(guideline).match(region)[0], /button-primary/);
  }
});

test("invalid markers and corrupt offsets fail without disclosing adjacent blocks", t => {
  const { node, read, write, fail } = project(t);
  const valid = block("first", "planned", "NEIGHBOR");
  write(source, valid);
  fail(reader, "first");
  node(cli, "component", "build");
  const index = JSON.parse(read(registry));
  index.components[0].offset += 1;
  write(registry, JSON.stringify(index));
  fail(reader, "first");
  fail(cli, "component", "get", "first");
  for (const malformed of [valid + "\n" + valid, valid.replace("/component:first", "/component:other"),
    valid.split("<!-- /component:")[0], valid.replace("NEIGHBOR", block("nested", "planned", "text"))]) {
    write(source, malformed);
    fail(cli, "component", "build");
  }
});

const target = ["--remote", "origin", "--branch", "main"];

function repository(t) {
  const fixture = project(t);
  const { git, cwd, read, write, node } = fixture;
  node(cli, "devops", "--init-git-scripts");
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
