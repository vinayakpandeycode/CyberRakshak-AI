import { resolve } from 'node:path'

export function loadEnvironment(root) {
  for (const envPath of [resolve(root, 'server', '.env'), resolve(root, '.env')]) {
    try {
      process.loadEnvFile(envPath)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
}
