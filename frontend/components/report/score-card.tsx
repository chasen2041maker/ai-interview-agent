"use client";

import type { GradingReport } from "@/lib/types";

interface Props {
  report: GradingReport;
}

function getScoreTheme(score: number) {
  if (score >= 80) {
    return {
      badge: "text-emerald-600 bg-emerald-50 border-emerald-100",
      gradient: "from-emerald-500 to-cyan-500",
      panel: "bg-[linear-gradient(135deg,rgba(16,185,129,0.14),rgba(6,182,212,0.12))] border-emerald-100/70",
    };
  }

  if (score >= 60) {
    return {
      badge: "text-amber-600 bg-amber-50 border-amber-100",
      gradient: "from-amber-500 to-orange-500",
      panel: "bg-[linear-gradient(135deg,rgba(245,158,11,0.14),rgba(249,115,22,0.12))] border-amber-100/70",
    };
  }

  return {
    badge: "text-rose-600 bg-rose-50 border-rose-100",
    gradient: "from-rose-500 to-pink-500",
    panel: "bg-[linear-gradient(135deg,rgba(244,63,94,0.14),rgba(236,72,153,0.12))] border-rose-100/70",
  };
}

export function ScoreCard({ report }: Props) {
  const theme = getScoreTheme(report.overall_score);

  return (
    <div className={`animate-fade-up rounded-[26px] border p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)] ${theme.panel}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${theme.badge}`}>
            多维评分报告
          </div>
          <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-900">
            {report.topic} · {report.difficulty}
          </h3>
          <p className="mt-1 text-sm text-slate-500">根据当前回答生成的综合表现评估。</p>
        </div>

        <div className="text-right">
          <div className="text-xs uppercase tracking-[0.24em] text-slate-400">Overall</div>
          <div className="mt-2 flex items-end justify-end gap-1">
            <span className="text-4xl font-semibold tracking-tight text-slate-900">
              {report.overall_score}
            </span>
            <span className="pb-1 text-sm text-slate-400">/100</span>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {report.dimensions.map((dimension) => (
          <div key={dimension.name_en} className="rounded-[20px] bg-white/70 px-4 py-3 shadow-sm">
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-slate-700">{dimension.name}</span>
              <span className="font-semibold text-slate-900">{dimension.score}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100">
              <div
                className={`h-2 rounded-full bg-gradient-to-r ${theme.gradient} transition-all duration-500`}
                style={{ width: `${Math.min(dimension.score, 100)}%` }}
              />
            </div>
            {dimension.feedback && (
              <p className="mt-2 text-xs leading-6 text-slate-500">{dimension.feedback}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <div className="rounded-[22px] bg-white/78 p-4 shadow-sm">
          <div className="mb-2 text-sm font-semibold text-emerald-600">亮点</div>
          {report.strengths.length > 0 ? (
            <ul className="space-y-2 text-sm leading-6 text-slate-600">
              {report.strengths.map((strength, index) => (
                <li key={index}>• {strength}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">继续积累，这里会显示更稳定的优势项。</p>
          )}
        </div>

        <div className="rounded-[22px] bg-white/78 p-4 shadow-sm">
          <div className="mb-2 text-sm font-semibold text-amber-600">建议提升</div>
          {report.improvements.length > 0 ? (
            <ul className="space-y-2 text-sm leading-6 text-slate-600">
              {report.improvements.map((item, index) => (
                <li key={index}>• {item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">当前没有明显短板，继续保持输出质量。</p>
          )}
        </div>
      </div>

      {report.summary && (
        <div className="mt-5 rounded-[22px] border border-white/70 bg-white/72 px-4 py-3 text-sm leading-7 text-slate-500 shadow-sm">
          {report.summary}
        </div>
      )}
    </div>
  );
}
