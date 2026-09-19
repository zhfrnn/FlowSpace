const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models"
const MODEL = "gemini-embedding-001"
const DIMENSIONS = 768
const BATCH_SIZE = 100

export async function geminiEmbed(texts: string[]): Promise<number[][]> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error("GEMINI_API_KEY not set")

  if (texts.length === 0) return []

  // ponytail: single batch when small, sequential batches for large sets
  if (texts.length <= BATCH_SIZE) {
    return embedBatch(texts, apiKey)
  }

  const allEmbeddings: number[][] = []
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE)
    const batchIndex = Math.floor(i / BATCH_SIZE) + 1
    const totalBatches = Math.ceil(texts.length / BATCH_SIZE)
    try {
      const results = await embedBatch(batch, apiKey)
      allEmbeddings.push(...results)
    } catch (err) {
      console.error(`[embedding] Batch ${batchIndex}/${totalBatches} failed (${batch.length} texts):`, err)
      // ponytail: nulls for failed batch — callers handle missing embeddings
      for (let j = 0; j < batch.length; j++) {
        allEmbeddings.push([])
      }
    }
  }

  return allEmbeddings
}

async function embedBatch(texts: string[], apiKey: string): Promise<number[][]> {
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
  const results: number[][] = []
  for (const embedding of data.embeddings) {
    results.push(embedding.values)
  }

  return results
}
