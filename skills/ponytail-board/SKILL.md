---
name: ponytail-board
description: Open or regenerate the Ponytail dashboard from local Codex sessions. Use when asked for Ponytail board, dashboard, or /ponytail board.
---

# Ponytail board

Run `node "<this skill directory>/../../scripts/codex-live.cjs"` as a background process and report its printed loopback URL. Resolve the path from this skill's actual installed directory. Relaunching stops the previous Ponytail server for the same Codex home. The server tries the next available port when occupied. Node 22.18+ is required for the upstream TypeScript renderer. The board refreshes when local session records change. If empty, run `node "<this skill directory>/../../scripts/codex-board.cjs" --diagnose` to check the resolved Codex home and session counts. Codex does not expose billing, reuse, or test results reliably. Cost is an API estimate when the model is priced. Do not invent values.
