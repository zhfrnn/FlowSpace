import { extractText } from "unpdf"

export interface ExtractionResult {
  text: string
  pageCount: number
  pages: Array<{ pageNumber: number; text: string }>
}

export async function extractTextFromPDF(buffer: Buffer): Promise<ExtractionResult> {
  const uint8Array = new Uint8Array(buffer)
  const result = await extractText(uint8Array)

  const pageCount = result.totalPages ?? 1
  const pages: Array<{ pageNumber: number; text: string }> = []

  // unpdf returns text as string array (one per page) or combined string
  const textContent = Array.isArray(result.text) ? result.text : [result.text ?? ""]

  for (let i = 0; i < textContent.length; i++) {
    const text = textContent[i]?.trim()
    if (text) {
      pages.push({ pageNumber: i + 1, text })
    }
  }

  const fullText = pages.map((p) => p.text).join("\n\n")

  return {
    text: fullText,
    pageCount,
    pages,
  }
}
