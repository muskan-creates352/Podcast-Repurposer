"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { WeeklyProcessingStat } from "@/types";
import { BarChart3 } from "lucide-react";

interface WeeklyChartProps {
  data: WeeklyProcessingStat[];
}

export function WeeklyChart({ data }: WeeklyChartProps) {
  const maxVal = data.reduce(
    (acc, item) => Math.max(acc, item.clips || 0, item.episodes || 0),
    0
  );
  const yMax = Math.max(5, Math.ceil((maxVal + 2) / 5) * 5);

  return (
    <div className="h-full bg-white dark:bg-[#171F35] border border-zinc-200/80 dark:border-white/[0.08] rounded-3xl p-6 shadow-xl flex flex-col justify-between transition-all duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-[#38CDE8]">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-[#F1F5F9]">
              Episodes Processed Per Week
            </h3>
            <p className="text-xs text-zinc-500 dark:text-[#A1AEC4]">
              Weekly podcast uploads &amp; generated highlight clips
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#8B5CF6]" />
            <span className="text-zinc-600 dark:text-[#A1AEC4]">Clips</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#38CDE8]" />
            <span className="text-zinc-600 dark:text-[#A1AEC4]">Episodes</span>
          </div>
        </div>
      </div>

      <div className="h-[260px] w-full mt-5">
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-zinc-400">
            No weekly processing records yet.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.35} />
              <XAxis
                dataKey="week"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
                tick={{ fill: "#94a3b8", fontSize: 12 }}
                domain={[0, yMax]}
              />
              <Tooltip
                cursor={{ fill: "rgba(139, 92, 246, 0.10)", radius: 6 }}
                contentStyle={{
                  backgroundColor: "#0F1528",
                  borderColor: "rgba(255,255,255,0.12)",
                  borderRadius: "0.75rem",
                  color: "#F1F5F9",
                  fontSize: "12px",
                  boxShadow: "0 10px 25px -3px rgba(0, 0, 0, 0.5)",
                }}
                itemStyle={{ padding: "2px 0", color: "#F1F5F9" }}
              />
              <Bar dataKey="clips" name="Clips Generated" fill="#8B5CF6" radius={[5, 5, 0, 0]} maxBarSize={30} />
              <Bar dataKey="episodes" name="Episodes" fill="#38CDE8" radius={[5, 5, 0, 0]} maxBarSize={30} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
