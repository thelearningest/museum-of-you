import {
  LIMITS,
  OBJECTS,
  STAGES,
  STAGE_DEFAULT_OBJECTS,
  type MuseumObject,
  type Stage,
} from "@/lib/museum-schema"
import { PROMPT_MARKER } from "@/lib/prompt"

/** Editor state: like MuseumDraft, but fields may still be empty. */
export type DraftRoom = { stage: Stage; title: string; object: MuseumObject; plaque: string; quote: string }
export type EditableDraft = { title: string; rooms: DraftRoom[] }
export type FieldRef = { room: number | null; field: "title" | "object" | "plaque" | "quote" }

export type ParseResult =
  | { kind: "prompt" }
  | { kind: "no_memory" }
  | { kind: "not_found" }
  | { kind: "draft"; draft: EditableDraft; missing: FieldRef[]; trimmed: FieldRef[] }

const FIELD_RE = /^\s*(title|object|plaque|quote)\s*[:：]\s*(.*)$/i
const ROOM_RE = /^\s*room\s*([1-6])\b.*$/i
const MUSEUM_RE = /^\s*museum\s*:\s*(.+)$/im
const QUOTE_MARKS = `"“”'‘’`

export function emptyDraft(): EditableDraft {
  return {
    title: "",
    rooms: STAGES.map((stage) => ({ stage, title: "", object: STAGE_DEFAULT_OBJECTS[stage], plaque: "", quote: "" })),
  }
}

function normalize(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((line) => !line.trim().startsWith("```"))
    .map((line) =>
      line
        .replace(/\*\*|__/g, "")
        .replace(/^\s*(?:#+\s*|>\s*|[-*]\s+)+/, "")
    )
}

/** Cut at the last space that leaves room for "…". */
export function cut(value: string, max: number): { value: string; trimmed: boolean } {
  if (value.length <= max) return { value, trimmed: false }
  const room = value.slice(0, max - 1)
  const space = room.lastIndexOf(" ")
  const base = (space > 0 ? room.slice(0, space) : room).replace(/[\s,;:.–—-]+$/, "")
  return { value: `${base}…`, trimmed: true }
}

function stripQuotes(value: string): string {
  const v = value.trim()
  if (v.length >= 2 && QUOTE_MARKS.includes(v[0]) && QUOTE_MARKS.includes(v[v.length - 1])) {
    return v.slice(1, -1).trim()
  }
  return v
}

function readFields(lines: string[]) {
  const fields: Partial<Record<"title" | "object" | "plaque" | "quote", string>> = {}
  lines.forEach((line, i) => {
    const m = line.match(FIELD_RE)
    if (!m) return
    const key = m[1].toLowerCase() as keyof typeof fields
    if (fields[key] !== undefined) return
    let value = m[2].trim()
    if (!value) {
      for (let j = i + 1; j < lines.length; j++) {
        if (!lines[j].trim()) continue
        if (!FIELD_RE.test(lines[j])) value = lines[j].trim()
        break
      }
    }
    fields[key] = value
  })
  return fields
}

export function parseFrame(text: string): ParseResult {
  const lines = normalize(text)
  const joined = lines.join("\n")
  if (joined.toLowerCase().includes(PROMPT_MARKER.toLowerCase())) return { kind: "prompt" }

  // Split into room blocks; a repeated room number keeps the first block.
  const blocks = new Map<number, string[]>()
  let current: string[] | null = null
  for (const line of lines) {
    const m = line.match(ROOM_RE)
    if (m) {
      const n = Number(m[1])
      if (blocks.has(n)) {
        current = null
      } else {
        current = []
        blocks.set(n, current)
      }
      continue
    }
    current?.push(line)
  }

  if (/not enough memory/i.test(joined) && blocks.size < 2) return { kind: "no_memory" }
  if (blocks.size === 0) return { kind: "not_found" }

  const draft = emptyDraft()
  const missing: FieldRef[] = []
  const trimmed: FieldRef[] = []

  const museumTitle = joined.match(MUSEUM_RE)?.[1]?.trim() ?? ""
  const t = cut(museumTitle, LIMITS.museumTitle)
  draft.title = t.value
  if (t.trimmed) trimmed.push({ room: null, field: "title" })
  if (!draft.title) missing.push({ room: null, field: "title" })

  draft.rooms.forEach((room, i) => {
    const fields = readFields(blocks.get(i + 1) ?? [])
    for (const field of ["title", "plaque"] as const) {
      const r = cut(fields[field] ?? "", LIMITS[field])
      room[field] = r.value
      if (r.trimmed) trimmed.push({ room: i, field })
      if (!room[field]) missing.push({ room: i, field })
    }
    const quote = stripQuotes(fields.quote ?? "")
    if (!["", "none", "n/a", "-"].includes(quote.toLowerCase())) {
      const q = cut(quote, LIMITS.quote)
      room.quote = q.value
      if (q.trimmed) trimmed.push({ room: i, field: "quote" })
    }
    const objectText = (fields.object ?? "").toLowerCase()
    const found = OBJECTS.map((o) => ({ o, at: objectText.indexOf(o) }))
      .filter((x) => x.at >= 0)
      .sort((a, b) => a.at - b.at)[0]
    room.object = found?.o ?? STAGE_DEFAULT_OBJECTS[room.stage]
  })

  return { kind: "draft", draft, missing, trimmed }
}

/** Editor state to the shape the save endpoint validates. */
export function toMuseumDraft(draft: EditableDraft) {
  return {
    title: draft.title.trim(),
    rooms: draft.rooms.map((r) => ({
      stage: r.stage,
      title: r.title.trim(),
      object: r.object,
      plaque: r.plaque.trim(),
      quote: r.quote.trim() ? r.quote.trim() : null,
    })),
  }
}
