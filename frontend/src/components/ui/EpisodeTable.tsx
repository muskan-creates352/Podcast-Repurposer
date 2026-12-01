"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Episode } from "@/types";
import { formatDate, formatDurationDisplay } from "@/lib/utils";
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
} from "lucide-react";

interface EpisodeTableProps {
  episodes: Episode[];
  onOpenReview?: (id: string) => void;
}

// 4 reliable vector thumbnails matching the screenshot
function EpisodeThumbnail({ index }: { index: number }) {
  const mod = index % 4;

  if (mod === 0) {
    return (
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#1e1035] via-[#2d1b69] to-[#0f0c29] border border-purple-500/30 flex items-center justify-center relative shadow-inner">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(167,139,250,0.3)_0%,transparent_70%)]" />
        <Video className="w-5 h-5 text-[#C4B5FD] relative z-10" />
      </div>
    );
  }

  if (mod === 1) {
    return (
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e1b4b] border border-indigo-500/30 flex items-center justify-center relative shadow-inner">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(129,140,248,0.3)_0%,transparent_70%)]" />
        <Headphones className="w-5 h-5 text-[#A5B4FC] relative z-10" />
      </div>
    );
  }

  if (mod === 2) {
    return (
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#042f2e] via-[#0f2e3d] to-[#0b1020] border border-cyan-500/30 flex items-center justify-center relative shadow-inner">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,205,232,0.3)_0%,transparent_70%)]" />
        <Activity className="w-5 h-5 text-[#67E8F9] relative z-10" />
      </div>
    );
  }

  return (
    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#2e1065] via-[#4c1d95] to-[#140b2a] border border-pink-500/30 flex items-center justify-center relative shadow-inner">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(244,114,182,0.3)_0%,transparent_70%)]" />
      <Mic className="w-5 h-5 text-[#F472B6] relative z-10" />
    </div>
  );
}

export function EpisodeTable({ episodes }: EpisodeTableProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredEpisodes = episodes.filter((ep) =>
    ep.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
            <span>Published</span>
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FB7185]/10 text-[#FB7185] border border-[#FB7185]/25 whitespace-nowrap">
            <AlertTriangle className="w-3 h-3" />
            <span>Failed</span>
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

      {/* Table with proper min-width so actions column never clips */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-xs">
          <thead>
            <tr className="border-b border-white/[0.08] text-[#A1AEC4] text-[11px] font-bold tracking-wider uppercase">
              <th className="pb-3 pr-4 font-semibold w-auto">
                <span className="flex items-center gap-1">
                  <Plus className="w-3 h-3 text-[#A78BFA]" />
                  <span>Recent Episodes</span>
                </span>
              </th>
              <th className="pb-3 px-4 font-semibold w-40">Status</th>
              <th className="pb-3 px-4 font-semibold w-24">Duration</th>
              <th className="pb-3 px-4 font-semibold w-48">Processing Progress</th>
              <th className="pb-3 px-4 font-semibold w-32">Created Date</th>
              <th className="pb-3 pl-4 text-right font-semibold w-44">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filteredEpisodes.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#A1AEC4]">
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

                return (
                  <tr
                    key={episode.id}
                    onClick={() => router.push(`/review?episode=${episode.id}`)}
                    className="hover:bg-[#1C2542] transition-colors duration-150 group cursor-pointer"
                  >
                    {/* Recent Episode (Thumbnail + Title with tooltip) */}
                    <td className="py-3.5 pr-4 max-w-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <EpisodeThumbnail index={idx} />
                        <span
                          title={episode.title}
                          className="font-semibold text-sm text-[#F1F5F9] group-hover:text-[#A78BFA] transition-colors truncate"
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
                    <td className="py-3.5 px-4 font-mono text-xs text-[#A1AEC4] whitespace-nowrap">
                      {formatDurationDisplay(episode.duration)}
                    </td>

                    {/* Processing Progress */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-3 min-w-[150px]">
                        <div className="w-28 sm:w-36 h-2 bg-[#0B1020] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isFailed
                                ? "bg-[#FB7185]"
                                : isComplete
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

                    {/* Action Buttons: Studio AND Review both fully visible */}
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
