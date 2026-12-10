import Link from "next/link"

import { ObjectIcon } from "@/components/object-icon"
import { STAGE_COLORS, STAGE_LABELS, type Museum } from "@/lib/museum-schema"
import { countMuseums, getDemoMuseum } from "@/lib/museums"

export const dynamic = "force-dynamic"

async function load(): Promise<{ demo: Museum | null; count: number }> {
  const [demo, count] = await Promise.all([
    getDemoMuseum().catch(() => null),
    countMuseums().catch(() => 0),
  ])
  return { demo, count }
}

const QUESTIONS = [
  { text: "What changed everything this year?", color: "var(--teal)" },
  { text: "Who showed you the way?", color: "var(--violet)" },
  { text: "What almost broke you?", color: "var(--rose)" },
]

export default async function Home() {
  const { demo, count } = await load()
  const ordeal = demo?.rooms.find((r) => r.stage === "ordeal")
  const ordealIndex = demo ? demo.rooms.findIndex((r) => r.stage === "ordeal") : -1

  return (
    <main className="mou-page">
      <div className="hero">
        <div className="pad" style={{ paddingTop: 56 }}>
          <h1 className="mega">Spotify Wrapped, but in a 3D museum.</h1>
          <p className="sub">Ask ChatGPT or Claude about your year, and walk through your own hero journey.</p>
          {demo && ordeal && (
            <Link className="demo-card" href={`/m/${demo.id}`} aria-label={`Walk the demo museum: ${demo.title}`}>
              <div className="eyebrow" style={{ color: STAGE_COLORS.ordeal }}>
                Room {ordealIndex + 1} · {STAGE_LABELS.ordeal}
              </div>
              <div className="row">
                <ObjectIcon object={ordeal.object} color={STAGE_COLORS.ordeal} />
                <strong className="mid" style={{ fontSize: 18 }}>
                  {ordeal.title}
                </strong>
              </div>
              <div className="small muted">{ordeal.plaque}</div>
              {ordeal.quote && (
                <div className="pull" style={{ "--stage": STAGE_COLORS.ordeal, fontSize: 16 } as React.CSSProperties}>
                  “{ordeal.quote}”<small>— you</small>
                </div>
              )}
            </Link>
          )}
          <div className="stack" style={{ marginTop: demo ? 0 : 24 }}>
            <Link className="btn" href="/build">
              Build my museum
            </Link>
            {demo && (
              <Link className="btn link" href={`/m/${demo.id}`}>
                Walk the demo museum
              </Link>
            )}
          </div>
          <div className="counter">
            {count.toLocaleString("en-US")} {count === 1 ? "museum" : "museums"} opened
          </div>
        </div>
      </div>
      {QUESTIONS.map((q) => (
        <div className="question" key={q.text}>
          <div className="blob" style={{ background: `radial-gradient(closest-side, ${q.color}, transparent)` }} />
          <h2 className="big" style={{ color: q.color }}>
            {q.text}
          </h2>
        </div>
      ))}
      <div className="pad" style={{ paddingBottom: 40 }}>
        <p className="sub center" style={{ color: "var(--m-mute)", marginBottom: 16 }}>
          Your AI remembers. Your museum shows it.
        </p>
        <Link className="btn" href="/build">
          Build my museum
        </Link>
      </div>
    </main>
  )
}
