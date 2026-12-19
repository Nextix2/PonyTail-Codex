---
name: ponytail-band
description: Control Ponytail's Codex response footer or import Claude sessions. Use for Ponytail band on, off, status, import, or /ponytail band.
---

# Ponytail band

Codex has no native prompt-band extension. The trusted Codex hook implements
an optional short response footer with the current mode.

- `on`, `off`, `status`, or no argument (toggle) are handled by the
  Codex hook when invoked as `$ponytail-codex:ponytail-band on` or
  `/ponytail band on`. Confirm the hook's reported state. If hooks are
  unavailable, explain that the footer can only be applied in this conversation.
- `import` explicitly enables reading local Claude session logs for the
  dashboard. Run `node "<this skill directory>/../../scripts/claude-import.cjs" on`
  using the installed skill path, then follow the board skill. No logs are
  uploaded. Imported costs and agent time are unavailable.
- `import off` runs the same script with `off`, removing Claude sessions
  from subsequent board renders. `import status` runs it with `status`.

The script requires a local executor and access to the user's Claude logs.
Report errors clearly. Preserve the current Ponytail mode.
