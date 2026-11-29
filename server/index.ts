import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApp } from './app'
import { createOpenRouterClient, createUnconfiguredClient } from './llm'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function loadEnvFile(filePath: string): void {
  if (!fs.existsSync(filePath)) return
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const equals = trimmed.indexOf('=')
    if (equals <= 0) continue
    const key = trimmed.slice(0, equals).trim()
    let value = trimmed.slice(equals + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

loadEnvFile(path.resolve(__dirname, '../.env'))

const apiKey = process.env.OPENROUTER_API_KEY?.trim()
const model = process.env.LLM_MODEL?.trim() || 'openrouter/auto'
const llm = apiKey
  ? createOpenRouterClient({
      apiKey,
      model,
      referer: process.env.OPENROUTER_REFERER,
    })
  : createUnconfiguredClient()

const app = createApp({ llm, serveStatic: process.env.NODE_ENV === 'production' })
const port = Number(process.env.PORT || 8787)
app.listen(port, '0.0.0.0', () => {
  console.log(`ReverseTree API on http://0.0.0.0:${port} (llm ${llm.configured ? 'ready' : 'unconfigured'})`)
})
