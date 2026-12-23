# SpecCraft

Install once. Describe a change or bug. Review the proposal and test the result before Git commits.

## Install

Node.js 20.1 or later. From this checkout:

```sh
npm ci
npm run build
node dist/cli/index.js install-plugin --target all
```

The installed CLI exposes only `speccraft install-plugin`. Choose `--target codex`, `antigravity` (default) or `all`. Use `--dest <directory>` for an isolated single-target install. All presets ship together. Drop the old `--webkit` flag.

Reload your agent after installing. Codex uses CODEX_HOME or ~/.codex. Antigravity uses ~/.gemini/config/plugins/speccraft. The installer updates managed instructions and five skills. It retires known older SpecCraft skills and Antigravity workflows. Personal skills and instructions outside the managed block stay in place.

On upgrade, the CLI prints a backup path under `.speccraft-backups/install-*` in the target home. Changed files and retired entries retain their relative paths. Copy back the edits you need. Reinstalling identical files creates no new backup. Existing project folders are untouched.

## Use in chat

`speccraft-caveman` applies by default to chat and docs. Lead with the result. Keep evidence, risks and required sections. Ask for more detail when needed.

| Ask | Skill | Result |
| --- | --- | --- |
| Set up this app from my brief or existing code | speccraft-onboard | Project rules, relevant UI assets, docs and preview settings |
| Plan this requirement | speccraft-plan | Problem summary, CHECKLIST.md and PLAN.md. Waits for approval |
| Move this label down 4px | speccraft-plan | Quick edit suggestion without planning files |
| Investigate duplicate orders | speccraft-fixbug | Cause, reproduction and proposed fix for approval |
| Implement approved work | speccraft-implement | Tests, build, live sign-off, task commits and archive |

Ask to proceed immediately for a small, reversible presentation edit. Otherwise confirm the quick suggestion. Large changes get a plan. Large tasks and difficult bugs get an optional branch suggestion. A bug always needs diagnosis and approval first. For severe bugs or those likely to recur, the agent suggests a project rule for a missed step, a unit test for isolated logic or an integration test for interactions. Approve each suggestion separately.

Review the running version before accepting. Feedback repeats verification. Acceptance authorizes local task commits followed by one archive move. Ignored records stay local. Versioned records get a separate documentation commit. No automatic push. If Git fails, the change stays active. If archival fails, retry only the failed step.

The skills guide the AI. Their Node helpers create files or run reviewed commands. They work without installing packages in the target app.

## Project profiles

Run `speccraft install-plugin --target all` once. In each project ask “Onboard this project”. The AI reads the brief or code, asks if unclear and saves the choice in new project configs.

| Project | Profile | Architecture | UI |
| --- | --- | --- | --- |
| Full-stack web including .NET + Angular | web | — | Web |
| API or service | backend | — | — |
| Web UI only | frontend | — | Web |
| Mobile | mobile | Mobile | Native |
| Desktop | desktop | Desktop | Native |
| CLI or automation | cli | CLI | — |

Backend and frontend architecture files are opt-in. Ask for either, both, or “Use WebKit” for the .NET + Angular pair. Existing rules stay intact.

Every project gets constitution, engineering principles and behaviour guidelines. UI projects get design guidelines and tokens. Web includes 24 HTML samples. Native apps use platform examples.

## Project layout

```text
.speccraft/
  config.yaml
  rules/       shared rules + project architecture + applicable design rules
  design/      UI only, components.html for web
  changes/<slug>/
    CHECKLIST.md
    PLAN.md
    SUMMARY.md  (quick edits and bugs use this alone at closeout)
  archive/<slug>/
docs/
  INDEX.md
  modules/<module>/MODULE.md
```

Onboard preserves existing files. Review generated build and start commands, ports and routes with the agent. Docker requires a running engine. Verify the feature via HTTP, a platform launch or a CLI command. Existing configs without a profile stay intact. Confirm the profile again on legacy projects.

Old projects keep their data. Complete older manifest changes with the previous version. Public commands other than install-plugin have been removed.

## Development

```sh
npm run typecheck
npm run build
npm test
node --test tests/delivery-integration/packed.mjs
node tests/delivery-ui/prepare.mjs
docker compose up -d --build
```

[Component demo](http://localhost:3000) · [Module documentation](docs/INDEX.md)
