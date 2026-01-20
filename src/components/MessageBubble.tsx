import { useState, useEffect, useRef } from "react";
import type { Message } from "../types/Message";
import { toneIcons } from "../data/toneIcons";

interface Props {
  message: Message;
  myName: string;
  onToggleTranslation: () => void;
  onReact: (messageId: number, emoji: string) => void;
}

const MessageBubble = ({ message, myName, onToggleTranslation, onReact }: Props) => {
  const isMe = message.sender === myName;
  const [showExplanation, setShowExplanation] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const reactions = message.reactions || {};
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const displayText =
    message.isTranslated && message.translatedText
      ? message.translatedText
      : message.text;
  const handleRightClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setShowReactions((prev) => !prev);
  };
    useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        bubbleRef.current &&
        !bubbleRef.current.contains(e.target as Node)
      ) {
        setShowReactions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAddReaction = (emoji: string) => {
    onReact(message.id, emoji); // Notify parent
    setShowReactions(false);
    // 🚨 Optional: broadcast reaction via channel or notify parent
  };
  return (
    <div className="message-block">
      <div className={`message-wrapper ${isMe ? "me" : "them"}`}
      onContextMenu={handleRightClick}>
        <div className={`message ${isMe ? "me" : "them"}`}>
          <div className="bubble-text">{displayText}</div>

          {message.tone && (
            <div className="tone-indicator">{toneIcons[message.tone]}</div>
          )}

          {/* ✅ Reaction Bubble */}
          {Object.keys(reactions).length > 0 && (
            <div className={`reaction-row ${isMe ? "left" : "right"}`}>
              {Object.entries(reactions).map(([user, emoji], i) => (
                <span key={i} className="reaction-emoji">
                  {emoji}
                </span>
              ))}
            </div>
          )}


          {/* ✅ Emoji Picker */}
          {showReactions && (
            <div className={`reaction-bar ${isMe ? "right" : "left"}`}>
              {["❤️", "👍", "👎", "😂", "‼️", "❓"].map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => handleAddReaction(emoji)}
                  className="reaction-btn"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {message.metaphorExplanation && message.isTranslated && (
            <button
              className="explanation-toggle-btn"
              onClick={() => setShowExplanation((prev) => !prev)}
            >
              {showExplanation ? "Hide Explanation" : "Show Explanation"}
            </button>
          )}
        </div>
      </div>

      {showExplanation && message.metaphorExplanation && (
        <div className={`message-wrapper ${isMe ? "me" : "them"}`}
        onContextMenu={handleRightClick}
        ref={bubbleRef} >
          <div className={`message explanation ${isMe ? "me" : "them"}`}>
            <div className="bubble-text">
              <strong>{message.explanationLabel ?? "Explanation"}:</strong>{" "}
              {message.metaphorExplanation}
            </div>
          </div>
        </div>
      )}

      {message.translatedText && (
        <div className={`translation-toggle-wrapper ${isMe ? "right" : "left"}`}>
          <span className="translation-toggle" onClick={onToggleTranslation}>
            {message.isTranslated ? "See Original" : "See Translation"}
          </span>
        </div>
      )}
    </div>
  );
};

export default MessageBubble;
