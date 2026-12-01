"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Episode } from "@/types";
import { formatDate, formatDurationDisplay } from "@/lib/utils";
import { triggerEpisodeProcessing, deleteEpisode } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import {
  Play,
  ArrowRight,
  Search,
  X,
  RotateCw,
  Loader2,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Video,
  Headphones,
  Activity,
  Mic,
  Trash2,
} from "lucide-react";

interface EpisodeTableProps {
  episodes: Episode[];
  onOpenReview?: (id: string) => void;
  showViewAllLink?: boolean;
}

function EpisodeThumbnail({ index }: { index: number }) {
  const mod = index % 4;

  if (mod === 0) {
    return (
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#1e1035] via-[#2d1b69] to-[#0f0c29] border border-purple-500/30 flex items-center justify-center relative shadow-inner">
        <Video className="w-5 h-5 text-[#C4B5FD] relative z-10" />
      </div>
    );
  }

  if (mod === 1) {
    return (
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e1b4b] border border-indigo-500/30 flex items-center justify-center relative shadow-inner">
        <Headphones className="w-5 h-5 text-[#A5B4FC] relative z-10" />
      </div>
    );
  }

  if (mod === 2) {
    return (
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#042f2e] via-[#0f2e3d] to-[#0b1020] border border-cyan-500/30 flex items-center justify-center relative shadow-inner">
        <Activity className="w-5 h-5 text-[#67E8F9] relative z-10" />
      </div>
    );
  }

  return (
    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#2e1065] via-[#4c1d95] to-[#140b2a] border border-pink-500/30 flex items-center justify-center relative shadow-inner">
      <Mic className="w-5 h-5 text-[#F472B6] relative z-10" />
    </div>
  );
}

