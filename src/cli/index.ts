#!/usr/bin/env node
import { Command } from "commander";
import { readFileSync } from "node:fs";
import { installPlugin } from "../core/plugin.js";

const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
const cli = new Command("speccraft").version(pkg.version).helpCommand(false);
cli.command("install-plugin")
  .description("Install SpecCraft workflow skills and Caveman writing style")
  .option("--target <agent>", "antigravity, codex or all", "antigravity")
  .option("--dest <directory>", "Override the agent home for one target")
  .option("--webkit", "Use .NET and Angular architecture templates")
  .action(options => {
    try {
      for (const {dir, backup, retired} of installPlugin(options)) {
        console.log("Installed", dir);
        if (backup) console.log(`Retired ${retired} entries. Backup: ${backup}`);
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
  });
cli.parse();
