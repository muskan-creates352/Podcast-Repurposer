"use client";

import React, { useEffect, useRef } from "react";
import { TranscriptSegment } from "@/types";
import { Play, Volume2, Search, User, Sparkles } from "lucide-react";
import { formatSeconds } from "@/lib/utils";

interface TranscriptViewerProps {
  segments: TranscriptSegment[];
  currentTime: number;
  onSeek: (seconds: number) => void;
  isUnprocessed?: boolean;
  onStartProcessing?: () => void;
}

export function TranscriptViewer({
  segments,
  currentTime,
  onSeek,
  isUnprocessed = false,
  onStartProcessing,
}: TranscriptViewerProps) {
  const [searchTerm, setSearchTerm] = React.useState("");
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const activeSegmentRef = useRef<HTMLDivElement | null>(null);

  const filteredSegments = segments.filter(
    (seg) =>
      seg.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      seg.speaker.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Scroll only inside the transcript container when active segment changes
  const activeId = segments.find(
    (seg) => currentTime >= seg.start && currentTime < seg.end
  )?.id;

  useEffect(() => {
    const container = listContainerRef.current;
    const activeEl = activeSegmentRef.current;
    if (!container || !activeEl || currentTime <= 0) return;

    const cTop = container.scrollTop;
    const cBottom = cTop + container.clientHeight;
    const elTop = activeEl.offsetTop - container.offsetTop;
    const elBottom = elTop + activeEl.offsetHeight;

    if (elTop < cTop || elBottom > cBottom) {
      container.scrollTo({
        top: Math.max(0, elTop - 24),
        behavior: "smooth",
      });
    }
  }, [activeId, currentTime]);

  return (
    <div className="bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl flex flex-col h-[620px] shadow-sm overflow-hidden">
      {/* Header with Search */}
      <div className="p-3.5 border-b border-zinc-100 dark:border-zinc-800/60 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
            <span>Transcript</span>
            <span className="text-[10px] font-normal text-zinc-400 font-mono">
              ({segments.length} lines)
            </span>
          </h3>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Click any line to jump the player there
          </p>
        </div>

        <div className="relative w-44 sm:w-48">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search text..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>

      {isUnprocessed && (
        <div className="mx-3.5 mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2 text-xs">
          <span className="text-amber-700 dark:text-amber-300">
            Preview transcript shown. Run AI processing to transcribe and extract clips.
          </span>
          {onStartProcessing && (
            <button
              type="button"
              onClick={onStartProcessing}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-[11px] font-semibold shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              <span>Process</span>
            </button>
          )}
        </div>
      )}

      {/* Transcript Segments List */}
      <div
        ref={listContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-2.5 divide-y divide-zinc-100 dark:divide-zinc-800/50"
      >
        {filteredSegments.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">
            {searchTerm
              ? `No dialogue matching "${searchTerm}"`
              : "No transcript available yet."}
          </div>
        ) : (
          filteredSegments.map((segment, index) => {
            const isActive =
              currentTime >= segment.start && currentTime < segment.end;

            return (
              <div
                key={segment.id ?? `${segment.start}-${index}`}
                ref={isActive ? activeSegmentRef : null}
                onClick={() => onSeek(segment.start)}
                className={`pt-2.5 p-3 rounded-xl transition-all cursor-pointer group select-text ${
                  isActive
                    ? "bg-brand-500/10 border-l-4 border-brand-500 shadow-sm"
                    : "hover:bg-zinc-50 dark:hover:bg-zinc-900/40 border-l-4 border-transparent"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3 h-3 text-zinc-400" />
                    <span
                      className={`text-xs font-semibold ${
                        isActive
                          ? "text-brand-600 dark:text-brand-400"
                          : "text-zinc-800 dark:text-zinc-200"
                      }`}
                    >
                      {segment.speaker}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isActive && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-brand-500 text-white">
                        <Volume2 className="w-3 h-3" />
                        Playing
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[10px] transition-colors ${
                        isActive
                          ? "bg-brand-500/20 text-brand-600 dark:text-brand-300 font-bold"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 group-hover:text-brand-500"
                      }`}
                    >
                      <Play className="w-2.5 h-2.5 fill-current" />
                      {formatSeconds(segment.start)}
                    </span>
                  </div>
                </div>

                <p
                  className={`text-xs leading-relaxed ${
                    isActive
                      ? "text-zinc-950 dark:text-zinc-50 font-medium"
                      : "text-zinc-600 dark:text-zinc-300 group-hover:text-zinc-900 dark:group-hover:text-zinc-100"
                  }`}
                >
                  {segment.text}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
