"""SpecCraft Code Mode Workflow: Living Docs Context Indexer.

Scans docs/ in Python and summarizes files in parallel using lightweight models
so parent agents get a compact, high-signal map without blowing up context.
"""

from pathlib import Path

docs_rel = args.get("docsRoot", "docs")
model_tier = args.get("model", "flash_lite")
root = Path(WORKSPACES[0]) if WORKSPACES else Path.cwd()
docs_dir = root / docs_rel

phase("Discover Docs")
if not docs_dir.exists():
    raise FileNotFoundError(f"Docs directory not found: {docs_dir}")

doc_files = sorted(
    p for p in docs_dir.rglob("*")
    if p.is_file() and p.suffix in {".md", ".json", ".yaml"}
)
log(f"Found {len(doc_files)} living doc file(s) under {docs_rel}/.")

summary_schema = {
    "type": "object",
    "properties": {
        "path": {"type": "string"},
        "purpose": {"type": "string"},
        "keyFacts": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["path", "purpose", "keyFacts"],
}

phase("Summarize in Parallel")
entries = await parallel(
    doc_files,
    lambda p: agent(
        f"""Summarize `{p.relative_to(root).as_posix()}` in 1 sentence purpose + up to 4 key facts (IDs, endpoints, components, tokens).

{p.read_text(encoding='utf-8', errors='replace')[:8000]}""",
        schema=summary_schema,
        role=f"Index {p.name}",
        model=model_tier,
    ),
)

phase("Emit Compact Index")
out = ["# SpecCraft Compact Living Docs Map", ""]
for e in entries:
    out.append(f"- **`{e['path']}`**: {e['purpose']}")
    for fact in e["keyFacts"]:
        out.append(f"  - {fact}")

print("\n".join(out))
