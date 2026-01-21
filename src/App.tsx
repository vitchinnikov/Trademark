import { useEffect, useMemo, useState } from "react";
import { Virtuoso } from "react-virtuoso";
import { useShallow } from "zustand/react/shallow";
import { clsx } from "clsx";
import { useChatStore } from "./store/chatStore";
import Message from "./components/Message";

const DEFAULT_TARGET_WORDS = 10_000;

function App() {
  const [autoScroll, setAutoScroll] = useState(true);
  const [prompt, setPrompt] = useState("");

  const { messages, startStreaming, stopStreaming, isStreaming, appendUser } =
    useChatStore(
      useShallow((state) => ({
        messages: state.messages,
        startStreaming: state.startStreaming,
        stopStreaming: state.stopStreaming,
        isStreaming: state.isStreaming,
        appendUser: state.appendUserMessage,
      }))
    );

  useEffect(() => {
    return () => {
      stopStreaming();
    };
  }, [stopStreaming]);

  const messageCount = messages.length;
  const totalSizeMb = useMemo(() => {
    const total = messages.reduce((acc, m) => acc + m.content.length, 0);
    return (total / (1024 * 1024)).toFixed(1);
  }, [messages]);

  const trimmedPrompt = prompt.trim();

  const handleSend = () => {
    if (!trimmedPrompt) return;
    appendUser(trimmedPrompt);
    setPrompt("");
  };

  const handleGenerate = (targetWords = DEFAULT_TARGET_WORDS) => {
    startStreaming(targetWords);
  };

  return (
    <div className="min-h-screen w-full text-slate-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 md:px-6">
        <header className="flex flex-col gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-xl shadow-slate-900/40 backdrop-blur md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-indigo-300/70">
              High-Performance AI Chat
            </p>
            <h1 className="text-2xl font-semibold text-white">
              Streaming + Виртуализация
            </h1>
            <p className="text-sm text-slate-300/80">
              История ~{messageCount} сообщений, общий объём ≈ {totalSizeMb} MB
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className={clsx(
                "rounded-lg px-4 py-2 text-sm font-medium transition",
                "bg-indigo-500 text-white shadow-md shadow-indigo-900/40 hover:bg-indigo-400",
                isStreaming && "opacity-60"
              )}
              onClick={() => handleGenerate(DEFAULT_TARGET_WORDS)}
              disabled={isStreaming}
            >
              Generate (10k слов)
            </button>
            <button
              className={clsx(
                "rounded-lg px-4 py-2 text-sm font-medium transition",
                "border border-slate-700/80 bg-slate-800/60 text-slate-100 hover:border-slate-500",
                !isStreaming && "opacity-50"
              )}
              onClick={stopStreaming}
              disabled={!isStreaming}
            >
              Stop Generating
            </button>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800/60 bg-slate-900/50 px-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="h-4 w-4 accent-indigo-500"
              />
              Автоскролл
            </label>
          </div>
        </header>

        <section className="grid min-h-[70vh] grid-rows-[1fr_auto] gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-inner shadow-slate-900/50 backdrop-blur">
          <div className="overflow-hidden rounded-xl border border-slate-800/70 bg-slate-950/60">
            <Virtuoso
              data={messages}
              followOutput={autoScroll ? "smooth" : false}
              atBottomStateChange={(atBottom) => setAutoScroll(atBottom)}
              increaseViewportBy={{ top: 400, bottom: 800 }}
              computeItemKey={(_, item) => item.id}
              itemContent={(_: number, message) => (
                <Message key={message.id} message={message} />
              )}
              className="h-full"
              components={{
                Footer: () =>
                  isStreaming ? (
                    <div className="flex items-center gap-2 px-4 py-3 text-sm text-indigo-200/80">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-400" />
                      Генерация...
                    </div>
                  ) : null,
              }}
            />
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-slate-800/70 bg-slate-950/70 p-4 shadow-lg shadow-slate-900/40">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Введите пользовательский запрос..."
              className="h-20 w-full resize-none rounded-lg border border-slate-800/80 bg-slate-900/70 p-3 text-sm text-slate-100 outline-none ring-indigo-500 focus:ring-2"
            />
            <div className="flex flex-wrap justify-between gap-2">
              <div className="text-xs text-slate-400">
                UI не блокируется при стриминге: попробуйте печатать или
                скроллить во время генерации.
              </div>
              <div className="flex gap-2">
                <button
                  className="rounded-lg border border-slate-700/80 px-4 py-2 text-sm font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800/60"
                  onClick={handleSend}
                >
                  Отправить как User
                </button>
                <button
                  className={clsx(
                    "rounded-lg px-4 py-2 text-sm font-medium text-white shadow-md transition",
                    "bg-indigo-500 shadow-indigo-900/40 hover:bg-indigo-400"
                  )}
                  onClick={() => handleGenerate(DEFAULT_TARGET_WORDS)}
                  disabled={isStreaming}
                >
                  Generate
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
