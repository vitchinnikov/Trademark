import { create } from "zustand";
import { nanoid } from "nanoid/non-secure";

export type Role = "user" | "assistant" | "system";

export type ChatMessage = {
  id: string;
  role: Role;
  content: string;
  isStreaming?: boolean;
  generatedWords?: number;
  targetWords?: number;
};

type ChatState = {
  messages: ChatMessage[];
  isStreaming: boolean;
  streamTimer: number | null;
  startStreaming: (targetWords?: number) => void;
  stopStreaming: () => void;
  appendUserMessage: (text: string) => void;
};

// Базовый текст и "тяжёлый" markdown — имитация больших payload'ов для проверки
// виртуализации + стриминга (UI не должен лагать и блокироваться).
const BASE_SENTENCE =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

const LONG_CODE_SAMPLE = `\`\`\`ts
export const heavyFunction = () => {
  const arr = Array.from({ length: 2000 }, (_, i) => i * 2)
  return arr.reduce((acc, n) => acc + Math.sin(n), 0)
}
// repeated snippet to simulate large markdown payload
\`\`\``;

function makeLongText(targetChars: number) {
  const combined = `${BASE_SENTENCE} ${LONG_CODE_SAMPLE} `;
  const repeats = Math.ceil(targetChars / combined.length);
  return combined.repeat(repeats).slice(0, targetChars);
}

function buildMockHistory() {
  const items: ChatMessage[] = [];
  const total = 120;
  for (let i = 0; i < total; i += 1) {
    // ~5.5MB total across messages
    const target = 48000 + (i % 6) * 6000;
    items.push({
      id: nanoid(),
      role: i % 2 === 0 ? "assistant" : "user",
      content: makeLongText(target),
    });
  }
  return items;
}

function createWordChunk(wordCount: number) {
  const baseWords = BASE_SENTENCE.split(" ");
  const words = [];
  for (let i = 0; i < wordCount; i += 1) {
    words.push(baseWords[i % baseWords.length]);
  }
  return words.join(" ");
}

type StreamingTickResult = {
  updatedMessage: ChatMessage;
  done: boolean;
};

function advanceStreamingMessage(
  message: ChatMessage,
  targetWords: number,
  chunkWords: number
): StreamingTickResult {
  const generated = message.generatedWords ?? 0;
  const target = message.targetWords ?? targetWords;
  const remaining = target - generated;

  if (remaining <= 0) {
    return {
      updatedMessage: { ...message, isStreaming: false },
      done: true,
    };
  }

  const wordsThisTick = Math.min(chunkWords, remaining);
  const chunk = createWordChunk(wordsThisTick);
  const nextGenerated = generated + wordsThisTick;
  const done = nextGenerated >= target;

  return {
    done,
    updatedMessage: {
      ...message,
      generatedWords: nextGenerated,
      isStreaming: !done,
      content: message.content ? `${message.content} ${chunk}` : chunk,
    },
  };
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: buildMockHistory(),
  isStreaming: false,
  streamTimer: null,
  appendUserMessage: (text: string) =>
    set((state) => ({
      messages: [
        ...state.messages,
        { id: nanoid(), role: "user", content: text },
      ],
    })),
  startStreaming: (targetWords = 10000) => {
    const { isStreaming } = get();
    if (isStreaming) return;

    const id = nanoid();
    const intervalMs = 12;
    const chunkWords = 10;

    set((state) => ({
      messages: [
        ...state.messages,
        {
          id,
          role: "assistant",
          content: "",
          isStreaming: true,
          generatedWords: 0,
          targetWords,
        },
      ],
      isStreaming: true,
    }));

    const timer = window.setInterval(() => {
      let shouldStop = false;

      set((state) => {
        const idx = state.messages.findIndex((m) => m.id === id);
        if (idx === -1) return state;

        const message = state.messages[idx];
        if (!message.isStreaming) {
          shouldStop = true;
          return {
            ...state,
            isStreaming: false,
            streamTimer: null,
          };
        }

        const { updatedMessage, done } = advanceStreamingMessage(
          message,
          targetWords,
          chunkWords
        );

        const updatedMessages = [...state.messages];
        updatedMessages[idx] = updatedMessage;
        shouldStop = done;

        return {
          ...state,
          messages: updatedMessages,
          isStreaming: !done,
          streamTimer: done ? null : state.streamTimer,
        };
      });

      if (shouldStop) clearInterval(timer);
    }, intervalMs);

    set({ streamTimer: timer });
  },
  stopStreaming: () => {
    const timer = get().streamTimer;
    if (timer) {
      clearInterval(timer);
    }
    set((state) => ({
      isStreaming: false,
      streamTimer: null,
      messages: state.messages.map((m) =>
        m.isStreaming ? { ...m, isStreaming: false } : m
      ),
    }));
  },
}));
