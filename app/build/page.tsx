import type { Metadata } from "next"

import { Builder } from "@/components/builder"

export const metadata: Metadata = { title: "Build my museum · Museum of You" }

export default function BuildPage() {
  return <Builder />
}
