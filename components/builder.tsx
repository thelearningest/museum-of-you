"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"

import { ObjectIcon } from "@/components/object-icon"
import { ASK_ENABLED, COPY } from "@/lib/copy"
import {
  LIMITS,
  MuseumDraftSchema,
  OBJECTS,
  STAGE_COLORS,
  STAGE_HINTS,
  STAGE_LABELS,
  type MuseumObject,
} from "@/lib/museum-schema"
import { emptyDraft, parseFrame, toMuseumDraft, type EditableDraft, type FieldRef } from "@/lib/parse-frame"
import { PROMPT, chatgptUrl, claudeUrl } from "@/lib/prompt"

const BUILD_KEY = "museum-of-you:build"
const MAX_PASTE = 8000

type View = "ask" | "return" | "paste" | "editor"
type Message = "prompt" | "no_memory" | "not_found" | null

const key = (f: FieldRef) => `${f.room ?? "m"}:${f.field}`

function readStep(): { step: string; assistant?: string } | null {
  try {
    return JSON.parse(sessionStorage.getItem(BUILD_KEY) ?? "null")
  } catch {
    return null
  }
}
function writeStep(value: object | null) {
  try {
    if (value) sessionStorage.setItem(BUILD_KEY, JSON.stringify(value))
    else sessionStorage.removeItem(BUILD_KEY)
  } catch {
    /* storage can be blocked; the flow still works without it */
  }
}

