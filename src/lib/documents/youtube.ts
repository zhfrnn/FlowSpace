import { fetchTranscript, YoutubeTranscriptNotAvailableError, YoutubeTranscriptDisabledError } from "youtube-transcript-plus"

export interface YouTubeTranscriptResult {
  title: string
  text: string
  segments: Array<{ text: string; offset: number; duration: number }>
  thumbnail: string | null
  channel: string | null
}

interface OEmbedResponse {
  title: string
  thumbnail_url: string
  author_name: string
}

export async function fetchYouTubeMetadata(url: string): Promise<OEmbedResponse> {
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
  const res = await fetch(oembedUrl)
  if (!res.ok) throw new Error("Could not fetch video metadata")
  return res.json()
}

export async function fetchYouTubeTranscript(url: string): Promise<YouTubeTranscriptResult> {
  const [transcript, metadata] = await Promise.all([
    fetchTranscript(url).catch((err) => {
      if (err instanceof YoutubeTranscriptNotAvailableError || err instanceof YoutubeTranscriptDisabledError) {
        throw new Error("This video doesn't have captions enabled. Try a different video.")
      }
      throw err
    }),
    fetchYouTubeMetadata(url).catch(() => null),
  ])

  if (!transcript || transcript.length === 0) {
    throw new Error("No transcript available for this video")
  }

  const segments = transcript.map((s) => ({
    text: s.text,
    offset: s.offset,
    duration: s.duration,
  }))

  const text = transcript.map((s) => s.text).join(" ")

  return {
    title: metadata?.title ?? "YouTube Video",
    text,
    segments,
    thumbnail: metadata?.thumbnail_url ?? null,
    channel: metadata?.author_name ?? null,
  }
}
