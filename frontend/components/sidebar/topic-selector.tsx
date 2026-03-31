"use client";

import { BookOpenText, Compass, Sparkles } from "lucide-react";
import type { Topic } from "@/lib/types";

interface Props {
  topics: Topic[];
  selectedTopic: string;
  difficulty: string;
  onUpdate: (topic: string, difficulty: string) => void;
}

const DIFFICULTY_OPTIONS = [
  {
    value: "easy",
    label: "简单",
    desc: "热身与基础巩固",
    activeClass: "from-emerald-500/95 to-teal-500/90",
  },
  {
    value: "medium",
    label: "中等",
    desc: "常规面试强度",
    activeClass: "from-amber-500/95 to-orange-500/90",
  },
  {
    value: "hard",
    label: "困难",
    desc: "深入追问与延展",
    activeClass: "from-rose-500/95 to-pink-500/90",
  },
] as const;

export function TopicSelector({
  topics,
  selectedTopic,
  difficulty,
  onUpdate,
}: Props) {
  const selectedTopicInfo = topics.find((topic) => topic.name === selectedTopic);
  const currentTopicLabel = selectedTopic === "不限" ? "智能随机出题" : selectedTopic;

  return (
    <div className="space-y-5">
      <section className="soft-card rounded-[24px] p-5">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
              Current Focus
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">训练方向</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              当前训练方向会直接影响出题范围和追问重点。
            </p>
          </div>
        </div>

        <div className="rounded-[22px] bg-[linear-gradient(135deg,rgba(79,70,229,0.14),rgba(14,165,233,0.12))] px-4 py-4 shadow-sm">
          <div className="text-[11px] uppercase tracking-[0.2em] text-indigo-400">
            当前训练方向
          </div>
          <div className="mt-2 text-xl font-semibold text-slate-900">
            {currentTopicLabel}
          </div>
          <div className="mt-1 text-sm text-slate-500">
            {selectedTopicInfo?.description || "当前未限制话题，系统会在多个高频知识点中智能出题。"}
          </div>
        </div>
      </section>

      <section className="soft-card rounded-[24px] p-5">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
            <BookOpenText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
              Topic
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">切换训练方向</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              选择一个知识点，让出题与追问更聚焦。
            </p>
          </div>
        </div>

        <select
          value={selectedTopic}
          onChange={(event) => onUpdate(event.target.value, difficulty)}
          className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition-all focus:border-indigo-200 focus:ring-4 focus:ring-indigo-50"
        >
          <option value="不限">不限（智能随机出题）</option>
          {topics.map((topic) => (
            <option key={topic.id} value={topic.name}>
              {topic.name}
            </option>
          ))}
        </select>
      </section>

      <section className="soft-card rounded-[24px] p-5">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-500">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
              Difficulty
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">难度选择</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              使用更柔和但清晰的分层，帮助你控制训练节奏。
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {DIFFICULTY_OPTIONS.map((option) => {
            const active = difficulty === option.value;

            return (
              <button
                key={option.value}
                onClick={() => onUpdate(selectedTopic, option.value)}
                className={`hover-lift flex w-full items-center justify-between rounded-[22px] border px-4 py-3 text-left ${
                  active
                    ? "border-transparent bg-[rgba(15,23,42,0.02)] shadow-[0_18px_34px_rgba(15,23,42,0.08)]"
                    : "border-slate-200/80 bg-white"
                }`}
              >
                <div>
                  <div className="text-sm font-semibold text-slate-800">{option.label}</div>
                  <div className="mt-1 text-xs text-slate-500">{option.desc}</div>
                </div>
                <div
                  className={`flex h-10 min-w-10 items-center justify-center rounded-2xl px-3 text-xs font-semibold text-white ${
                    active ? `bg-gradient-to-br ${option.activeClass}` : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {active ? "已选" : "选择"}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
