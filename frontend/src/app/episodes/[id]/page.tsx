"use client";

import React, { useState, useMemo, useEffect, Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BACKEND_ORIGIN,
  fetchEpisode,
  fetchTranscript,
  fetchClips,
  fetchGeneratedContent,
  fetchConversationalOverview,
  triggerEpisodeProcessing,
  deleteEpisode,
} from "@/lib/api";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AgentStepper } from "@/components/episodes/AgentStepper";
import { AudioPlayer } from "@/components/episodes/AudioPlayer";
import { TranscriptViewer } from "@/components/episodes/TranscriptViewer";
import { ClipCard } from "@/components/episodes/ClipCard";
import { ContentTab } from "@/components/episodes/ContentTab";
import { EpisodeOverviewSection } from "@/components/episodes/EpisodeOverviewSection";
import { SmartTimelineSection } from "@/components/episodes/SmartTimelineSection";
import {
  parseTimestampToSeconds,
  formatDate,
  formatDurationDisplay,
} from "@/lib/utils";
import { useToast } from "@/context/ToastContext";
import {
  Radio,
  Clock,
  Calendar,
  Scissors,
  Sparkles,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  Headphones,
  GitCommit,
  Play,
  Trash2,
  CheckSquare,
} from "lucide-react";
import Link from "next/link";

function EpisodeDetailContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const id = (params?.id as string) || "1";

  const [currentTime, setCurrentTime] = useState<number>(0);
  const [activeStudioTab, setActiveStudioTab] = useState<
    "overview" | "clips" | "content" | "timeline"
  >("overview");
  const [isTriggering, setIsTriggering] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const seekParam = searchParams.get("seek");
    if (seekParam) {
      const targetSec = parseTimestampToSeconds(seekParam);
      if (targetSec >= 0) {
        setCurrentTime(targetSec);
      }
    }
  }, [searchParams]);

  // Poll only while actively transcribing or processing
  const {
    data: episode,
    isLoading: isEpisodeLoading,
    refetch,
  } = useQuery({
    queryKey: ["episode", id],
    queryFn: () => fetchEpisode(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === "transcribing" || status === "processing") {
        return 3000;
      }
      return false;
    },
  });

  const isActiveProcessing =
    episode?.status === "transcribing" || episode?.status === "processing";
  const isFullyProcessed =
    episode?.status === "ready_for_review" || episode?.status === "published";
  const isUnprocessed =
    episode?.status === "uploaded" || episode?.status === "failed";

  // Refresh dependent episode outputs whenever processing finishes
  useEffect(() => {
    if (!episode?.status) return;
    if (isFullyProcessed) {
      queryClient.invalidateQueries({ queryKey: ["transcript", id] });
      queryClient.invalidateQueries({ queryKey: ["clips", id] });
      queryClient.invalidateQueries({ queryKey: ["content", id] });
      queryClient.invalidateQueries({ queryKey: ["conversationalOverview", id] });
      queryClient.invalidateQueries({ queryKey: ["smartTimeline", id] });
      queryClient.invalidateQueries({ queryKey: ["episodes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_clips"] });
    }
  }, [episode?.status, isFullyProcessed, id, queryClient]);

  const { data: transcript } = useQuery({
    queryKey: ["transcript", id],
    queryFn: () => fetchTranscript(id),
    enabled: !!episode,
  });

  const { data: clips = [] } = useQuery({
    queryKey: ["clips", id],
    queryFn: () => fetchClips(id),
    enabled: !!episode,
  });

  const { data: content = [] } = useQuery({
    queryKey: ["content", id],
    queryFn: () => fetchGeneratedContent(id),
    enabled: !!episode,
  });

  const { data: overview, isLoading: isOverviewLoading } = useQuery({
    queryKey: ["conversationalOverview", id],
    queryFn: () => fetchConversationalOverview(id),
    enabled: !!episode,
  });

  const durationInSeconds = useMemo(() => {
    const rawNum = Number(episode?.duration || 0);
    if (transcript?.segments && transcript.segments.length > 0) {
      const lastEnd = transcript.segments[transcript.segments.length - 1].end;
      if (typeof lastEnd === "number" && lastEnd > 1 && (!episode?.duration || (!isNaN(rawNum) && rawNum <= 0))) {
        return lastEnd;
      }
    }
    if (!episode?.duration) return 60;
    const raw = episode.duration as unknown;
    if (typeof raw === "number") return raw > 0 ? raw : 60;
    const asNum = parseFloat(String(raw));
    if (!String(raw).includes(":") && !isNaN(asNum)) {
      return asNum > 0 ? asNum : 60;
    }
    return parseTimestampToSeconds(String(raw)) || 60;
  }, [episode?.duration, transcript?.segments]);

  const handleSeek = (timeInSeconds: number) => {
    setCurrentTime(timeInSeconds);
  };

  const handleStartProcessing = async () => {
    if (!episode || isTriggering) return;
    setIsTriggering(true);
    try {
      await triggerEpisodeProcessing(episode.id);
      showToast("AI processing started! Updating progress...", "success");
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["episodes"] });
    } catch {
      showToast("Could not start processing. Please check the backend server.", "error");
    } finally {
      setIsTriggering(false);
    }
  };

  const handleDelete = async () => {
    if (!episode || isDeleting) return;
    const confirmed = window.confirm(
      `Delete "${episode.title}"? This will remove the episode, clips, and generated content.`
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      await deleteEpisode(episode.id);
      queryClient.invalidateQueries({ queryKey: ["episodes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_clips"] });
      showToast("Episode deleted.", "success");
      router.push("/episodes");
    } catch {
      showToast("Failed to delete episode.", "error");
      setIsDeleting(false);
    }
  };

  if (isEpisodeLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Loading episode...
        </p>
      </div>
    );
  }

  if (!episode) {
    return (
      <div className="text-center py-16 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          Episode Not Found
        </h2>
        <p className="text-xs text-zinc-500">
          The requested episode ID &ldquo;{id}&rdquo; does not exist.
        </p>
        <Link
          href="/episodes"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-xl bg-brand-600 text-white font-medium hover:bg-brand-500"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Episodes</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-slide-up pb-12">
      {/* Top Navigation & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <Link
            href="/episodes"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Episodes</span>
          </Link>
          <span>/</span>
          <span className="font-mono text-zinc-700 dark:text-zinc-300 truncate max-w-xs">
            #{episode.id}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isActiveProcessing && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-brand-600 dark:text-brand-400 bg-brand-500/10 px-3 py-1 rounded-full">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Processing live...</span>
            </span>
          )}
          {isFullyProcessed && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Ready to Review</span>
            </span>
          )}
        </div>
      </div>

      {/* Episode Header Card */}
      <div className="bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <Radio className="w-5 h-5 text-brand-500 shrink-0" />
              <h1 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 truncate">
                {episode.title}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="flex items-center gap-1.5 font-mono">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                Duration: {formatDurationDisplay(durationInSeconds)}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                Uploaded: {formatDate(episode.created_at)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <StatusBadge status={episode.status} size="md" />

            <button
              type="button"
              onClick={handleStartProcessing}
              disabled={isTriggering || isActiveProcessing}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all disabled:opacity-50 ${
                isUnprocessed
                  ? "bg-brand-600 hover:bg-brand-500 text-white shadow-glow"
                  : "border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-brand-500"
              }`}
              title="Run AI transcription, clips & content generation"
            >
              {isTriggering || isActiveProcessing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isUnprocessed ? "Start AI Processing" : "Re-run AI"}</span>
                </>
              )}
            </button>

            {isFullyProcessed && (
              <Link
                href={`/review?episode=${episode.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Review</span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-rose-500 hover:border-rose-500/40 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
              title="Delete episode"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Processing Progress */}
      <AgentStepper
        status={episode.status}
        progress={episode.progress}
        onStartProcessing={handleStartProcessing}
        isTriggering={isTriggering}
      />

      {/* Audio / Video Player */}
      <AudioPlayer
        episodeTitle={episode.title}
        durationInSeconds={durationInSeconds}
        currentTime={currentTime}
        onTimeUpdate={setCurrentTime}
        onSeek={handleSeek}
        mediaUrl={
          episode.media_url ? `${BACKEND_ORIGIN}${episode.media_url}` : undefined
        }
      />

      {/* Dual Column Studio Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Transcript */}
        <div className="lg:col-span-5">
          <TranscriptViewer
            segments={transcript?.segments || []}
            currentTime={currentTime}
            onSeek={handleSeek}
            isUnprocessed={isUnprocessed}
            onStartProcessing={handleStartProcessing}
          />
        </div>

        {/* Right Column: Clean 4-Tab Workspace */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto shadow-sm">
            <button
              type="button"
              onClick={() => setActiveStudioTab("overview")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeStudioTab === "overview"
                  ? "bg-brand-600 text-white shadow-glow"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Summary & Listen</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStudioTab("clips")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeStudioTab === "clips"
                  ? "bg-brand-600 text-white shadow-glow"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Clips ({clips.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStudioTab("content")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeStudioTab === "content"
                  ? "bg-brand-600 text-white shadow-glow"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Blog & Posts ({content.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStudioTab("timeline")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeStudioTab === "timeline"
                  ? "bg-brand-600 text-white shadow-glow"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              <GitCommit className="w-3.5 h-3.5" />
              <span>Chapters</span>
            </button>
          </div>

          {activeStudioTab === "overview" && (
            isOverviewLoading ? (
              <div className="p-10 text-center text-xs text-zinc-400 bg-white dark:bg-[#171E35] rounded-2xl border border-zinc-200 dark:border-zinc-800">
                Loading summary...
              </div>
            ) : overview ? (
              <EpisodeOverviewSection overview={overview} />
            ) : (
              <div className="p-10 text-center text-xs text-zinc-400 bg-white dark:bg-[#171E35] rounded-2xl border border-zinc-200 dark:border-zinc-800">
                Summary unavailable.
              </div>
            )
          )}

          {activeStudioTab === "clips" && (
            <div className="space-y-4">
              {clips.length === 0 ? (
                <div className="p-10 text-center space-y-3 bg-white dark:bg-[#171E35] rounded-2xl border border-zinc-200 dark:border-zinc-800">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isActiveProcessing
                      ? "Extracting best highlight clips from your episode..."
                      : "No clips generated yet for this episode."}
                  </p>
                  {isUnprocessed && (
                    <button
                      type="button"
                      onClick={handleStartProcessing}
                      disabled={isTriggering}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-glow"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Start AI Processing</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      Click any timestamp to jump audio or approve clips for export.
                    </span>
                    <Link
                      href="/clip-studio"
                      className="text-xs font-semibold text-brand-500 hover:underline"
                    >
                      Open in Clip Studio →
                    </Link>
                  </div>
                  {clips.map((clip) => (
                    <ClipCard
                      key={clip.id}
                      clip={clip}
                      onSeek={handleSeek}
                      onStatusChange={() => {
                        queryClient.invalidateQueries({ queryKey: ["clips", id] });
                        queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
                      }}
                    />
                  ))}
                </>
              )}
            </div>
          )}

          {activeStudioTab === "content" && (
            content.length === 0 ? (
              <div className="p-10 text-center space-y-3 bg-white dark:bg-[#171E35] rounded-2xl border border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isActiveProcessing
                    ? "Writing blog draft, social posts, and show notes..."
                    : "No blog or social posts generated yet for this episode."}
                </p>
                {isUnprocessed && (
                  <button
                    type="button"
                    onClick={handleStartProcessing}
                    disabled={isTriggering}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-glow"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start AI Processing</span>
                  </button>
                )}
              </div>
            ) : (
              <ContentTab contentItems={content} onSeek={handleSeek} />
            )
          )}

          {activeStudioTab === "timeline" && (
            <SmartTimelineSection
              episodeId={id}
              currentTime={currentTime}
              onSeek={handleSeek}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function EpisodeDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
          <RefreshCw className="w-8 h-8 text-brand-500 animate-spin" />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Loading Episode...
          </p>
        </div>
      }
    >
      <EpisodeDetailContent />
    </Suspense>
  );
}
