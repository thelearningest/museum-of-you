export const PROMPT_MARKER = "Museum of You request:"

export const PROMPT = `${PROMPT_MARKER} turn my year into a small museum with 6 rooms that follow a hero's journey.

Use what you remember about me and my year. Speak to me as "you". Leave out other people's names, health details, money and addresses.

Reply in plain text only: no markdown, no bold, no tables, no emoji. Use exactly this shape, with all 6 ROOM blocks, and nothing before or after it:

MUSEUM: <a title for my year, at most 6 words>

ROOM 1 · ORDINARY WORLD
Title: <at most 5 words>
Object: <one of: door, lamp, mountain, key, book, trophy>
Plaque: <at most 20 words, speaking to me as "you">
Quote: <at most 15 words, something I might have said, or "none">

ROOM 2 · THE CALL
(same 4 lines)

ROOM 3 · THE MENTOR
(same 4 lines)

ROOM 4 · THE TRIALS
(same 4 lines)

ROOM 5 · THE ORDEAL
(same 4 lines)

ROOM 6 · THE RETURN
(same 4 lines)

If you don't remember enough about my year to do this, reply only with: NOT ENOUGH MEMORY`

export const chatgptUrl = () => `https://chatgpt.com/?q=${encodeURIComponent(PROMPT)}`
export const claudeUrl = () => `https://claude.ai/new?q=${encodeURIComponent(PROMPT)}`
