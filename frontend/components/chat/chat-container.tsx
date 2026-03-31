"use client";

import { useEffect, useRef } from "react";
import { BrainCircuit, Sparkles } from "lucide-react";
import type { Message } from "@/lib/types";
import { MessageBubble } from "./message-bubble";

interface Props {
  messages: Message[];
  isLoading: boolean;
}

const SUGGESTED_TOPICS = [
  "Transformer",
  "BERT",
  "LoRA",
  "RAG",
  "Agent",
  "训练优化",
];

export function ChatContainer({ messages, isLoading }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-5 pb-6 md:px-6 md:py-6 md:pb-8">
      {messages.length === 0 ? (
        <div className="flex h-full min-h-[420px] items-center justify-center">
          <div className="animate-fade-up max-w-2xl rounded-[30px] border border-white/70 bg-white/65 p-8 text-center shadow-[0_24px_70px_rgba(15,23,42,0.08)] backdrop-blur-xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-500 text-white shadow-[0_18px_40px_rgba(99,102,241,0.32)]">
              <BrainCircuit className="h-8 w-8" />
            </div>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/80 px-3 py-1 text-xs font-medium text-indigo-600">
              <Sparkles className="h-3.5 w-3.5" />
              高质量 NLP / LLM 面试训练
            </div>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">
              准备开始一轮更高级的模拟面试
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-500">
              你可以让系统随机出题、指定知识点，或者直接开始回答。每轮问答后都会生成多维评分与改进建议。
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {SUGGESTED_TOPICS.map((topic) => (
                <span
                  key={topic}
                  className="rounded-full border border-white/80 bg-white/78 px-4 py-2 text-xs font-medium text-slate-600 shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5 pb-2">
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {isLoading &&
            !(
              messages.length > 0 &&
              messages[messages.length - 1].role === "assistant"
            ) && (
              <div className="animate-fade-up flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(99,102,241,0.25)]">
                  AI
                </div>
                <div className="rounded-[22px] rounded-tl-md border border-white/80 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-xl">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-indigo-400" />
                      <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-sky-400 [animation-delay:120ms]" />
                      <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-violet-400 [animation-delay:240ms]" />
                    </div>
                    <span className="text-sm text-slate-500">
                      正在生成更高质量的回答...
                    </span>
                  </div>
                </div>
              </div>
            )}
        </div>
      )}

      <div ref={bottomRef} className="h-1" />
    </div>
  );
}
