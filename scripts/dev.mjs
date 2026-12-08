import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { loadEnvironment } from '../server/env.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
loadEnvironment(root)

const apiPort = process.env.API_PORT ?? process.env.PORT ?? '3001'
const apiEnv = { ...process.env, PORT: apiPort }
const frontendEnv = { ...process.env, CYBERRAKSHAK_API_PORT: apiPort }
delete frontendEnv.AI_API_KEY
delete frontendEnv.AI_BASE_URL
delete frontendEnv.AI_MODEL

const processes = [
  { name: 'API server', child: spawn(process.execPath, ['server/index.mjs'], { cwd: root, stdio: 'inherit', env: apiEnv }) },
  { name: 'Vite frontend', child: spawn(process.execPath, ['node_modules/vite/bin/vite.js'], { cwd: root, stdio: 'inherit', env: frontendEnv }) },
]

let stopping = false

function stop(signal = 'SIGTERM') {
  if (stopping) return
  stopping = true
  for (const process of processes) if (!process.child.killed) process.child.kill(signal)
}

for (const process of processes) {
  process.child.on('error', () => {
    console.error(`${process.name} failed to start.`)
    process.exitCode = 1
    stop()
  })
  process.child.on('exit', (code, signal) => {
    if (stopping) return
    console.error(`${process.name} stopped unexpectedly (${signal ?? `exit ${code ?? 'unknown'}`}).`)
    process.exitCode = code && code !== 0 ? code : 1
    stop()
  })
}

process.on('SIGINT', stop)
process.on('SIGTERM', stop)