export function Builder() {
  const router = useRouter()
  const [view, setView] = useState<View>(ASK_ENABLED ? "ask" : "editor")
  const [message, setMessage] = useState<Message>(null)
  const [paste, setPaste] = useState("")
  const [copied, setCopied] = useState(false)
  const [draft, setDraft] = useState<EditableDraft>(emptyDraft)
  const [missing, setMissing] = useState<Set<string>>(new Set())
  const [trimmed, setTrimmed] = useState<Set<string>>(new Set())
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [editingField, setEditingField] = useState(false)
  const pasteRef = useRef<HTMLTextAreaElement>(null)

  // Show the return card when coming back from the assistant (also after a reload).
  useEffect(() => {
    if (!ASK_ENABLED) return
    const check = () => {
      if (document.visibilityState !== "visible") return
      if (readStep()?.step === "asked") setView((v) => (v === "ask" ? "return" : v))
    }
    check()
    document.addEventListener("visibilitychange", check)
    return () => document.removeEventListener("visibilitychange", check)
  }, [])

  useEffect(() => {
    if (view === "paste") pasteRef.current?.focus()
  }, [view])

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  function ask(assistant: "chatgpt" | "claude") {
    // Copy first, without awaiting, so it stays inside the tap.
    navigator.clipboard?.writeText(PROMPT).catch(() => {})
    window.open(assistant === "chatgpt" ? chatgptUrl() : claudeUrl(), "_blank", "noopener")
    writeStep({ step: "asked", assistant })
    setMessage(null)
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(PROMPT)
      setCopied(true)
    } catch {
      /* the prompt box is selectable */
    }
  }

  const openEditor = useCallback((next: EditableDraft, miss: FieldRef[] = [], trim: FieldRef[] = []) => {
    setDraft(next)
    setMissing(new Set(miss.map(key)))
    setTrimmed(new Set(trim.map(key)))
    setMessage(null)
    setSaveError(null)
    setView("editor")
    window.scrollTo(0, 0)
  }, [])

  function build(text: string) {
    const result = parseFrame(text)
    if (result.kind === "draft") {
      setPaste("")
      openEditor(result.draft, result.missing, result.trimmed)
    } else {
      setMessage(result.kind)
    }
  }

  async function pasteAndBuild() {
    try {
      if (!navigator.clipboard?.readText) throw new Error("no clipboard")
      const text = await navigator.clipboard.readText()
      if (!text.trim()) throw new Error("empty")
      build(text)
    } catch {
      setView("paste")
    }
  }

  function writeMyself() {
    openEditor(emptyDraft())
  }

  function askAgain() {
    writeStep(null)
    setMessage(null)
    setView("ask")
  }

  function updateRoom(i: number, patch: Partial<EditableDraft["rooms"][number]>) {
    setDraft((d) => ({ ...d, rooms: d.rooms.map((r, j) => (j === i ? { ...r, ...patch } : r)) }))
  }

  const emptyRooms = draft.rooms.filter((r) => !r.title.trim() || !r.plaque.trim()).length
  const titleEmpty = !draft.title.trim()
  const canSave = emptyRooms === 0 && !titleEmpty && !saving

  async function save() {
    const parsed = MuseumDraftSchema.safeParse(toMuseumDraft(draft))
    if (!parsed.success) {
      setSaveError(COPY.saveErrors[400])
      return
    }
    setSaving(true)
    setSaveError(null)
    try {
      const res = await fetch("/api/museums", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ draft: parsed.data }),
      })
      if (!res.ok) {
        const msg =
          res.status === 413 ? COPY.saveErrors[413] : res.status === 503 ? COPY.saveErrors[503] : res.status === 400 ? COPY.saveErrors[400] : COPY.saveErrors.network
        setSaveError(msg)
        setSaving(false)
        return
      }
      const { id, deleteToken } = (await res.json()) as { id: string; deleteToken: string }
      try {
        localStorage.setItem(`museum-delete-token:${id}`, deleteToken)
      } catch {
        /* deletion just won't be offered on this device */
      }
      writeStep(null)
      router.push(`/m/${id}`)
    } catch {
      setSaveError(COPY.saveErrors.network)
      setSaving(false)
    }
  }

  const showMissing = (room: number | null, field: "title" | "plaque", value: string) =>
    missing.has(key({ room, field })) && !value.trim()
  const showTrimmed = (room: number | null, field: "title" | "plaque" | "quote") =>
    trimmed.has(key({ room, field }))

  const messageBox = message && (
    <div className="msg stack" role="alert">
      <p style={{ margin: 0 }}>{COPY.parse[message]}</p>
      {message === "no_memory" && (
        <button className="btn" onClick={writeMyself}>
          Write it myself
        </button>
      )}
      {message === "not_found" && (
        <div style={{ display: "flex", gap: 8 }}>
          <button className="chip" onClick={() => { setMessage(null); setView("paste") }}>
            Try again
          </button>
          <button className="chip" onClick={writeMyself}>
            Write it myself
          </button>
        </div>
      )}
    </div>
  )

  if (view === "editor") {
    return (
      <main className="mou-page">
        <div
          className="pad"
          onFocus={(e) => {
            const t = e.target as HTMLElement
            if (t.matches("input[type=text], textarea")) setEditingField(true)
          }}
          onBlur={() => setEditingField(false)}
        >
          {ASK_ENABLED && (
            <button className="btn link back" onClick={askAgain}>
              ‹ Back
            </button>
          )}
          <h1 className="big" style={{ color: "var(--m-accent)" }}>
            {COPY.editorHeading}
          </h1>
          <p className="muted" style={{ margin: "6px 0 16px" }}>
            {COPY.editorSub}
          </p>
          <label className="field-label" htmlFor="museum-title">
            Museum title
          </label>
          <input
            id="museum-title"
            type="text"
            maxLength={LIMITS.museumTitle}
            value={draft.title}
            placeholder="A title for your year"
            className={showMissing(null, "title", draft.title) ? "need" : ""}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          />
          {showMissing(null, "title", draft.title) && <div className="need-msg">Add a title</div>}
          {showTrimmed(null, "title") && <div className="trim-msg">Shortened to fit</div>}

          <div className="stack" style={{ marginTop: 18 }}>
            {draft.rooms.map((room, i) => {
              const color = STAGE_COLORS[room.stage]
              const id = `room-${i}`
              return (
                <section
                  key={room.stage}
                  className="room-card"
                  style={{ "--stage": color } as React.CSSProperties}
                  aria-labelledby={`${id}-label`}
                >
                  <div className="eyebrow" id={`${id}-label`}>
                    Room {i + 1} · {STAGE_LABELS[room.stage]}
                  </div>
                  <div className="objects" role="radiogroup" aria-label={`Object for room ${i + 1}`}>
                    {OBJECTS.map((o: MuseumObject) => (
                      <label key={o} className="object-option" title={o}>
                        <input
                          type="radio"
                          name={`${id}-object`}
                          value={o}
                          checked={room.object === o}
                          onChange={() => updateRoom(i, { object: o })}
                          aria-label={o}
                        />
                        <ObjectIcon object={o} color={room.object === o ? color : "#a9a7c2"} />
                      </label>
                    ))}
                  </div>
                  <label className="field-label" htmlFor={`${id}-title`}>
                    Title
                  </label>
                  <input
                    id={`${id}-title`}
                    type="text"
                    maxLength={LIMITS.title}
                    value={room.title}
                    placeholder={STAGE_HINTS[room.stage]}
                    className={showMissing(i, "title", room.title) ? "need" : ""}
                    onChange={(e) => updateRoom(i, { title: e.target.value })}
                  />
                  {showMissing(i, "title", room.title) && <div className="need-msg">Add a title</div>}
                  {showTrimmed(i, "title") && <div className="trim-msg">Shortened to fit</div>}
                  <label className="field-label" htmlFor={`${id}-plaque`}>
                    Plaque
                  </label>
                  <textarea
                    id={`${id}-plaque`}
                    maxLength={LIMITS.plaque}
                    value={room.plaque}
                    rows={3}
                    placeholder={STAGE_HINTS[room.stage]}
                    className={showMissing(i, "plaque", room.plaque) ? "need" : ""}
                    onChange={(e) => updateRoom(i, { plaque: e.target.value })}
                  />
                  <div className="limit">
                    {room.plaque.length} / {LIMITS.plaque}
                  </div>
                  {showMissing(i, "plaque", room.plaque) && <div className="need-msg">Add a plaque</div>}
                  {showTrimmed(i, "plaque") && <div className="trim-msg">Shortened to fit</div>}
                  <label className="field-label" htmlFor={`${id}-quote`}>
                    Quote (optional)
                  </label>
                  <div className="field-row">
                    <input
                      id={`${id}-quote`}
                      type="text"
                      maxLength={LIMITS.quote}
                      value={room.quote}
                      onChange={(e) => updateRoom(i, { quote: e.target.value })}
                    />
                    {room.quote && (
                      <button className="x" aria-label={`Clear quote for room ${i + 1}`} onClick={() => updateRoom(i, { quote: "" })}>
                        ×
                      </button>
                    )}
                  </div>
                  {showTrimmed(i, "quote") && <div className="trim-msg">Shortened to fit</div>}
                </section>
              )
            })}
          </div>
        </div>
        <div className={`foot${editingField ? " static" : ""}`}>
          <button className="btn" disabled={!canSave} onClick={save}>
            {saving ? "Opening…" : "Open my museum"}
          </button>
          {(emptyRooms > 0 || titleEmpty) && (
            <p className="small muted center" style={{ margin: "8px 0 0" }}>
              {emptyRooms > 0
                ? `${emptyRooms} ${emptyRooms === 1 ? "room still needs" : "rooms still need"} a title or plaque`
                : "Your museum still needs a title"}
            </p>
          )}
          {saveError && (
            <p className="need-msg center" role="alert" style={{ fontSize: 14 }}>
              {saveError}
            </p>
          )}
          <p className="small muted center" style={{ margin: "8px 0 0" }}>
            {COPY.publicNotice}
          </p>
        </div>
      </main>
    )
  }

  return (
    <main className="mou-page">
      <div className="pad stack">
        <Link className="btn link back" href="/">
          ‹ Back
        </Link>
        <h1 className="big" style={{ color: "var(--m-accent)" }}>
          {COPY.askHeading}
        </h1>
        {messageBox}

        {view === "ask" && (
          <div className="stack">
            <button className="assist" style={{ background: "var(--lime)" }} onClick={() => ask("chatgpt")}>
              Ask ChatGPT<span className="arrow">↗</span>
            </button>
            <button className="assist" style={{ background: "var(--amber)" }} onClick={() => ask("claude")}>
              Ask Claude<span className="arrow">↗</span>
            </button>
            <p className="small muted">{COPY.askNote}</p>
            <details className="card">
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>Use another assistant</summary>
              <textarea className="prompt-box" readOnly value={PROMPT} aria-label="Prompt to copy" />
              <button className="chip" onClick={copyPrompt}>
                {copied ? "Copied" : "Copy"}
              </button>
            </details>
          </div>
        )}

        {view === "return" && (
          <div className="return-card stack">
            <h2 className="mid">{COPY.returnHeading}</h2>
            <button className="btn" onClick={pasteAndBuild}>
              {COPY.returnButton}
            </button>
            <p className="small muted" style={{ margin: "6px 0 0" }}>
              {COPY.returnNote}
            </p>
            <button className="btn link" style={{ padding: "4px 0" }} onClick={askAgain}>
              Ask again
            </button>
          </div>
        )}

        {view === "paste" && (
          <div className="stack">
            <label className="field-label" htmlFor="answer" style={{ fontSize: 14, color: "var(--m-ink)" }}>
              {COPY.pasteLabel}
            </label>
            <textarea
              id="answer"
              ref={pasteRef}
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder={"MUSEUM: …\n\nROOM 1 · ORDINARY WORLD\nTitle: …"}
              style={{ minHeight: 160 }}
            />
            <div className={`counter-line${paste.length > MAX_PASTE ? " over" : ""}`}>
              <span />
              <span>
                {paste.length.toLocaleString("en-US")} / {MAX_PASTE.toLocaleString("en-US")}
              </span>
            </div>
            <button className="btn" disabled={!paste.trim() || paste.length > MAX_PASTE} onClick={() => build(paste)}>
              Build my museum
            </button>
            <button className="btn link" style={{ padding: "4px 0" }} onClick={askAgain}>
              Ask again
            </button>
          </div>
        )}

        <button className="btn link" onClick={writeMyself}>
          Write it myself
        </button>
      </div>
    </main>
  )
}
