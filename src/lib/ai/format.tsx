import React from "react"

// ponytail: lightweight markdown for short AI replies — bold/italic/code/strike + pipe tables.
// No react-markdown: 3 cases don't justify a dependency.

const INLINE_RE = /(\*\*[^*\n]+\*\*|~~[^~\n]+~~|`[^`\n]+`|\*[^*\n]+\*)/g
const TABLE_LINE = /^\s*\|.+\|\s*$/

export function renderInline(text: string): React.ReactNode[] {
  return text.split(INLINE_RE).map((p, i) => {
    if (!p) return null
    if (p.length >= 5 && p.startsWith("**") && p.endsWith("**")) {
      return <strong key={i} className="font-semibold text-text">{p.slice(2, -2)}</strong>
    }
    if (p.length >= 5 && p.startsWith("~~") && p.endsWith("~~")) {
      return <del key={i} className="opacity-70">{p.slice(2, -2)}</del>
    }
    if (p.length >= 3 && p.startsWith("`") && p.endsWith("`")) {
      return <code key={i} className="bg-border/40 rounded px-1 font-mono text-[0.95em]">{p.slice(1, -1)}</code>
    }
    if (p.length >= 3 && p.startsWith("*") && p.endsWith("*")) {
      return <em key={i}>{p.slice(1, -1)}</em>
    }
    return <React.Fragment key={i}>{p}</React.Fragment>
  })
}

function parseRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim())
}

function isSeparator(cells: string[]): boolean {
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c))
}

function renderTable(lines: string[], key: number): React.ReactNode {
  const rows = lines.map(parseRow).filter((r) => r.length > 0)
  if (rows.length === 0) return null

  let header: string[] | null = null
  let body = rows
  if (rows.length >= 2 && isSeparator(rows[1])) {
    header = rows[0]
    body = rows.slice(2)
  }

  const cols = Math.max(header?.length ?? 0, ...body.map((r) => r.length))
  const fill = (cells: string[]) =>
    Array.from({ length: cols }, (_, i) => cells[i] ?? "")

  return (
    <div key={key} className="my-1.5 overflow-x-auto">
      <table className="w-full text-xs border border-border/30 rounded-lg overflow-hidden border-spacing-0">
        {header && (
          <thead>
            <tr className="bg-border/30">
              {fill(header).map((c, i) => (
                <th key={i} className="px-2 py-1.5 text-left font-medium text-text-secondary">
                  {renderInline(c)}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {body.map((r, ri) => (
            <tr key={ri}>
              {fill(r).map((c, ci) => (
                <td key={ci} className="px-2 py-1.5 border-t border-border/20 text-text-secondary">
                  {renderInline(c)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function renderAiText(text: string): React.ReactNode {
  const lines = text.split("\n")
  const nodes: React.ReactNode[] = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    if (TABLE_LINE.test(lines[i])) {
      const group: string[] = []
      while (i < lines.length && TABLE_LINE.test(lines[i])) {
        group.push(lines[i])
        i++
      }
      nodes.push(renderTable(group, key++))
    } else {
      const start = i
      while (i < lines.length && !TABLE_LINE.test(lines[i])) i++
      const chunk = lines.slice(start, i).join("\n")
      if (chunk.trim()) {
        nodes.push(
          <React.Fragment key={key++}>{renderInline(chunk)}</React.Fragment>
        )
      }
    }
  }

  return nodes
}

// ─── Block-level markdown (Note editor preview) ─────────────────────────────
// ponytail: headings, lists, quotes, code fences, hr — cukup untuk GFM ringan.
// Inline pakai renderInline yang sudah ada.

const HEADING_RE = /^(#{1,6})\s+(.*)$/
const UL_RE = /^[-*]\s+(.*)$/
const OL_RE = /^(\d+)\.\s+(.*)$/
const QUOTE_RE = /^>\s?(.*)$/
const FENCE_RE = /^\s*```/
const HR_RE = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/

const HEADING_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6"] as const
// Inline style deterministik — kebal CSS layer/preflight, heading pasti beda ukuran.
const HEADING_STYLE: Record<number, React.CSSProperties> = {
  1: { fontSize: "1.875rem", fontWeight: 700, lineHeight: 1.2 },
  2: { fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.25 },
  3: { fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.3 },
  4: { fontSize: "1.125rem", fontWeight: 600, lineHeight: 1.4 },
  5: { fontSize: "1rem", fontWeight: 600, lineHeight: 1.4 },
  6: { fontSize: "0.75rem", fontWeight: 700, lineHeight: 1.4, textTransform: "uppercase", letterSpacing: "0.05em" },
}
const HEADING_CLASS: Record<number, string> = {
  1: "text-inherit mt-5 mb-2 pb-1.5 border-b border-border/50",
  2: "text-inherit mt-5 mb-2 pb-1.5 border-b border-border/50",
  3: "text-inherit mt-4 mb-1.5",
  4: "text-inherit mt-3 mb-1.5",
  5: "text-inherit mt-3 mb-1",
  6: "text-inherit mt-3 mb-1",
}
// Compact mode (card preview): ukuran kecil, tanpa border, spacing rapat.
const HEADING_STYLE_COMPACT: Record<number, React.CSSProperties> = {
  1: { fontSize: "0.9375rem", fontWeight: 700, lineHeight: 1.3 },
  2: { fontSize: "0.9375rem", fontWeight: 700, lineHeight: 1.3 },
  3: { fontSize: "0.8125rem", fontWeight: 600, lineHeight: 1.3 },
  4: { fontSize: "0.8125rem", fontWeight: 600, lineHeight: 1.3 },
  5: { fontSize: "0.75rem", fontWeight: 600, lineHeight: 1.3 },
  6: { fontSize: "0.6875rem", fontWeight: 700, lineHeight: 1.3, textTransform: "uppercase", letterSpacing: "0.05em" },
}
const HEADING_CLASS_COMPACT: Record<number, string> = {
  1: "text-inherit mt-2 mb-0.5",
  2: "text-inherit mt-2 mb-0.5",
  3: "text-inherit mt-2 mb-0.5",
  4: "text-inherit mt-1.5 mb-0.5",
  5: "text-inherit mt-1.5 mb-0.5",
  6: "text-inherit mt-1.5 mb-0.5",
}

