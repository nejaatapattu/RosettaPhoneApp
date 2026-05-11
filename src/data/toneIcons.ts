/**
 * Maps supported tone values to the emoji indicators shown in the message UI.
 */
import type { Tone } from "../types/Message";

export const toneIcons: Record<Tone, string> = {
  serious: "😐",
  formal: "🙂",
  informal: "😄",
  sarcastic: "😏",
};
