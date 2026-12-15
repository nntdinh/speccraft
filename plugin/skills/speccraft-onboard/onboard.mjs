import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const local = new URL("assets/", import.meta.url);
const assets = fileURLToPath(existsSync(local) ? local : new URL("../../../templates/onboard/", import.meta.url));
const name = process.argv[2] || basename(process.cwd());

const presets = fileURLToPath(new URL(existsSync(local) ? "presets/" : "../../../templates/presets/", import.meta.url));
const config = ".speccraft/config.yaml";
const settings = existsSync(config) ? readFileSync(config, "utf8") : "";
const saved = settings.match(/^profile:[ \t]*["']?([\w-]+)["']?[ \t]*(?:#.*)?$/m)?.[1];
if (!saved && /^profile:/m.test(settings)) throw new Error("Check profile in " + config);
const profile = process.argv[3] || saved;
const profiles = ["webkit", "web", "backend", "frontend", "mobile", "desktop", "cli"];
if (!profiles.includes(profile)) throw new Error("Choose project profile: " + profiles.join(", "));
if (saved && saved !== profile) throw new Error("Existing profile: " + saved + ". Confirm migration first.");

function create(file, content) {
  if (existsSync(file)) return;
  mkdirSync(dirname(file), {recursive:true});
  writeFileSync(file, content, {flag:"wx"});
  console.log(file);
}

function copy(file, source = join(assets, file)) {
  create(file, readFileSync(source, "utf8").replaceAll("{{PROJECT_NAME}}", () => name));
}

const rules = ".speccraft/rules/";
const full = profile === "webkit" || profile === "web";
const native = profile === "mobile" || profile === "desktop";
const requested = process.argv.slice(4);
const webkit = requested.length === 1 && requested[0] === "webkit";
const allowed = full ? ["backend", "frontend"] : native || profile === "cli" ? [] : [profile];
if (webkit ? !full : requested.some(layer => !allowed.includes(layer))) {
  throw new Error("Unsupported architecture for " + profile);
}
const layers = native || profile === "cli" ? [profile] : webkit ? allowed : requested;
const docker = ["compose.yml","compose.yaml","docker-compose.yml","docker-compose.yaml"].some(f => existsSync(f));
const preview = docker && !native && profile !== "cli" ? "  mode: docker\n  build: docker compose up -d --build" : "  mode: local";
create(config, `projectName: ${JSON.stringify(name)}
profile: ${profile}
preview:
${preview}
`);

copy("docs/INDEX.md");
for (const rule of ["constitution", "engineering-principles", "behaviour-guideline"]) {
  copy(rules + rule + ".md");
}
for (const layer of layers) {
  const file = layer + "-architecture.md";
  const source = webkit ? join(presets, "webkit", file)
    : native || profile === "cli" ? join(presets, "platform", file) : undefined;
  copy(rules + file, source);
}
if (full || profile === "frontend" || native) {
  copy(rules + "design-guideline.md", native ? join(presets, "platform/design-guideline.md") : undefined);
  copy(".speccraft/design/tokens.json");
  if (!native) copy(".speccraft/design/components.html");
}
