---
name: ponytail-command
description: Run Ponytail commands in ChatGPT or Codex. Use for /ponytail, /ponytail-review, /ponytail-audit, /ponytail-debt, /ponytail-gain, /ponytail-board, /ponytail-help, /ponytail-task-to-pr, or messages beginning "Ponytail".
---

# Ponytail commands

Interpret the command in the user's message. Users can select this skill with
an @ mention in ChatGPT or a $ mention in Codex, then write the command.
Accept both slash-style text and plain text such as "Ponytail review this diff".
The host may reserve slash commands for its own menu, so suggest the mention
or plain-text form when a slash command cannot be submitted.

For `/ponytail [lite|full|ultra|off]` or `Ponytail [level]`, read the
neighboring `../ponytail/SKILL.md` and apply the requested level for the
remainder of this conversation. A bare command reports the current level or
activates full mode if none is set. Off stops applying the rules. Where trusted
Codex hooks are available, they handle persistent mode flags. In ChatGPT,
keep the level in the conversation and do not claim it persists across chats.

For review, audit, debt, gain, help and task-to-pr, read and follow the
matching `../ponytail-<command>/SKILL.md` in this plugin. Treat them as
one-shot commands. Use the user's supplied code or files when no local
workspace is available. If a workflow requires repository access or PR tools,
explain what is missing and complete the available analysis. Follow normal
approval requirements for creating branches or PRs.

For board, follow `../ponytail-board/SKILL.md` when a local executor and
Codex session files are available. Otherwise explain that the live board
requires local execution and local Codex logs. Never invent session metrics.

For `/ponytail band [on|off|status|import]` or `Ponytail band ...`,
follow `../ponytail-band/SKILL.md`. For `/ponytail default <level>`,
use the trusted Codex hook to save the default for new sessions. If hooks
are unavailable, explain that only the current conversation can be changed.
