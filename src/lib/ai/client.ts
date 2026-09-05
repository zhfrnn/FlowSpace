"use server"

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
const DEFAULT_MODEL = "openai/gpt-oss-120b"
const DEFAULT_TIMEOUT = 30_000

export interface GroqMessage {
  role: "system" | "user" | "assistant"
  content: string
}

export interface GroqOptions {
  model?: string
  temperature?: number
  maxTokens?: number
  timeout?: number
  responseFormat?: { type: "json_object" }
}

export interface GroqSuccess {
  content: string
}

export interface GroqError {
  error: string
}

export type GroqResult = GroqSuccess | GroqError

function isError(result: GroqResult): result is GroqError {
  return "error" in result
}

export async function groqChat(
  messages: GroqMessage[],
  options: GroqOptions = {}
): Promise<GroqResult> {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return { error: "AI not configured. Set GROQ_API_KEY in .env.local" }

  const {
    model = DEFAULT_MODEL,
    temperature = 0.5,
    maxTokens = 1024,
    timeout = DEFAULT_TIMEOUT,
    responseFormat,
  } = options

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeout)

    const body: Record<string, unknown> = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }
    if (responseFormat) body.response_format = responseFormat

    const res = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    clearTimeout(timer)

    if (!res.ok) {
      if (res.status === 429) return { error: "Rate limit reached. Try again in a moment." }
      if (res.status === 401) return { error: "Invalid Groq API key." }
      return { error: `AI error (${res.status})` }
    }

    const json = await res.json()
    const content: string = json.choices?.[0]?.message?.content?.trim()
    if (!content) return { error: "AI returned an empty response." }

    return { content }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { error: "AI request timed out. Try again." }
    }
    return { error: "AI request failed. Try again." }
  }
}

export async function groqChatJSON<T = unknown>(
  messages: GroqMessage[],
  options: Omit<GroqOptions, "responseFormat"> & { parse?: (raw: string) => T } = {}
): Promise<T | GroqError> {
  const { parse, ...opts } = options
  const result = await groqChat(messages, { ...opts, responseFormat: { type: "json_object" } })

  if (isError(result)) return result

  const cleaned = result.content.replace(/```json\s*/g, "").replace(/```\s*/g, "")
  try {
    return parse ? parse(cleaned) : JSON.parse(cleaned)
  } catch {
    return { error: "AI returned invalid JSON." }
  }
}
