@echo off
setlocal
where codex >nul 2>nul
if errorlevel 1 (
  echo Codex CLI was not found. Install Codex and make sure codex is on PATH.
  pause
  exit /b 1
)
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.18 or newer is required.
  pause
  exit /b 1
)
call codex plugin marketplace add "%~dp0."
if errorlevel 1 (
  echo Marketplace setup failed. If Ponytail Local is already configured, use the GitHub update instructions in README.md.
  pause
  exit /b 1
)
call codex plugin add ponytail-codex@ponytail-local
if errorlevel 1 (
  echo Plugin installation failed. See the message above.
  pause
  exit /b 1
)
echo Installed. Restart Codex and review the plugin hooks when prompted.
pause
