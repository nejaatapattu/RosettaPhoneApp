/**
 * Shared message and tone type definitions used by the chat UI and API layer.
 */

export type Tone = "serious" | "formal" | "informal" | "sarcastic";

export interface Message {
  id: number;
  sender: string;
  text: string;
  translatedText: string;
  metaphorExplanation?: string;
  explanationLabel?: string;
  isTranslated: boolean;
  tone: Tone;
  contact: string;
  reactions?: Record<string, string>;
}
