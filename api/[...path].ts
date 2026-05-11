/**
 * Vercel API function for user data, messaging, reactions, and tone-aware translation.
 */
interface UserProfile {
  name: string;
  inputLanguage: string;
}

interface StoredMessage {
  id: number;
  sender: string;
  contact: string;
  text: string;
  translatedText: string;
  metaphorExplanation?: string;
  explanationLabel?: string;
  isTranslated: boolean;
  tone: string;
  reactions: Record<string, string>;
}

interface IncomingBody {
  sender?: string;
  contact?: string;
  text?: string;
  translatedText?: string;
  metaphorExplanation?: string;
  explanationLabel?: string;
  isTranslated?: boolean;
  tone?: string;
  reactions?: Record<string, string>;
  user?: string;
  emoji?: string;
  inputLanguage?: string;
  targetLanguage?: string;
}

const runtimeEnv = globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
};

const geminiApiKey = runtimeEnv.process?.env?.GEMINI_API_KEY;
const geminiUrl = geminiApiKey
  ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`
  : null;

const defaultUsers = ["Grandpa", "Elio", "Jorge", "Riley"];

const users = new Map<string, UserProfile>(
  defaultUsers.map((name) => [
    name,
    {
      name,
      inputLanguage: "English",
    },
  ])
);

let messageId = Date.now();
const messages: StoredMessage[] = [];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const sendJson = (payload: unknown, status = 200) =>
  Response.json(payload, {
    status,
    headers: corsHeaders,
  });

const readBody = async (request: Request): Promise<IncomingBody> => {
  try {
    return (await request.json()) as IncomingBody;
  } catch {
    return {};
  }
};

const extractUsersFromConversation = (msg: StoredMessage) => {
  return [msg.sender, msg.contact].sort();
};

const isConversationMatch = (msg: StoredMessage, userA: string, userB: string) => {
  const [a, b] = extractUsersFromConversation(msg);
  const [x, y] = [userA, userB].sort();
  return a === x && b === y;
};

const userNameFromPath = (pathname: string) => {
  return decodeURIComponent(pathname.replace("/api/users/", ""));
};

const translateWithGemini = async (text: string, tone: string, targetLanguage: string) => {
  if (!geminiUrl) {
    return {
      translation: `[${targetLanguage}/${tone}] ${text}`,
    };
  }

  const prompt = `Translate this sentence to ${targetLanguage} with a ${tone} tone and write nothing else: "${text}".
If there is a metaphor present, translate it literally but say it is a metaphor in parentheses,
and write the intended meaning below the literal translation with -- on either side of everything that is not the literal translation.`;

  const response = await fetch(geminiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    }),
  });

  if (!response.ok) {
    return { error: "translation provider error" };
  }

  const data = await response.json();
  const candidates = data as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const full =
    candidates.candidates?.[0]?.content?.parts
      ?.map((part) => part.text)
      .join(" ")
      .trim() ?? "*no translation*";

  const [rawTranslation, explanationLine] = full.split("--").map((s) => s.trim());
  let translation = rawTranslation;
  let explanationLabel: string | undefined;
  const match = rawTranslation.match(/\(([^)]+)\)/);

  if (match) {
    explanationLabel = match[1];
    translation = rawTranslation.replace(match[0], "").trim();
  }

  return {
    translation,
    explanation: explanationLine || undefined,
    explanationLabel,
  };
};

export default {
  async fetch(request: Request) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/api/health") {
      return sendJson({ ok: true });
    }

    if (request.method === "GET" && url.pathname === "/api/messages") {
      const userA = url.searchParams.get("userA");
      const userB = url.searchParams.get("userB");

      if (!userA || !userB) {
        return sendJson({ error: "userA and userB are required" }, 400);
      }

      const convoMessages = messages
        .filter((msg) => isConversationMatch(msg, userA, userB))
        .sort((a, b) => a.id - b.id);

      return sendJson(convoMessages);
    }

    if (request.method === "GET" && url.pathname === "/api/users") {
      const profiles = Array.from(users.values()).sort((a, b) => a.name.localeCompare(b.name));
      return sendJson(profiles);
    }

    if (request.method === "POST" && url.pathname === "/api/messages") {
      const body = await readBody(request);

      if (!body.sender || !body.contact || !body.text) {
        return sendJson({ error: "sender, contact, and text are required" }, 400);
      }

      const created: StoredMessage = {
        id: ++messageId,
        sender: body.sender,
        contact: body.contact,
        text: body.text,
        translatedText: body.translatedText || body.text,
        metaphorExplanation: body.metaphorExplanation,
        explanationLabel: body.explanationLabel,
        isTranslated: body.isTranslated ?? true,
        tone: body.tone || "informal",
        reactions: body.reactions || {},
      };

      if (!users.has(created.sender)) {
        users.set(created.sender, { name: created.sender, inputLanguage: "English" });
      }
      if (!users.has(created.contact)) {
        users.set(created.contact, { name: created.contact, inputLanguage: "English" });
      }

      messages.push(created);
      return sendJson(created, 201);
    }

    if (request.method === "PATCH" && /^\/api\/messages\/\d+\/reactions$/.test(url.pathname)) {
      const messageIdFromPath = Number(url.pathname.split("/")[3]);
      const body = await readBody(request);

      if (!body.user || !body.emoji) {
        return sendJson({ error: "user and emoji are required" }, 400);
      }

      const target = messages.find((msg) => msg.id === messageIdFromPath);
      if (!target) {
        return sendJson({ error: "message not found" }, 404);
      }

      target.reactions = {
        ...(target.reactions || {}),
        [body.user]: body.emoji,
      };

      return sendJson(target);
    }

    if (request.method === "PATCH" && /^\/api\/messages\/\d+$/.test(url.pathname)) {
      const messageIdFromPath = Number(url.pathname.split("/")[3]);
      const body = await readBody(request);

      if (typeof body.translatedText !== "string" || !body.translatedText.trim()) {
        return sendJson({ error: "translatedText is required" }, 400);
      }

      const target = messages.find((msg) => msg.id === messageIdFromPath);
      if (!target) {
        return sendJson({ error: "message not found" }, 404);
      }

      target.translatedText = body.translatedText.trim();
      target.metaphorExplanation = undefined;
      target.explanationLabel = undefined;

      return sendJson(target);
    }

    if (request.method === "GET" && /^\/api\/users\/.+/.test(url.pathname)) {
      const name = userNameFromPath(url.pathname);

      if (!users.has(name)) {
        users.set(name, { name, inputLanguage: "English" });
      }

      return sendJson(users.get(name));
    }

    if (request.method === "PUT" && /^\/api\/users\/.+/.test(url.pathname)) {
      const name = userNameFromPath(url.pathname);
      const body = await readBody(request);

      const profile = {
        name,
        inputLanguage: body.inputLanguage || "English",
      };

      users.set(name, profile);
      return sendJson(profile);
    }

    if (request.method === "POST" && url.pathname === "/api/translate") {
      const body = await readBody(request);
      const text = body.text || "";
      const tone = body.tone || "informal";
      const targetLanguage = body.targetLanguage || "English";

      if (!text) {
        return sendJson({ error: "text is required" }, 400);
      }

      try {
        const translated = await translateWithGemini(text, tone, targetLanguage);
        const status = "error" in translated ? 502 : 200;
        return sendJson(translated, status);
      } catch (error) {
        console.error("Translation failure", error);
        return sendJson({ error: "translation failed" }, 500);
      }
    }

    return sendJson({ error: "Not found" }, 404);
  },
};
