import { fetchTranscript } from "youtube-transcript-plus"

export interface YouTubeTranscriptResult {
  title: string
  text: string
  segments: Array<{ text: string; offset: number; duration: number }>
}

export async function fetchYouTubeTranscript(url: string): Promise<YouTubeTranscriptResult> {
  const transcript = await fetchTranscript(url)

  if (!transcript || transcript.length === 0) {
    throw new Error("No transcript available for this video")
  }

  const segments = transcript.map((s) => ({
    text: s.text,
    offset: s.offset,
    duration: s.duration,
  }))

  const text = transcript.map((s) => s.text).join(" ")

  return { title: `YouTube Video`, text, segments }
}
