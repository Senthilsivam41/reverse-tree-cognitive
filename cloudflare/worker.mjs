import { httpServerHandler } from 'cloudflare:node'
import { env } from 'cloudflare:workers'
import { createApp } from '../server/app'
import { createOpenRouterClient, createUnconfiguredClient } from '../server/llm'

const llm = env.OPENROUTER_API_KEY
  ? createOpenRouterClient({
      apiKey: env.OPENROUTER_API_KEY,
      model: env.LLM_MODEL || 'openrouter/auto',
      referer: env.OPENROUTER_REFERER,
    })
  : createUnconfiguredClient()

createApp({ llm }).listen(3000)
export default httpServerHandler({ port: 3000 })
