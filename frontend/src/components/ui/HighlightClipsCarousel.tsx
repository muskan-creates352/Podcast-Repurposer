"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clip } from "@/types";
import { BACKEND_ORIGIN } from "@/lib/api";
import {
  Scissors,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Check,
  CheckCircle2,
  Clock,
  X,
  ExternalLink,
  Mic,
  Laptop,
  Headphones,
  Radio,
  Volume2,
  VolumeX,
  AlertTriangle,
  RefreshCw,
  Film,
  Loader2,
} from "lucide-react";

interface HighlightClipsCarouselProps {
  clips: Clip[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function ClipThumbnail({ index }: { index: number }) {
  const mod = index % 4;

  if (mod === 0) {
    return (
      <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#1e1035] via-[#2d1b69] to-[#0f0c29] border border-purple-500/30 flex items-center justify-center relative shadow-inner">
        <div className="relative p-2 rounded-lg bg-purple-900/50 border border-purple-400/30">
          <Mic className="w-6 h-6 text-[#C4B5FD]" />
        </div>
      </div>
    );
  }

  if (mod === 1) {
    return (
      <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#1e1b4b] border border-indigo-500/30 flex items-center justify-center relative shadow-inner">
        <div className="relative p-2 rounded-lg bg-indigo-900/50 border border-indigo-400/30">
          <Laptop className="w-6 h-6 text-[#A5B4FC]" />
        </div>
      </div>
    );
  }

  if (mod === 2) {
    return (
      <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#042f2e] via-[#0f2e3d] to-[#0b1020] border border-cyan-500/30 flex items-center justify-center relative shadow-inner">
        <div className="relative p-2 rounded-lg bg-cyan-950/60 border border-cyan-400/30">
          <Headphones className="w-6 h-6 text-[#67E8F9]" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl overflow-hidden shrink-0 bg-gradient-to-br from-[#2e1065] via-[#4c1d95] to-[#140b2a] border border-pink-500/30 flex items-center justify-center relative shadow-inner">
      <div className="relative p-2 rounded-lg bg-pink-950/60 border border-pink-400/30">
        <Radio className="w-6 h-6 text-[#F472B6]" />
      </div>
    </div>
  );
}

function formatMediaTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ClipPreviewModal({ clip, onClose }: { clip: Clip; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(Boolean(clip.export_url));
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);

  const resolvedExportUrl = clip.export_url
    ? clip.export_url.startsWith("http")
      ? clip.export_url
      : `${BACKEND_ORIGIN}${clip.export_url}`
    : null;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {
        setMediaError("Playback was blocked or media could not be decoded.");
      });
    } else {
      el.pause();
    }
  };

  const handleSeek = (val: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = val;
    setCurrentTime(val);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    setIsMuted(val === 0);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="clip-preview-title"
    >
      <div
        className="w-full max-w-2xl bg-[#151D32] border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/[0.08]">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {typeof clip.viral_score === "number" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-[#A78BFA]">
                  Score {clip.viral_score}/100
                </span>
              )}
              <span className="text-[11px] font-mono text-[#A1AEC4]">
                {clip.start_time} – {clip.end_time}
              </span>
              {clip.episode_title && (
                <span className="text-[11px] text-cyan-300 truncate max-w-xs" title={clip.episode_title}>
                  • {clip.episode_title}
                </span>
              )}
            </div>
            <h4 id="clip-preview-title" className="text-sm sm:text-base font-bold text-[#F1F5F9] line-clamp-2">
              {clip.title || clip.text || `Clip #${clip.id}`}
            </h4>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="p-2 rounded-xl text-[#A1AEC4] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Media Stage */}
        <div className="p-6 space-y-4">
          {resolvedExportUrl && !mediaError ? (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden bg-[#0B1020] border border-white/[0.08] flex items-center justify-center min-h-[260px] max-h-[380px]">
                {isBuffering && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0B1020]/80 z-10">
                    <Loader2 className="w-6 h-6 text-[#A78BFA] animate-spin" />
                    <span className="text-xs text-[#A1AEC4]">Loading clip media...</span>
                  </div>
                )}
                <video
                  ref={videoRef}
                  src={resolvedExportUrl}
                  playsInline
                  preload="metadata"
                  onLoadStart={() => setIsBuffering(true)}
                  onCanPlay={() => setIsBuffering(false)}
                  onWaiting={() => setIsBuffering(true)}
                  onPlaying={() => {
                    setIsBuffering(false);
                    setIsPlaying(true);
                  }}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  onLoadedMetadata={(e) => {
                    const el = e.currentTarget;
                    setDuration(el.duration || 0);
                    el.volume = volume;
                  }}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onError={() => {
                    setIsBuffering(false);
                    setMediaError("The exported clip media file could not be loaded from the backend.");
                  }}
                  onClick={togglePlay}
                  className="max-h-[360px] w-auto mx-auto cursor-pointer"
                />
              </div>

              {/* Player Controls */}
              <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0B1020] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? "Pause clip" : "Play clip"}
                  className="w-9 h-9 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                </button>

                <span className="text-[11px] font-mono text-[#A1AEC4] w-11 text-right shrink-0">
                  {formatMediaTime(currentTime)}
                </span>

                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={Math.min(currentTime, duration || 1)}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  aria-label="Seek clip position"
                  className="flex-1 accent-[#8B5CF6] cursor-pointer"
                />

                <span className="text-[11px] font-mono text-[#A1AEC4] w-11 shrink-0">
                  {formatMediaTime(duration)}
                </span>

                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? "Unmute" : "Mute"}
                  className="p-1.5 rounded-lg text-[#A1AEC4] hover:text-white cursor-pointer"
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Volume"
                  className="w-16 accent-[#8B5CF6] cursor-pointer hidden sm:block"
                />
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#0B1020] border border-white/[0.08] p-6 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-400 flex items-center justify-center mx-auto">
                <Film className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <p className="text-sm font-semibold text-[#F1F5F9]">Preview unavailable</p>
                <p className="text-xs text-[#A1AEC4] leading-relaxed">
                  {mediaError ||
                    "This clip has not been exported to a rendered MP4 yet. Render and export it in Clip Studio to generate a playable video preview."}
                </p>
              </div>
              <div className="pt-1">
                <Link
                  href={`/clip-studio?episode=${clip.episode_id}&clip=${clip.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>Open in Clip Studio to Export</span>
                </Link>
              </div>
            </div>
          )}

          {/* Transcript Quote & Actions */}
          <div className="rounded-2xl bg-[#0B1020]/60 border border-white/[0.06] p-4 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A1AEC4]">
              Transcript Excerpt
            </p>
            <p className="text-xs text-[#F1F5F9] leading-relaxed">
              &ldquo;{clip.text || clip.quote}&rdquo;
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <Link
              href={`/clip-studio?episode=${clip.episode_id}&clip=${clip.id}`}
              className="px-4 py-2 rounded-xl bg-[#1C2542] hover:bg-[#243054] text-[#F1F5F9] border border-white/10 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Edit in Clip Studio</span>
            </Link>
            <Link
              href={`/review?episode=${clip.episode_id}&clip=${clip.id}`}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Open in Review Studio</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HighlightClipsCarousel({
  clips,
  isLoading = false,
  isError = false,
  onRetry,
}: HighlightClipsCarouselProps) {
  const [startIndex, setStartIndex] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(3);
  const [previewClip, setPreviewClip] = useState<Clip | null>(null);

  useEffect(() => {
    const updateCount = () => {
      if (window.innerWidth < 640) {
        setCardsPerView(1);
      } else if (window.innerWidth < 1024) {
        setCardsPerView(2);
      } else {
        setCardsPerView(3);
      }
    };
    updateCount();
    window.addEventListener("resize", updateCount);
    return () => window.removeEventListener("resize", updateCount);
  }, []);

  const maxStart = Math.max(0, clips.length - cardsPerView);
  const safeStart = Math.min(startIndex, maxStart);
  const visibleClips = clips.slice(safeStart, safeStart + cardsPerView);

  const canGoPrev = safeStart > 0;
  const canGoNext = safeStart < maxStart;

  const handlePrev = () => {
    setStartIndex((prev) => Math.max(0, Math.min(prev, maxStart) - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => Math.min(maxStart, prev + 1));
  };

  const firstVisible = visibleClips[0];
  const clipStudioHref = firstVisible
    ? `/clip-studio?episode=${firstVisible.episode_id}&clip=${firstVisible.id}`
    : "/clip-studio";

  return (
    <div
      className="bg-[#171F35] border border-white/[0.08] rounded-3xl p-6 shadow-xl space-y-5"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" && canGoPrev) handlePrev();
        if (e.key === "ArrowRight" && canGoNext) handleNext();
      }}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#201A45] border border-[#6D28D9]/40 text-[#A78BFA] flex items-center justify-center shrink-0">
            <Scissors className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#F1F5F9] tracking-tight">
              Recently Generated Highlight Clips
            </h3>
            <p className="text-xs text-[#A1AEC4]">
              Your latest AI-generated clips from podcasts
            </p>
          </div>
        </div>

        <Link
          href={clipStudioHref}
          className="text-xs font-semibold text-[#A78BFA] hover:text-[#C4B5FD] flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
        >
          <span>Open Clip Studio</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-[#151D32] border border-white/[0.08] rounded-2xl p-4 space-y-4 animate-pulse"
            >
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl bg-white/[0.06] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-24 rounded-full bg-white/[0.08]" />
                  <div className="h-3 w-20 rounded bg-white/[0.05]" />
                  <div className="h-4 w-full rounded bg-white/[0.06]" />
                </div>
              </div>
              <div className="h-7 w-full rounded-full bg-white/[0.05]" />
              <div className="grid grid-cols-2 gap-2">
                <div className="h-8 rounded-xl bg-white/[0.06]" />
                <div className="h-8 rounded-xl bg-white/[0.08]" />
              </div>
            </div>
          ))}
        </div>
      ) : isError && clips.length === 0 ? (
        /* Error State */
        <div className="rounded-2xl bg-[#151D32] border border-rose-500/25 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#F1F5F9]">Couldn&apos;t load highlight clips</p>
              <p className="text-xs text-[#A1AEC4] mt-0.5">
                Failed to fetch generated clips from the backend API.
              </p>
            </div>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      ) : clips.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl bg-[#151D32] border border-white/[0.08] p-8 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-[#201A45] border border-[#6D28D9]/40 text-[#A78BFA] flex items-center justify-center mx-auto">
            <Scissors className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#F1F5F9]">No highlight clips generated yet</p>
            <p className="text-xs text-[#A1AEC4]">
              Upload a podcast episode or import a YouTube video to extract viral highlight clips.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link
              href="/upload"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white text-xs font-semibold transition-all"
            >
              Upload Episode
            </Link>
            <Link
              href="/youtube"
              className="px-4 py-2 rounded-xl bg-[#1C2542] hover:bg-[#243054] text-[#F1F5F9] border border-white/10 text-xs font-semibold transition-all"
            >
              Import YouTube
            </Link>
          </div>
        </div>
      ) : (
        /* Carousel with Prev/Next and 3 Complete Cards on Desktop (No Scrollbar / Clipping) */
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handlePrev}
            disabled={!canGoPrev}
            aria-label="Previous clips"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1C2542] hover:bg-[#283556] disabled:opacity-35 disabled:cursor-not-allowed border border-white/10 text-[#A78BFA] flex items-center justify-center transition-all shrink-0 cursor-pointer shadow-md"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleClips.map((clip, index) => {
              const absoluteIdx = safeStart + index;
              const hasScore = typeof clip.viral_score === "number";
              const isApproved = clip.status === "approved";
              const isRejected = clip.status === "rejected";
              const isReady = (clip.status as string) === "ready_for_review";
              const isPending = !isApproved && !isRejected && !isReady;
              const episodeLabel = clip.episode_title || `Episode #${clip.episode_id}`;

              return (
                <div
                  key={clip.id}
                  className="min-w-0 bg-[#151D32] hover:bg-[#1C2542] border border-white/[0.08] hover:border-[#8B5CF6]/40 rounded-2xl p-4 flex flex-col justify-between space-y-3.5 transition-all duration-200 shadow-md group"
                >
                  {/* Top Section: Thumbnail + Info */}
                  <div className="flex items-start gap-3 min-w-0">
                    <ClipThumbnail index={absoluteIdx} />

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {hasScore ? (
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-[#A78BFA]">
                            <span>★</span>
                            <span>{clip.viral_score} Viral Score</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/[0.06] border border-white/10 text-[#A1AEC4]">
                            Highlight Clip
                          </div>
                        )}
                      </div>

                      <p className="text-[11px] font-mono text-[#A1AEC4]">
                        {clip.start_time} – {clip.end_time}
                      </p>

                      <h4
                        className="text-xs font-bold text-[#F1F5F9] line-clamp-2 leading-snug group-hover:text-[#A78BFA] transition-colors"
                        title={clip.title || clip.text}
                      >
                        {clip.title || clip.text || `Clip #${clip.id}`}
                      </h4>

                      <p className="text-[11px] text-[#A1AEC4]/80 truncate" title={episodeLabel}>
                        {episodeLabel}
                      </p>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {isPending && (
                      <div className="w-full py-1 rounded-full bg-[#FBBF24]/10 border border-[#FBBF24]/25 text-[#FBBF24] text-[11px] font-semibold flex items-center justify-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending Review</span>
                      </div>
                    )}
                    {isReady && (
                      <div className="w-full py-1 rounded-full bg-[#34D399]/10 border border-[#34D399]/25 text-[#34D399] text-[11px] font-semibold flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Ready for Review</span>
                      </div>
                    )}
                    {isApproved && (
                      <div className="w-full py-1 rounded-full bg-[#34D399]/10 border border-[#34D399]/25 text-[#34D399] text-[11px] font-semibold flex items-center justify-center gap-1.5">
                        <Check className="w-3.5 h-3.5" />
                        <span>Approved</span>
                      </div>
                    )}
                    {isRejected && (
                      <div className="w-full py-1 rounded-full bg-[#FB7185]/10 border border-[#FB7185]/25 text-[#FB7185] text-[11px] font-semibold flex items-center justify-center gap-1.5">
                        <X className="w-3.5 h-3.5" />
                        <span>Rejected</span>
                      </div>
                    )}
                  </div>

                  {/* Bottom Action Buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewClip(clip)}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-[#1C2542] hover:bg-[#243054] text-[#F1F5F9] text-xs font-semibold border border-white/10 flex items-center justify-center gap-1.5 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Preview</span>
                    </button>

                    {isPending || isReady ? (
                      <Link
                        href={`/review?episode=${clip.episode_id}&clip=${clip.id}`}
                        className="flex-1 py-1.5 px-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-[#8B5CF6]/20 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA]"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Review</span>
                      </Link>
                    ) : (
                      <Link
                        href={`/review?episode=${clip.episode_id}&clip=${clip.id}`}
                        className="flex-1 py-1.5 px-2 rounded-xl bg-[#1C2542] hover:bg-[#243054] text-[#F1F5F9] text-xs font-semibold border border-white/10 flex items-center justify-center gap-1.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Review</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={!canGoNext}
            aria-label="Next clips"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1C2542] hover:bg-[#283556] disabled:opacity-35 disabled:cursor-not-allowed border border-white/10 text-[#A78BFA] flex items-center justify-center transition-all shrink-0 cursor-pointer shadow-md"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Real Clip Preview Modal */}
      {previewClip && (
        <ClipPreviewModal clip={previewClip} onClose={() => setPreviewClip(null)} />
      )}
    </div>
  );
}
