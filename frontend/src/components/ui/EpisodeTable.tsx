"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Episode } from "@/types";
import { formatDate, formatDurationDisplay } from "@/lib/utils";
import { triggerEpisodeProcessing } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import {
  Play,
  ArrowRight,
  Search,
  X,
  RotateCw,
  Sparkles,
  Loader2,
  CheckCircle2,
  Clock,
  Plus,
} from "lucide-react";

interface EpisodeTableProps {
  episodes: Episode[];
  onOpenReview?: (id: string) => void;
}

const EPISODE_THUMBNAILS = [
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=200&auto=format&fit=crop&q=80", // Mic studio
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&auto=format&fit=crop&q=80", // Headphones
  "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80", // Audio waveform
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=200&auto=format&fit=crop&q=80", // Laptop
];

export function EpisodeTable({ episodes }: EpisodeTableProps) {
  const router = useRouter();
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

  const renderStatus = (status: string) => {
    switch (status) {
      case "ready_for_review":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#38CDE8]/10 text-[#38CDE8] border border-[#38CDE8]/25 whitespace-nowrap">
            <RotateCw className="w-3 h-3" />
            <span>Ready for Review</span>
          </span>
        );
      case "processing":
      case "transcribing":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#8B5CF6]/10 text-[#A78BFA] border border-[#8B5CF6]/25 whitespace-nowrap">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Processing</span>
          </span>
        );
      case "published":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/25 whitespace-nowrap">
            <CheckCircle2 className="w-3 h-3" />
            <span>Ready</span>
          </span>
        );
      case "uploaded":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FBBF24]/10 text-[#FBBF24] border border-[#FBBF24]/25 whitespace-nowrap">
            <Clock className="w-3 h-3" />
            <span>Uploaded</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-[#171F35] border border-white/[0.08] rounded-3xl p-6 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#201A45] border border-[#6D28D9]/40 text-[#A78BFA] flex items-center justify-center shrink-0">
            <Play className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#F1F5F9] tracking-tight">
              Recent Repurposed Podcasts & Videos
            </h3>
            <p className="text-xs text-[#A1AEC4]">
              Monitor audio transcription, clips extraction, and direct studio access
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Episode Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#A1AEC4]" />
            <input
              type="text"
              placeholder="Search episodes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-7 py-1.5 text-xs rounded-xl bg-[#0B1020] border border-white/10 text-[#F1F5F9] placeholder:text-[#A1AEC4] focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] transition-all w-44 sm:w-56"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A1AEC4] hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <Link
            href="/episodes"
            className="text-xs font-semibold text-[#A78BFA] hover:text-[#C4B5FD] flex items-center gap-1.5 transition-colors shrink-0"
          >
            <span>View All Library</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/[0.08] text-[#A1AEC4] text-[11px] font-bold tracking-wider uppercase">
              <th className="pb-3 pr-4 font-semibold">
                <span className="flex items-center gap-1">
                  <Plus className="w-3 h-3 text-[#A78BFA]" />
                  <span>Recent Episodes</span>
                </span>
              </th>
              <th className="pb-3 px-4 font-semibold">Status</th>
              <th className="pb-3 px-4 font-semibold">Duration</th>
              <th className="pb-3 px-4 font-semibold">Processing Progress</th>
              <th className="pb-3 px-4 font-semibold">Created Date</th>
              <th className="pb-3 pl-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filteredEpisodes.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#A1AEC4]">
                  <p>No episodes found matching &ldquo;{searchTerm}&rdquo;.</p>
                </td>
              </tr>
            ) : (
              filteredEpisodes.map((episode, idx) => {
                const thumbnail = EPISODE_THUMBNAILS[idx % EPISODE_THUMBNAILS.length];
                const isComplete = episode.progress === 100;

                return (
                  <tr
                    key={episode.id}
                    onClick={() => router.push(`/review?episode=${episode.id}`)}
                    className="hover:bg-[#1C2542] transition-colors duration-150 group cursor-pointer"
                  >
                    {/* Recent Episode (Thumbnail + Title) */}
                    <td className="py-3.5 pr-4 max-w-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-9 rounded-lg overflow-hidden bg-[#0B1020] border border-white/10 shrink-0">
                          <img
                            src={thumbnail}
                            alt={episode.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                          />
                        </div>
                        <span className="font-semibold text-sm text-[#F1F5F9] group-hover:text-[#A78BFA] transition-colors truncate">
                          {episode.title}
                        </span>
                      </div>
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {renderStatus(episode.status)}
                    </td>

                    {/* Duration */}
                    <td className="py-3.5 px-4 font-mono text-xs text-[#A1AEC4] whitespace-nowrap">
                      {formatDurationDisplay(episode.duration)}
                    </td>

                    {/* Processing Progress */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-3 min-w-[150px]">
                        <div className="w-28 sm:w-36 h-2 bg-[#0B1020] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isComplete
                                ? "bg-[#34D399]"
                                : "bg-gradient-to-r from-[#8B5CF6] to-[#A78BFA] animate-pulse"
                            }`}
                            style={{ width: `${episode.progress}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#F1F5F9]">
                          {episode.progress}%
                        </span>
                      </div>
                    </td>

                    {/* Created Date */}
                    <td className="py-3.5 px-4 text-xs text-[#A1AEC4] whitespace-nowrap">
                      {formatDate(episode.created_at)}
                    </td>

                    {/* Action Buttons */}
                    <td
                      className="py-3.5 pl-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/episodes/${episode.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-semibold shadow-sm transition-all"
                        >
                          <span>Studio</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>

                        <Link
                          href={`/review?episode=${episode.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1C2542] hover:bg-[#283556] text-[#F1F5F9] border border-white/10 text-xs font-semibold shadow-sm transition-all"
                        >
                          <span>Review</span>
                        </Link>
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
