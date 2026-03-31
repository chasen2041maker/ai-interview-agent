"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, FileText, Layers3, Settings2, Sparkles } from "lucide-react";
import { useChat } from "@/hooks/use-chat";
import { useSession } from "@/hooks/use-session";
import { ChatContainer } from "@/components/chat/chat-container";
import { InputBar } from "@/components/chat/input-bar";
import { TopicSelector } from "@/components/sidebar/topic-selector";
import { StatsPanel } from "@/components/sidebar/stats-panel";
import { ReportPanel } from "@/components/report/report-panel";
import { SessionList } from "@/components/sidebar/session-list";
import type { GradingReport } from "@/lib/types";

const TAB_ITEMS = [
  { key: "settings", label: "训练方向", icon: Settings2, hint: "话题与难度" },
  { key: "stats", label: "统计", icon: Activity, hint: "训练表现" },
  { key: "report", label: "报告", icon: FileText, hint: "最新反馈" },
] as const;

const getDifficultyLabel = (value: string) => {
  if (value === "easy") return "简单";
  if (value === "hard") return "困难";
  return "中等";
};

export default function Home() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const {
    messages,
    isLoading,
    sessionId,
    error,
    sessions,
    send,
    reset,
    switchSession,
  } = useChat();
  const {
    stats,
    topics,
    selectedTopic,
    difficulty,
    refreshStats,
    updateSettings,
  } = useSession(sessionId);
  const [sidebarTab, setSidebarTab] = useState<
    "settings" | "stats" | "report"
  >("settings");

  const reports: GradingReport[] = messages
    .filter((message) => message.gradingReport)
    .map((message) => message.gradingReport!);

  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(() => refreshStats(), 1000);
      return () => clearTimeout(timer);
    }
  }, [messages.length, reports.length, refreshStats]);

  const handleSend = useCallback(
    (content: string) => {
      const isQuestionRequest = /出题|来一道|下一题|换个话题|再来/.test(
        content
      );
      if (isQuestionRequest && selectedTopic !== "不限") {
        send(
          `${content}（话题：${selectedTopic}，难度：${getDifficultyLabel(difficulty)}）`
        );
        return;
      }
      send(content);
    },
    [difficulty, selectedTopic, send]
  );

  const activeTopic = selectedTopic === "不限" ? "综合面试" : selectedTopic;
  const latestScore = reports.at(-1)?.overall_score;

  const statusChips = useMemo(
    () => [
      {
        label: activeTopic,
        value: "当前训练方向",
      },
      {
        label: getDifficultyLabel(difficulty),
        value: "难度级别",
      },
      {
        label:
          stats && stats.total_questions > 0
            ? `${stats.total_questions} 题 / 均分 ${stats.average_score}`
            : "等待首轮作答",
        value: "训练进度",
      },
    ],
    [activeTopic, difficulty, stats]
  );

  const renderSidebarContent = () => {
    if (sidebarTab === "settings") {
      return (
        <TopicSelector
          topics={topics}
          selectedTopic={selectedTopic}
          difficulty={difficulty}
          onUpdate={updateSettings}
        />
      );
    }

    if (sidebarTab === "stats") {
      return <StatsPanel stats={stats} onRefresh={refreshStats} />;
    }

    return <ReportPanel reports={reports} />;
  };

  if (!mounted) return null;

  return (
    <div className="app-shell relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.48),transparent_26%),radial-gradient(circle_at_80%_12%,rgba(255,255,255,0.36),transparent_22%)]" />

      <div className="relative flex h-[100dvh] min-h-0 gap-3 p-3 lg:gap-4 lg:p-4">
        <aside className="glass-panel gradient-ring hidden w-[280px] shrink-0 rounded-[28px] lg:flex lg:flex-col lg:overflow-hidden">
          <div className="border-b border-white/40 px-5 pb-5 pt-6">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/75 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              AI Interview Workspace
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.28em] text-slate-400">
                NLP 面试助手
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                训练台
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                统一管理会话、追踪训练节奏，并持续沉淀你的面试表现。
              </p>
            </div>
          </div>

          <SessionList
            sessions={sessions}
            currentSessionId={sessionId}
            onSwitch={switchSession}
            onNew={reset}
          />

          <div className="border-t border-white/40 px-5 py-4 text-xs text-slate-500">
            <div className="rounded-2xl border border-white/60 bg-white/65 px-4 py-3 shadow-sm">
              <div className="mb-1 text-[11px] uppercase tracking-[0.24em] text-slate-400">
                当前连接
              </div>
              <div className="truncate font-medium text-slate-700">
                {sessionId ? `Session · ${sessionId.slice(0, 8)}` : "尚未建立会话"}
              </div>
            </div>
          </div>
        </aside>

        <main className="glass-panel gradient-ring flex min-w-0 flex-1 flex-col overflow-hidden rounded-[24px] lg:rounded-[30px]">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/50 px-4 py-4 md:px-5 lg:px-6 lg:py-5 xl:px-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50/90 px-3 py-1 text-xs font-medium text-indigo-600 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.6)]" />
                面试引擎在线
              </div>
              <h2 className="mt-3 text-xl font-semibold tracking-tight text-slate-900 md:text-2xl xl:text-[2rem]">
                {activeTopic}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                通过高质量问答、即时评分和结构化复盘，打造更稳定的 NLP / 大模型面试表现。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 xl:max-w-[46%] xl:justify-end">
              {statusChips.map((chip) => (
                <div
                  key={chip.value}
                  className="status-chip min-w-[118px] justify-between gap-3 px-3 py-2"
                >
                  <span className="text-[11px] uppercase tracking-[0.2em] text-slate-400">
                    {chip.value}
                  </span>
                  <span className="text-sm font-semibold text-slate-700">
                    {chip.label}
                  </span>
                </div>
              ))}
            </div>
          </header>

          <div className="lg:hidden border-b border-white/40 px-4 py-3 md:px-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Layers3 className="h-4.5 w-4.5 text-indigo-500" />
              训练台
            </div>
            <div className="max-h-56 overflow-y-auto rounded-[22px] border border-white/70 bg-white/55">
              <SessionList
                sessions={sessions}
                currentSessionId={sessionId}
                onSwitch={switchSession}
                onNew={reset}
              />
            </div>
          </div>

          <div className="xl:hidden border-b border-white/40 px-4 py-3 md:px-5">
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100/80 p-1.5">
              {TAB_ITEMS.map((tab) => {
                const Icon = tab.icon;
                const active = sidebarTab === tab.key;

                return (
                  <button
                    key={tab.key}
                    onClick={() => setSidebarTab(tab.key)}
                    className={`pill-tab rounded-2xl px-2 py-3 text-left ${
                      active ? "pill-tab-active" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2 px-1">
                      <Icon className="h-4 w-4" />
                      <span className="text-[13px] font-semibold leading-none whitespace-nowrap tracking-tight">{tab.label}</span>
                    </div>
                    <div
                      className={`mt-1 px-1 text-[11px] ${
                        active ? "text-indigo-100/90" : "text-slate-400"
                      }`}
                    >
                      {tab.hint}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 max-h-[320px] overflow-y-auto rounded-[22px] border border-white/70 bg-white/45 p-3 md:p-4">
              {renderSidebarContent()}
            </div>
          </div>

          {error && (
            <div className="px-4 pt-4 md:px-5 lg:px-6 xl:px-8">
              <div className="animate-fade-in rounded-2xl border border-red-200/80 bg-red-50/85 px-4 py-3 text-sm text-red-600 shadow-sm">
                {error}
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 px-3 pb-1 pt-2 md:px-4 lg:px-6 lg:pb-2 lg:pt-3">
            <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-[24px] border border-white/60 bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] backdrop-blur-xl lg:rounded-[28px]">
              <ChatContainer messages={messages} isLoading={isLoading} />
            </div>
          </div>

          <div className="relative z-20 border-t border-white/40 bg-white/20 px-3 py-2 backdrop-blur-md md:px-4 lg:px-6 lg:py-3 xl:px-6 xl:pb-4">
            <InputBar onSend={handleSend} isLoading={isLoading} />
          </div>
        </main>

        <aside className="glass-panel gradient-ring hidden w-[340px] shrink-0 rounded-[28px] xl:flex xl:flex-col xl:overflow-hidden">
          <div className="border-b border-white/45 px-5 pb-4 pt-6">
            <p className="text-xs font-medium uppercase tracking-[0.28em] text-slate-400">
              Control Center
            </p>
            <div className="mt-2 flex items-end justify-between gap-3">
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                  训练控制台
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  管理配置、统计和评分报告。
                </p>
              </div>
              {typeof latestScore === "number" && (
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/80 px-4 py-3 text-right shadow-sm">
                  <div className="text-[11px] uppercase tracking-[0.24em] text-indigo-400">
                    最新评分
                  </div>
                  <div className="mt-1 text-2xl font-semibold text-indigo-600">
                    {latestScore}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100/80 p-1.5">
              {TAB_ITEMS.map((tab) => {
                const Icon = tab.icon;
                const active = sidebarTab === tab.key;

                return (
                  <button
                    key={tab.key}
                    onClick={() => setSidebarTab(tab.key)}
                    className={`pill-tab rounded-2xl px-2 py-3 text-left ${
                      active ? "pill-tab-active" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2 px-1">
                      <Icon className="h-4 w-4" />
                      <span className="text-[13px] font-semibold leading-none whitespace-nowrap tracking-tight">{tab.label}</span>
                    </div>
                    <div
                      className={`mt-1 px-1 text-[11px] ${
                        active ? "text-indigo-100/90" : "text-slate-400"
                      }`}
                    >
                      {tab.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-5">
            <div className="animate-fade-up">{renderSidebarContent()}</div>
          </div>
        </aside>
      </div>
    </div>
  );
}



