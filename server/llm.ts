export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string }

export type CompletionOptions = { maxTokens: number }

export type LlmClient = {
  configured: boolean
  complete: (messages: readonly ChatMessage[], options: CompletionOptions) => Promise<string>
}

export class LlmUnavailableError extends Error {
  constructor() {
    super('Generation is not configured on this server.')
  }
}

export class LlmUpstreamError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message)
  }
}

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

type OpenRouterOptions = {
  apiKey: string
  model: string
  timeoutMs?: number
  referer?: string
  fetchImpl?: typeof fetch
}

export function createOpenRouterClient(options: OpenRouterOptions): LlmClient {
  const fetchImpl = options.fetchImpl ?? fetch
  return {
    configured: true,
    async complete(messages, { maxTokens }) {
      let response: Response
      try {
        response = await fetchImpl(OPENROUTER_URL, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${options.apiKey}`,
            'Content-Type': 'application/json',
            'X-Title': 'ReverseTree',
            ...(options.referer ? { 'HTTP-Referer': options.referer } : {}),
          },
          body: JSON.stringify({
            model: options.model,
            messages,
            response_format: { type: 'json_object' },
            temperature: 0.4,
            max_tokens: maxTokens,
          }),
          signal: AbortSignal.timeout(options.timeoutMs ?? 90_000),
        })
      } catch (error) {
        throw new LlmUpstreamError(error instanceof Error ? error.message : 'Network error', null)
      }
      if (!response.ok) throw new LlmUpstreamError(`Model provider returned ${response.status}`, response.status)
      const body = (await response.json()) as { choices?: { message?: { content?: unknown } }[] }
      const content = body.choices?.[0]?.message?.content
      if (typeof content !== 'string' || content.trim() === '') {
        throw new LlmUpstreamError('Model provider returned no content', response.status)
      }
      return content
    },
  }
}

export function createUnconfiguredClient(): LlmClient {
  return {
    configured: false,
    async complete() {
      throw new LlmUnavailableError()
    },
  }
}
