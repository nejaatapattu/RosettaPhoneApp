/**
 * Local API server for user data, messaging, reactions, and tone-aware translation.
 */
import http from "node:http";
import { URL } from "node:url";

const PORT = Number(process.env.PORT || 8787);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = GEMINI_API_KEY
  ? `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`
  : null;

const defaultUsers = ["Grandpa", "Elio", "Jorge", "Riley"];

const users = new Map(
  defaultUsers.map((name) => [
    name,
    {
      name,
      inputLanguage: "English",
    },
  ])
);

let messageId = Date.now();
const messages = [];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, {
    ...corsHeaders,
    "Content-Type": "application/json",
  });
  res.end(JSON.stringify(payload));
};

const readBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return {};
  }
};

const extractUsersFromConversation = (msg) => {
  return [msg.sender, msg.contact].sort();
};

const isConversationMatch = (msg, userA, userB) => {
  const [a, b] = extractUsersFromConversation(msg);
  const [x, y] = [userA, userB].sort();
  return a === x && b === y;
};

const server = http.createServer(async (req, res) => {
  if (!req.url || !req.method) {
    sendJson(res, 400, { error: "Bad request" });
    return;
  }

  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "GET" && url.pathname === "/api/health") {
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/messages") {
    const userA = url.searchParams.get("userA");
    const userB = url.searchParams.get("userB");

    if (!userA || !userB) {
      sendJson(res, 400, { error: "userA and userB are required" });
      return;
    }

    const convoMessages = messages
      .filter((msg) => isConversationMatch(msg, userA, userB))
      .sort((a, b) => a.id - b.id);

    sendJson(res, 200, convoMessages);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/users") {
    const profiles = Array.from(users.values()).sort((a, b) => a.name.localeCompare(b.name));
    sendJson(res, 200, profiles);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/messages") {
    const body = await readBody(req);

    if (!body.sender || !body.contact || !body.text) {
      sendJson(res, 400, { error: "sender, contact, and text are required" });
      return;
    }

    const created = {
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
    sendJson(res, 201, created);
    return;
  }

  if (req.method === "PATCH" && /^\/api\/messages\/\d+\/reactions$/.test(url.pathname)) {
    const messageIdFromPath = Number(url.pathname.split("/")[3]);
    const body = await readBody(req);

    if (!body.user || !body.emoji) {
      sendJson(res, 400, { error: "user and emoji are required" });
      return;
    }

    const target = messages.find((msg) => msg.id === messageIdFromPath);
    if (!target) {
      sendJson(res, 404, { error: "message not found" });
      return;
    }

    target.reactions = {
      ...(target.reactions || {}),
      [body.user]: body.emoji,
    };

    sendJson(res, 200, target);
    return;
  }

  if (req.method === "PATCH" && /^\/api\/messages\/\d+$/.test(url.pathname)) {
    const messageIdFromPath = Number(url.pathname.split("/")[3]);
    const body = await readBody(req);

    if (typeof body.translatedText !== "string" || !body.translatedText.trim()) {
      sendJson(res, 400, { error: "translatedText is required" });
      return;
    }

    const target = messages.find((msg) => msg.id === messageIdFromPath);
    if (!target) {
      sendJson(res, 404, { error: "message not found" });
      return;
    }

    target.translatedText = body.translatedText.trim();
    target.metaphorExplanation = undefined;
    target.explanationLabel = undefined;

    sendJson(res, 200, target);
    return;
  }

  if (req.method === "GET" && /^\/api\/users\/.+/.test(url.pathname)) {
    const name = decodeURIComponent(url.pathname.replace("/api/users/", ""));

    if (!users.has(name)) {
      users.set(name, { name, inputLanguage: "English" });
    }

    sendJson(res, 200, users.get(name));
    return;
  }

  if (req.method === "PUT" && /^\/api\/users\/.+/.test(url.pathname)) {
    const name = decodeURIComponent(url.pathname.replace("/api/users/", ""));
    const body = await readBody(req);

    const profile = {
      name,
      inputLanguage: body.inputLanguage || "English",
    };

    users.set(name, profile);
    sendJson(res, 200, profile);
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/translate") {
    const body = await readBody(req);
    const text = body.text || "";
    const tone = body.tone || "informal";
    const targetLanguage = body.targetLanguage || "English";

    if (!text) {
      sendJson(res, 400, { error: "text is required" });
      return;
    }

    if (!GEMINI_URL) {
      sendJson(res, 200, {
        translation: `[${targetLanguage}/${tone}] ${text}`,
      });
      return;
    }

    try {
      const prompt = `Translate this sentence to ${targetLanguage} with a ${tone} tone and write nothing else: "${text}".
If there is a metaphor present, translate it literally but say it is a metaphor in parentheses,
and write the intended meaning below the literal translation with -- on either side of everything that is not the literal translation.`;

      const response = await fetch(GEMINI_URL, {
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
        sendJson(res, 502, { error: "translation provider error" });
        return;
      }

      const data = await response.json();
      const full =
        data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join(" ").trim() ?? "*no translation*";

      const [rawTranslation, explanationLine] = full.split("--").map((s) => s.trim());
      let translation = rawTranslation;
      let explanationLabel;
      const match = rawTranslation.match(/\(([^)]+)\)/);

      if (match) {
        explanationLabel = match[1];
        translation = rawTranslation.replace(match[0], "").trim();
      }

      sendJson(res, 200, {
        translation,
        explanation: explanationLine || undefined,
        explanationLabel,
      });
    } catch (error) {
      console.error("Translation failure", error);
      sendJson(res, 500, { error: "translation failed" });
    }

    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, () => {
  console.log(`Rosetta API running on http://localhost:${PORT}`);
});
