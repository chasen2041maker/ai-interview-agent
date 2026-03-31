"use client";

import { Bot, Sparkles, Wrench } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "@/lib/types";
import { ScoreCard } from "../report/score-card";

interface Props {
  message: Message;
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === "user";

  // 如果有评分报告，从显示内容中去掉 JSON 代码块（已由 ScoreCard 渲染）
  const displayContent =
    !isUser && message.gradingReport && message.content
      ? message.content.replace(/```(?:json)?\s*\{[\s\S]*?"overall_score"[\s\S]*?\}\s*```/g, "").trim()
      : message.content;

  return (
    <div
      className={`animate-fade-up flex items-start gap-3 ${
        isUser ? "flex-row-reverse" : ""
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xs font-semibold text-white shadow-[0_14px_30px_rgba(15,23,42,0.12)] ${
          isUser
            ? "bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500"
            : "bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-500"
        }`}
      >
        {isUser ? "我" : <Bot className="h-4.5 w-4.5" />}
      </div>

      <div className={`max-w-[84%] space-y-2 ${isUser ? "items-end" : "items-start"}`}>
        <div className={`flex items-center gap-2 px-1 ${isUser ? "justify-end" : "justify-start"}`}>
          <span className="text-xs font-medium text-slate-500">
            {isUser ? "你的回答" : "AI 面试官"}
          </span>
          {!isUser && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-500">
              <Sparkles className="h-3 w-3" />
              实时生成
            </span>
          )}
        </div>

        <div
          className={`group relative overflow-hidden rounded-[24px] px-4 py-3.5 shadow-sm transition-all duration-300 ${
            isUser
              ? "rounded-tr-md bg-[linear-gradient(135deg,#4338ca_0%,#6366f1_48%,#0ea5e9_100%)] text-white shadow-[0_18px_40px_rgba(79,70,229,0.22)]"
              : "rounded-tl-md border border-white/80 bg-white/84 text-slate-700 backdrop-blur-xl shadow-[0_16px_34px_rgba(15,23,42,0.06)]"
          }`}
        >
          <div
            className={`pointer-events-none absolute inset-0 opacity-70 ${
              isUser
                ? "bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.24),transparent_35%)]"
                : "bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.08),transparent_30%)]"
            }`}
          />

          {!isUser && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-200 to-transparent opacity-60" />
          )}

          <div className="relative">
            {isUser ? (
              <p className="whitespace-pre-wrap text-[15px] leading-7 text-white/95">
                {message.content}
              </p>
            ) : displayContent ? (
              <div className="markdown-content text-[15px] leading-7">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {displayContent}
                </ReactMarkdown>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-indigo-400" />
                  <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-sky-400 [animation-delay:120ms]" />
                  <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-violet-400 [animation-delay:240ms]" />
                </div>
                <span className="text-sm text-slate-500">思考中...</span>
              </div>
            )}
          </div>
        </div>

        {!isUser && message.toolCalls && message.toolCalls.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {message.toolCalls.map((tool) => (
              <span
                key={tool}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/78 px-2.5 py-1 text-xs text-slate-500 shadow-sm backdrop-blur"
              >
                <Wrench className="h-3.5 w-3.5 text-indigo-400" />
                {tool}
              </span>
            ))}
          </div>
        )}

        {message.gradingReport && <ScoreCard report={message.gradingReport} />}

        <p
          className={`px-1 text-xs text-slate-400 ${
            isUser ? "text-right" : "text-left"
          }`}
        >
          {message.timestamp.toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
      </div>
    </div>
  );
}
