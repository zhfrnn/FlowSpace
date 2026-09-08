// ponytail: stop words Indonesian + English, enough for quiz matching
const STOP_WORDS = new Set([
  "yang", "dan", "adalah", "ini", "itu", "dengan", "untuk", "pada", "dari",
  "dalam", "tidak", "akan", "juga", "telah", "atau", "ke", "di", "hal",
  "ia", "ya", "iya", "belum", "bisa", "harus", "karena", "sebagai", "antara",
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "shall", "can", "to", "of", "in", "for",
  "on", "with", "at", "by", "from", "as", "into", "about", "between",
])

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[°峣質,.!?;:()\-\/\\[\]{}"'`=+*~^|<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function extractKeywords(text: string): string[] {
  return normalizeText(text)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
}

export function isShortAnswerCorrect(userAnswer: string, correctAnswer: string): boolean {
  const normalized = normalizeText(userAnswer)
  const correctNormalized = normalizeText(correctAnswer)

  // Exact match after normalization
  if (normalized === correctNormalized) return true

  // User answer is contained in correct answer (or vice versa)
  if (correctNormalized.includes(normalized) && normalized.length >= 3) return true

  // Keyword overlap: how many correct keywords appear in user answer
  const correctKeywords = extractKeywords(correctAnswer)
  const userKeywords = new Set(extractKeywords(userAnswer))

  if (correctKeywords.length === 0) return false

  const matched = correctKeywords.filter((kw) => userKeywords.has(kw)).length
  const ratio = matched / correctKeywords.length

  // ponytail: 50% keyword overlap threshold — lenient enough for partial answers
  return ratio >= 0.5
}
