"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"

import type { MuseumWorldHandle } from "@/components/museum-world"
import { ObjectIcon } from "@/components/object-icon"
import { STAGE_COLORS, STAGE_HINTS, STAGE_LABELS, type Museum } from "@/lib/museum-schema"

const MuseumWorld = dynamic(() => import("@/components/museum-world"), { ssr: false })

const EXIT = 6
type Mode = "probe" | "3d" | "flat"

function hasWebGL() {
  try {
    const c = document.createElement("canvas")
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"))
  } catch {
    return false
  }
}

export function MuseumView({ museum }: { museum: Museum }) {
  const [mode, setMode] = useState<Mode>("probe")
  const [index, setIndex] = useState(0)
  const [inRoom, setInRoom] = useState(true)
  const [visited, setVisited] = useState<boolean[]>(() => [true, false, false, false, false, false])
  const [canSpeak, setCanSpeak] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)
  const urlFieldRef = useRef<HTMLInputElement>(null)
  const world = useRef<MuseumWorldHandle>(null)

  useEffect(() => {
    setCanSpeak("speechSynthesis" in window)
    setMode(hasWebGL() ? "3d" : "flat")
  }, [])

  const markVisited = useCallback((i: number) => {
    setVisited((v) => (v[i] ? v : v.map((done, j) => done || j === i)))
  }, [])

  const go = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(EXIT, next))
      setIndex(clamped)
      if (clamped < EXIT) {
        markVisited(clamped)
        setInRoom(true)
        world.current?.visit(clamped)
      }
    },
    [markVisited]
  )

  const onNearby = useCallback(
    (i: number | null) => {
      if (i === null) {
        setInRoom(false)
        return
      }
      setIndex(i)
      setInRoom(true)
      markVisited(i)
    },
    [markVisited]
  )

  const onAvailability = useCallback((ok: boolean) => {
    if (!ok) setMode("flat")
  }, [])

  // Stop speech when the room changes and on unmount.
  useEffect(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
  }, [index])
  useEffect(
    () => () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel()
    },
    []
  )

  // In 3D the arrow keys belong to the walker; in the flat view they change rooms.
  useEffect(() => {
    if (mode !== "flat") return
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return
      if (e.key === "ArrowRight") go(index + 1)
      if (e.key === "ArrowLeft") go(index - 1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [go, index, mode])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2000)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (fallbackUrl) urlFieldRef.current?.select()
  }, [fallbackUrl])

  function listen() {
    const room = museum.rooms[index]
    if (!room) return
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(`${room.title}. ${room.plaque}`)
    u.rate = 0.95
    synth.speak(u)
  }

  async function copyLink() {
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      setToast("Link copied")
    } catch {
      setFallbackUrl(url)
    }
  }

  async function share() {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({ title: museum.title, url })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return
      }
    }
    await copyLink()
  }

  if (index === EXIT) {
    return (
      <main className="mou-page">
        <div className="pad stack" style={{ paddingTop: 48 }}>
          <div className="eyebrow">Exit hall</div>
          <section className="summary" aria-label="Museum summary">
            <h1 className="mid">{museum.title}</h1>
            <p className="small muted" style={{ margin: "4px 0 0" }}>
              A hero&apos;s journey in 6 rooms
            </p>
            <ol>
              {museum.rooms.map((room, i) => (
                <li key={room.stage} style={{ "--c": STAGE_COLORS[room.stage] } as React.CSSProperties}>
                  <b>{i + 1}</b>
                  <span>{room.title}</span>
                </li>
              ))}
            </ol>
          </section>
          <button className="btn" onClick={share}>
            Share
          </button>
          <button className="btn ghost" onClick={copyLink}>
            Copy link
          </button>
          {fallbackUrl && (
            <input
              ref={urlFieldRef}
              type="text"
              readOnly
              value={fallbackUrl}
              aria-label="Museum link"
              onFocus={(e) => e.currentTarget.select()}
            />
          )}
          <button className="btn ghost" onClick={() => go(0)}>
            Walk again
          </button>
          <Link className="btn link" href="/build">
            Build your own museum
          </Link>
        </div>
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </main>
    )
  }

  const room = museum.rooms[index]
  const color = STAGE_COLORS[room.stage]
  const is3d = mode === "3d"

  const roomText = (
    <section className="room-text" aria-live="polite">
      <div className="eyebrow">
        Room {index + 1} · {STAGE_LABELS[room.stage]}
      </div>
      <p className="room-question" style={{ margin: 0, fontStyle: "italic", fontSize: 15, lineHeight: 1.4, color: "var(--stage)", overflowWrap: "anywhere" }}>
        {STAGE_HINTS[room.stage]}
      </p>
      <h1 className="big">{room.title}</h1>
      <p style={{ margin: 0 }}>{room.plaque}</p>
      {room.quote && (
        <blockquote className="pull">
          “{room.quote}”<small>— you</small>
        </blockquote>
      )}
    </section>
  )

  const bar = (
    <nav className="bar" aria-label="Rooms">
      <button className="nav" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous room">
        ‹
      </button>
      <span className="small muted">{index + 1} / 6</span>
      {canSpeak && (
        <button className="chip" onClick={listen}>
          Listen
        </button>
      )}
      <button className="nav" onClick={() => go(index + 1)} aria-label={index === 5 ? "Exit hall" : "Next room"}>
        ›
      </button>
    </nav>
  )

  const progress = (
    <div className="progress" aria-hidden="true">
      {museum.rooms.map((r, i) => (
        <span key={r.stage} className={i === index ? "current" : visited[i] ? "seen" : ""} />
      ))}
    </div>
  )

  if (is3d) {
    return (
      <main className="world" style={{ "--stage": color } as React.CSSProperties} aria-label={museum.title}>
        <MuseumWorld museum={museum} visited={visited} onNearby={onNearby} onAvailability={onAvailability} apiRef={world} />
        <div className="world-top">
          {progress}
          <p className="world-hint small">Drag to look · W A S D to walk · ‹ › to jump rooms</p>
        </div>
        <div className="world-bottom">
          {inRoom ? (
            roomText
          ) : (
            <section className="room-text">
              <div className="eyebrow">{museum.title}</div>
              <p className="small muted" style={{ margin: "6px 0 0" }}>
                Walk into a room, or tap › to go to the next one.
              </p>
            </section>
          )}
          {bar}
        </div>
      </main>
    )
  }

  return (
    <main className="mou-page room" style={{ "--stage": color } as React.CSSProperties} aria-label={museum.title}>
      {progress}
      <div className="object-stage">
        <div className="blob" />
        {mode === "flat" && <ObjectIcon object={room.object} color={color} />}
      </div>
      {roomText}
      {bar}
    </main>
  )
}
