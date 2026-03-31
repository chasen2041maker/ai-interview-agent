"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { GradingReport } from "@/lib/types";

interface Props {
  report: GradingReport;
}

export function RadarChartView({ report }: Props) {
  const data = report.dimensions.map((dimension) => ({
    subject: dimension.name,
    score: dimension.score,
    fullMark: 100,
  }));

  return (
    <div className="h-72 w-full rounded-[24px] bg-[linear-gradient(180deg,rgba(255,255,255,0.9)_0%,rgba(248,250,252,0.72)_100%)] p-3 shadow-sm">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%">
          <defs>
            <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity={0.48} />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.22} />
            </linearGradient>
          </defs>
          <PolarGrid stroke="rgba(148,163,184,0.22)" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fontSize: 12, fill: "#64748b" }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: "#94a3b8" }}
          />
          <Radar
            name="得分"
            dataKey="score"
            stroke="#6366f1"
            fill="url(#radarFill)"
            fillOpacity={1}
            strokeWidth={2.5}
          />
          <Tooltip
            formatter={(value: number) => [`${value} 分`, "得分"]}
            contentStyle={{
              borderRadius: "16px",
              border: "1px solid rgba(148,163,184,0.16)",
              background: "rgba(255,255,255,0.86)",
              backdropFilter: "blur(12px)",
              boxShadow: "0 12px 30px rgba(15,23,42,0.08)",
              color: "#334155",
              fontSize: "12px",
            }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
