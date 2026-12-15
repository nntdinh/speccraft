import { execSync, spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { parseArgs } from "node:util";

const string = { type: "string" };
const { values: { build, start, url, health = url, timeout = "60000" } } =
  parseArgs({options: {build: string, start: string, url: string, health: string, timeout: string}});

async function ready(link, ms) {
  try {
    const response = await fetch(link, {signal: AbortSignal.timeout(Math.min(3000, ms))});
    await response.body?.cancel();
    return response.ok;
  } catch {
    return false;
  }
}

try {
  if (!build?.trim() || !url || !Number.isSafeInteger(+timeout) || +timeout < 1 || +timeout > 600000)
    throw new Error("Provide --build, --url and a timeout of 1–600000 ms.");
  const links = [...new Set([health, url])];
  for (const link of links) {
    if (!["http:", "https:"].includes(new URL(link).protocol)) throw new Error("Expected HTTP or HTTPS.");
  }
  if (start && await ready(health, 1000)) throw new Error("Stop the existing preview before restarting.");
  execSync(build, {stdio:"inherit", timeout:600000});
  if (start) {
    const child = spawn(start, {shell:true, stdio:"ignore", detached:true, windowsHide:true});
    child.unref();
  }
  const end = Date.now() + Number(timeout);
  for (const link of links) {
    while (!await ready(link, Math.max(1, end - Date.now()))) {
      if (Date.now() >= end) throw new Error("Preview unavailable: " + link);
      await wait(Math.min(400, end - Date.now()));
    }
  }
  console.log("Ready", url);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
