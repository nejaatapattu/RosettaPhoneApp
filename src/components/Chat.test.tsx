import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Chat from "./Chat";
import type { Message } from "../types/Message";

const apiMocks = vi.hoisted(() => ({
  getMessages: vi.fn(),
  getUserProfile: vi.fn(),
  postMessage: vi.fn(),
  reactToMessage: vi.fn(),
  translateMessage: vi.fn(),
  updateMessageTranslation: vi.fn(),
}));

vi.mock("../services/api", () => apiMocks);

describe("Chat translation flow", () => {
  beforeEach(() => {
    apiMocks.getUserProfile.mockResolvedValue({ name: "Elio", inputLanguage: "Spanish" });
    apiMocks.reactToMessage.mockResolvedValue({});
    apiMocks.updateMessageTranslation.mockResolvedValue({});
  });

  it("defaults incoming messages to translated text and outgoing messages to original text", async () => {
    apiMocks.getMessages.mockResolvedValue([
      {
        id: 1,
        sender: "Elio",
        contact: "Riley",
        text: "Hola",
        translatedText: "Hello",
        isTranslated: true,
        tone: "informal",
        reactions: {},
      },
      {
        id: 2,
        sender: "Riley",
        contact: "Elio",
        text: "How are you?",
        translatedText: "Como estas?",
        isTranslated: true,
        tone: "informal",
        reactions: {},
      },
    ]);

    render(<Chat contactName="Elio" myName="Riley" />);

    expect(await screen.findByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("How are you?")).toBeInTheDocument();
    expect(screen.getByText("See Original")).toBeInTheDocument();
    expect(screen.getByText("See Translation")).toBeInTheDocument();

    fireEvent.click(screen.getByText("See Translation"));

    expect(await screen.findByText("Como estas?")).toBeInTheDocument();
  });

  it("falls back to a safe placeholder translation when the translation request fails", async () => {
    apiMocks.getMessages.mockResolvedValue([]);
    apiMocks.translateMessage.mockRejectedValue(new Error("network down"));
    apiMocks.postMessage.mockImplementation(async (message: Omit<Message, "id">) => ({
      id: 100,
      ...message,
    }));

    render(<Chat contactName="Elio" myName="Riley" />);

    await screen.findByPlaceholderText("Type a message");

    fireEvent.change(screen.getByPlaceholderText("Type a message"), {
      target: { value: "Testing fallback" },
    });
    fireEvent.click(screen.getByRole("button", { name: "➤" }));

    await waitFor(() => {
      expect(apiMocks.postMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          text: "Testing fallback",
          translatedText: "*translation failed*",
          contact: "Elio",
          sender: "Riley",
        })
      );
    });

    expect(screen.getByText("Testing fallback")).toBeInTheDocument();
  });
});
