// Set to false (RISK-002) so "Build my museum" opens the editor directly.
export const ASK_ENABLED = true

export const COPY = {
  askHeading: "Who knows your year best?",
  askNote:
    "Send the message, then copy the answer and come back. If the message box is empty, long-press and paste: we copied it for you.",
  returnHeading: "Got the answer?",
  returnButton: "Paste & build my museum",
  returnNote: "Your answer stays on this device until you save.",
  pasteLabel: "Paste the answer here",
  parse: {
    prompt: "That's the question, not the answer. Send it in ChatGPT or Claude, then copy the reply.",
    no_memory: "Your assistant doesn't remember enough about your year. Write it yourself instead.",
    not_found: "Couldn't find the 6 rooms in that answer.",
  },
  editorHeading: "Check your rooms",
  editorSub: "Edit anything before anyone sees it.",
  publicNotice: "Anyone with the link can see this museum.",
  saveErrors: {
    400: "Something in your museum couldn't be saved. Check each room.",
    413: "Your museum is too long to save. Shorten some rooms.",
    503: "Lots of museums today. Try again tomorrow.",
    network: "Couldn't save. Check your connection and try again.",
  },
} as const
