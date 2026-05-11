/**
 * Individual message renderer with reaction controls, tone indicators, and translation toggles.
 */
import { useState, useEffect, useRef } from "react";
import type { Message } from "../types/Message";
import { toneIcons } from "../data/toneIcons";

interface Props {
  message: Message;
  myName: string;
  onToggleTranslation: () => void;
  onReact: (messageId: number, emoji: string) => void;
  onUpdateTranslation: (messageId: number, translatedText: string) => Promise<void>;
}

const MessageBubble = ({ message, myName, onToggleTranslation, onReact, onUpdateTranslation }: Props) => {
  const isMe = message.sender === myName;
  const [showExplanation, setShowExplanation] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [isEditingTranslation, setIsEditingTranslation] = useState(false);
  const [draftTranslation, setDraftTranslation] = useState(message.translatedText);
  const [isSavingTranslation, setIsSavingTranslation] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const reactions = message.reactions || {};
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const displayText =
    message.isTranslated && message.translatedText
      ? message.translatedText
      : message.text;

  useEffect(() => {
    setDraftTranslation(message.translatedText);
  }, [message.translatedText]);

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

  const handleSaveTranslation = async () => {
    const nextTranslation = draftTranslation.trim();
    if (!nextTranslation) {
      setTranslationError("Translation cannot be empty.");
      return;
    }

    setIsSavingTranslation(true);
    setTranslationError(null);

    try {
      await onUpdateTranslation(message.id, nextTranslation);
      setIsEditingTranslation(false);
    } catch {
      setTranslationError("Unable to save translation.");
    } finally {
      setIsSavingTranslation(false);
    }
  };

  return (
    <div className="message-block">
      <div className={`message-wrapper ${isMe ? "me" : "them"}`}
      onContextMenu={handleRightClick}>
        <div className={`message ${isMe ? "me" : "them"}`}>
          {isEditingTranslation ? (
            <div className="translation-editor">
              <textarea
                value={draftTranslation}
                onChange={(e) => setDraftTranslation(e.target.value)}
                rows={3}
                disabled={isSavingTranslation}
              />
              {translationError && <div className="translation-edit-error">{translationError}</div>}
              <div className="translation-editor-actions">
                <button
                  type="button"
                  className="translation-editor-btn primary"
                  onClick={() => void handleSaveTranslation()}
                  disabled={isSavingTranslation}
                >
                  {isSavingTranslation ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  className="translation-editor-btn"
                  onClick={() => {
                    setDraftTranslation(message.translatedText);
                    setTranslationError(null);
                    setIsEditingTranslation(false);
                  }}
                  disabled={isSavingTranslation}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="bubble-text">{displayText}</div>
          )}

          {message.tone && (
            <div className="tone-indicator">{toneIcons[message.tone]}</div>
          )}

          {/* Reaction Bubble */}
          {Object.keys(reactions).length > 0 && (
            <div className={`reaction-row ${isMe ? "outer-top-left" : "outer-top-right"}`}>
              {Object.entries(reactions).map(([, emoji], i) => (
                <span key={i} className="reaction-emoji">
                  {emoji}
                </span>
              ))}
            </div>
          )}


          {/* Emoji Picker */}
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
          {isMe && (
            <button
              type="button"
              className="translation-edit-link"
              onClick={() => {
                setDraftTranslation(message.translatedText);
                setTranslationError(null);
                setIsEditingTranslation((prev) => !prev);
              }}
            >
              {isEditingTranslation ? "Close Editor" : "Edit Translation"}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default MessageBubble;
