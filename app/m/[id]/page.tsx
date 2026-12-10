import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { MuseumView } from "@/components/museum-view"
import { getMuseum } from "@/lib/museums"

export const dynamic = "force-dynamic"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const museum = await getMuseum(id)
  return { title: museum ? `${museum.title} · Museum of You` : "Museum of You" }
}

export default async function MuseumPage({ params }: Props) {
  const { id } = await params
  const museum = await getMuseum(id)
  if (!museum) notFound()
  return <MuseumView museum={museum} />
}
