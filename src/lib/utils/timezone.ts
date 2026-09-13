export const DEFAULT_TIMEZONE = "Asia/Jakarta"

export async function detectTimezone(): Promise<string> {
  try {
    const res = await fetch("https://ipapi.co/json/", { signal: AbortSignal.timeout(3000) })
    if (!res.ok) return DEFAULT_TIMEZONE
    const data = await res.json()
    return data.timezone || DEFAULT_TIMEZONE
  } catch {
    return DEFAULT_TIMEZONE
  }
}

export function formatInTimezone(
  date: Date | string,
  timezone: string,
  options?: Intl.DateTimeFormatOptions
): string {
  const d = typeof date === "string" ? new Date(date) : date
  const defaultOpts: Intl.DateTimeFormatOptions = {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    ...options,
  }
  return new Intl.DateTimeFormat("en-US", defaultOpts).format(d)
}

export function formatDateInTimezone(
  date: Date | string,
  timezone: string
): string {
  return formatInTimezone(date, timezone, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function formatDateTimeInTimezone(
  date: Date | string,
  timezone: string
): string {
  return formatInTimezone(date, timezone, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function getTimezoneOffsetHours(timezone: string): number {
  const now = new Date()
  const utcStr = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", hour: "numeric", hour12: false }).format(now)
  const localStr = new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "numeric", hour12: false }).format(now)
  return parseInt(localStr) - parseInt(utcStr)
}