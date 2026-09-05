import "server-only"

import { createClient } from "@/lib/supabase/server"
import type { Document, DocumentChunk } from "./types"

export async function getDocumentsBySubject(userId: string, subjectId: string): Promise<Document[]> {
  const supabase = await createClient()
  const { data } = await (supabase as any)
    .from("documents")
    .select("*")
    .eq("user_id", userId)
    .eq("subject_id", subjectId)
    .order("created_at", { ascending: false })

  return (data as Document[]) ?? []
}

export async function getDocumentById(documentId: string, userId: string): Promise<Document | null> {
  const supabase = await createClient()
  const { data } = await (supabase as any)
    .from("documents")
    .select("*")
    .eq("id", documentId)
    .eq("user_id", userId)
    .single()

  return (data as unknown as Document) ?? null
}

export async function getDocumentWithChunks(documentId: string, userId: string): Promise<{ document: Document; chunks: DocumentChunk[] } | null> {
  const supabase = await createClient()

  const { data: doc } = await (supabase as any)
    .from("documents")
    .select("*")
    .eq("id", documentId)
    .eq("user_id", userId)
    .single()

  if (!doc) return null

  const { data: chunks } = await (supabase as any)
    .from("document_chunks")
    .select("*")
    .eq("document_id", documentId)
    .order("chunk_index", { ascending: true })

  return {
    document: doc as Document,
    chunks: (chunks as DocumentChunk[]) ?? [],
  }
}

export async function getDocumentChunks(documentId: string, userId: string): Promise<DocumentChunk[]> {
  const supabase = await createClient()

  const { data: doc } = await (supabase as any)
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("user_id", userId)
    .single()

  if (!doc) return []

  const { data: chunks } = await (supabase as any)
    .from("document_chunks")
    .select("*")
    .eq("document_id", documentId)
    .order("chunk_index", { ascending: true })

  return (chunks as DocumentChunk[]) ?? []
}
