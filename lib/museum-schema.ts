import { z } from "zod"

export const STAGES = [
  "ordinary_world",
  "call_to_adventure",
  "mentor",
  "trials",
  "ordeal",
  "return",
] as const
export type Stage = (typeof STAGES)[number]

export const STAGE_LABELS: Record<Stage, string> = {
  ordinary_world: "The Ordinary World",
  call_to_adventure: "The Call",
  mentor: "The Mentor",
  trials: "The Trials",
  ordeal: "The Ordeal",
  return: "The Return",
}

export const STAGE_FRAME_LABELS: Record<Stage, string> = {
  ordinary_world: "ORDINARY WORLD",
  call_to_adventure: "THE CALL",
  mentor: "THE MENTOR",
  trials: "THE TRIALS",
  ordeal: "THE ORDEAL",
  return: "THE RETURN",
}

export const OBJECTS = ["door", "lamp", "mountain", "key", "book", "trophy"] as const
export type MuseumObject = (typeof OBJECTS)[number]

export const STAGE_COLORS: Record<Stage, string> = {
  ordinary_world: "#ffc46b", // amber
  call_to_adventure: "#4fd1c5", // teal
  mentor: "#b8b3ff", // violet
  trials: "#7cc4ff", // sky
  ordeal: "#ff8fb1", // rose
  return: "#c4f26a", // lime
}

export const STAGE_DEFAULT_OBJECTS: Record<Stage, MuseumObject> = {
  ordinary_world: "door",
  call_to_adventure: "key",
  mentor: "lamp",
  trials: "book",
  ordeal: "mountain",
  return: "trophy",
}

export const STAGE_HINTS: Record<Stage, string> = {
  ordinary_world: "What did a normal week look like at the start of the year?",
  call_to_adventure: "What new thing pulled you in?",
  mentor: "Who or what showed you the way?",
  trials: "What did you keep practising or fighting through?",
  ordeal: "What almost broke you?",
  return: "What do you carry with you now?",
}

export const LIMITS = { museumTitle: 60, title: 40, plaque: 120, quote: 120 } as const

const text = (max: number) => z.string().trim().min(1).max(max)

export const RoomSchema = z
  .object({
    stage: z.enum(STAGES),
    title: text(LIMITS.title),
    object: z.enum(OBJECTS),
    plaque: text(LIMITS.plaque),
    quote: text(LIMITS.quote).nullable(),
  })
  .strict()
export type Room = z.infer<typeof RoomSchema>

export const MuseumDraftSchema = z
  .object({
    title: text(LIMITS.museumTitle),
    rooms: z
      .array(RoomSchema)
      .length(6)
      .refine((rooms) => rooms.every((room, i) => room.stage === STAGES[i]), {
        message: "Rooms must follow the 6 stages in order",
      }),
  })
  .strict()
export type MuseumDraft = z.infer<typeof MuseumDraftSchema>

export type Museum = MuseumDraft & { id: string }

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
