"use client";

import React, { useState } from "react";
import { EpisodeStatus } from "@/types";
import {
  FileAudio,
  Scissors,
  Sparkles,
  CheckCircle,
  Loader2,
  Clock,
  CheckCircle2,
  Play,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface AgentStepperProps {
  status: EpisodeStatus;
  progress: number;
  onStartProcessing?: () => void;
  isTriggering?: boolean;
}

interface StepInfo {
  id: string;
  number: number;
  name: string;
  description: string;
  icon: React.ElementType;
}

const STEPS: StepInfo[] = [
  {
    id: "transcription",
    number: 1,
    name: "Transcribe Audio",
    description: "Convert speech into timestamped text with speakers",
    icon: FileAudio,
  },
  {
    id: "highlight",
    number: 2,
    name: "Find Best Clips",
    description: "Pick top shareable highlights from the episode",
    icon: Scissors,
  },
  {
    id: "content",
    number: 3,
    name: "Write Blog & Posts",
    description: "Draft summary, social posts, and show notes",
    icon: Sparkles,
  },
  {
    id: "explanation",
    number: 4,
    name: "Ready to Review",
    description: "Verify timestamps and prepare final exports",
    icon: CheckCircle2,
  },
];

export function AgentStepper({
  status,
  progress,
  onStartProcessing,
  isTriggering = false,
}: AgentStepperProps) {
  const isDone = status === "ready_for_review" || status === "published";
  const isWaitingToStart = status === "uploaded";
  const isFailed = status === "failed";
  const [expanded, setExpanded] = useState(!isDone);

  const getStepState = (
    stepIndex: number
  ): "completed" | "running" | "waiting" | "failed" => {
    if (isDone) return "completed";
    if (isFailed) return stepIndex === 0 ? "failed" : "waiting";
    if (isWaitingToStart) return "waiting";

    if (status === "transcribing") {
      return stepIndex === 0 ? "running" : "waiting";
    }

    if (status === "processing") {
      if (stepIndex === 0) return "completed";
      if (stepIndex === 1 || stepIndex === 2) return "running";
      return "waiting";
    }

    return "waiting";
  };

  // Compact banner when episode processing is already finished
  if (isDone && !expanded) {
    return (
      <div className="bg-white dark:bg-[#171E35] border border-emerald-500/25 rounded-2xl px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
            <CheckCircle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              AI Processing Complete (100%)
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Transcript, highlight clips, and content drafts are ready below.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        >
          <span>Show steps</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800/70 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isDone
                  ? "bg-emerald-500"
                  : isFailed
                  ? "bg-rose-500"
                  : isWaitingToStart
                  ? "bg-amber-400"
                  : "bg-brand-500 animate-pulse"
              }`}
            />
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">
              AI Processing Status
            </h3>
          </div>
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
            {isWaitingToStart
              ? "This episode is uploaded and waiting to be processed."
              : isFailed
              ? "Processing did not finish. You can retry below."
              : isDone
              ? "All 4 steps completed successfully."
              : "Processing your episode step by step..."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {(isWaitingToStart || isFailed) && onStartProcessing && (
            <button
              type="button"
              onClick={onStartProcessing}
              disabled={isTriggering}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-glow transition-all disabled:opacity-50"
            >
              {isTriggering ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Starting...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isFailed ? "Retry AI Processing" : "Start AI Processing"}</span>
                </>
              )}
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
              {progress}%
            </span>
            <div className="w-24 sm:w-32 h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isFailed
                    ? "bg-rose-500"
                    : progress === 100
                    ? "bg-emerald-500"
                    : "bg-brand-500"
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {isDone && (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white px-2 py-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <span>Hide</span>
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((step, idx) => {
          const state = getStepState(idx);
          const Icon = step.icon;

          return (
            <div
              key={step.id}
              className={`p-3.5 rounded-xl border transition-all duration-200 ${
                state === "completed"
                  ? "border-emerald-500/30 bg-emerald-500/[0.04]"
                  : state === "running"
                  ? "border-brand-500/40 bg-brand-500/[0.06] ring-1 ring-brand-500/20"
                  : state === "failed"
                  ? "border-rose-500/30 bg-rose-500/[0.04]"
                  : "border-zinc-200/70 dark:border-zinc-800/70 bg-zinc-50/60 dark:bg-zinc-900/30 opacity-80"
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div
                  className={`p-2 rounded-lg ${
                    state === "completed"
                      ? "bg-emerald-500/10 text-emerald-500"
                      : state === "running"
                      ? "bg-brand-500/15 text-brand-500"
                      : state === "failed"
                      ? "bg-rose-500/10 text-rose-500"
                      : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>

                <div>
                  {state === "completed" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      <CheckCircle className="w-3 h-3" />
                      Done
                    </span>
                  )}
                  {state === "running" && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand-600 dark:text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded-full">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Running
                    </span>
                  )}
                  {state === "waiting" && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">
                      <Clock className="w-3 h-3" />
                      Waiting
                    </span>
                  )}
                  {state === "failed" && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3 h-3" />
                      Failed
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-0.5">
                <p className="text-[10px] font-mono font-medium text-zinc-400 uppercase tracking-wider">
                  Step {step.number}
                </p>
                <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {step.name}
                </h4>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
