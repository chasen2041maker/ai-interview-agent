"use client";

import { Clock3, MessageSquarePlus, Sparkles } from "lucide-react";

interface SessionInfo {
  id: string;
  title: string;
  createdAt: string;
}

interface Props {
  sessions: SessionInfo[];
  currentSessionId: string | null;
  onSwitch: (id: string) => void;
  onNew: () => void;
}

function formatCreatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚创建";

  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function SessionList({
  sessions,
  currentSessionId,
  onSwitch,
  onNew,
}: Props) {
  const activeSession = sessions.find((session) => session.id === currentSessionId);

  return (
    <div className="flex min-h-0 flex-1 flex-col px-4 py-4">
      <button
        onClick={onNew}
        className="hover-lift flex items-center justify-center gap-2 rounded-[22px] bg-[linear-gradient(135deg,#4f46e5_0%,#6366f1_45%,#0ea5e9_100%)] px-4 py-3 text-sm font-medium text-white shadow-[0_20px_40px_rgba(79,70,229,0.28)]"
      >
        <MessageSquarePlus className="h-4.5 w-4.5" />
        开启新会话
      </button>

      <div className="mt-4 rounded-[24px] border border-white/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.84),rgba(255,255,255,0.68))] p-4 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.22em] text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          Workspace
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-indigo-50/80 px-3 py-3 shadow-sm">
            <div className="text-[11px] uppercase tracking-[0.18em] text-indigo-400">
              会话数
            </div>
            <div className="mt-2 text-2xl font-semibold text-slate-900">
              {sessions.length}
            </div>
          </div>
          <div className="rounded-2xl bg-cyan-50/80 px-3 py-3 shadow-sm">
            <div className="text-[11px] uppercase tracking-[0.18em] text-cyan-500">
              当前
            </div>
            <div className="mt-2 truncate text-sm font-semibold text-slate-800">
              {activeSession ? activeSession.title : "未选择"}
            </div>
          </div>
        </div>
      </div>

      <div className="mb-3 mt-5 flex items-center justify-between px-1">
        <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
          Sessions
        </p>
        <span className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium text-slate-500 shadow-sm">
          {sessions.length}
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {sessions.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-slate-200 bg-white/50 px-4 py-8 text-center text-sm text-slate-400">
            还没有会话记录，点击上方按钮开始第一轮训练。
          </div>
        ) : (
          sessions.map((session, index) => {
            const active = session.id === currentSessionId;

            return (
              <button
                key={session.id}
                onClick={() => onSwitch(session.id)}
                title={session.title}
                className={`hover-lift group relative w-full overflow-hidden rounded-[22px] border px-4 py-3 text-left ${
                  active
                    ? "border-indigo-100 bg-[linear-gradient(135deg,rgba(79,70,229,0.16),rgba(14,165,233,0.12))] shadow-[0_18px_40px_rgba(79,70,229,0.12)]"
                    : "border-white/70 bg-white/66 shadow-sm"
                }`}
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent opacity-70" />
                {active && (
                  <div className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-gradient-to-b from-indigo-500 to-sky-400" />
                )}
                <div className="pl-1 pr-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`truncate text-sm font-medium ${active ? "text-slate-900" : "text-slate-700"}`}>
                      {session.title}
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${active ? "bg-white/70 text-indigo-500" : "bg-slate-100 text-slate-400"}`}>
                      {active ? "当前" : `#${index + 1}`}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="flex items-center gap-1.5 truncate">
                      <Clock3 className="h-3.5 w-3.5 shrink-0" />
                      {formatCreatedAt(session.createdAt)}
                    </span>
                    <span className="shrink-0 font-medium">{session.id.slice(0, 8)}</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
