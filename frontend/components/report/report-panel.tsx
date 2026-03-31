"use client";

import { BarChart3, Sparkles } from "lucide-react";
import type { GradingReport } from "@/lib/types";
import { RadarChartView } from "./radar-chart";
import { ScoreCard } from "./score-card";

interface Props {
  reports: GradingReport[];
}

export function ReportPanel({ reports }: Props) {
  if (reports.length === 0) {
    return (
      <div className="soft-card rounded-[24px] p-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
          <BarChart3 className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-lg font-semibold text-slate-900">还没有评分记录</h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          完成至少一轮作答后，这里会展示综合雷达图和最近一次评分详情。
        </p>
      </div>
    );
  }

  const latest = reports[reports.length - 1];
  const averageDimensions = latest.dimensions.map((dimension) => {
    const scores = reports
      .flatMap((report) => report.dimensions)
      .filter((item) => item.name_en === dimension.name_en)
      .map((item) => item.score);
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;

    return {
      ...dimension,
      score: Math.round(average),
    };
  });

  const averageReport: GradingReport = {
    ...latest,
    overall_score: Math.round(
      averageDimensions.reduce(
        (sum, dimension) => sum + dimension.score * dimension.weight,
        0
      )
    ),
    dimensions: averageDimensions,
    summary: `共 ${reports.length} 题的综合表现概览`,
    strengths: [],
    improvements: [],
  };

  return (
    <div className="space-y-5">
      <section className="soft-card rounded-[24px] p-5">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
              Overview
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">综合表现</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              汇总近期作答表现，帮助你快速识别能力轮廓。
            </p>
          </div>
        </div>
        <RadarChartView report={averageReport} />
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-600">
          <Sparkles className="h-3.5 w-3.5" />
          {averageReport.summary}
        </div>
      </section>

      <section>
        <div className="mb-3 px-1 text-sm font-semibold text-slate-700">最近一次评分</div>
        <ScoreCard report={latest} />
      </section>
    </div>
  );
}

