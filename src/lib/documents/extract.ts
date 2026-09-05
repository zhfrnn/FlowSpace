import { PDFParse } from "pdf-parse"

export interface ExtractionResult {
  text: string
  pageCount: number
  pages: Array<{ pageNumber: number; text: string }>
}

export async function extractTextFromPDF(buffer: Buffer): Promise<ExtractionResult> {
  const parser = new PDFParse({ data: buffer })
  const info = await parser.getInfo()
  const pageCount = info?.total ?? 1

  const result = await parser.getText()
  const pages: Array<{ pageNumber: number; text: string }> = []

  if (result?.pages?.length) {
    for (const page of result.pages) {
      const text = page.text?.trim()
      if (text) {
        pages.push({ pageNumber: page.num, text })
      }
    }
  }

  if (pages.length === 0 && result?.text?.trim()) {
    pages.push({ pageNumber: 1, text: result.text.trim() })
  }

  return {
    text: result?.text ?? "",
    pageCount,
    pages,
  }
}
