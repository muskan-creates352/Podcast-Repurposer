"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchEpisodes } from "@/lib/api";
import { EpisodeTable } from "@/components/ui/EpisodeTable";
import { Radio, Plus, RefreshCw } from "lucide-react";
import Link from "next/link";

type StatusFilter = "all" | "ready" | "processing" | "pending";

export default function EpisodesPage() {
  const [filter, setFilter] = useState<StatusFilter>("all");

  const { data: episodes = [], isLoading } = useQuery({
    queryKey: ["episodes"],
    queryFn: fetchEpisodes,
    refetchInterval: (query) => {
      const list = query.state.data || [];
      const hasActive = list.some(
        (ep) => ep.status === "transcribing" || ep.status === "processing"
      );
      return hasActive ? 4000 : false;
    },
  });

  const counts = useMemo(() => {
    const ready = episodes.filter(
      (e) => e.status === "ready_for_review" || e.status === "published"
    ).length;
    const processing = episodes.filter(
      (e) => e.status === "transcribing" || e.status === "processing"
    ).length;
    const pending = episodes.filter(
      (e) => e.status === "uploaded" || e.status === "failed"
    ).length;
    return { all: episodes.length, ready, processing, pending };
  }, [episodes]);

  const visibleEpisodes = useMemo(() => {
    if (filter === "ready") {
      return episodes.filter(
        (e) => e.status === "ready_for_review" || e.status === "published"
      );
    }
    if (filter === "processing") {
      return episodes.filter(
        (e) => e.status === "transcribing" || e.status === "processing"
      );
    }
    if (filter === "pending") {
      return episodes.filter(
        (e) => e.status === "uploaded" || e.status === "failed"
      );
    }
    return episodes;
  }, [episodes, filter]);

  return (
    <div className="space-y-5 animate-slide-up pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-brand-500" />
            <span>Episodes</span>
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Open any episode to view its transcript, summary, clips, and posts—or process pending uploads.
          </p>
        </div>

        <Link
          href="/upload"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-glow transition-all self-start sm:self-center"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Episode</span>
        </Link>
      </div>

      {/* Simple Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: "all", label: `All (${counts.all})` },
            { key: "ready", label: `Ready (${counts.ready})` },
            { key: "processing", label: `Processing (${counts.processing})` },
            { key: "pending", label: `Needs Processing (${counts.pending})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
              filter === tab.key
                ? "bg-brand-600 text-white border-brand-500 shadow-sm"
                : "bg-white dark:bg-[#171E35] text-zinc-600 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-800 hover:border-brand-500/40"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="p-12 flex items-center justify-center gap-2 text-xs text-zinc-500 bg-white dark:bg-[#171E35] rounded-3xl border border-zinc-200/80 dark:border-zinc-800/80">
          <RefreshCw className="w-4 h-4 animate-spin text-brand-500" />
          <span>Loading episodes...</span>
        </div>
      ) : (
        <EpisodeTable episodes={visibleEpisodes} showViewAllLink={false} />
      )}
    </div>
  );
}
