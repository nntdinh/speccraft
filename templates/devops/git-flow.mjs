#!/usr/bin/env node
// Node 20+. Run from the repository root. Only --apply can stage, commit, tag or push.
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

function ensure(ok, message) {
  if (!ok) throw new Error(message);
}

function run(command, args) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    env: { ...process.env, GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", GIT_LITERAL_PATHSPECS: "1" },
  });
  ensure(result.status === 0, command + " " + args[0] + " failed. Check local logs and repository state.");
  return result.stdout.trimEnd();
}
const git = (...args) => run("git", args);
const version = file => JSON.parse(readFileSync(file, "utf8")).version;
const status = () => git("status", "--porcelain", "-uall");
const staged = () => git("diff", "--cached", "--name-only", "-z").split("\0").filter(Boolean);

function bump(current, kind) {
  const i = ["major", "minor", "patch"].indexOf(kind);
  ensure(i >= 0 && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(current),
    "Expected release patch|minor|major and a stable npm version.");
  const parts = current.split(".").map(Number);
  parts[i]++;
  ensure(parts.every(Number.isSafeInteger), "Version exceeds safe integer limits.");
  return parts.map((v, j) => j > i ? 0 : v).join(".");
}

function validateFile(file) {
  ensure(file && !path.isAbsolute(file) && !/[\x00-\x1f:*?]/.test(file)
    && !file.split(/[\\/]/).some(p => !p || p === "." || p === ".." ||
      /^(?:\.git|\.env(?:\..*)?|\.npmrc|\.netrc|id_(?:rsa|ed25519)|credentials(?:\..*)?|secrets?(?:\..*)?|.*\.(?:pem|key|pfx|p12))$/i.test(p)),
    "Use individual non-sensitive repository paths.");
  const parts = file.split(/[\\/]/);
  for (let i = 1; i <= parts.length; i++) {
    const value = lstatSync(parts.slice(0, i).join("/"));
    ensure(i === parts.length ? value.isFile() : value.isDirectory(), "Only regular files are supported.");
  }
  return parts.join("/");
}

function release(next) {
  const fields = ["package.json", "package-lock.json", "npm-shrinkwrap.json", "plugin/plugin.json"]
    .filter(file => existsSync(file));
  const args = ["version", next, "--no-git-tag-version", "--no-audit", "--no-fund"];
  if (process.platform === "win32") {
    run(process.execPath, [path.join(path.dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"), ...args]);
  } else run("npm", args);
  for (const file of fields) {
    ensure(version(file) === next, "Version not synchronized: " + file);
  }
  const changed = git("diff", "HEAD", "--name-only", "-z").split("\0").filter(Boolean);
  ensure(changed.every(f => fields.includes(f)) && !git("ls-files", "--others", "--exclude-standard"),
    "Unexpected hook output. Review local changes.");
  return fields;
}

function main() {
  const args = process.argv.slice(2);
  const mode = args.shift();
  const split = args.indexOf("--");
  const files = split < 0 ? [] : args.splice(split).slice(1);
  const { values, positionals } = parseArgs({
    args, allowPositionals: true, options: {
      apply: {type:"boolean"}, remote: {type:"string"}, branch: {type:"string"}, message: {type:"string"},
    },
  });
  ensure(["check","release","commit-push"].includes(mode), "Expected check, commit-push or release.");
  ensure(!git("rev-parse","--show-prefix"), "Run from repository root.");
  const branch = git("branch","--show-current");
  const sha = git("rev-parse","HEAD");
  const current = existsSync("package.json") ? version("package.json") : null;
  if (mode === "check") {
    console.log(JSON.stringify({git:git("--version"),branch,sha,tags:git("tag","--points-at","HEAD"),
      version:current,status:status()},null,2));
    return;
  }
  ensure(branch && (!values.branch || branch === values.branch), "Checkout the selected branch first.");
  ensure(!staged().length, "Index must be clean.");
  ensure(!["MERGE_HEAD","CHERRY_PICK_HEAD","REVERT_HEAD","rebase-apply","rebase-merge"].some(
    state => existsSync(git("rev-parse","--git-path",state))), "Finish the active Git operation first.");
  let selected = [], tag, next, message;
  if (mode === "release") {
    ensure(!files.length && positionals.length === 1 && !values.message, "Expected release patch|minor|major.");
    ensure(!status() && git("rev-parse","--is-shallow-repository") === "false", "Release requires a clean full checkout.");
    next = bump(current,positionals[0]);
    tag = "v" + next;
    ensure(!git("tag","--list",tag), "Tag already exists: " + tag);
    message = "chore(release): " + tag;
  } else {
    ensure(!positionals.length && files.length && values.message?.trim(), "Expected --message <text> -- file ...");
    selected = files.map(validateFile);
    message = values.message;
  }
  if (!values.apply) {
    console.log(JSON.stringify({dryRun:true,mode,branch,sha,remote:values.remote,selected,tag,message},null,2));
    return;
  }
  const remote = values.remote;
  ensure(values.branch && remote && /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(remote)
    && git("remote").split(/\r?\n/).includes(remote), "Apply requires --branch and --remote with a configured remote name.");
  git("check-ref-format","--branch",branch);
  ensure(git("remote","get-url","--push","--all",remote) === git("remote","get-url",remote),
    "Expected one matching fetch and push destination.");
  const head = "refs/heads/" + branch;
  const refs = git("ls-remote","--refs",remote,head,...(tag ? ["refs/tags/" + tag] : []));
  ensure(refs === sha + "\t" + head, "Remote tip differs, branch missing or tag already exists. Synchronize before retrying.");
  if (next) selected = release(next);
  ensure(git("rev-parse","HEAD") === sha && git("branch","--show-current") === branch, "Checkout changed during preparation.");
  git("add","--",...selected);
  const changes = staged();
  ensure(changes.length && changes.every(f => selected.includes(f)), "No changes or unexpected staged files.");
  git("commit","-m",message);
  const commit = git("rev-parse","HEAD");
  const push = ["push","--atomic","--no-follow-tags",remote,commit + ":" + head];
  try {
    if (tag) {
      git("tag","-a",tag,"-m",message,commit);
      push.push("refs/tags/" + tag + ":refs/tags/" + tag);
    }
    git(...push);
  } catch {
    throw new Error("Local commit " + commit + " " + (tag ?? "") +
      ". Check local/remote refs before retrying this exact push. Do not bump again. Git argv " + JSON.stringify(push));
  }
  console.log(JSON.stringify({branch,commit,tag}));
}

try { main(); }
catch (err) { console.error(err.message); process.exitCode = 1; }
