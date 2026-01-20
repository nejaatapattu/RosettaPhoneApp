
import type { Message } from "../types/Message";

export const initialMessages: Message[] = [
  {
    id: 1,
    sender: "grandpa",
    text: "Deja de echar carreta!",
    translatedText: "Stop talking nonsense!",
    isTranslated: false,
    metaphorExplanation: "Common Colombian idiom meaning to embellish or talk too much.",
    tone: "sarcastic",
  },
  {
    id: 2,
    sender: "me",
    text: "I'm just pulling your leg!",
    translatedText: "Estoy bromeando.",
    isTranslated: false,
    tone: "neutral",
  },
];
