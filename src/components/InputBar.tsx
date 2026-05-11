/**
 * Message composer for the chat screen, including tone selection and send behavior.
 */
import { useState } from "react";
import type { Tone } from "../types/Message";

interface Props {
  onSend: (text: string, tone: Tone) => void;
  disabled?: boolean;
}

const toneOptions: { label: string; value: Tone }[] = [
  { label: "😐", value: "serious" },
  { label: "🙂", value: "formal" },
  { label: "😄", value: "informal" },
  { label: "😏", value: "sarcastic" },
];

const InputBar = ({ onSend, disabled = false }: Props) => {
  const [input, setInput] = useState("");
  const [selectedTone, setSelectedTone] = useState<Tone>("informal");

  const handleSend = () => {
    if (input.trim() === "" || disabled) return;
    onSend(input, selectedTone);
    setInput("");
    setSelectedTone("informal");
  };

  return (
    <div className="input-bar-wrapper">
      {input && (
        <div className="tone-options">
          {toneOptions.map((tone) => (
            <button
              key={tone.value}
              className={`tone-button ${selectedTone === tone.value ? "selected" : ""}`}
              onClick={() => setSelectedTone(tone.value)}
              disabled={disabled}
            >
              {tone.label}
            </button>
          ))}
        </div>
      )}

      <div className="input-bar">
        <input
          type="text"
          placeholder={disabled ? "Sending..." : "Type a message"}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          disabled={disabled}
        />
        {input && (
          <span className="tone-tag">
            /{selectedTone === "sarcastic" ? "sarc" : selectedTone}
          </span>
        )}
        <button onClick={handleSend} disabled={disabled}>
          ➤
        </button>
      </div>
    </div>
  );
};

export default InputBar;
