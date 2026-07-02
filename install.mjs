#!/usr/bin/env node
// Self-contained installer for `claude-switch`. No credentials are baked in —
// you type the router URL and token at install time. Auto-detects the platform,
// writes the config, embeds the CLI, and puts `claude-switch` on your PATH.
// Run:  node install.mjs   (or via the curl/irm one-liner in the README)
import { homedir, platform } from 'node:os'
import { join, dirname } from 'node:path'
import { writeFileSync, mkdirSync, chmodSync, appendFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { execFileSync } from 'node:child_process'

const HOME = homedir()
const isWin = platform() === 'win32'

// The claude-switch CLI, embedded as base64 so a single-file curl install works.
const CLI_B64 = 'IyEvdXNyL2Jpbi9lbnYgbm9kZQovLyBUb2dnbGUgQ2xhdWRlIENvZGUgYXV0aCBiZXR3ZWVuIHlvdXIgcm91dGVyIGFuZCBPQXV0aCBsb2dpbi4KLy8gRWRpdHMgdGhlICJlbnYiIGJsb2NrIGluIH4vLmNsYXVkZS9zZXR0aW5ncy5qc29uIOKAlCB0aGUgc2FtZSBmaWxlIHRoZSBDTEkgYW5kCi8vIHRoZSBJREUgZXh0ZW5zaW9uIHJlYWQuIFJvdXRlciBjb25maWcgbGl2ZXMgaW4gfi8uY2xhdWRlL2NsYXVkZS1zd2l0Y2guY29uZmlnLmpzb24KLy8gKHdyaXR0ZW4gYnkgaW5zdGFsbC5tanMpLiBXb3JrcyBvbiBXaW5kb3dzLCBMaW51eCwgbWFjT1MuIE5lZWRzIG9ubHkgTm9kZS4KLy8gVXNhZ2U6IGNsYXVkZS1zd2l0Y2ggW2RrZXxvYXV0aHxzdGF0dXNdCmltcG9ydCB7IGhvbWVkaXIgfSBmcm9tICdub2RlOm9zJwppbXBvcnQgeyBqb2luIH0gZnJvbSAnbm9kZTpwYXRoJwppbXBvcnQgeyByZWFkRmlsZVN5bmMsIHdyaXRlRmlsZVN5bmMsIG1rZGlyU3luYywgZXhpc3RzU3luYyB9IGZyb20gJ25vZGU6ZnMnCgpjb25zdCBIT01FID0gaG9tZWRpcigpCmNvbnN0IFNFVFRJTkdTID0gcHJvY2Vzcy5lbnYuQ0xBVURFX1NXSVRDSF9TRVRUSU5HUyB8fCBqb2luKEhPTUUsICcuY2xhdWRlJywgJ3NldHRpbmdzLmpzb24nKQpjb25zdCBDT05GSUcgPSBwcm9jZXNzLmVudi5DTEFVREVfU1dJVENIX0NPTkZJRyB8fCBqb2luKEhPTUUsICcuY2xhdWRlJywgJ2NsYXVkZS1zd2l0Y2guY29uZmlnLmpzb24nKQoKY29uc3QgbG9hZCA9IChwKSA9PiAoZXhpc3RzU3luYyhwKSAmJiByZWFkRmlsZVN5bmMocCwgJ3V0ZjgnKS50cmltKCkpID8gSlNPTi5wYXJzZShyZWFkRmlsZVN5bmMocCwgJ3V0ZjgnKSkgOiB7fQpjb25zdCBzYXZlID0gKHAsIG8pID0+IHsgbWtkaXJTeW5jKGpvaW4ocCwgJy4uJyksIHsgcmVjdXJzaXZlOiB0cnVlIH0pOyB3cml0ZUZpbGVTeW5jKHAsIEpTT04uc3RyaW5naWZ5KG8sIG51bGwsIDIpICsgJ1xuJykgfQoKZnVuY3Rpb24gcm91dGVyRW52KCkgewogIGNvbnN0IGMgPSBsb2FkKENPTkZJRykKICBpZiAoIWMuZW52Py5BTlRIUk9QSUNfQkFTRV9VUkwpIHRocm93IG5ldyBFcnJvcignTm8gcm91dGVyIGNvbmZpZyBmb3VuZC4gUnVuIHRoZSBpbnN0YWxsZXIgZmlyc3QuJykKICByZXR1cm4gYy5lbnYKfQoKZnVuY3Rpb24gcnVuKGNtZCwgc2V0dGluZ3NQYXRoID0gU0VUVElOR1MsIGVudiA9IG51bGwpIHsKICBjb25zdCBjZmcgPSBsb2FkKHNldHRpbmdzUGF0aCkKICBzd2l0Y2ggKGNtZCkgewogICAgY2FzZSAnZGtlJzoKICAgICAgY2ZnLmVudiA9IGVudiB8fCByb3V0ZXJFbnYoKQogICAgICBzYXZlKHNldHRpbmdzUGF0aCwgY2ZnKQogICAgICByZXR1cm4gJ+KGkiBSb3V0ZXIuIFJlbG9hZCB5b3VyIElERSB3aW5kb3cgKERldmVsb3BlcjogUmVsb2FkIFdpbmRvdykgaWYgdXNpbmcgdGhlIGV4dGVuc2lvbi4nCiAgICBjYXNlICdvYXV0aCc6CiAgICAgIGRlbGV0ZSBjZmcuZW52CiAgICAgIHNhdmUoc2V0dGluZ3NQYXRoLCBjZmcpCiAgICAgIHJldHVybiAn4oaSIE9BdXRoIGFjY291bnQuIFJlbG9hZCB5b3VyIElERSB3aW5kb3cgKERldmVsb3BlcjogUmVsb2FkIFdpbmRvdykgaWYgdXNpbmcgdGhlIGV4dGVuc2lvbi4nCiAgICBjYXNlICdzdGF0dXMnOgogICAgICByZXR1cm4gYGN1cnJlbnQ6ICR7Y2ZnLmVudj8uQU5USFJPUElDX0JBU0VfVVJMID8gJ3JvdXRlciAoJyArIGNmZy5lbnYuQU5USFJPUElDX0JBU0VfVVJMICsgJyknIDogJ09BdXRoIGFjY291bnQnfWAKICAgIGRlZmF1bHQ6CiAgICAgIHRocm93IG5ldyBFcnJvcigndXNhZ2U6IGNsYXVkZS1zd2l0Y2ggW2RrZXxvYXV0aHxzdGF0dXNdJykKICB9Cn0KCi8vIHBvbnl0YWlsOiBzZWxmLWNoZWNrIOKAlCBgY2xhdWRlLXN3aXRjaCBzZWxmdGVzdGAuIFVzZXMgdGVtcCBmaWxlcyArIGEgZml4dHVyZSBlbnYsCi8vIHNvIGl0IG5ldmVyIHRvdWNoZXMgeW91ciByZWFsIHNldHRpbmdzIG9yIGNvbmZpZy4gRmFpbHMgbG91ZGx5IGlmIGEgYnJhbmNoIGJyZWFrcy4KZnVuY3Rpb24gc2VsZnRlc3QoKSB7CiAgY29uc3QgYXNzZXJ0ID0gKGMsIG0pID0+IHsgaWYgKCFjKSB0aHJvdyBuZXcgRXJyb3IoJ3NlbGZ0ZXN0IEZBSUw6ICcgKyBtKSB9CiAgY29uc3QgZml4ID0geyBBTlRIUk9QSUNfQkFTRV9VUkw6ICdodHRwczovL2V4YW1wbGUudGVzdC92MScsIEFOVEhST1BJQ19BVVRIX1RPS0VOOiAneCcgfQogIGNvbnN0IHRtcCA9IGpvaW4ocHJvY2Vzcy5lbnYuVE1QRElSIHx8IHByb2Nlc3MuZW52LlRFTVAgfHwgJy90bXAnLCBgY3Mtc2VsZnRlc3QtJHtwcm9jZXNzLnBpZH0uanNvbmApCiAgcnVuKCdka2UnLCB0bXAsIGZpeCk7IGFzc2VydChsb2FkKHRtcCkuZW52Py5BTlRIUk9QSUNfQkFTRV9VUkwgPT09IGZpeC5BTlRIUk9QSUNfQkFTRV9VUkwsICdka2Ugc2V0cyBlbnYnKQogIGFzc2VydChydW4oJ3N0YXR1cycsIHRtcCkuc3RhcnRzV2l0aCgnY3VycmVudDogcm91dGVyJyksICdzdGF0dXMgcmVhZHMgcm91dGVyJykKICBydW4oJ29hdXRoJywgdG1wKTsgYXNzZXJ0KGxvYWQodG1wKS5lbnYgPT09IHVuZGVmaW5lZCwgJ29hdXRoIHJlbW92ZXMgZW52JykKICBhc3NlcnQocnVuKCdzdGF0dXMnLCB0bXApID09PSAnY3VycmVudDogT0F1dGggYWNjb3VudCcsICdzdGF0dXMgcmVhZHMgb2F1dGgnKQogIHJldHVybiAnc2VsZnRlc3QgT0snCn0KCmNvbnN0IGFyZyA9IHByb2Nlc3MuYXJndlsyXSB8fCAnc3RhdHVzJwp0cnkgewogIGNvbnNvbGUubG9nKGFyZyA9PT0gJ3NlbGZ0ZXN0JyA/IHNlbGZ0ZXN0KCkgOiBydW4oYXJnKSkKfSBjYXRjaCAoZSkgewogIGNvbnNvbGUuZXJyb3IoZS5tZXNzYWdlKQogIHByb2Nlc3MuZXhpdCgxKQp9Cg=='

// Queued line reader — robust for both interactive TTY and piped stdin.
const rl = createInterface({ input: process.stdin })
const buffered = [], waiters = []
rl.on('line', (l) => waiters.length ? waiters.shift()(l) : buffered.push(l))
rl.on('close', () => waiters.forEach((w) => w('')))
const nextLine = () => buffered.length ? Promise.resolve(buffered.shift()) : new Promise((r) => waiters.push(r))
const ask = async (q, def) => {
  process.stdout.write(def ? `${q} [${def}]: ` : `${q}: `)
  return (await nextLine()).trim() || def || ''
}

try {
  console.log('— claude-switch installer —\n')

  // 1. gather config (no defaults for the token — you must type it)
  const url = await ask('Router base URL')
  if (!url) throw new Error('Router URL cannot be empty.')
  let token = ''
  while (!token) { token = await ask('Auth token (required)'); if (!token) console.log('  token cannot be empty.') }
  const opus = await ask('Opus model name', 'super')
  const sonnet = await ask('Sonnet model name', 'super')
  const haiku = await ask('Haiku model name', 'super')

  const config = {
    env: {
      ANTHROPIC_BASE_URL: url,
      ANTHROPIC_AUTH_TOKEN: token,
      ANTHROPIC_DEFAULT_OPUS_MODEL: opus,
      ANTHROPIC_DEFAULT_SONNET_MODEL: sonnet,
      ANTHROPIC_DEFAULT_HAIKU_MODEL: haiku,
    },
  }
  const cfgPath = join(HOME, '.claude', 'claude-switch.config.json')
  mkdirSync(dirname(cfgPath), { recursive: true })
  writeFileSync(cfgPath, JSON.stringify(config, null, 2) + '\n')
  console.log(`\n✓ Config written: ${cfgPath}`)

  // 2. install the CLI + a launcher onto PATH
  const binDir = join(HOME, '.local', 'bin')
  mkdirSync(binDir, { recursive: true })
  const mjsDest = join(binDir, 'claude-switch.mjs')
  writeFileSync(mjsDest, Buffer.from(CLI_B64, 'base64'))

  if (isWin) {
    writeFileSync(join(binDir, 'claude-switch.cmd'), `@node "%~dp0claude-switch.mjs" %*\r\n`)
  } else {
    const launcher = join(binDir, 'claude-switch')
    writeFileSync(launcher, `#!/bin/sh\nexec node "$(dirname "$0")/claude-switch.mjs" "$@"\n`)
    chmodSync(launcher, 0o755)
    chmodSync(mjsDest, 0o755)
  }
  console.log(`✓ Command installed: ${binDir}`)

  // 3. ensure binDir is on PATH
  const onPath = (process.env.PATH || '').split(isWin ? ';' : ':').includes(binDir)
  if (onPath) {
    console.log('✓ Already on PATH.')
  } else if (isWin) {
    const cur = execFileSync('cmd', ['/c', 'echo %PATH%'], { encoding: 'utf8' }).trim()
    execFileSync('setx', ['PATH', `${cur};${binDir}`])
    console.log(`✓ Added ${binDir} to your user PATH — open a NEW terminal.`)
  } else {
    const rc = join(HOME, process.env.SHELL?.includes('zsh') ? '.zshrc' : '.bashrc')
    appendFileSync(rc, `\nexport PATH="$HOME/.local/bin:$PATH"\n`)
    console.log(`✓ Added ${binDir} to PATH in ${rc} — open a NEW terminal (or: source ${rc}).`)
  }

  console.log('\nDone. Try:  claude-switch status')
  console.log('           claude-switch dke   |   claude-switch oauth')
} catch (e) {
  console.error('✗ ' + e.message)
  process.exit(1)
} finally {
  rl.close()
}
