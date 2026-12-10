import "server-only"

import { getAdminClient } from "@/lib/supabase-admin"
import { MuseumDraftSchema, UUID_RE, type Museum } from "@/lib/museum-schema"

type Row = { id: string; title: string; rooms: unknown }

function toMuseum(row: Row | null): Museum | null {
  if (!row) return null
  const parsed = MuseumDraftSchema.safeParse({ title: row.title, rooms: row.rooms })
  return parsed.success ? { id: row.id, ...parsed.data } : null
}

export async function getMuseum(id: string): Promise<Museum | null> {
  if (!UUID_RE.test(id)) return null
  const { data, error } = await getAdminClient()
    .from("museums")
    .select("id, title, rooms")
    .eq("id", id)
    .maybeSingle()
  if (error) throw error
  return toMuseum(data)
}

export async function getDemoMuseum(): Promise<Museum | null> {
  const { data, error } = await getAdminClient()
    .from("museums")
    .select("id, title, rooms")
    .eq("is_demo", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return toMuseum(data)
}

export async function countMuseums(): Promise<number> {
  const { count, error } = await getAdminClient()
    .from("museums")
    .select("id", { count: "exact", head: true })
  if (error) throw error
  return count ?? 0
}
