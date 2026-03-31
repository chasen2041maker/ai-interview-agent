"use client";

import { useEffect, useRef, useState } from "react";
import {
  CornerDownLeft,
  Mic,
  SendHorizontal,
  Sparkles,
  Square,
} from "lucide-react";
import { useVoice } from "@/hooks/use-voice";

interface Props {
  onSend: (message: string) => void;
  isLoading: boolean;
}

const PROMPTS = ["来一道 Transformer 面试题", "考我 RAG", "帮我点评上一题回答"];

export function InputBar({ onSend, isLoading }: Props) {
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const {
    isListening,
    isSupported,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    resetTranscript,
  } = useVoice();

  useEffect(() => {
    if (transcript) {
      setText(transcript);
    }
  }, [transcript]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [text, interimTranscript]);

  const currentText = isListening ? text + interimTranscript : text;
  const charCount = currentText.trim().length;

  const handleQuickPrompt = (prompt: string) => {
    if (isLoading) return;
    setText("");
    resetTranscript();
    onSend(prompt);
  };

  const handleSend = () => {
    const message = text.trim();
    if (!message || isLoading) return;

    onSend(message);
    setText("");
    resetTranscript();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const toggleVoice = () => {
    if (isListening) {
      stopListening();
      return;
    }

    resetTranscript();
    setText("");
    startListening();
  };

  return (
    <div className="glass-panel rounded-[24px] border border-white/70 px-3 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-xl">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          AI 输入工作台
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <CornerDownLeft className="h-3.5 w-3.5" />
          Enter 发送，Shift + Enter 换行
        </div>
      </div>

      {isListening && (
        <div className="animate-fade-in mb-2 rounded-2xl border border-indigo-100 bg-indigo-50/80 px-3 py-1.5 text-sm text-indigo-600 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-indigo-500" />
            </span>
            正在语音识别 {interimTranscript ? `· ${interimTranscript}` : "..."}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        <div className="flex items-end gap-3">
          {isSupported && (
            <button
              type="button"
              onClick={toggleVoice}
              className={`hover-lift flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border text-sm transition-all ${
                isListening
                  ? "border-indigo-200 bg-indigo-500 text-white shadow-[0_16px_36px_rgba(99,102,241,0.28)]"
                  : "border-white/80 bg-white/82 text-slate-500 shadow-sm hover:border-indigo-100 hover:text-indigo-500"
              }`}
              title={isListening ? "停止录音" : "语音输入"}
            >
              {isListening ? (
                <Square className="h-4.5 w-4.5" />
              ) : (
                <Mic className="h-4.5 w-4.5" />
              )}
            </button>
          )}

          <div className="flex-1 rounded-[22px] border border-white/80 bg-white/88 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
            <div className="rounded-[18px] bg-[linear-gradient(180deg,rgba(248,250,252,0.82),rgba(255,255,255,0.58))] px-3 py-2">
              <textarea
                ref={textareaRef}
                value={currentText}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isListening
                    ? "继续说，我会帮你整理成输入内容..."
                    : "输入你的回答，或者让系统出一道更有挑战的问题..."
                }
                rows={1}
                disabled={isLoading}
                className="max-h-[160px] min-h-[52px] w-full resize-none bg-transparent text-[15px] leading-7 text-slate-700 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:text-slate-400"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleSend}
            disabled={isLoading || !text.trim()}
            className="hover-lift flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#4f46e5_0%,#6366f1_45%,#0ea5e9_100%)] text-white shadow-[0_18px_36px_rgba(79,70,229,0.28)] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
          >
            <SendHorizontal className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-500">
              {charCount} 字
            </span>
            <span className="rounded-full bg-indigo-50 px-3 py-1 font-medium text-indigo-500">
              {isLoading ? "生成中" : "准备发送"}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleQuickPrompt(prompt)}
                disabled={isLoading}
                className="rounded-full border border-white/70 bg-white/72 px-3 py-1.5 text-xs font-medium text-slate-500 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-100 hover:text-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {!isSupported && (
          <p className="text-xs text-slate-400">
            当前浏览器不支持语音输入，建议使用 Chrome 或 Edge。
          </p>
        )}
      </div>
    </div>
  );
}
