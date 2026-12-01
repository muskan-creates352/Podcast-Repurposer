"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { GitCommit, Play, Clock } from "lucide-react";
import { fetchSmartTimeline } from "@/lib/api";

interface SmartTimelineSectionProps {
  episodeId: string | number;
  currentTime?: number;
  onSeek?: (seconds: number) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  Introduction: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  Story: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  "Important Insight": "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  Example: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  Debate: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  Advice: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
  Conclusion: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
};

export function SmartTimelineSection({
  episodeId,
  currentTime = 0,
  onSeek,
}: SmartTimelineSectionProps) {
  const { data: timelineData, isLoading } = useQuery({
    queryKey: ["smartTimeline", episodeId],
    queryFn: () => fetchSmartTimeline(episodeId),
  });

  return (
    <div className="rounded-2xl p-5 sm:p-6 bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
        <div>
          <h3 className="text-base font-bold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
            <GitCommit className="w-4 h-4 text-brand-500" />
            <span>Episode Chapters</span>
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Click any chapter to jump the player to that exact moment.
          </p>
        </div>

        {timelineData && (
          <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-1 rounded-xl self-start sm:self-center">
            {timelineData.segments.length} Chapters
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-xs text-zinc-500 animate-pulse">
          Loading chapters...
        </div>
      ) : timelineData && timelineData.segments.length > 0 ? (
        <div className="space-y-3">
          {timelineData.segments.map((seg, idx) => {
            const badgeClass =
              CATEGORY_STYLES[seg.category] || CATEGORY_STYLES.Introduction;
            const isCurrentlyPlaying =
              currentTime >= seg.start_seconds && currentTime <= seg.end_seconds;

            return (
              <div
                key={idx}
                onClick={() => onSeek && onSeek(seg.start_seconds)}
                className={`p-4 rounded-xl border transition-all cursor-pointer group ${
                  isCurrentlyPlaying
                    ? "bg-brand-500/10 border-brand-500 shadow-sm"
                    : "bg-zinc-50/70 dark:bg-zinc-900/50 border-zinc-200/70 dark:border-zinc-800 hover:border-brand-500/40"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${badgeClass}`}
                      >
                        {seg.category}
                      </span>
                      <h4 className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-white group-hover:text-brand-500 transition-colors">
                        {seg.title}
                      </h4>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {seg.short_explanation}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                    <span className="font-mono text-xs text-zinc-600 dark:text-zinc-300 flex items-center gap-1 bg-white dark:bg-zinc-950/60 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-800">
                      <Clock className="w-3 h-3 text-brand-500" />
                      <span>{seg.timestamp}</span>
                    </span>
                    <button
                      type="button"
                      className="p-1.5 rounded-lg bg-brand-500/15 text-brand-600 dark:text-brand-400 group-hover:bg-brand-600 group-hover:text-white transition-all"
                      title="Jump to chapter"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center text-xs text-zinc-500">
          No chapters available yet.
        </div>
      )}
    </div>
  );
}
