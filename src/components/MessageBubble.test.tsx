import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MessageBubble from "./MessageBubble";
import type { Message } from "../types/Message";

const baseMessage: Message = {
  id: 42,
  sender: "Riley",
  contact: "Elio",
  text: "Break a leg",
  translatedText: "Buena suerte",
  metaphorExplanation: "It means good luck.",
  explanationLabel: "Metaphor",
  isTranslated: true,
  tone: "informal",
  reactions: {},
};

const renderBubble = (overrides: Partial<Message> = {}) => {
  const onToggleTranslation = vi.fn();
  const onReact = vi.fn();
  const onUpdateTranslation = vi.fn().mockResolvedValue(undefined);

  render(
    <MessageBubble
      message={{ ...baseMessage, ...overrides }}
      myName="Riley"
      onToggleTranslation={onToggleTranslation}
      onReact={onReact}
      onUpdateTranslation={onUpdateTranslation}
    />
  );

  return { onToggleTranslation, onReact, onUpdateTranslation };
};

describe("MessageBubble translation behavior", () => {
  it("shows translated text and explanation controls when translation is active", () => {
    renderBubble();

    expect(screen.getByText("Buena suerte")).toBeInTheDocument();
    expect(screen.getByText("See Original")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show Explanation" }));

    expect(screen.getByText("Metaphor:")).toBeInTheDocument();
    expect(screen.getByText("It means good luck.")).toBeInTheDocument();
  });

  it("uses the original text when translation is off and delegates the toggle action", () => {
    const { onToggleTranslation } = renderBubble({ isTranslated: false });

    expect(screen.getByText("Break a leg")).toBeInTheDocument();
    fireEvent.click(screen.getByText("See Translation"));

    expect(onToggleTranslation).toHaveBeenCalledTimes(1);
  });

  it("prevents saving an empty edited translation", async () => {
    const { onUpdateTranslation } = renderBubble();

    fireEvent.click(screen.getByRole("button", { name: "Edit Translation" }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Translation cannot be empty.")).toBeInTheDocument();
    expect(onUpdateTranslation).not.toHaveBeenCalled();
  });

  it("saves a valid edited translation and trims the payload", async () => {
    let resolveSave: (() => void) | undefined;
    const onUpdateTranslation = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSave = resolve;
        })
    );

    render(
      <MessageBubble
        message={baseMessage}
        myName="Riley"
        onToggleTranslation={vi.fn()}
        onReact={vi.fn()}
        onUpdateTranslation={onUpdateTranslation}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Translation" }));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "  Mucha suerte  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
    expect(onUpdateTranslation).toHaveBeenCalledWith(42, "Mucha suerte");

    resolveSave?.();

    await waitFor(() => {
      expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    });
  });
});
