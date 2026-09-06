import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs"

export interface ExtractionResult {
  text: string
  pageCount: number
  pages: Array<{ pageNumber: number; text: string }>
}

export async function extractTextFromPDF(buffer: Buffer): Promise<ExtractionResult> {
  const data = new Uint8Array(buffer)
  const doc = await pdfjsLib.getDocument({ data }).promise

  const pageCount = doc.numPages
  const pages: Array<{ pageNumber: number; text: string }> = []

  for (let i = 1; i <= pageCount; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    const text = content.items
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((item: any) => (typeof item.str === "string" ? item.str : ""))
      .join(" ")
      .trim()

    if (text) {
      pages.push({ pageNumber: i, text })
    }
  }

  const fullText = pages.map((p) => p.text).join("\n\n")

  return {
    text: fullText,
    pageCount,
    pages,
  }
}
