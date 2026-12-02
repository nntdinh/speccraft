"""SpecCraft Code Mode Workflow: Token-Efficient Brownfield Onboarding.

3-Tier Funnel:
  Tier 1: Load 0-token static scan (.speccraft/repo-map.md)
  Tier 2: 1 LLM call for Architecture Recon & Reading Budget Plan
  Tier 3: Parallel per-module deep-dive (hard cap per file) -> Reduce into Living Docs & Rules
"""

import json
from pathlib import Path

mode = args.get("mode", "full")  # "quick" | "full"
focus_raw = args.get("focus", "")
focus_set = {
    s.strip().lower()
    for s in focus_raw.split(",")
    if s.strip()
} if isinstance(focus_raw, str) else set()
model_tier = args.get("model", "flash")
max_files_per_module = int(args.get("maxFilesPerModule", 5))
max_chars_per_file = int(args.get("maxCharsPerFile", 10000))
max_modules = int(args.get("maxModules", 12))
write_docs = bool(args.get("writeDocs", False))

root = Path(WORKSPACES[0]) if WORKSPACES else Path.cwd()
repo_map_path = root / ".speccraft" / "repo-map.md"

phase("Tier 1: Load 0-Token Static Map")
if repo_map_path.exists():
    repo_map_md = repo_map_path.read_text(encoding="utf-8", errors="replace")[:24000]
    log(f"Loaded static map from {repo_map_path.relative_to(root).as_posix()} ({len(repo_map_md)} chars).")
else:
    # Minimal fallback scan in Python if `speccraft scan` was not run first
    ignored = {"node_modules", ".git", "dist", "build", ".next", "__pycache__", ".venv", ".speccraft"}
    sample_paths = []
    for p in sorted(root.rglob("*")):
        if any(part in ignored for part in p.parts):
            continue
        if p.is_file():
            sample_paths.append(p.relative_to(root).as_posix())
        if len(sample_paths) >= 120:
            break
    repo_map_md = "# Fallback Repo File List\n" + "\n".join(f"- `{s}`" for s in sample_paths)
    log("No .speccraft/repo-map.md found; using lightweight Python fallback list.")

phase("Tier 2: Architecture Recon & Reading Plan")
recon_schema = {
    "type": "object",
    "properties": {
        "projectSummary": {"type": "string"},
        "architectureStyle": {"type": "string"},
        "techStack": {"type": "array", "items": {"type": "string"}},
        "coreWorkflows": {"type": "array", "items": {"type": "string"}},
        "modules": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "purpose": {"type": "string"},
                    "representativeFiles": {
                        "type": "array",
                        "items": {"type": "string"},
                    },
                },
                "required": ["name", "purpose", "representativeFiles"],
            },
        },
    },
    "required": ["projectSummary", "architectureStyle", "techStack", "coreWorkflows", "modules"],
}

recon = await agent(
    f"""Analyze this 0-token static repository map and produce an Architecture Recon & Reading Plan.
Rules:
- Identify the architecture style (e.g. Modular Monolith, Clean Arch, MVC, CLI + Plugin, Next.js App Router).
- Group code into concise domain modules (at most {max_modules}).
- For each module, pick at most {max_files_per_module} highest-signal representative files (entry/route + core logic + schema/types). Skip tests, mocks, and boilerplate.
- List the top 2-4 end-to-end Core Workflows.

Static Map:
{repo_map_md}""",
    schema=recon_schema,
    role="Architecture Recon",
    model="inherit",
)

selected_modules = recon["modules"]
if focus_set:
    selected_modules = [
        m for m in selected_modules
        if m["name"].lower() in focus_set
    ]
selected_modules = selected_modules[:max_modules]
log(
    f"Architecture: {recon['architectureStyle']} | "
    f"Modules selected: {[m['name'] for m in selected_modules]}"
)


def read_budgeted_files(rel_paths):
    chunks = []
    for rel in rel_paths[:max_files_per_module]:
        target = root / rel
        if not target.exists() or not target.is_file():
            continue
        text = target.read_text(encoding="utf-8", errors="replace")
        truncated = len(text) > max_chars_per_file
        snippet = text[:max_chars_per_file]
        note = " [TRUNCATED]" if truncated else ""
        chunks.append(f"### File: `{rel}`{note}\n```\n{snippet}\n```")
    return "\n\n".join(chunks)


