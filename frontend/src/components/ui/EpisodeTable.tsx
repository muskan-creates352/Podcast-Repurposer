"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Episode } from "@/types";
import { StatusBadge } from "./StatusBadge";
import { formatDate, formatDurationDisplay } from "@/lib/utils";
import { triggerEpisodeProcessing } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { Play, ArrowRight, Search, X, Sparkles, RefreshCw } from "lucide-react";

interface EpisodeTableProps {
  episodes: Episode[];
  onOpenReview?: (id: string) => void;
}

export function EpisodeTable({ episodes }: EpisodeTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const filteredEpisodes = episodes.filter((ep) =>
    ep.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRunPipeline = async (ep: Episode) => {
    setProcessingId(String(ep.id));
    try {
      await triggerEpisodeProcessing(ep.id);
      showToast(`Started AI Repurposing pipeline for "${ep.title}"!`, "success");
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["episodes"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
        setProcessingId(null);
      }, 1800);
    } catch {
      showToast("Failed to start processing pipeline", "error");
      setProcessingId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-sm hover:border-zinc-700/80 transition-all duration-200">
      <div className="p-5 border-b border-zinc-100 dark:border-zinc-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Recent Episodes
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Real-time status, transcription progress, and review pipelines
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Search episodes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-8 py-1.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {pathname !== "/episodes" && (
            <Link
              href="/episodes"
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-500 dark:hover:text-brand-300 flex items-center gap-1 transition-all px-2.5 py-1.5 rounded-lg hover:bg-brand-500/10"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-50/50 dark:bg-zinc-900/30 text-zinc-500 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-800/60 uppercase tracking-wider font-medium">
            <tr>
              <th className="px-5 py-3">Episode Title</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Duration</th>
              <th className="px-5 py-3">Processing Progress</th>
              <th className="px-5 py-3">Created Date</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filteredEpisodes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-zinc-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <p>No episodes found matching &ldquo;{searchTerm}&rdquo;.</p>
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm("")}
                        className="text-xs text-brand-500 hover:underline font-medium"
                      >
                        Clear search filter
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filteredEpisodes.map((episode) => (
                <tr
                  key={episode.id}
                  onClick={() => router.push(`/review?episode=${episode.id}`)}
                  className="hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70 transition-colors duration-150 group cursor-pointer"
                >
                  <td className="px-5 py-3.5 font-medium text-zinc-900 dark:text-zinc-200 max-w-xs truncate">
                    <Link
                      href={`/episodes/${episode.id}`}
                      className="flex items-center gap-2.5 group-hover:text-brand-500 transition-colors"
                      title="Open Episode Studio"
                    >
                      <div className="p-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-500 group-hover:text-brand-500 group-hover:bg-brand-500/10 transition-colors">
                        <Play className="w-3 h-3 fill-current" />
                      </div>
                      <span className="truncate">{episode.title}</span>
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={episode.status} size="sm" />
                  </td>
                  <td className="px-5 py-3.5 font-mono text-zinc-500 dark:text-zinc-400">
                    {formatDurationDisplay(episode.duration)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2 max-w-[140px]">
                      <div className="flex-1 h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            episode.progress === 100
                              ? "bg-emerald-500"
                              : "bg-brand-500 animate-pulse-subtle"
                          }`}
                          style={{ width: `${episode.progress}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-zinc-400">
                        {episode.progress}%
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-zinc-500 dark:text-zinc-400">
                    {formatDate(episode.created_at)}
                  </td>
                  <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      {episode.status !== "ready_for_review" && episode.status !== "published" && (
                        <button
                          type="button"
                          disabled={processingId === String(episode.id)}
                          onClick={() => handleRunPipeline(episode)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-purple-600 hover:bg-purple-500 text-white transition-all duration-150 shadow-sm disabled:opacity-50"
                          title="Run AI Transcription & Repurposing Pipeline"
                        >
                          {processingId === String(episode.id) ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          <span>Run AI</span>
                        </button>
                      )}

                      <Link
                        href={`/episodes/${episode.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-brand-500/10 hover:bg-brand-500 hover:text-white text-brand-600 dark:text-brand-400 transition-all duration-150"
                      >
                        <span>Studio</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>

                      <Link
                        href={`/review?episode=${episode.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-brand-600 hover:text-white dark:hover:bg-brand-600 dark:hover:text-white text-zinc-700 dark:text-zinc-300 transition-all duration-150 shadow-sm"
                      >
                        <span>Review</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
