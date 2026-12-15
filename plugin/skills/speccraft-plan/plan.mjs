import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [slug, summary] = process.argv.slice(2);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug || "") || !summary?.trim()) {
  throw new Error("Provide a kebab-case slug and a one-line summary.");
}
if (!existsSync(".speccraft/config.yaml")) throw new Error("Run speccraft-onboard first.");
const dir = join(".speccraft/changes", slug);
if (existsSync(join(dir, "change.yaml"))) throw new Error("Choose a new slug for this plan.");
mkdirSync(dir, { recursive:true });
for (const name of ["CHECKLIST.md","PLAN.md"]) {
  const file = join(dir, name);
  if (!existsSync(file)) {
    const local = new URL("assets/" + name, import.meta.url);
    const template = readFileSync(existsSync(local) ? local : new URL("../../../templates/change/" + name, import.meta.url), "utf8");
    writeFileSync(file, template.replace("{{SUMMARY}}", () => summary.trim().replace(/\s+/g," ")), {flag:"wx"});
  }
  console.log(file);
}
