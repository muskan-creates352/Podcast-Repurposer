"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { Clip } from "@/types";
import {
  Scissors,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Check,
  CheckCircle2,
  Clock,
  X,
  ExternalLink,
} from "lucide-react";

interface HighlightClipsCarouselProps {
  clips: Clip[];
}

const CLIP_THUMBNAILS = [
  "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=300&auto=format&fit=crop&q=80", // mic purple glow
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=300&auto=format&fit=crop&q=80", // laptop studio
  "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&auto=format&fit=crop&q=80", // headphones
  "https://images.unsplash.com/photo-1589903102059-24142e28945e?w=300&auto=format&fit=crop&q=80", // condenser mic
];

export function HighlightClipsCarousel({ clips }: HighlightClipsCarouselProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === "left" ? -340 : 340;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const displayClips = clips && clips.length > 0 ? clips : [];

  return (
    <div className="bg-[#171F35] border border-white/[0.08] rounded-3xl p-6 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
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
          href="/clip-studio"
          className="text-xs font-semibold text-[#A78BFA] hover:text-[#C4B5FD] flex items-center gap-1.5 transition-colors shrink-0"
        >
          <span>Open Clip Studio</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Carousel container with Left / Right Arrows */}
      <div className="relative flex items-center gap-2 sm:gap-3">
        {/* Left Arrow */}
        <button
          type="button"
          onClick={() => scroll("left")}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1C2542] hover:bg-[#283556] border border-white/10 text-[#A78BFA] flex items-center justify-center transition-all shrink-0 cursor-pointer shadow-md hover:scale-105 active:scale-95"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Scrollable Cards Grid / Row */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-x-auto scrollbar-none scroll-smooth flex items-stretch gap-4 py-1"
        >
          {displayClips.map((clip, index) => {
            const thumbnail = CLIP_THUMBNAILS[index % CLIP_THUMBNAILS.length];
            const viralScore = clip.viral_score ?? (94 - index);
            const isApproved = clip.status === "approved";
            const isRejected = clip.status === "rejected";
            const isReady = (clip.status as string) === "ready_for_review";
            const isPending = !isApproved && !isRejected && !isReady;

            return (
              <div
                key={clip.id || index}
                className="min-w-[260px] sm:min-w-[280px] lg:min-w-0 lg:flex-1 bg-[#151D32] hover:bg-[#1C2542] border border-white/[0.08] hover:border-[#8B5CF6]/40 rounded-2xl p-4 flex flex-col justify-between space-y-3.5 transition-all duration-200 shadow-md group"
              >
                {/* Top Section: Thumbnail + Info */}
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-white/10 bg-[#0B1020] relative">
                    <img
                      src={thumbnail}
                      alt={clip.title || "Clip Thumbnail"}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    {/* Viral Score Badge */}
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 text-[#A78BFA]">
                      <span>⭐</span>
                      <span>{viralScore} Viral Score</span>
                    </div>

                    {/* Timestamp */}
                    <p className="text-[11px] font-mono text-[#A1AEC4]">
                      {clip.start_time} - {clip.end_time}
                    </p>

                    {/* Title */}
                    <h4 className="text-xs font-bold text-[#F1F5F9] line-clamp-2 leading-snug group-hover:text-[#A78BFA] transition-colors">
                      {clip.title || clip.text}
                    </h4>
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
                  <Link
                    href={`/clip-studio?clip=${clip.id}`}
                    className="flex-1 py-1.5 px-2 rounded-xl bg-[#1C2542] hover:bg-[#243054] text-[#F1F5F9] text-xs font-semibold border border-white/10 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Preview</span>
                  </Link>

                  {isPending || isReady ? (
                    <Link
                      href={`/review?clip=${clip.id}`}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-[#8B5CF6]/20 transition-all"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Review</span>
                    </Link>
                  ) : (
                    <Link
                      href={`/clip-studio?clip=${clip.id}`}
                      className="flex-1 py-1.5 px-2 rounded-xl bg-[#1C2542] hover:bg-[#243054] text-[#F1F5F9] text-xs font-semibold border border-white/10 flex items-center justify-center gap-1.5 transition-all"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>View</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Arrow */}
        <button
          type="button"
          onClick={() => scroll("right")}
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1C2542] hover:bg-[#283556] border border-white/10 text-[#A78BFA] flex items-center justify-center transition-all shrink-0 cursor-pointer shadow-md hover:scale-105 active:scale-95"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
