import { extractText as unpdfExtract } from "unpdf"
import mammoth from "mammoth"
import * as XLSX from "xlsx"
import JSZip from "jszip"

export interface ExtractionResult {
  text: string
  pageCount: number
  pages: Array<{ pageNumber: number; text: string }>
}

export async function extractText(buffer: Buffer, mimeType: string): Promise<ExtractionResult> {
  switch (mimeType) {
    case "application/pdf":
      return extractTextFromPDF(buffer)
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return extractTextFromDocx(buffer)
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      return extractTextFromXlsx(buffer)
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
      return extractTextFromPptx(buffer)
    case "text/plain":
      return extractTextFromTxt(buffer)
    default:
      throw new Error(`Unsupported file type: ${mimeType}`)
  }
}

async function extractTextFromPDF(buffer: Buffer): Promise<ExtractionResult> {
  const uint8Array = new Uint8Array(buffer)
  const result = await unpdfExtract(uint8Array)

  const pageCount = (result as any).totalPages ?? 1
  const pages: Array<{ pageNumber: number; text: string }> = []

  const textContent = Array.isArray(result.text) ? result.text : [result.text ?? ""]

  for (let i = 0; i < textContent.length; i++) {
    const text = textContent[i]?.trim()
    if (text) {
      pages.push({ pageNumber: i + 1, text })
    }
  }

  return {
    text: pages.map((p) => p.text).join("\n\n"),
    pageCount,
    pages,
  }
}

async function extractTextFromDocx(buffer: Buffer): Promise<ExtractionResult> {
  const result = await mammoth.extractRawText({ arrayBuffer: new Uint8Array(buffer).buffer as ArrayBuffer })
  const text = result.value?.trim() ?? ""

  return {
    text,
    pageCount: 1,
    pages: text ? [{ pageNumber: 1, text }] : [],
  }
}

function extractTextFromXlsx(buffer: Buffer): Promise<ExtractionResult> {
  const workbook = XLSX.read(buffer, { type: "buffer" })
  const pages: Array<{ pageNumber: number; text: string }> = []

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const text = XLSX.utils.sheet_to_csv(sheet).trim()
    if (text) {
      pages.push({ pageNumber: pages.length + 1, text })
    }
  }

  return Promise.resolve({
    text: pages.map((p) => p.text).join("\n\n"),
    pageCount: pages.length || 1,
    pages,
  })
}

async function extractTextFromPptx(buffer: Buffer): Promise<ExtractionResult> {
  const zip = await JSZip.loadAsync(buffer)
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort()

  const pages: Array<{ pageNumber: number; text: string }> = []

  for (let i = 0; i < slideFiles.length; i++) {
    const xml = await zip.files[slideFiles[i]].async("string")
    const textNodes = xml.match(/<a:t[^>]*>([^<]*)<\/a:t>/g) ?? []
    const text = textNodes
      .map((node) => node.replace(/<[^>]+>/g, "").trim())
      .filter(Boolean)
      .join(" ")

    if (text) {
      pages.push({ pageNumber: i + 1, text })
    }
  }

  return {
    text: pages.map((p) => p.text).join("\n\n"),
    pageCount: pages.length || 1,
    pages,
  }
}

function extractTextFromTxt(buffer: Buffer): Promise<ExtractionResult> {
  const text = buffer.toString("utf-8").trim()

  return Promise.resolve({
    text,
    pageCount: 1,
    pages: text ? [{ pageNumber: 1, text }] : [],
  })
}
