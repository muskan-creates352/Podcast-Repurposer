"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  fetchStats,
  fetchEpisodes,
  fetchWeeklyStats,
  fetchAgentStatuses,
  fetchDashboardClips,
  fetchRecentActivities,
} from "@/lib/api";
import { StatCard } from "@/components/ui/StatCard";
import { EpisodeTable } from "@/components/ui/EpisodeTable";
import { PipelineCard } from "@/components/ui/PipelineCard";
import { WeeklyChart } from "@/components/ui/WeeklyChart";
import { HighlightClipsCarousel } from "@/components/ui/HighlightClipsCarousel";
import { RecentActivityList } from "@/components/ui/RecentActivityList";
import {
  Radio,
  Scissors,
  Clock,
  Zap,
  UploadCloud,
  Sparkles,
  Video,
  Film,
  Activity,
} from "lucide-react";

export default function DashboardPage() {
  const { data: stats, isLoading: isStatsLoading } = useQuery({
    queryKey: ["dashboard_stats"],
    queryFn: fetchStats,
    refetchOnWindowFocus: true,
  });

  const {
    data: activities = [],
    isLoading: isActivityLoading,
    isError: isActivityError,
    refetch: refetchActivity,
  } = useQuery({
    queryKey: ["dashboard_stats", "recent_activity"],
    queryFn: fetchRecentActivities,
    staleTime: 0,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  const { data: episodes = [] } = useQuery({
    queryKey: ["episodes"],
    queryFn: fetchEpisodes,
    refetchOnWindowFocus: true,
  });

  const { data: weeklyStats = [] } = useQuery({
    queryKey: ["weekly_stats"],
    queryFn: fetchWeeklyStats,
    refetchOnWindowFocus: true,
  });

  const { data: agents = [] } = useQuery({
    queryKey: ["agents_status"],
    queryFn: fetchAgentStatuses,
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });

  const {
    data: clips = [],
    isLoading: isClipsLoading,
    isError: isClipsError,
    refetch: refetchClips,
  } = useQuery({
    queryKey: ["dashboard_clips"],
    queryFn: fetchDashboardClips,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const avgTurnaroundDisplay = isStatsLoading
    ? "..."
    : typeof stats?.avg_processing_time === "number"
    ? stats.avg_processing_time > 0
      ? `${stats.avg_processing_time} min`
      : "—"
    : stats?.avg_processing_time || "—";

  return (
    <div className="space-y-8 animate-slide-up pb-16 max-w-7xl mx-auto">
      {/* Dashboard Header / Hero Section */}
      <div className="relative overflow-hidden rounded-3xl px-6 py-5 sm:px-8 sm:py-6 bg-gradient-to-r from-violet-950/60 via-[#171E35] to-[#141419] border border-white/[0.08] shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-brand-400" />
              <span>One Podcast. Endless Content.</span>
            </div>
            <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9] leading-snug">
              Turn Any Podcast or Video Into Viral Content
            </h1>
            <p className="text-xs sm:text-sm text-[#A1AEC4] leading-relaxed">
              Upload a recording, import a YouTube video, or analyze a Reel/Short — get highlight clips, summaries, and social posts automatically.
            </p>
          </div>

          {/* 2x2 User-Friendly Quick Action Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:w-[390px] shrink-0">
            <Link
              href="/upload"
              className="group flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:from-[#7C3AED] hover:to-[#6D28D9] text-white shadow-sm transition-all"
            >
              <div className="p-2 rounded-xl bg-white/15 shrink-0">
                <UploadCloud className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold leading-tight truncate">Upload Video / Audio</p>
                <p className="text-[11px] text-purple-100/80 truncate mt-0.5">MP3, MP4 files</p>
              </div>
            </Link>

            <Link
              href="/youtube"
              className="group flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[#151D32] hover:bg-[#1C2542] text-[#F1F5F9] border border-rose-500/25 hover:border-rose-400/50 transition-all"
            >
              <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400 shrink-0">
                <Video className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold leading-tight truncate">Import YouTube Video</p>
                <p className="text-[11px] text-[#A1AEC4] truncate mt-0.5">Paste any link</p>
              </div>
            </Link>

            <Link
              href="/social-video"
              className="group flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[#151D32] hover:bg-[#1C2542] text-[#F1F5F9] border border-cyan-500/25 hover:border-cyan-400/50 transition-all"
            >
              <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 shrink-0">
                <Film className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold leading-tight truncate">Analyze Social Video</p>
                <p className="text-[11px] text-[#A1AEC4] truncate mt-0.5">Reels &amp; Shorts</p>
              </div>
            </Link>

            <Link
              href="/clip-studio"
              className="group flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-[#151D32] hover:bg-[#1C2542] text-[#F1F5F9] border border-purple-500/25 hover:border-purple-400/50 transition-all"
            >
              <div className="p-2 rounded-xl bg-purple-500/15 text-[#A78BFA] shrink-0">
                <Scissors className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold leading-tight truncate">Open Clip Studio</p>
                <p className="text-[11px] text-[#A1AEC4] truncate mt-0.5">Edit &amp; export</p>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* 5 KPI Stat Cards (Live DB Driven) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-stretch">
        <StatCard
          title="Total Episodes"
          value={isStatsLoading ? "..." : stats?.total_episodes ?? 0}
          subtitle="Processed & archived"
          tooltip="Total podcast and video episodes stored in the database"
          icon={<Radio className="w-5 h-5" />}
          variant="default"
          href="/episodes"
        />
        <StatCard
          title="Videos Imported"
          value={isStatsLoading ? "..." : stats?.videos_imported ?? 0}
          subtitle="YouTube & Video files"
          tooltip="Episodes imported from YouTube or uploaded as video files"
          icon={<Video className="w-5 h-5 text-rose-400" />}
          variant="brand"
          href="/youtube"
        />
        <StatCard
          title="Clips Generated"
          value={isStatsLoading ? "..." : stats?.clips_generated ?? 0}
          subtitle="Extracted highlight clips"
          tooltip="Total AI highlight clips stored across all episodes"
          icon={<Scissors className="w-5 h-5 text-purple-400" />}
          variant="brand"
          href="/clip-studio"
        />
        <StatCard
          title="Pending Reviews"
          value={isStatsLoading ? "..." : stats?.pending_reviews ?? 0}
          subtitle="Awaiting approval"
          tooltip="Pending highlight clips and content drafts waiting for editorial review"
          icon={<Clock className="w-5 h-5 text-amber-400" />}
          variant="amber"
          href="/review"
        />
        <StatCard
          title="Avg Turnaround"
          value={avgTurnaroundDisplay}
          subtitle="Upload to ready"
          tooltip="Measured average time from episode upload to completed pipeline run"
          icon={<Zap className="w-5 h-5 text-emerald-400" />}
          variant="emerald"
          href="/analytics"
        />
      </div>

      {/* Episodes Processed Per Week & Recent Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <WeeklyChart data={weeklyStats} />
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <div className="h-full p-6 rounded-3xl bg-white dark:bg-[#171F35] border border-zinc-200/80 dark:border-white/[0.08] shadow-xl flex flex-col space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-400">
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-[#F1F5F9]">
                    Recent Activity Timeline
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-[#A1AEC4]">
                    Verified uploads, AI runs &amp; reviews
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-medium text-[#A1AEC4] px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
                DB Synced
              </span>
            </div>

            <div className="flex-1">
              <RecentActivityList
                activities={activities}
                isLoading={isActivityLoading}
                isError={isActivityError}
                onRetry={() => refetchActivity()}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Recently Generated Highlight Clips */}
      <HighlightClipsCarousel
        clips={clips}
        isLoading={isClipsLoading}
        isError={isClipsError}
        onRetry={() => refetchClips()}
      />

      {/* LangGraph Multi-Agent Pipeline */}
      <PipelineCard agents={agents} />

      {/* Recent Repurposed Podcasts & Videos */}
      <EpisodeTable episodes={episodes} />
    </div>
  );
}
