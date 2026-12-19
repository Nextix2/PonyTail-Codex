<p align="center">
  <img src="assets/logo-greenpt.svg" width="120" alt="Ponytail logo">
</p>

<h1 align="center">Ponytail for Codex</h1>

<p align="center">
  <b>The lazy senior developer, remixed for OpenAI Codex.</b><br>
  Less code. Working software. A local dashboard for your Codex sessions.
</p>

<p align="center">
  A community remix of <a href="https://github.com/DietrichGebert/ponytail">Dietrich Gebert's Ponytail</a> · MIT licensed
</p>

---

Ponytail helps your agent reach for existing code, the standard library and
the smallest complete solution. This remix brings the upstream skills and
dashboard to Codex through its plugin and hook interfaces.

## What’s inside

- **Ponytail mode** — switch between lite, full, ultra and off.
- **Review and audit** — inspect correctness, security, performance and unnecessary complexity.
- **Debt and gain** — find shortcut comments and view the upstream benchmark.
- **Task to PR** — follow the reviewed pull-request workflow.
- **Live board** — browse projects and sessions, filter activity, and view tokens, elapsed time and estimated API costs.

The board reads local Codex session records. Cost estimates use published
standard API rates for supported models. Actual subscription charges can differ.
The pricing table covers publicly priced GPT-5 and GPT-6 text models, including
Codex variants, using [OpenAI's standard rates](https://developers.openai.com/api/docs/pricing).
Unpublished model rates and non-token tool fees cannot be estimated.
Unpriced sessions are excluded from cost totals. Codex does not expose
Claude's native prompt band, so this remix provides a browser dashboard.

## Install

Requires Codex with local plugin support and **Node.js 22.18+**.

### Windows download

[Download Ponytail for Codex (ZIP)](https://github.com/Nextix2/PonyTail-Codex/archive/refs/heads/main.zip)
and extract it. Open **Install-Ponytail.cmd** in the extracted folder.
Restart Codex and review the hooks when prompted. Keep the extracted folder
available for the local marketplace.

### GitHub marketplace (recommended for updates)

```powershell
codex plugin marketplace add Nextix2/PonyTail-Codex; if ($LASTEXITCODE -eq 0) { codex plugin add ponytail-codex@ponytail-local }
```

Review and trust the plugin hooks when prompted,
then start a new session. Disable any other Ponytail plugin to avoid
competing hooks.

For a local checkout, add the repository directory instead:

```powershell
codex plugin marketplace add "C:\path\to\PonyTail-Codex"
```

## Update

For a GitHub marketplace installation, run these commands in PowerShell

```powershell
codex plugin marketplace upgrade ponytail-local
codex plugin add ponytail-codex@ponytail-local
```

For a ZIP installation, [download the latest ZIP](https://github.com/Nextix2/PonyTail-Codex/archive/refs/heads/main.zip)
and replace the files in the original extracted folder. Then run
`codex plugin add ponytail-codex@ponytail-local` in PowerShell.

For a Git checkout, pull the latest changes in the checkout, then run the same
plugin add command.

Restart Codex after updating and review any hook prompts. If the live board is
running, stop it with Ctrl+C and start it again from the Ponytail board skill.

## Use

### ChatGPT desktop

Select the plugin’s **ponytail-command** skill with `@`, then type a command
in the message, for example `@ponytail-command review this code` or
`@ponytail-command full`. Plain messages such as `Ponytail audit this repo`
also work when the skill is available.

The dispatcher understands slash-style text such as `/ponytail-review` and
`/ponytail ultra` when the host lets you send it. ChatGPT controls its slash
menu and does not provide a plugin API for registering custom slash entries.
In ChatGPT, mode applies to the current conversation. Local dashboard and
repository operations require the corresponding local tools and files.

ChatGPT plugin availability depends on your account and the Plugins
Directory. For local desktop testing, add the marketplace below, restart the
desktop app and select Ponytail Local if your client exposes local plugins.
The bundled lifecycle hooks are Codex-only. Public directory submission
requires removing hooks and following OpenAI's plugin submission process.

### Codex

Select a skill from Codex’s `$` picker. Examples

| Skill | Purpose |
| --- | --- |
| `$ponytail-codex:ponytail full` | Activate full mode |
| `$ponytail-codex:ponytail lite` | Use lite mode |
| `$ponytail-codex:ponytail ultra` | Use ultra mode |
| `$ponytail-codex:ponytail off` | Turn mode off |
| `$ponytail-codex:ponytail-board` | Start the live dashboard |
| `$ponytail-codex:ponytail-review` | Review a change |
| `$ponytail-codex:ponytail-audit` | Audit a repository |
| `$ponytail-codex:ponytail-debt` | Find shortcut comments |
| `$ponytail-codex:ponytail-gain` | Show the upstream benchmark |
| `$ponytail-codex:ponytail-task-to-pr` | Run the reviewed PR workflow |
| `$ponytail-codex:ponytail-help` | Show command help |
| `$ponytail-codex:ponytail-command` | Route a slash-style or plain-text command |
| `$ponytail-codex:ponytail-band on` | Enable the compact response footer |
| `$ponytail-codex:ponytail-band off` | Disable the footer |
| `$ponytail-codex:ponytail-band status` | Check the footer setting |
| `$ponytail-codex:ponytail-band import` | Include local Claude sessions in the board |
| `$ponytail-codex:ponytail-band import off` | Stop including Claude sessions |

Use `$ponytail-codex:ponytail default full` to save a default mode for
new sessions. Replace `full` with `lite`, `ultra` or `off` as needed.
The response footer requires trusted hooks. Codex does not expose a native
prompt band or plugin slash-menu entries. Claude import is opt-in and reads
local logs without uploading them. Imported cost and agent time are unknown.

Mode switching requires trusted hooks. PR workflows require Git and access
to the repository and its PR tooling.

## Live dashboard

The board checks local session files every 15 seconds. The page checks for
updates every 10 seconds and restores your selected view after refresh.
The period filter includes threads by their most recent activity. Session time
and tokens are lifetime totals for those threads. API cost is grouped by usage day.
The server listens on loopback only. Its pages contain local project paths
and session identifiers.

You can also run it from a checkout

```powershell
node scripts/codex-live.cjs
```

Open the printed local URL. Use `node scripts/codex-live.cjs 4174` for another
port and Ctrl+C to stop the server. Restart it after editing source code.
If the default port is occupied, the board tries the next available port.
Open the exact URL printed by the command on the same computer that runs Codex.
Relaunching the board stops the previous Ponytail server for the same Codex
home automatically. Unrelated servers are left running.

If the board is empty, run `node scripts/codex-board.cjs --diagnose` from the
plugin directory. It reports the resolved Codex home, discovered and rejected
session files, and threads recovered from the local state database. Set
`CODEX_HOME` to your actual Codex data directory before launching if needed.
Diagnostic output contains local paths. Review it before sharing.
The diagnostic also lists unpriced model IDs and the number of sessions
without token usage. Hover over a cost cell for its estimate or missing-price
reason. ChatGPT subscriptions do not provide actual per-session API bills.

For a static snapshot, run `node scripts/codex-board.cjs preview.html`.

## Development

```powershell
npm test
```

## Credits

Ponytail was created by [Dietrich Gebert](https://github.com/DietrichGebert).
The original skills, artwork and dashboard are from
[DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail).
This repository is an independent Codex remix. See [LICENSE](LICENSE) for
the original MIT license and copyright notice.
