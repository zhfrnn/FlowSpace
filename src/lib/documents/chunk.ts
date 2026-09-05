const MAX_TOKENS = 250
const OVERLAP_TOKENS = 50
const CHARS_PER_TOKEN = 1.5

export interface Chunk {
  content: string
  pageNumber?: number
  heading?: string
  tokenCount: number
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN)
}

function detectHeading(paragraph: string): string | undefined {
  const lines = paragraph.split("\n")
  const firstLine = lines[0]?.trim()
  if (!firstLine) return undefined
  if (firstLine.length > 100) return undefined
  if (lines.length < 2) return undefined
  return firstLine
}

export function chunkText(
  pages: Array<{ pageNumber: number; text: string }>,
  options?: { maxTokens?: number; overlapTokens?: number }
): Chunk[] {
  const maxTokens = options?.maxTokens ?? MAX_TOKENS
  const overlapTokens = options?.overlapTokens ?? OVERLAP_TOKENS
  const chunks: Chunk[] = []
  let overlapBuffer = ""

  for (const page of pages) {
    const paragraphs = page.text.split(/\n\s*\n/).filter((p) => p.trim().length > 0)

    for (const paragraph of paragraphs) {
      const trimmed = paragraph.trim()
      const tokens = estimateTokens(trimmed)

      if (tokens <= maxTokens) {
        const content = overlapBuffer ? `${overlapBuffer}\n\n${trimmed}` : trimmed
        chunks.push({
          content,
          pageNumber: page.pageNumber,
          heading: detectHeading(trimmed),
          tokenCount: estimateTokens(content),
        })
        overlapBuffer = getOverlapText(trimmed, overlapTokens)
      } else {
        const sentences = splitSentences(trimmed)
        let currentChunk = overlapBuffer

        for (const sentence of sentences) {
          const testChunk = currentChunk ? `${currentChunk} ${sentence}` : sentence
          if (estimateTokens(testChunk) > maxTokens && currentChunk) {
            chunks.push({
              content: currentChunk,
              pageNumber: page.pageNumber,
              heading: detectHeading(currentChunk),
              tokenCount: estimateTokens(currentChunk),
            })
            overlapBuffer = getOverlapText(currentChunk, overlapTokens)
            currentChunk = overlapBuffer ? `${overlapBuffer} ${sentence}` : sentence
          } else {
            currentChunk = testChunk
          }
        }

        if (currentChunk.trim()) {
          chunks.push({
            content: currentChunk,
            pageNumber: page.pageNumber,
            heading: detectHeading(currentChunk),
            tokenCount: estimateTokens(currentChunk),
          })
          overlapBuffer = getOverlapText(currentChunk, overlapTokens)
        }
      }
    }
  }

  return chunks
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 0)
}

function getOverlapText(text: string, overlapTokens: number): string {
  const words = text.split(/\s+/)
  const maxWords = Math.ceil(overlapTokens * CHARS_PER_TOKEN / 5)
  if (words.length <= maxWords) return ""
  return words.slice(-maxWords).join(" ")
}
