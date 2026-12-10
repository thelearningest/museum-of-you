import { createHash, randomUUID } from "node:crypto"

import { z } from "zod"

import { MuseumDraftSchema } from "@/lib/museum-schema"
import { getAdminClient } from "@/lib/supabase-admin"

export const runtime = "nodejs"

const MAX_BODY_BYTES = 16 * 1024
const DAILY_CAP = 2000
const BodySchema = z.object({ draft: MuseumDraftSchema }).strict()

const error = (status: number, message: string) => Response.json({ error: message }, { status })

export async function POST(request: Request) {
  const declared = Number(request.headers.get("content-length") ?? 0)
  if (declared > MAX_BODY_BYTES) return error(413, "too_large")
  const raw = await request.text()
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) return error(413, "too_large")

  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return error(400, "invalid_json")
  }
  const parsed = BodySchema.safeParse(json)
  if (!parsed.success) return error(400, "invalid_museum")
  const { draft } = parsed.data

  const db = getAdminClient()
  const now = new Date()
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString()
  const { count, error: countError } = await db
    .from("museums")
    .select("id", { count: "exact", head: true })
    .gte("created_at", dayStart)
  if (countError) return error(500, "db_error")
  if ((count ?? 0) >= DAILY_CAP) return error(503, "daily_cap")

  const deleteToken = randomUUID()
  const { data, error: insertError } = await db
    .from("museums")
    .insert({
      title: draft.title,
      rooms: draft.rooms,
      delete_token_hash: createHash("sha256").update(deleteToken).digest("hex"),
    })
    .select("id")
    .single()
  if (insertError || !data) return error(500, "db_error")

  return Response.json({ id: data.id, deleteToken }, { status: 201 })
}
