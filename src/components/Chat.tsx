/**
 * Conversation view that syncs messages, sends new ones, and toggles translations per message.
 */
import { useEffect, useRef, useState } from "react";
import type { Message, Tone } from "../types/Message";
import MessageBubble from "./MessageBubble";
import InputBar from "./InputBar";
import {
  getMessages,
  getUserProfile,
  postMessage,
  reactToMessage,
  translateMessage,
  updateMessageTranslation,
} from "../services/api";

interface ChatProps {
  contactName: string;
  myName: string;
}

const Chat = ({ contactName, myName }: ChatProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [targetLanguage, setTargetLanguage] = useState<string>("English");
  const [isSending, setIsSending] = useState(false);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    const syncMessages = async () => {
      try {
        const latest = await getMessages(myName, contactName);
        if (cancelled) return;

        setMessages((prev) => {
          const prevById = new Map(prev.map((msg) => [msg.id, msg]));
          return latest.map((msg) => ({
            ...msg,
            // Per-view default:
            // - Incoming messages: show translation first
            // - Outgoing messages: show original first
            isTranslated: prevById.get(msg.id)?.isTranslated ?? msg.sender !== myName,
          }));
        });
      } catch (error) {
        console.error("Failed to sync messages", error);
      }
    };

    syncMessages();
    pollRef.current = window.setInterval(syncMessages, 1000);

    return () => {
      cancelled = true;
      if (pollRef.current) {
        window.clearInterval(pollRef.current);
      }
    };
  }, [myName, contactName]);

  useEffect(() => {
    let cancelled = false;

    const syncTargetLanguage = async () => {
      try {
        const profile = await getUserProfile(contactName);
        if (!cancelled) {
          setTargetLanguage(profile.inputLanguage || "English");
        }
      } catch (error) {
        console.error("Failed to sync recipient language", error);
      }
    };

    syncTargetLanguage();
    const interval = window.setInterval(syncTargetLanguage, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [contactName]);

  const handleSendMessage = async (text: string, tone: Tone) => {
    if (!text.trim() || isSending) return;

    setIsSending(true);
    try {
      const { translation, explanation, explanationLabel } = await fetchTranslationMsg(text, tone);

      const pending: Omit<Message, "id"> = {
        sender: myName,
        text,
        translatedText: translation,
        metaphorExplanation: explanation,
        explanationLabel,
        isTranslated: true,
        tone,
        contact: contactName,
        reactions: {},
      };

      const created = await postMessage(pending);
      setMessages((prev) => [...prev, { ...created, isTranslated: false }]);
    } catch (error) {
      console.error("Failed to send message", error);
    } finally {
      setIsSending(false);
    }
  };

  const handleReact = async (messageId: number, emoji: string) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              reactions: {
                ...(msg.reactions || {}),
                [myName]: emoji,
              },
            }
          : msg
      )
    );

    try {
      const updated = await reactToMessage(messageId, myName, emoji);
      setMessages((prev) => prev.map((msg) => (msg.id === messageId ? updated : msg)));
    } catch (error) {
      console.error("Failed to react", error);
    }
  };

  const handleTranslationUpdate = async (messageId: number, translatedText: string) => {
    const cleaned = translatedText.trim();
    if (!cleaned) return;

    const currentMessage = messages.find((msg) => msg.id === messageId);
    if (!currentMessage) return;

    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId
          ? {
              ...msg,
              translatedText: cleaned,
              metaphorExplanation: undefined,
              explanationLabel: undefined,
              isTranslated: true,
            }
          : msg
      )
    );

    try {
      const updated = await updateMessageTranslation(messageId, cleaned);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId
            ? {
                ...updated,
                isTranslated: true,
              }
            : msg
        )
      );
    } catch (error) {
      console.error("Failed to update translation", error);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId
            ? {
                ...currentMessage,
              }
            : msg
        )
      );
      throw error;
    }
  };

  const toggleTranslation = (id: number) => {
    setMessages((prev) =>
      prev.map((msg) => (msg.id === id ? { ...msg, isTranslated: !msg.isTranslated } : msg))
    );
  };

  const fetchTranslationMsg = async (
    text: string,
    tone: Tone
  ): Promise<{ translation: string; explanation?: string; explanationLabel?: string }> => {
    try {
      return await translateMessage(text, tone, targetLanguage);
    } catch (error) {
      console.error("Translation request failed", error);
      return { translation: "*translation failed*" };
    }
  };

  return (
    <div className="chat-panel">
      <div className="chat-window">
        <div className="messages">
          {messages
            .filter(
              (msg) =>
                (msg.sender === contactName && msg.contact === myName) ||
                (msg.sender === myName && msg.contact === contactName)
            )
            .map((msg) => (
              <div key={msg.id} className={`message-wrapper ${msg.sender === myName ? "me" : "them"}`}>
                <MessageBubble
                  message={msg}
                  myName={myName}
                  onToggleTranslation={() => toggleTranslation(msg.id)}
                  onReact={handleReact}
                  onUpdateTranslation={handleTranslationUpdate}
                />
              </div>
            ))}
        </div>
      </div>

      <InputBar onSend={handleSendMessage} disabled={isSending} />
    </div>
  );
};

export default Chat;
