/**
 * Frontend data client for Firestore-backed messages/users and translation requests.
 */
import type { Message, Tone } from "../types/Message";
import { contacts } from "../data/contacts";
import { db } from "./firebase";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

const withBase = (path: string) => `${API_BASE_URL}${path}`;

export interface UserProfile {
  name: string;
  inputLanguage: string;
}

interface StoredMessage extends Omit<Message, "id"> {
  id: number;
  conversationId: string;
  createdAt: number;
}

const parseJson = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
};

const conversationIdFor = (userA: string, userB: string) => {
  return [userA, userB].map((name) => name.trim().toLowerCase()).sort().join("__");
};

const normalizeUserName = (name: string) => name.trim().toLowerCase();

const toMessage = (data: StoredMessage): Message => {
  return {
    id: data.id,
    sender: data.sender,
    contact: data.contact,
    text: data.text,
    translatedText: data.translatedText,
    metaphorExplanation: data.metaphorExplanation || undefined,
    explanationLabel: data.explanationLabel || undefined,
    isTranslated: data.isTranslated,
    tone: data.tone,
    reactions: data.reactions || {},
  };
};

const ensureUserProfile = async (name: string) => {
  const normalized = normalizeUserName(name);
  const ref = doc(db, "users", normalized);
  const snapshot = await getDoc(ref);

  if (snapshot.exists()) {
    return snapshot.data() as UserProfile;
  }

  const profile = {
    name: normalized,
    inputLanguage: "English",
  };

  await setDoc(ref, profile);
  return profile;
};

const ensureDefaultUsers = async () => {
  await Promise.all(contacts.map((name) => ensureUserProfile(name)));
};

export const getMessages = async (userA: string, userB: string) => {
  const messagesQuery = query(
    collection(db, "messages"),
    where("conversationId", "==", conversationIdFor(userA, userB))
  );
  const snapshot = await getDocs(messagesQuery);

  return snapshot.docs
    .map((item) => toMessage(item.data() as StoredMessage))
    .sort((a, b) => a.id - b.id);
};

export const postMessage = async (message: Omit<Message, "id">) => {
  await Promise.all([ensureUserProfile(message.sender), ensureUserProfile(message.contact)]);

  const id = Date.now();
  const stored: StoredMessage = {
    ...message,
    id,
    conversationId: conversationIdFor(message.sender, message.contact),
    createdAt: id,
  };

  await setDoc(doc(db, "messages", String(id)), stored);
  return {
    ...message,
    id,
  };
};

export const reactToMessage = async (messageId: number, user: string, emoji: string) => {
  const ref = doc(db, "messages", String(messageId));
  const snapshot = await getDoc(ref);

  if (!snapshot.exists()) {
    throw new Error("message not found");
  }

  const current = snapshot.data() as StoredMessage;
  const updated = {
    ...current,
    reactions: {
      ...(current.reactions || {}),
      [user]: emoji,
    },
  };

  await updateDoc(ref, {
    reactions: updated.reactions,
  });

  return toMessage(updated);
};

export const updateMessageTranslation = async (messageId: number, translatedText: string) => {
  const ref = doc(db, "messages", String(messageId));
  const snapshot = await getDoc(ref);

  if (!snapshot.exists()) {
    throw new Error("message not found");
  }

  const current = snapshot.data() as StoredMessage;
  const updated = {
    ...current,
    translatedText: translatedText.trim(),
    metaphorExplanation: undefined,
    explanationLabel: undefined,
  };

  await updateDoc(ref, {
    translatedText: updated.translatedText,
    metaphorExplanation: null,
    explanationLabel: null,
  });

  return toMessage(updated);
};

export const getUserProfile = async (name: string) => {
  return ensureUserProfile(name);
};

export const getUsers = async () => {
  await ensureDefaultUsers();
  const snapshot = await getDocs(collection(db, "users"));

  return snapshot.docs
    .map((item) => item.data() as UserProfile)
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const updateUserLanguage = async (name: string, inputLanguage: string) => {
  const normalized = normalizeUserName(name);
  const profile = {
    name: normalized,
    inputLanguage,
  };

  await setDoc(doc(db, "users", normalized), profile, { merge: true });
  return profile;
};

export const translateMessage = async (text: string, tone: Tone, targetLanguage: string) => {
  const response = await fetch(withBase("/api/translate"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, tone, targetLanguage }),
  });

  return parseJson<{ translation: string; explanation?: string; explanationLabel?: string }>(response);
};
