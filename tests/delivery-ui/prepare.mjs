import { copyFileSync, mkdirSync } from "node:fs";

const dist = new URL("./dist/", import.meta.url);
mkdirSync(dist, {recursive:true});
copyFileSync(new URL("../../templates/onboard/.speccraft/design/components.html", import.meta.url),
  new URL("index.html", dist));
