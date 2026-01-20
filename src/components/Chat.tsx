import { useEffect, useRef, useState } from 'react';
import type { Message, Tone } from '../types/Message';
import MessageBubble from './MessageBubble';
import InputBar from './InputBar';

interface ChatProps {
  contactName: string;
  myName: string;
}

const Chat = ({ contactName, myName }: ChatProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<string>("English"); // default fallback


  const API_KEY = '';
  const GEMINI_URL = ``;

  useEffect(() => {
    const channel = new BroadcastChannel('chat');
    channelRef.current = channel;

    channel.onmessage = (event) => {
      const data = event.data;

  if (data.type === "reaction") {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === data.messageId
          ? {
              ...msg,
              reactions: {
                ...(msg.reactions || {}),
                [data.user]: data.emoji,
              },
            }
          : msg
      )
    );
    return; // skip processing as a message
  }
      const msg = event.data as Message;

      if (
        (msg.sender === contactName && msg.contact === myName) ||
        (msg.sender === myName && msg.contact === contactName)
      ) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
      }

      
    };

    

    return () => {
      channel.close();
    };
  }, [myName, contactName]);

  useEffect(() => {
  const sync = () => {
    const otherLang = localStorage.getItem(`inputLanguage:${contactName}`);
    if (otherLang) setTargetLanguage(otherLang);
  };
  sync();
  window.addEventListener('storage', sync);
  return () => window.removeEventListener('storage', sync);
}, [contactName]);


  //added to fetch other user's input language.



  const handleSendMessage = async (text: string, tone: Tone) => {
    const { translation, explanation, explanationLabel } = await fetchTranslationMsg(text, tone);

    const msg: Message = {
      id: Date.now(),
      sender: myName,
      text,
      translatedText: translation,
      metaphorExplanation: explanation,
      explanationLabel,
      isTranslated: true,
      tone,
      contact: contactName,
    };

    setMessages((prev) => [...prev, msg]);
    channelRef.current?.postMessage(msg);
  };

  const handleReact = (messageId: number, emoji: string) => {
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

  channelRef.current?.postMessage({
    type: "reaction",
    messageId,
    emoji,
    user: myName,
  });
};



  const toggleTranslation = (id: number) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === id ? { ...msg, isTranslated: !msg.isTranslated } : msg
      )
    );
  };

  const fetchTranslationMsg = async (
    text: string,
    tone: Tone
  ): Promise<{ translation: string; explanation?: string; explanationLabel?: string }> => {
    const prompt = `
      Translate this sentence to ${targetLanguage} with a ${tone} tone and write nothing else: "${text}".
      If there is a metaphor present, translate it literally but say it is a metaphor in parentheses,
      and write the intended meaning below the literal translation with -- on either side of everything that is not the literal translation.
    `;

    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
    });

    if (!response.ok) {
      console.error('Error contacting Gemini API');
      return { translation: '*translation failed*' };
    }

    const data = await response.json();
    const full = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join(' ').trim() ?? '*no translation*';

    const [rawTranslation, explanationLine] = full.split('--').map((s) => s.trim());

    // Extract label from parentheses in the translation
    let translation = rawTranslation;
    let explanationLabel: string | undefined;

    const match = rawTranslation.match(/\(([^)]+)\)/);
    if (match) {
      explanationLabel = match[1]; // e.g. "metaphor"
      translation = rawTranslation.replace(match[0], '').trim(); // remove "(metaphor)"
    }

    return {
      translation,
      explanation: explanationLine || undefined,
      explanationLabel,
    };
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
              <div
                key={msg.id}
                className={`message-wrapper ${msg.sender === myName ? 'me' : 'them'}`}
              >
                <MessageBubble
                  message={msg}
                  myName={myName}
                  onToggleTranslation={() => toggleTranslation(msg.id)}
                  onReact={handleReact}
                />
              </div>
            ))}
        </div>
      </div>

      <InputBar onSend={handleSendMessage} />
    </div>
  );
};

export default Chat;
