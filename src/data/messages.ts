/**
 * Sample message seed data for local development and early UI prototyping.
 */
import type { Message } from "../types/Message";

export const initialMessages: Message[] = [
  {
    id: 1,
    sender: "Grandpa",
    contact: "Elio",
    text: "Deja de echar carreta!",
    translatedText: "Stop talking nonsense!",
    isTranslated: false,
    metaphorExplanation: "Common Colombian idiom meaning to embellish or talk too much.",
    tone: "sarcastic",
    reactions: {},
  },
  {
    id: 2,
    sender: "Elio",
    contact: "Grandpa",
    text: "I'm just pulling your leg!",
    translatedText: "Estoy bromeando.",
    isTranslated: false,
    tone: "informal",
    reactions: {},
  },
];
