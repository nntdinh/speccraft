"""SpecCraft Code Mode Workflow: Parallel 4-Angle Change Review.

Runs deterministic CLI validation first, then fans out 4 specialized reviewers
in parallel (Product Spec, Tech Architecture, UI/UX Consistency, Tasks/Swarm)
and aggregates only the clean Go/No-Go report into the parent context.
"""

import json
from pathlib import Path

slug = args["slug"]
model_tier = args.get("model", "flash")
root = Path(WORKSPACES[0]) if WORKSPACES else Path.cwd()
change_dir = root / ".speccraft" / "changes" / slug

phase("Load & Pre-check")
if not change_dir.exists():
    raise FileNotFoundError(f"Change directory not found: {change_dir}")

def read_text_safe(p: Path, max_chars: int = 12000) -> str:
    if not p.exists():
        return "(missing)"
    text = p.read_text(encoding="utf-8")
    return text[:max_chars] + ("\n...[truncated]" if len(text) > max_chars else "")

proposal = read_text_safe(change_dir / "proposal.md")
spec_delta = read_text_safe(change_dir / "spec-delta.md")
tech_design = read_text_safe(change_dir / "tech-design.md")
ui_spec = read_text_safe(change_dir / "ui-spec.md")
manifest = read_text_safe(change_dir / "change.yaml")
swarm_dashboard = read_text_safe(change_dir / "swarm-dashboard.md", 6000)

tasks_parts = []
if (change_dir / "tasks.md").exists():
    tasks_parts.append(f"### tasks.md\n{read_text_safe(change_dir / 'tasks.md')}")
tasks_dir = change_dir / "tasks"
if tasks_dir.is_dir():
    for shard in sorted(tasks_dir.glob("*.md")):
        tasks_parts.append(f"### tasks/{shard.name}\n{read_text_safe(shard)}")
tasks_bundle = "\n\n".join(tasks_parts) or "(no task files)"

docs_root = root / "docs"
rules_root = root / ".speccraft" / "rules"
design_system = read_text_safe(docs_root / "design" / "DESIGN.md", 6000)
tokens_json = read_text_safe(docs_root / "design" / "tokens.json", 4000)
system_arch = read_text_safe(docs_root / "architecture" / "SYSTEM.md", 6000)
modules_readme = read_text_safe(docs_root / "modules" / "README.md", 4000)
constitution_rules = read_text_safe(rules_root / "constitution.md", 4000)
backend_rules = read_text_safe(rules_root / "backend-architecture.md", 4000)
frontend_rules = read_text_safe(rules_root / "frontend-architecture.md", 4000)
design_guideline_rules = read_text_safe(rules_root / "design-guideline.md", 4000)

log(f"Loaded change '{slug}' and living docs context.")

review_schema = {
    "type": "object",
    "properties": {
        "angle": {"type": "string"},
        "verdict": {"type": "string", "enum": ["pass", "needs_changes", "blocked"]},
        "blockers": {"type": "array", "items": {"type": "string"}},
        "warnings": {"type": "array", "items": {"type": "string"}},
        "summary": {"type": "string"},
    },
    "required": ["angle", "verdict", "blockers", "warnings", "summary"],
}

review_angles = [
    (
        "Product Spec Reviewer",
        f"""Review change '{slug}' from a PRODUCT SPEC angle.
Check: Are requirements testable (Given/When/Then)? Are edge cases & non-goals explicit? Any ambiguity?
Keep blockers & warnings concise (max 5 bullets each).

--- change.yaml ---
{manifest}
--- proposal.md ---
{proposal}
--- spec-delta.md ---
{spec_delta}""",
    ),
    (
        "Tech Architecture Reviewer",
        f"""Review change '{slug}' from a TECHNICAL ARCHITECTURE angle.
Check: Compliance with constitution.md & backend-architecture.md, Modular Monolith boundaries (docs/modules/), consistency with SYSTEM.md, API/data contract clarity, security/perf risks, ADR triggers, and whether the Tiered Verification Matrix (incl. Docker Preview) matches the risk profile.

--- .speccraft/rules/constitution.md ---
{constitution_rules}
--- .speccraft/rules/backend-architecture.md ---
{backend_rules}
--- docs/modules/README.md ---
{modules_readme}
--- docs/architecture/SYSTEM.md ---
{system_arch}
--- tech-design.md ---
{tech_design}""",
    ),
    (
        "UI/UX Consistency Reviewer",
        f"""Review change '{slug}' from a UI/UX DESIGN angle.
Check: Compliance with constitution.md, frontend-architecture.md & design-guideline.md, alignment with DESIGN.md & tokens.json, all 4 UI states (Loading/Empty/Error/Success), user flow completeness, and whether co-located User Stories match the screens.

--- .speccraft/rules/constitution.md ---
{constitution_rules}
--- .speccraft/rules/frontend-architecture.md ---
{frontend_rules}
--- .speccraft/rules/design-guideline.md ---
{design_guideline_rules}
--- docs/design/DESIGN.md ---
{design_system}
--- docs/design/tokens.json ---
{tokens_json}
--- ui-spec.md ---
{ui_spec}""",
    ),
    (
        "Execution & Tasks Reviewer",
        f"""Review change '{slug}' from an EXECUTION & SWARM READINESS angle.
Check: Are tasks ordered cleanly? Are TDD tasks placed before core implementation? If sharded or Swarm-sized, are file ownership globs disjoint, are worker rule headers present, and is swarm-dashboard.md populated for tracking/resuming?

--- change.yaml ---
{manifest}
--- swarm-dashboard.md ---
{swarm_dashboard}
--- tasks ---
{tasks_bundle}""",
    ),
]

phase("Parallel 4-Angle Review")
results = await parallel(
    review_angles,
    lambda item: agent(
        item[1],
        schema=review_schema,
        role=item[0],
        model=model_tier,
    ),
)

phase("Synthesize Report")
overall = "GO"
if any(r["verdict"] == "blocked" for r in results):
    overall = "NO-GO (BLOCKED)"
elif any(r["verdict"] == "needs_changes" for r in results):
    overall = "NEEDS CHANGES"

lines = [f"# SpecCraft Review Report: `{slug}` — **{overall}**", ""]
for r in results:
    lines.append(f"## {r['angle']} (`{r['verdict']}`)")
    lines.append(r["summary"])
    if r["blockers"]:
        lines.append("**Blockers:**")
        for b in r["blockers"]:
            lines.append(f"- {b}")
    if r["warnings"]:
        lines.append("**Warnings:**")
        for w in r["warnings"]:
            lines.append(f"- {w}")
    lines.append("")

report = "\n".join(lines)
print(report)
