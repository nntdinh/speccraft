import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import type { RuleEntry, RuleScope } from "./rules.js";

export interface PromptIO {
  ask(question: string): Promise<string>;
  log(message: string): void;
}

export interface InitPromptResult {
  ruleOverrides: Partial<Record<RuleScope, string>>;
  skipRuleScopes: RuleScope[];
}

const SCOPE_LABELS: Record<RuleScope, string> = {
  general: "Project Constitution",
  engineering: "Engineering Principles",
  behaviour: "Behaviour Guidelines",
  backend: "Backend System Architecture",
  frontend: "Frontend System Architecture",
  design: "Design Guideline",
};

function formatInlineRule(scope: RuleScope, rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("#")) {
    return `${trimmed}\n`;
  }
  return `# ${SCOPE_LABELS[scope]} Rules\n\n${trimmed}\n`;
}

export async function promptMissingGuidelines(
  cwd: string,
  missing: RuleEntry[],
  io?: PromptIO
): Promise<InitPromptResult> {
  const ruleOverrides: Partial<Record<RuleScope, string>> = {};
  const skipRuleScopes: RuleScope[] = [];

  if (missing.length === 0) {
    return { ruleOverrides, skipRuleScopes };
  }

  let rl: ReturnType<typeof createInterface> | null = null;
  const activeIO: PromptIO =
    io ??
    (() => {
      rl = createInterface({ input, output });
      return {
        ask: (q: string) => rl!.question(q),
        log: (m: string) => console.log(m),
      };
    })();

  try {
    activeIO.log("\nMissing project guideline files detected:");
    for (const entry of missing) {
      activeIO.log(`  - ${entry.relPath} (${SCOPE_LABELS[entry.scope]})`);
    }
    activeIO.log(
      "\nHow would you like to initialize these guideline files?\n" +
        "  [1] Generate all from SpecCraft templates (default)\n" +
        "  [2] Configure each file (provide file path, enter inline, generate, or skip)"
    );

    const topChoice = (await activeIO.ask("Choose [1/2] (default 1): ")).trim();
    if (topChoice !== "2") {
      return { ruleOverrides, skipRuleScopes };
    }

    for (const entry of missing) {
      activeIO.log(
        `\n${SCOPE_LABELS[entry.scope]} (${entry.relPath}):\n` +
          "  [1] Generate from template (default)\n" +
          "  [2] Import from an existing file path\n" +
          "  [3] Enter custom guidelines inline\n" +
          "  [4] Skip for now"
      );
      const choice = (await activeIO.ask("Choose [1-4] (default 1): ")).trim();

      if (choice === "2") {
        const rawPath = (
          await activeIO.ask("  Enter path to existing guideline file: ")
        ).trim();
        if (rawPath) {
          const resolved = path.resolve(cwd, rawPath);
          if (existsSync(resolved)) {
            ruleOverrides[entry.scope] = readFileSync(resolved, "utf8");
            activeIO.log(`  Imported ${entry.relPath} from ${rawPath}`);
          } else {
            activeIO.log(
              `  File not found (${rawPath}); falling back to default template.`
            );
          }
        }
      } else if (choice === "3") {
        activeIO.log(
          "  Enter guidelines (submit an empty line when finished):"
        );
        const lines: string[] = [];
        while (true) {
          const line = await activeIO.ask("  > ");
          if (line.trim() === "") break;
          lines.push(line);
        }
        if (lines.length > 0) {
          ruleOverrides[entry.scope] = formatInlineRule(
            entry.scope,
            lines.join("\n")
          );
          activeIO.log(`  Saved custom guidelines for ${entry.relPath}`);
        } else {
          activeIO.log("  No text entered; falling back to default template.");
        }
      } else if (choice === "4") {
        skipRuleScopes.push(entry.scope);
        activeIO.log(`  Skipped ${entry.relPath}`);
      }
    }

    return { ruleOverrides, skipRuleScopes };
  } finally {
    if (rl) {
      (rl as ReturnType<typeof createInterface>).close();
    }
  }
}