module_reports = []
if mode != "quick" and selected_modules:
    phase("Tier 3a: Parallel Module Deep-Dive (Map)")
    module_schema = {
        "type": "object",
        "properties": {
            "name": {"type": "string"},
            "summary": {"type": "string"},
            "observedConventions": {"type": "array", "items": {"type": "string"}},
            "keyContracts": {"type": "array", "items": {"type": "string"}},
            "moduleMarkdown": {"type": "string"},
        },
        "required": ["name", "summary", "observedConventions", "keyContracts", "moduleMarkdown"],
    }

    async def analyze_module(mod):
        code_bundle = read_budgeted_files(mod["representativeFiles"])
        return await agent(
            f"""Document domain module `{mod['name']}` ({mod['purpose']}) from ONLY the budgeted representative files below.
Requirements for `moduleMarkdown` (target <= 150 lines, hard max 220 lines):
1. Start with a 3-5 line Executive Summary.
2. Include a Mermaid flowchart or sequenceDiagram for the module's primary workflow.
3. Include a Contracts / Interfaces table (API endpoints, CLI commands, exported services, or schemas).
4. Include Key Files & Responsibilities (only real files from the bundle).
5. Do NOT invent behavior not supported by the code.

{code_bundle}""",
            schema=module_schema,
            role=f"Module: {mod['name']}",
            model=model_tier,
        )

    module_reports = await parallel(selected_modules, analyze_module)
    log(f"Completed parallel analysis of {len(module_reports)} module(s).")

phase("Tier 3b: Synthesize Living Docs & Rules (Reduce)")
synth_schema = {
    "type": "object",
    "properties": {
        "indexMarkdown": {"type": "string"},
        "systemMarkdown": {"type": "string"},
        "modulesReadmeMarkdown": {"type": "string"},
        "constitutionRules": {"type": "array", "items": {"type": "string"}},
        "backendRules": {"type": "array", "items": {"type": "string"}},
        "frontendRules": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "indexMarkdown",
        "systemMarkdown",
        "modulesReadmeMarkdown",
        "constitutionRules",
        "backendRules",
        "frontendRules",
    ],
}

compact_module_digests = [
    {
        "name": r["name"],
        "summary": r["summary"],
        "keyContracts": r["keyContracts"][:6],
        "observedConventions": r["observedConventions"][:6],
    }
    for r in module_reports
]

synthesis = await agent(
    f"""Synthesize SpecCraft Living Docs & Project Rules from the Architecture Recon and Module Digests below.
Do NOT read raw source code. Keep each markdown file concise (<= 150 lines) with Mermaid diagrams and tables.

Required outputs:
- `indexMarkdown`: `docs/INDEX.md` (5-line Executive Summary, Tech Stack, Core Workflows, Navigation links to `docs/architecture/SYSTEM.md` and `docs/modules/README.md`).
- `systemMarkdown`: `docs/architecture/SYSTEM.md` (Architecture style, Mermaid `flowchart TD` of components/modules, Data & Entrypoint overview, Core Workflows).
- `modulesReadmeMarkdown`: `docs/modules/README.md` (Table of all modules with link `docs/modules/<name>/MODULE.md`, purpose, and key contracts).
- `constitutionRules`, `backendRules`, `frontendRules`: Concrete, observed engineering conventions (3-6 bullets each; empty list if N/A).

Recon:
{json.dumps(recon, indent=2)}

Module Digests:
{json.dumps(compact_module_digests, indent=2)}""",
    schema=synth_schema,
    role="Docs Synthesizer",
    model="inherit",
)

written_files = []
if write_docs:
    phase("Write Living Docs")
    docs_dir = root / "docs"
    (docs_dir / "architecture").mkdir(parents=True, exist_ok=True)
    (docs_dir / "modules").mkdir(parents=True, exist_ok=True)

    targets = [
        (docs_dir / "INDEX.md", synthesis["indexMarkdown"]),
        (docs_dir / "architecture" / "SYSTEM.md", synthesis["systemMarkdown"]),
        (docs_dir / "modules" / "README.md", synthesis["modulesReadmeMarkdown"]),
    ]
    for r in module_reports:
        mod_dir = docs_dir / "modules" / r["name"]
        mod_dir.mkdir(parents=True, exist_ok=True)
        targets.append((mod_dir / "MODULE.md", r["moduleMarkdown"]))

    for target_path, content in targets:
        target_path.write_text(content.strip() + "\n", encoding="utf-8")
        written_files.append(target_path.relative_to(root).as_posix())
    log(f"Wrote {len(written_files)} Living Doc file(s).")

output = {
    "mode": mode,
    "architectureStyle": recon["architectureStyle"],
    "techStack": recon["techStack"],
    "coreWorkflows": recon["coreWorkflows"],
    "modules": [m["name"] for m in selected_modules],
    "writtenFiles": written_files,
    "extractedRules": {
        "constitution": synthesis["constitutionRules"],
        "backend": synthesis["backendRules"],
        "frontend": synthesis["frontendRules"],
    },
}
if not write_docs:
    output["drafts"] = {
        "docs/INDEX.md": synthesis["indexMarkdown"],
        "docs/architecture/SYSTEM.md": synthesis["systemMarkdown"],
        "docs/modules/README.md": synthesis["modulesReadmeMarkdown"],
        "modules": {r["name"]: r["moduleMarkdown"] for r in module_reports},
    }

print(json.dumps(output, indent=2))
