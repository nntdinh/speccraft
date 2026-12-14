#!/usr/bin/env node
// Self-contained so a scaffolded app can read its own catalog without installing SpecCraft.
import { openSync, closeSync, readSync, fstatSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function fingerprint(stat) {
  return Object.fromEntries(["size", "mtimeNs", "ctimeNs", "dev", "ino"].map(k => [k, String(stat[k])]));
}

export function lookup(dir, tag, registry) {
  const invalid = () => { throw new Error("Invalid or stale index. Run speccraft component build."); };
  if (!registry) {
    try { registry = JSON.parse(readFileSync(path.join(dir, "registry.json"), "utf8")); }
    catch { invalid(); }
  }
  if (registry?.version !== 1 || !Array.isArray(registry.components)) invalid();
  const fd = openSync(path.join(dir, "all-components.html"), "r");
  try {
    function verify() {
      const stamp = fingerprint(fstatSync(fd, { bigint: true }));
      if (Object.entries(stamp).some(([k, v]) => registry.source?.[k] !== v)) invalid();
      return Number(stamp.size);
    }
    const size = verify();
    const tags = new Set();
    let end = 0, found;
    for (const item of registry.components) {
      if (typeof item?.tag !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.tag)
          || tags.has(item.tag) || !Number.isSafeInteger(item.offset) || item.offset < end
          || !Number.isSafeInteger(item.length) || item.length < 1 || item.offset + item.length > size
          || !/^[a-f0-9]{64}$/.test(item.sha256)) invalid();
      end = item.offset + item.length;
      tags.add(item.tag);
      if (item.tag === tag) found = item;
    }
    if (!found) throw new Error("Unknown component. Run speccraft component list.");
    const buf = Buffer.alloc(found.length);
    let pos = 0;
    while (pos < buf.length) {
      const n = readSync(fd, buf, pos, buf.length - pos, found.offset + pos);
      if (!n) invalid();
      pos += n;
    }
    verify();
    if (createHash("sha256").update(buf).digest("hex") !== found.sha256) invalid();
    const block = buf.toString("utf8");
    const start = "<!-- component:" + tag + " -->";
    const stop = "<!-- /component:" + tag + " -->";
    if (!block.startsWith(start) || !block.endsWith(stop)) invalid();
    const body = block.slice(start.length, -stop.length).trim();
    if (!body.startsWith("<!--") || !body.includes("-->") || /<!--\s*\/?component:/.test(body)) invalid();
    return { tag, html: body.slice(body.indexOf("-->") + 3).trim() };
  } finally { closeSync(fd); }
}

export function main() {
  try {
    if (process.argv.length !== 3) throw new Error("Usage: node scripts/get-component.mjs <tag>");
    console.log(lookup(".speccraft/component-ref", process.argv[2]).html);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
