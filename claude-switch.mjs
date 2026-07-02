#!/usr/bin/env node
// Toggle Claude Code auth between your router and OAuth login.
// Edits the "env" block in ~/.claude/settings.json — the same file the CLI and
// the IDE extension read. Router config lives in ~/.claude/claude-switch.config.json
// (written by install.mjs). Works on Windows, Linux, macOS. Needs only Node.
// Usage: claude-switch [dke|oauth|status]
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'

const HOME = homedir()
const SETTINGS = process.env.CLAUDE_SWITCH_SETTINGS || join(HOME, '.claude', 'settings.json')
const CONFIG = process.env.CLAUDE_SWITCH_CONFIG || join(HOME, '.claude', 'claude-switch.config.json')

const load = (p) => (existsSync(p) && readFileSync(p, 'utf8').trim()) ? JSON.parse(readFileSync(p, 'utf8')) : {}
const save = (p, o) => { mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, JSON.stringify(o, null, 2) + '\n') }

function routerEnv() {
  const c = load(CONFIG)
  if (!c.env?.ANTHROPIC_BASE_URL) throw new Error('No router config found. Run the installer first.')
  return c.env
}

function run(cmd, settingsPath = SETTINGS, env = null) {
  const cfg = load(settingsPath)
  switch (cmd) {
    case 'dke':
      cfg.env = env || routerEnv()
      save(settingsPath, cfg)
      return '→ Router. Reload your IDE window (Developer: Reload Window) if using the extension.'
    case 'oauth':
      delete cfg.env
      save(settingsPath, cfg)
      return '→ OAuth account. Reload your IDE window (Developer: Reload Window) if using the extension.'
    case 'status':
      return `current: ${cfg.env?.ANTHROPIC_BASE_URL ? 'router (' + cfg.env.ANTHROPIC_BASE_URL + ')' : 'OAuth account'}`
    default:
      throw new Error('usage: claude-switch [dke|oauth|status]')
  }
}

// ponytail: self-check — `claude-switch selftest`. Uses temp files + a fixture env,
// so it never touches your real settings or config. Fails loudly if a branch breaks.
function selftest() {
  const assert = (c, m) => { if (!c) throw new Error('selftest FAIL: ' + m) }
  const fix = { ANTHROPIC_BASE_URL: 'https://example.test/v1', ANTHROPIC_AUTH_TOKEN: 'x' }
  const tmp = join(process.env.TMPDIR || process.env.TEMP || '/tmp', `cs-selftest-${process.pid}.json`)
  run('dke', tmp, fix); assert(load(tmp).env?.ANTHROPIC_BASE_URL === fix.ANTHROPIC_BASE_URL, 'dke sets env')
  assert(run('status', tmp).startsWith('current: router'), 'status reads router')
  run('oauth', tmp); assert(load(tmp).env === undefined, 'oauth removes env')
  assert(run('status', tmp) === 'current: OAuth account', 'status reads oauth')
  return 'selftest OK'
}

const arg = process.argv[2] || 'status'
try {
  console.log(arg === 'selftest' ? selftest() : run(arg))
} catch (e) {
  console.error(e.message)
  process.exit(1)
}
