import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const local = new URL("assets/", import.meta.url);
const assets = fileURLToPath(existsSync(local) ? local : new URL("../../../templates/onboard/", import.meta.url));
const name = process.argv[2] || basename(process.cwd());

function create(file, content) {
  if (existsSync(file)) return;
  mkdirSync(dirname(file), {recursive:true});
  writeFileSync(file, content, {flag:"wx"});
  console.log(file);
}

for (const file of readdirSync(assets, {recursive:true, withFileTypes:true})) {
  if (!file.isFile()) continue;
  const source = join(file.parentPath ?? file.path, file.name);
  const text = readFileSync(source, "utf8");
  create(relative(assets, source), text.replaceAll("{{PROJECT_NAME}}", () => name));
}
const docker = ["compose.yml","compose.yaml","docker-compose.yml","docker-compose.yaml"].some(f => existsSync(f));
const commands = docker ? "  build: docker compose up -d --build" : "  build: npm run build\n  start: npm start";
create(".speccraft/config.yaml", `projectName: ${JSON.stringify(name)}
preview:
  mode: ${docker ? "docker" : "local"}
${commands}
  healthcheck: http://localhost:3000
  url: http://localhost:3000
`);
