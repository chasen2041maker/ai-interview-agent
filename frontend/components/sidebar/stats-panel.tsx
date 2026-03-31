"use client";

import { ArrowUpRight, RefreshCw, TrendingDown, Trophy } from "lucide-react";
import type { SessionStats } from "@/lib/types";

interface Props {
  stats: SessionStats | null;
  onRefresh: () => void;
}

export function StatsPanel({ stats, onRefresh }: Props) {
  return (
    <div className="space-y-5">
      <section className="soft-card rounded-[24px] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
              Performance
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">训练统计</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              关注题量、均分和薄弱环节，及时调整训练方向。
            </p>
          </div>
          <button
            onClick={onRefresh}
            className="hover-lift flex h-11 w-11 items-center justify-center rounded-2xl border border-white/80 bg-white/80 text-slate-500 shadow-sm hover:text-indigo-500"
            title="刷新统计"
          >
            <RefreshCw className="h-4.5 w-4.5" />
          </button>
        </div>

        {!stats || stats.total_questions === 0 ? (
          <div className="mt-5 rounded-[22px] border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-400">
            暂无统计数据，开始作答后这里会自动更新。
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-[22px] bg-[linear-gradient(135deg,rgba(79,70,229,0.14),rgba(56,189,248,0.14))] p-4 shadow-sm">
                <div className="text-xs uppercase tracking-[0.2em] text-slate-400">题量</div>
                <div className="mt-3 text-3xl font-semibold text-slate-900">{stats.total_questions}</div>
                <div className="mt-1 text-xs text-slate-500">累计练习题目</div>
              </div>
              <div className="rounded-[22px] bg-[linear-gradient(135deg,rgba(16,185,129,0.14),rgba(6,182,212,0.14))] p-4 shadow-sm">
                <div className="text-xs uppercase tracking-[0.2em] text-slate-400">均分</div>
                <div className="mt-3 text-3xl font-semibold text-slate-900">{stats.average_score}</div>
                <div className="mt-1 text-xs text-slate-500">当前整体表现</div>
              </div>
            </div>

            {stats.topic_stats.length > 0 && (
              <div className="mt-5 rounded-[22px] bg-white/75 p-4 shadow-sm">
                <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <ArrowUpRight className="h-4 w-4 text-indigo-500" />
                  话题表现
                </div>
                <div className="space-y-3">
                  {stats.topic_stats.map((topic) => (
                    <div key={topic.topic}>
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                        <span className="truncate text-slate-600">{topic.topic}</span>
                        <span className="font-medium text-slate-800">
                          {topic.average_score} · {topic.total_questions} 题
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100">
                        <div
                          className="h-2 rounded-full bg-[linear-gradient(90deg,#6366f1_0%,#38bdf8_100%)] transition-all duration-500"
                          style={{ width: `${Math.min(topic.average_score, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-[22px] bg-rose-50/80 p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-rose-600">
                  <TrendingDown className="h-4 w-4" />
                  需要加强
                </div>
                {stats.weak_areas.length > 0 ? (
                  <div className="space-y-2">
                    {stats.weak_areas.map((weak) => (
                      <div key={weak.topic} className="rounded-2xl bg-white/75 px-3 py-2 text-sm text-slate-600">
                        <div className="font-medium text-slate-800">{weak.topic}</div>
                        <div className="mt-1 text-xs text-slate-500">
                          均分 {weak.average_score} · 已测试 {weak.times_tested} 次
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-rose-400">目前没有明显薄弱项。</p>
                )}
              </div>

              <div className="rounded-[22px] bg-emerald-50/80 p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-emerald-600">
                  <Trophy className="h-4 w-4" />
                  稳定优势
                </div>
                {stats.strong_areas.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {stats.strong_areas.map((area) => (
                      <span
                        key={area}
                        className="rounded-full bg-white/85 px-3 py-1.5 text-sm text-slate-600 shadow-sm"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-emerald-400">继续积累，优势项会在这里展示。</p>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
