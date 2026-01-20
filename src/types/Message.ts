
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
