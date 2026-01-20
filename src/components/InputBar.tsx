import { useState } from "react";
import type { Tone } from "../types/Message";

interface Props {
  onSend: (text: string, tone: Tone) => void;
}

const toneOptions: { label: string; value: Tone }[] = [
  { label: "😐", value: "serious" },
  { label: "🙂", value: "formal" },
  { label: "😄", value: "informal" },
  { label: "😏", value: "sarcastic" },
];

const InputBar = ({ onSend }: Props) => {
  const [input, setInput] = useState("");
  const [selectedTone, setSelectedTone] = useState<Tone>("informal");

  const handleSend = () => {
    if (input.trim() === "") return;
    onSend(input, selectedTone);
    setInput("");
    setSelectedTone("neutral");
  };

  return (
    <div className="input-bar-wrapper">
      {/* TONE SELECTOR ABOVE INPUT */}
      {input && (
        <div className="tone-options">
          {toneOptions.map((tone) => (
            <button
              key={tone.value}
              className={`tone-button ${
                selectedTone === tone.value ? "selected" : ""
              }`}
              onClick={() => setSelectedTone(tone.value)}
            >
              {tone.label}
            </button>
          ))}
        </div>
      )}

      {/* INPUT BAR ROW */}
      <div className="input-bar">
        <input
          type="text"
          placeholder="Type a message"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        {input && (
          <span className="tone-tag">
            /{selectedTone === "sarcastic"
              ? "sarc"
              : selectedTone === "playful"
              ? "play"
              : selectedTone}
          </span>
        )}
        <button onClick={handleSend}>➤</button>
      </div>
    </div>
  );
};

export default InputBar;
