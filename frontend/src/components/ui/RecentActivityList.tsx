"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  UploadCloud,
  FileText,
  Scissors,
  Share2,
  Video,
  ClipboardCheck,
  XCircle,
  AlertTriangle,
  Inbox,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import type { ActivityItem } from "@/types";

const ICONS: Record<string, { icon: React.ElementType; cls: string }> = {
  upload: { icon: UploadCloud, cls: "bg-brand-500/15 text-brand-400 border border-brand-500/20" },
  podcast: { icon: FileText, cls: "bg-cyan-500/15 text-cyan-400 border border-cyan-500/20" },
  clip: { icon: Scissors, cls: "bg-purple-500/15 text-purple-400 border border-purple-500/20" },
  content: { icon: Share2, cls: "bg-indigo-500/15 text-indigo-400 border border-indigo-500/20" },
  video: { icon: Video, cls: "bg-rose-500/15 text-rose-400 border border-rose-500/20" },
  review: { icon: ClipboardCheck, cls: "bg-amber-500/15 text-amber-400 border border-amber-500/20" },
  approved: { icon: CheckCircle2, cls: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" },
  rejected: { icon: XCircle, cls: "bg-rose-500/15 text-rose-400 border border-rose-500/20" },
  failed: { icon: AlertTriangle, cls: "bg-rose-500/15 text-rose-400 border border-rose-500/30" },
};

const STATUS_DOT: Record<string, string> = {
  completed: "bg-emerald-400",
  ready_for_review: "bg-amber-400",
  approved: "bg-emerald-400",
  rejected: "bg-rose-400",
  failed: "bg-rose-500",
};

export type ActivityFilter = "all" | "uploads" | "transcriptions" | "clips" | "reviews" | "other";

const FILTER_OPTIONS: { key: ActivityFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "uploads", label: "Uploads" },
  { key: "transcriptions", label: "Transcriptions" },
  { key: "clips", label: "Clips" },
  { key: "reviews", label: "Reviews" },
  { key: "other", label: "Other" },
];

export function resolveActivityCategory(act: ActivityItem): Exclude<ActivityFilter, "all"> {
  if (
    act.category === "uploads" ||
    act.category === "transcriptions" ||
    act.category === "clips" ||
    act.category === "reviews" ||
    act.category === "other"
  ) {
    return act.category;
  }
  switch (act.type) {
    case "upload":
    case "video":
      return "uploads";
    case "podcast":
      return "transcriptions";
    case "clip":
      return "clips";
    case "review":
    case "approved":
    case "rejected":
      return "reviews";
    default:
      return "other";
  }
}

export function formatRelativeTime(iso: string | null | undefined, now: number): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  const sec = Math.max(0, Math.floor((now - t) / 1000));
  if (sec < 60) return "Just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

interface Props {
  activities: ActivityItem[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function RecentActivityList({ activities, isLoading, isError, onRetry }: Props) {
  const [filter, setFilter] = useState<ActivityFilter>("all");
  // Re-render every 30s so relative timestamps stay accurate
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const filteredActivities = useMemo(() => {
    const seen = new Set<string>();
    const deduped = activities.filter((a) => {
      if (seen.has(a.id)) return false;
      seen.add(a.id);
      return true;
    });
    if (filter === "all") return deduped;
    return deduped.filter((a) => resolveActivityCategory(a) === filter);
  }, [activities, filter]);

  const filterBar = (
    <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b border-zinc-200/70 dark:border-white/[0.06]">
      {FILTER_OPTIONS.map((opt) => {
        const active = filter === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => setFilter(opt.key)}
            aria-pressed={active}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
              active
                ? "bg-brand-500/20 text-brand-300 border border-brand-500/35"
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.05] border border-transparent"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );

  if (isLoading) {
    return (
      <div className="space-y-3">
        {filterBar}
        <div className="space-y-3 pt-1">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-start gap-3 animate-pulse py-1">
              <div className="w-7 h-7 rounded-lg bg-zinc-200 dark:bg-white/[0.06] shrink-0 mt-0.5" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-2/3 rounded bg-zinc-200 dark:bg-white/[0.06]" />
                <div className="h-2.5 w-1/2 rounded bg-zinc-200 dark:bg-white/[0.04]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError && activities.length === 0) {
    return (
      <div className="space-y-3">
        {filterBar}
        <div className="flex items-start gap-3 py-4 px-2">
          <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
                Couldn&apos;t load recent activity
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                Unable to reach the activity API. Check your backend connection and retry.
              </p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="space-y-3">
        {filterBar}
        <div className="flex items-start gap-3 py-5 px-2">
          <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400 shrink-0">
            <Inbox className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-200">
              No recent activity yet.
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Upload an episode or import a YouTube podcast to see live events here.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {filterBar}

      {filteredActivities.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-xs text-zinc-400">No activities match this filter.</p>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="mt-2 text-[11px] text-brand-400 hover:underline font-medium cursor-pointer"
          >
            Show all activity
          </button>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
          {filteredActivities.map((act) => {
            const { icon: Icon, cls } = ICONS[act.type] || ICONS.approved;
            const iso = act.timestamp || act.time;
            const dotCls = STATUS_DOT[act.status] || "bg-zinc-400";
            const isClickable = Boolean(act.href);

            const inner = (
              <div className="flex items-start gap-3 w-full">
                <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${cls}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotCls}`} />
                      <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {act.action}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <time
                        dateTime={iso}
                        title={Number.isNaN(Date.parse(iso)) ? iso : new Date(iso).toLocaleString()}
                        className="text-[10px] text-zinc-400 whitespace-nowrap"
                      >
                        {formatRelativeTime(iso, now)}
                      </time>
                      {isClickable && (
                        <ChevronRight className="w-3 h-3 text-zinc-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </div>
                  <p
                    className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300 truncate mt-0.5"
                    title={act.target}
                  >
                    {act.target}
                  </p>
                  {act.description && (
                    <p
                      className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate"
                      title={act.description}
                    >
                      {act.description}
                    </p>
                  )}
                </div>
              </div>
            );

            if (isClickable && act.href) {
              return (
                <Link
                  key={act.id}
                  href={act.href}
                  className="group block rounded-xl p-2 -mx-1 hover:bg-zinc-100/80 dark:hover:bg-white/[0.04] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  {inner}
                </Link>
              );
            }

            return (
              <div key={act.id} className="rounded-xl p-2 -mx-1">
                {inner}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
