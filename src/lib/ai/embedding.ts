const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models"
const MODEL = "gemini-embedding-001"
const DIMENSIONS = 768

export async function geminiEmbed(texts: string[]): Promise<number[][]> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error("GEMINI_API_KEY not set")

  const url = `${GEMINI_API_URL}/${MODEL}:embedContent?key=${apiKey}`

  const results: number[][] = []

  // Gemini supports batch via batchEmbedContents
  const batchUrl = `${GEMINI_API_URL}/${MODEL}:batchEmbedContents?key=${apiKey}`
  const batchBody = {
    requests: texts.map((text) => ({
      model: `models/${MODEL}`,
      content: { parts: [{ text }] },
      outputDimensionality: DIMENSIONS,
    })),
  }

  const res = await fetch(batchUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(batchBody),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Gemini embedding failed: ${res.status} ${err}`)
  }

  const data = await res.json()
  for (const embedding of data.embeddings) {
    results.push(embedding.values)
  }

  return results
}
