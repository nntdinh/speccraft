import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash, randomUUID } from "node:crypto";
import { ComponentMetadataSchema, ComponentRegistrySchema, type ComponentMetadata, type ComponentRegistry } from "../schemas/component.js";
import { getTemplatesDir } from "./paths.js";
import { getRuleFilePath } from "./rules.js";

type Block = ComponentMetadata & { html: string };
type Reader = {
  fingerprint(stat: fs.BigIntStats): ComponentRegistry["source"];
  lookup(dir: string, tag: string, registry: ComponentRegistry): { tag: string; html: string };
};

function writeAtomic(file: string, content: string) {
  if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === content) return;
  const tmp = file + "." + randomUUID();
  try {
    fs.writeFileSync(tmp, content, {flag:"wx"});
    fs.renameSync(tmp, file);
  } finally { fs.rmSync(tmp, {force:true}); }
}

function parse(source: string, stamp: ComponentRegistry["source"]) {
  const blocks = new Map<string, Block>();
  const components: ComponentRegistry["components"] = [];
  const marker = /<!--\s*(\/?)component:([\s\S]*?)-->/g;
  let open: { tag:string; start:number; body:number } | undefined;
  let previous = 0, offset = 0;
  for (const match of source.matchAll(marker)) {
    const [raw, close, name] = match;
    const tag = name.trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag) || raw !== "<!-- " + close + "component:" + tag + " -->")
      throw new Error("Invalid component marker");
    if (!close) {
      if (open || blocks.has(tag)) throw new Error("Nested or duplicate component: " + tag);
      open = {tag, start:match.index, body:match.index + raw.length};
      continue;
    }
    if (!open || open.tag !== tag) throw new Error("Unpaired component: " + tag);
    const inner = source.slice(open.body,match.index).trim();
    const meta = /^<!--\s*([\s\S]*?)-->/.exec(inner);
    if (!meta) throw new Error("Missing metadata: " + tag);
    let metadata: ComponentMetadata;
    try { metadata = ComponentMetadataSchema.parse(JSON.parse(meta[1])); }
    catch { throw new Error("Invalid metadata: " + tag); }
    const html = inner.slice(meta[0].length).trim();
    if (!html || /\{\{(?:STATUS|SOURCE|CODE|PREVIEW):/.test(html))
      throw new Error("Component must contain standalone HTML: " + tag);
    blocks.set(tag,{...metadata,html});
    const end = match.index + raw.length;
    const bytes = Buffer.from(source.slice(open.start,end));
    offset += Buffer.byteLength(source.slice(previous,open.start));
    components.push({tag,offset,length:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")});
    offset += bytes.length;
    previous = end;
    open = undefined;
  }
  if (open || !blocks.size || /<!--\s*\/?component:/.test(source.slice(previous)))
    throw new Error("Missing component or closing marker");
  const registry = ComponentRegistrySchema.parse({version:1,source:stamp,components});
  const preview = source.replace(/\{\{(STATUS|SOURCE|CODE|PREVIEW):([^}]+)\}\}/g, (_, key, tag) => {
    const block = blocks.get(tag);
    if (!block) throw new Error("Unknown preview reference");
    if (key === "STATUS") return block.status;
    if (key === "PREVIEW") return block.html;
    return (key === "SOURCE" ? block.source ?? "" : block.html)
      .replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
      .replaceAll('"',"&quot;").replaceAll("'","&#39;");
  });
  return {registry,preview,blocks};
}

function updateTable(guide:string, blocks:Map<string,Block>) {
  const start = "<!-- component-ref:start -->", stop = "<!-- component-ref:end -->";
  const nl = guide.includes("\r\n") ? "\r\n" : "\n";
  const lines = [start, "| Tên component | Tag |", "| --- | --- |"];
  for (const [tag, item] of blocks) {
    if (item.status === "used") lines.push("| " + item.name + " | `" + tag + "` |");
  }
  const table = [...lines, stop].join(nl);
  if (!guide.includes(start) && !guide.includes(stop))
    return guide + nl + "## Component đang dùng" + nl + nl + table + nl;
  if (guide.split(start).length !== 2 || guide.split(stop).length !== 2 || guide.indexOf(stop) < guide.indexOf(start))
    throw new Error("Invalid managed component table markers");
  return guide.slice(0, guide.indexOf(start)) + table + guide.slice(guide.indexOf(stop) + stop.length);
}

export async function component(cwd:string, action:string, tag?:string) {
  const dir = path.join(cwd, ".speccraft/component-ref");
  const source = path.join(dir,"all-components.html");
  const index = path.join(dir,"registry.json");
  const page = path.join(dir,"index.html");
  const reader:Reader = await import(pathToFileURL(path.join(getTemplatesDir(),"devops/get-component.mjs")).href);
  const stamp = () => reader.fingerprint(fs.statSync(source,{bigint:true}));
  if (action === "get" || action === "list") {
    let registry: ComponentRegistry;
    try { registry = ComponentRegistrySchema.parse(JSON.parse(fs.readFileSync(index,"utf8"))); }
    catch { throw new Error("Invalid or missing index. Run speccraft component build."); }
    if (action === "get") return reader.lookup(dir,tag ?? "",registry);
    if (JSON.stringify(stamp()) !== JSON.stringify(registry.source)) throw new Error("Stale index. Run speccraft component build.");
    return registry.components.map(item => item.tag);
  }
  const before = stamp();
  const input = fs.readFileSync(source,"utf8");
  const {registry,preview,blocks} = parse(input,before);
  if (JSON.stringify(stamp()) !== JSON.stringify(before)) throw new Error("Source changed during build");
  const json = JSON.stringify(registry,null,2) + "\n";
  if (action === "build") {
    writeAtomic(page,preview);
    writeAtomic(index,json);
  } else {
    const file = getRuleFilePath(cwd,"design");
    const guide = fs.readFileSync(file,"utf8");
    const expected = updateTable(guide,blocks);
    if (action === "sync") writeAtomic(file,expected);
    else if (action === "check") {
      if (guide !== expected) throw new Error("Guideline table differs. Run speccraft component sync.");
      if (json !== fs.readFileSync(index,"utf8") || preview !== fs.readFileSync(page,"utf8"))
        throw new Error("Stale output. Run speccraft component build.");
    } else throw new Error("Unknown component action");
  }
  return {action,count:blocks.size};
}
