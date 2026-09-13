export function getCorrectAnswerText(correctAnswer: string, options: string[]): string {
  if (options.length > 0 && correctAnswer.length === 1 && correctAnswer >= "A" && correctAnswer <= "D") {
    return options[correctAnswer.charCodeAt(0) - 65] ?? correctAnswer
  }
  return correctAnswer
}

export function parseOptions(options: string[] | null): string[] {
  if (!options) return []
  return typeof options === "string" ? JSON.parse(options) : options
}
