import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, renameSync, rmdirSync } from "node:fs";
import { join } from "node:path";

function directory(path) {
  if (!lstatSync(path).isDirectory()) throw new Error("Expected a real directory: " + path);
}

function archive(slug, sha, accepted, ...extra) {
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
      !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha ?? "") ||
      accepted !== "--accepted" || extra.length)
    throw new Error("Expected <slug> <full-commit-sha> --accepted after live sign-off.");

  const root = ".speccraft";
  const changes = join(root, "changes");
  const source = join(changes, slug);
  const target = join(root, "archive");
  const dest = join(target, slug);
  for (const path of [root, changes, source]) directory(path);
  if (!lstatSync(join(root, "config.yaml")).isFile()) throw new Error("Missing project config.");
  if (!["PLAN.md", "SUMMARY.md"].some(file =>
    lstatSync(join(source, file), { throwIfNoEntry: false })?.isFile()))
    throw new Error("Missing active plan or summary.");

  const git = arg => execFileSync("git", ["rev-parse", arg], { encoding: "utf8", timeout: 10000 }).trim();
  if (git("--show-prefix") || git("HEAD") !== sha) throw new Error("Check project root and accepted commit.");
  const lock = join(root, ".archive-" + slug + ".lock");
  mkdirSync(lock);
  try {
    directory(source);
    mkdirSync(target, { recursive: true });
    directory(target);
    if (lstatSync(dest, { throwIfNoEntry: false })) throw new Error("Archive destination already exists.");
    renameSync(source, dest);
  } finally {
    rmdirSync(lock);
  }
  console.log("Archived", dest, sha);
}

try {
  archive(...process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