export function EpisodeTable({
  episodes,
  showViewAllLink = true,
}: EpisodeTableProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredEpisodes = episodes.filter((ep) =>
    ep.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleProcess = async (episode: Episode) => {
    setProcessingId(episode.id);
    try {
      await triggerEpisodeProcessing(episode.id);
      showToast(`Started AI processing for "${episode.title}"`, "success");
      queryClient.invalidateQueries({ queryKey: ["episodes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
      router.push(`/episodes/${episode.id}`);
    } catch {
      showToast("Failed to start processing.", "error");
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (episode: Episode) => {
    const confirmed = window.confirm(
      `Delete "${episode.title}"? This removes the episode and its generated outputs.`
    );
    if (!confirmed) return;

    setDeletingId(episode.id);
    try {
      await deleteEpisode(episode.id);
      showToast("Episode deleted.", "success");
      queryClient.invalidateQueries({ queryKey: ["episodes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_clips"] });
    } catch {
      showToast("Failed to delete episode.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const renderStatus = (status: string) => {
    switch (status) {
      case "ready_for_review":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-600 dark:text-[#38CDE8] border border-cyan-500/25 whitespace-nowrap">
            <RotateCw className="w-3 h-3" />
            <span>Ready for Review</span>
          </span>
        );
      case "processing":
      case "transcribing":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/10 text-violet-600 dark:text-[#A78BFA] border border-violet-500/25 whitespace-nowrap">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Processing</span>
          </span>
        );
      case "published":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-[#34D399] border border-emerald-500/25 whitespace-nowrap">
            <CheckCircle2 className="w-3 h-3" />
            <span>Published</span>
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-[#FB7185] border border-rose-500/25 whitespace-nowrap">
            <AlertTriangle className="w-3 h-3" />
            <span>Failed</span>
          </span>
        );
      case "uploaded":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-[#FBBF24] border border-amber-500/25 whitespace-nowrap">
            <Clock className="w-3 h-3" />
            <span>Uploaded</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-white dark:bg-[#171F35] border border-zinc-200/80 dark:border-white/[0.08] rounded-3xl p-6 shadow-sm dark:shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-brand-500/10 dark:bg-[#201A45] border border-brand-500/30 dark:border-[#6D28D9]/40 text-brand-600 dark:text-[#A78BFA] flex items-center justify-center shrink-0">
            <Play className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-[#F1F5F9] tracking-tight">
              Podcasts & Videos
            </h3>
            <p className="text-xs text-zinc-500 dark:text-[#A1AEC4]">
              Click any episode to view transcript, summary, clips, and exports
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Episode Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-[#A1AEC4]" />
            <input
              type="text"
              placeholder="Search episodes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-7 py-1.5 text-xs rounded-xl bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-[#F1F5F9] placeholder:text-zinc-400 dark:placeholder:text-[#A1AEC4] focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] transition-all w-44 sm:w-56"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {showViewAllLink && (
            <Link
              href="/episodes"
              className="text-xs font-semibold text-brand-600 dark:text-[#A78BFA] hover:opacity-80 flex items-center gap-1.5 transition-colors shrink-0"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 dark:border-white/[0.08] text-zinc-500 dark:text-[#A1AEC4] text-[11px] font-bold tracking-wider uppercase">
              <th className="pb-3 pr-4 font-semibold w-auto">
                <span className="flex items-center gap-1">
                  <Plus className="w-3 h-3 text-brand-500 dark:text-[#A78BFA]" />
                  <span>Episode</span>
                </span>
              </th>
              <th className="pb-3 px-4 font-semibold w-40">Status</th>
              <th className="pb-3 px-4 font-semibold w-24">Duration</th>
              <th className="pb-3 px-4 font-semibold w-44">Progress</th>
              <th className="pb-3 px-4 font-semibold w-32">Date</th>
              <th className="pb-3 pl-4 text-right font-semibold w-56">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.05]">
            {filteredEpisodes.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-zinc-500 dark:text-[#A1AEC4]">
                  <p>
                    {searchTerm
                      ? `No episodes found matching "${searchTerm}".`
                      : "No episodes uploaded or imported yet."}
                  </p>
                </td>
              </tr>
            ) : (
              filteredEpisodes.map((episode, idx) => {
                const isComplete = episode.progress === 100;
                const isFailed = episode.status === "failed";
                const canProcess = episode.status === "uploaded" || isFailed;

                return (
                  <tr
                    key={episode.id}
                    onClick={() => router.push(`/episodes/${episode.id}`)}
                    className="hover:bg-zinc-50 dark:hover:bg-[#1C2542] transition-colors duration-150 group cursor-pointer"
                  >
                    {/* Episode Title */}
                    <td className="py-3.5 pr-4 max-w-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <EpisodeThumbnail index={idx} />
                        <span
                          title={episode.title}
                          className="font-semibold text-sm text-zinc-900 dark:text-[#F1F5F9] group-hover:text-brand-600 dark:group-hover:text-[#A78BFA] transition-colors truncate"
                        >
                          {episode.title}
                        </span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderStatus(episode.status)}
                    </td>

                    {/* Duration */}
                    <td className="py-3.5 px-4 font-mono text-xs text-zinc-500 dark:text-[#A1AEC4] whitespace-nowrap">
                      {formatDurationDisplay(episode.duration)}
                    </td>

                    {/* Processing Progress */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-3 min-w-[140px]">
                        <div className="w-24 sm:w-32 h-2 bg-zinc-200 dark:bg-[#0B1020] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isFailed
                                ? "bg-rose-500"
                                : isComplete
                                ? "bg-emerald-500"
                                : "bg-gradient-to-r from-[#8B5CF6] to-[#A78BFA]"
                            }`}
                            style={{ width: `${episode.progress}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold text-zinc-800 dark:text-[#F1F5F9]">
                          {episode.progress}%
                        </span>
                      </div>
                    </td>

                    {/* Created Date */}
                    <td className="py-3.5 px-4 text-xs text-zinc-500 dark:text-[#A1AEC4] whitespace-nowrap">
                      {formatDate(episode.created_at)}
                    </td>

                    {/* Action Buttons */}
                    <td
                      className="py-3.5 pl-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        {canProcess && (
                          <button
                            type="button"
                            onClick={() => handleProcess(episode)}
                            disabled={processingId === episode.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
                            title="Run AI processing"
                          >
                            {processingId === episode.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Play className="w-3 h-3 fill-current" />
                            )}
                            <span>Process</span>
                          </button>
                        )}

                        <Link
                          href={`/episodes/${episode.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-semibold shadow-sm transition-all"
                        >
                          <span>Open</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>

                        <Link
                          href={`/review?episode=${episode.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-[#1C2542] hover:bg-zinc-200 dark:hover:bg-[#283556] text-zinc-800 dark:text-[#F1F5F9] border border-zinc-200 dark:border-white/10 text-xs font-semibold transition-all"
                        >
                          <span>Review</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleDelete(episode)}
                          disabled={deletingId === episode.id}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                          title="Delete episode"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