function cnList(compact: boolean, ordered: boolean): string {
  return [
    ordered ? "list-decimal" : "list-disc",
    compact ? "my-0.5 pl-5 space-y-0.5" : "my-2 pl-7 space-y-1.5",
    "text-inherit marker:text-primary marker:font-semibold",
  ].join(" ")
}

export function renderMarkdown(text: string, opts?: { compact?: boolean }): React.ReactNode {
  const compact = opts?.compact ?? false
  const headingStyle = compact ? HEADING_STYLE_COMPACT : HEADING_STYLE
  const headingClass = compact ? HEADING_CLASS_COMPACT : HEADING_CLASS
  const lines = text.split("\n")
  const nodes: React.ReactNode[] = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i]

    // Blank line
    if (!line.trim()) {
      i++
      continue
    }

    // Code fence
    if (FENCE_RE.test(line)) {
      i++
      const code: string[] = []
      while (i < lines.length && !FENCE_RE.test(lines[i])) {
        code.push(lines[i])
        i++
      }
      i++ // tutup fence
      nodes.push(
        <pre key={key++} className="my-3 p-3.5 rounded-lg bg-white/[0.05] border border-border/50 overflow-x-auto">
          <code className="font-mono text-[0.85em] text-primary-light">{code.join("\n")}</code>
        </pre>
      )
      continue
    }

    // Horizontal rule
    if (HR_RE.test(line)) {
      nodes.push(<hr key={key++} className="my-3 border-border/40" />)
      i++
      continue
    }

    // Heading
    const h = HEADING_RE.exec(line)
    if (h) {
      const level = Math.min(h[1].length, 6)
      const Tag = HEADING_TAGS[level - 1]
      nodes.push(
        <Tag key={key++} className={headingClass[level]} style={headingStyle[level]}>
          {renderInline(h[2])}
        </Tag>
      )
      i++
      continue
    }

    // Blockquote
    if (QUOTE_RE.test(line)) {
      const quote: string[] = []
      while (i < lines.length && QUOTE_RE.test(lines[i])) {
        quote.push(QUOTE_RE.exec(lines[i])![1])
        i++
      }
      nodes.push(
        <blockquote key={key++} className="my-3 pl-3.5 pr-3 py-2 rounded-r-lg border-l-[3px] border-primary bg-primary/5 text-text-secondary italic">
          {renderInline(quote.join(" "))}
        </blockquote>
      )
      continue
    }

    // Lists (ul / ol berurutan)
    if (UL_RE.test(line) || OL_RE.test(line)) {
      const ordered = OL_RE.test(line)
      const items: React.ReactNode[] = []
      while (i < lines.length) {
        const m = ordered ? OL_RE.exec(lines[i]) : UL_RE.exec(lines[i])
        if (!m) break
        items.push(<li key={items.length}>{renderInline(ordered ? m[2] : m[1])}</li>)
        i++
      }
      const ListTag = ordered ? "ol" : "ul"
      nodes.push(
        <ListTag
          key={key++}
          className={cnList(compact, ordered)}
        >
          {items}
        </ListTag>
      )
      continue
    }

    // Table
    if (TABLE_LINE.test(line)) {
      const group: string[] = []
      while (i < lines.length && TABLE_LINE.test(lines[i])) {
        group.push(lines[i])
        i++
      }
      nodes.push(renderTable(group, key++))
      continue
    }

    // Paragraf — kumpulkan baris non-blank berurutan
    const para: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !HEADING_RE.test(lines[i]) &&
      !UL_RE.test(lines[i]) &&
      !OL_RE.test(lines[i]) &&
      !QUOTE_RE.test(lines[i]) &&
      !FENCE_RE.test(lines[i]) &&
      !TABLE_LINE.test(lines[i]) &&
      !HR_RE.test(lines[i])
    ) {
      para.push(lines[i])
      i++
    }
    nodes.push(
      <p key={key++} className={compact ? "my-0.5 leading-relaxed text-inherit" : "my-1.5 leading-relaxed text-inherit"}>
        {renderInline(para.join(" "))}
      </p>
    )
  }

  return nodes
}
