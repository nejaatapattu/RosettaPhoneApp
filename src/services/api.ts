import type { Message, Tone } from "../types/Message";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787";

const withBase = (path: string) => `${API_BASE_URL}${path}`;

export interface UserProfile {
  name: string;
  inputLanguage: string;
}

const parseJson = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
};

export const getMessages = async (userA: string, userB: string) => {
  const response = await fetch(
    withBase(`/api/messages?userA=${encodeURIComponent(userA)}&userB=${encodeURIComponent(userB)}`)
  );
  return parseJson<Message[]>(response);
};

export const postMessage = async (message: Omit<Message, "id">) => {
  const response = await fetch(withBase("/api/messages"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });

  return parseJson<Message>(response);
};

export const reactToMessage = async (messageId: number, user: string, emoji: string) => {
  const response = await fetch(withBase(`/api/messages/${messageId}/reactions`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user, emoji }),
  });

  return parseJson<Message>(response);
};

export const getUserProfile = async (name: string) => {
  const response = await fetch(withBase(`/api/users/${encodeURIComponent(name)}`));
  return parseJson<UserProfile>(response);
};

export const getUsers = async () => {
  const response = await fetch(withBase("/api/users"));
  return parseJson<UserProfile[]>(response);
};

export const updateUserLanguage = async (name: string, inputLanguage: string) => {
  const response = await fetch(withBase(`/api/users/${encodeURIComponent(name)}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ inputLanguage }),
  });

  return parseJson<UserProfile>(response);
};

export const translateMessage = async (text: string, tone: Tone, targetLanguage: string) => {
  const response = await fetch(withBase("/api/translate"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, tone, targetLanguage }),
  });

  return parseJson<{ translation: string; explanation?: string; explanationLabel?: string }>(response);
};
