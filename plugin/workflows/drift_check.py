"""SpecCraft Code Mode Workflow: Living Docs Drift Detector.

Collects git diff in Python (filtering lockfiles and build outputs to save tokens),
then fans out 3 flash agents (Product, Architecture, Design) to pinpoint exact
Living Docs under docs/ that must be updated before archiving the change.
"""

import subprocess
from pathlib import Path

slug = args["slug"]
base_ref = args.get("baseRef", "HEAD")
model_tier = args.get("model", "flash")
root = Path(WORKSPACES[0]) if WORKSPACES else Path.cwd()
docs_root = root / "docs"
change_dir = root / ".speccraft" / "changes" / slug

phase("Collect & Filter Git Diff")
def run_git(cmd: list[str]) -> str:
    res = subprocess.run(
        ["git", *cmd],
        cwd=str(root),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    return res.stdout.strip()

diff_stat = run_git(["diff", "--stat", base_ref])
raw_diff = run_git([
    "diff",
    base_ref,
    "--",
    ".",
    ":(exclude)package-lock.json",
    ":(exclude)pnpm-lock.yaml",
    ":(exclude)yarn.lock",
    ":(exclude)dist/*",
])

# Trim overly long diffs to keep sub-agent prompts tight
trimmed_diff = raw_diff[:18000] + ("\n...[diff truncated]" if len(raw_diff) > 18000 else "")
log(f"Diff stat collected ({len(raw_diff)} chars raw, {len(trimmed_diff)} chars sent).")

def bundle_dir_docs(subdir: Path, limit: int = 8000) -> str:
    if not subdir.exists():
        return "(directory missing)"
    parts = []
    used = 0
    for p in sorted(subdir.rglob("*")):
        if p.is_file() and p.suffix in {".md", ".json", ".yaml"}:
            rel = p.relative_to(root).as_posix()
            txt = p.read_text(encoding="utf-8", errors="replace")
            chunk = f"### {rel}\n{txt}\n"
            if used + len(chunk) > limit:
                parts.append(f"### {rel}\n(truncated due to budget)\n")
                break
            parts.append(chunk)
            used += len(chunk)
    return "\n".join(parts) or "(no docs)"

drift_schema = {
    "type": "object",
    "properties": {
        "pillar": {"type": "string"},
        "hasDrift": {"type": "boolean"},
        "updates": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "docPath": {"type": "string"},
                    "reason": {"type": "string"},
                    "suggestedPatch": {"type": "string"},
                },
                "required": ["docPath", "reason", "suggestedPatch"],
            },
        },
    },
    "required": ["pillar", "hasDrift", "updates"],
}

pillars = [
    ("modules", docs_root / "modules"),
    ("product", docs_root / "product"),
    ("architecture", docs_root / "architecture"),
    ("design", docs_root / "design"),
]

phase("Parallel Pillar Drift Check")
drift_results = await parallel(
    pillars,
    lambda item: agent(
        f"""Inspect whether the code changes for '{slug}' cause drift in the '{item[0]}' Living Docs.
Only flag real discrepancies (new endpoints, changed capabilities, updated tokens/screens, architecture changes).
Modular Monolith rule: Group module-specific User Stories and API/Event Contracts inside docs/modules/<module>/MODULE.md rather than scattering them in global files.

--- git diff --stat ---
{diff_stat}

--- filtered git diff ---
{trimmed_diff}

--- Current docs/{item[0]}/ ---
{bundle_dir_docs(item[1])}""",
        schema=drift_schema,
        role=f"Drift Check: {item[0]}",
        model=model_tier,
    ),
)

phase("Emit Drift Report")
lines = [f"# Living Docs Drift Report for `{slug}`", ""]
any_drift = False
for res in drift_results:
    status = "DRIFT DETECTED" if res["hasDrift"] else "IN SYNC"
    lines.append(f"## Pillar: `{res['pillar']}` — {status}")
    if res["updates"]:
        any_drift = True
        for u in res["updates"]:
            lines.append(f"- **`{u['docPath']}`**: {u['reason']}")
            lines.append(f"  - *Patch:* {u['suggestedPatch']}")
    else:
        lines.append("- No living doc updates needed.")
    lines.append("")

if not any_drift:
    lines.append("All Living Docs appear in sync. Ready to run `speccraft archive`.")

print("\n".join(lines))
