# claude-switch

Toggle Claude Code auth between a custom router and your OAuth login — from the
CLI or the IDE extension. Cross-platform (Windows / Linux / macOS), needs only
Node (which Claude Code already requires). **No credentials are shipped** — you
type the router URL and token during install.

## Install

**macOS / Linux**
```sh
curl -fsSL https://raw.githubusercontent.com/rheynodke/claude-switch/main/install.mjs -o /tmp/cs-install.mjs && node /tmp/cs-install.mjs
```

**Windows (PowerShell)**
```powershell
irm https://raw.githubusercontent.com/rheynodke/claude-switch/main/install.mjs -OutFile "$env:TEMP\cs-install.mjs"; node "$env:TEMP\cs-install.mjs"
```

The installer asks for your router URL, auth token, and model names, writes the
config to `~/.claude/claude-switch.config.json`, and puts `claude-switch` on
your PATH. Open a new terminal afterwards.

> We download-then-run instead of `curl | node` on purpose: the installer is
> interactive, so it needs your keyboard on stdin — piping the script *into*
> node would occupy stdin with the script itself.

## Usage

```
claude-switch dke      # use the router
claude-switch oauth    # back to OAuth login
claude-switch status
```

It edits the `env` block in `~/.claude/settings.json` — the same file the CLI
and the IDE extension read. After switching in an IDE, reload the window
(`Cmd/Ctrl+Shift+P` → *Developer: Reload Window*).

## Change credentials later

Edit `~/.claude/claude-switch.config.json`, or re-run the installer.

## Files

- `install.mjs` — self-contained installer (embeds the CLI as base64)
- `claude-switch.mjs` — the CLI source
