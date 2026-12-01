"use client";

import React, { useState } from "react";
import {
  Headphones,
  Sparkles,
  CheckCircle2,
  ListFilter,
  Lightbulb,
  Bookmark,
  Copy,
  Check,
} from "lucide-react";
import { ConversationalOverview } from "@/lib/api";
import { ListenPlayer } from "@/components/audio/ListenPlayer";
import { useToast } from "@/context/ToastContext";

interface EpisodeOverviewSectionProps {
  overview: ConversationalOverview;
}

export function EpisodeOverviewSection({ overview }: EpisodeOverviewSectionProps) {
  const { showToast } = useToast();
  const [showAudioNarration, setShowAudioNarration] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(overview.conversational_script);
    setCopied(true);
    showToast("Summary copied to clipboard!", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-2xl p-5 sm:p-6 bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-zinc-800/80 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[11px] font-semibold">
            <Sparkles className="w-3 h-3" />
            <span>Episode Summary</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white tracking-tight">
            {overview.episode_title}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Quick overview and key takeaways from this episode.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAudioNarration((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              showAudioNarration
                ? "bg-brand-600 text-white border-brand-500 shadow-glow"
                : "bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:border-brand-500"
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>{showAudioNarration ? "Hide Audio" : "Listen Summary"}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      {showAudioNarration && (
        <ListenPlayer
          title={`Overview: ${overview.episode_title}`}
          subtitle="Audio narration of episode summary"
          textToSpeak={overview.conversational_script}
        />
      )}

      {/* Main Summary */}
      <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200/70 dark:border-zinc-800 space-y-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
          What Happened
        </span>
        <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-200 leading-relaxed select-text">
          {overview.conversational_script}
        </p>
      </div>

      {/* Key Info Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800 space-y-1.5">
          <span className="text-[11px] font-bold text-brand-600 dark:text-brand-400 uppercase tracking-wider flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5" />
            <span>About This Episode</span>
          </span>
          <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {overview.what_episode_is_about}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1.5">
          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <Bookmark className="w-3.5 h-3.5" />
            <span>Main Takeaway</span>
          </span>
          <p className="text-xs text-zinc-800 dark:text-zinc-200 font-medium leading-relaxed">
            {overview.most_useful_takeaway}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800 space-y-2">
          <span className="text-[11px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
            <ListFilter className="w-3.5 h-3.5" />
            <span>Topics Covered</span>
          </span>
          <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
            {overview.topics_discussed.map((topic, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-brand-500 font-bold">•</span>
                <span>{topic}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800 space-y-2">
          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Key Points</span>
          </span>
          <ul className="space-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
            {overview.important_arguments.map((arg, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-amber-500 font-bold">•</span>
                <span>{arg}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
