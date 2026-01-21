import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { memo } from "react";
import type { ComponentPropsWithoutRef } from "react";
import type { ChatMessage } from "../store/chatStore";
import { clsx } from "clsx";

type Props = {
  message: ChatMessage;
};

const ROLE_LABEL: Record<ChatMessage["role"], string> = {
  assistant: "Assistant",
  user: "User",
  system: "System",
};

const ROLE_STYLES: Record<ChatMessage["role"], string> = {
  assistant: "bg-indigo-900/40 border-indigo-700/60",
  user: "bg-slate-800/60 border-slate-700/70",
  system: "bg-emerald-900/40 border-emerald-700/60",
};

const Message = memo(({ message }: Props) => {
  const roleStyles = ROLE_STYLES[message.role];
  const label = ROLE_LABEL[message.role];

  return (
    <div className="px-4 py-3">
      <div
        className={clsx(
          "rounded-xl border p-4 shadow-md shadow-slate-950/40",
          roleStyles
        )}
      >
        <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-300/70">
          <span>{label}</span>
          {message.isStreaming && (
            <span className="flex items-center gap-1 text-[0.65rem] text-indigo-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-400" />
              streaming
            </span>
          )}
        </div>
        <div className="prose prose-invert max-w-none prose-code:bg-slate-900 prose-code:border prose-code:border-slate-700 prose-code:px-1 prose-code:py-0.5 prose-pre:bg-slate-950 prose-pre:border prose-pre:border-slate-800 prose-pre:text-xs prose-pre:leading-relaxed">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({
                inline,
                className,
                children,
                ...props
              }: ComponentPropsWithoutRef<"code"> & { inline?: boolean }) {
                const languageMatch = /language-(\w+)/.exec(className || "");
                return inline ? (
                  <code
                    className={clsx(
                      "rounded-md bg-slate-900/70 px-1 py-0.5 text-indigo-100",
                      className
                    )}
                    {...props}
                  >
                    {children}
                  </code>
                ) : (
                  <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 text-[12px] leading-relaxed">
                    <code
                      className={
                        languageMatch ? `language-${languageMatch[1]}` : ""
                      }
                    >
                      {children}
                    </code>
                  </pre>
                );
              },
            }}
          >
            {message.content || "..."}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
});

export default Message;
