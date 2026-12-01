"use client";

import React from "react";
import Link from "next/link";
import { AgentStatus } from "@/types";
import {
  Activity,
  Scissors,
  FileText,
  Network,
} from "lucide-react";

interface PipelineCardProps {
  agents: AgentStatus[];
}

export function PipelineCard({ agents }: PipelineCardProps) {
  const transcriptionAgent =
    agents.find((a) => a.id === "agent_asr" || a.name.toLowerCase().includes("transcription")) || {
      id: "agent_asr",
      name: "Transcription Engine",
      description: "Speech-to-text transcription, diarization & confidence scoring",
      status: "idle" as const,
      currentTask: "Status unavailable",
      lastActive: "—",
      latency: "—",
      progress: null,
    };

  const highlightAgent =
    agents.find(
      (a) =>
        a.id === "agent_highlight" ||
        a.name.toLowerCase().includes("highlight") ||
        a.name.toLowerCase().includes("clip")
    ) || {
      id: "agent_highlight",
      name: "Highlight / Clip Agent",
      description: "Viral clip extraction, timestamp grounding & hook scoring",
      status: "idle" as const,
      currentTask: "Status unavailable",
      lastActive: "—",
      latency: "—",
      progress: null,
    };

  const contentAgent =
    agents.find((a) => a.id === "agent_content" || a.name.toLowerCase().includes("content")) || {
      id: "agent_content",
      name: "Multi-Format Content Agent",
      description: "Generates SEO blog posts, social threads & show notes",
      status: "idle" as const,
      currentTask: "Status unavailable",
      lastActive: "—",
      latency: "—",
      progress: null,
    };

  const pipelineAgents = [
    {
      ...transcriptionAgent,
      icon: <Activity className="w-5 h-5 text-[#A78BFA]" />,
      progressClass: "from-[#8B5CF6] to-[#38CDE8]",
    },
    {
      ...highlightAgent,
      icon: <Scissors className="w-5 h-5 text-[#A78BFA]" />,
      progressClass: "from-[#38CDE8] to-[#3B82F6]",
    },
    {
      ...contentAgent,
      icon: <FileText className="w-5 h-5 text-[#A78BFA]" />,
      progressClass: "from-[#8B5CF6] to-[#6366F1]",
    },
  ];

  const anyRunning = pipelineAgents.some((a) => a.status === "running");
  const anyFailed = pipelineAgents.some((a) => a.status === "failed");
  const anyCompleted = pipelineAgents.some((a) => a.status === "completed");

  const renderOverallBadge = () => {
    if (anyRunning) {
      return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#38CDE8]/10 border border-[#38CDE8]/30 text-[#38CDE8] text-xs font-medium self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-[#38CDE8] animate-pulse" />
          <span>Pipeline Running</span>
        </div>
      );
    }
    if (anyFailed) {
      return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FB7185]/10 border border-[#FB7185]/30 text-[#FB7185] text-xs font-medium self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-[#FB7185]" />
          <span>Last Run Failed</span>
        </div>
      );
    }
    if (anyCompleted) {
      return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#8B5CF6]/10 border border-[#8B5CF6]/25 text-[#A78BFA] text-xs font-medium self-start sm:self-auto">
          <span className="w-2 h-2 rounded-full bg-[#34D399]" />
          <span>Idle • Ready</span>
        </div>
      );
    }
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-[#A1AEC4] text-xs font-medium self-start sm:self-auto">
        <span className="w-2 h-2 rounded-full bg-[#A1AEC4]" />
        <span>Idle</span>
      </div>
    );
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "running":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/20 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-pulse" />
            <span>Running</span>
          </span>
        );
      case "waiting":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#38CDE8]/10 text-[#38CDE8] border border-[#38CDE8]/20 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38CDE8]" />
            <span>Waiting</span>
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FB7185]/10 text-[#FB7185] border border-[#FB7185]/20 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FB7185]" />
            <span>Failed</span>
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#A78BFA]/10 text-[#A78BFA] border border-[#A78BFA]/20 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
            <span>Completed</span>
          </span>
        );
      case "idle":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/[0.05] text-[#A1AEC4] border border-white/10 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#A1AEC4]" />
            <span>Idle</span>
          </span>
        );
    }
  };

  return (
    <div className="bg-[#171F35] border border-white/[0.08] rounded-3xl p-6 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#201A45] border border-[#6D28D9]/40 text-[#A78BFA] flex items-center justify-center shrink-0">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#F1F5F9] tracking-tight">
              LangGraph Multi-Agent Pipeline
            </h3>
            <p className="text-xs text-[#A1AEC4]">
              Parallel execution &amp; state machine orchestration
            </p>
          </div>
        </div>

        {renderOverallBadge()}
      </div>

      {/* 3 Agent Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pipelineAgents.map((agent) => {
          const effectiveStatus = (agent.status || "idle") as string;
          const hasProgress = typeof agent.progress === "number";
          const progressPercent = hasProgress
            ? Math.max(0, Math.min(100, agent.progress as number))
            : effectiveStatus === "completed"
            ? 100
            : 0;

          return (
            <Link
              key={agent.id}
              href="/review"
              className="bg-[#151D32] hover:bg-[#1C2542] border border-white/[0.08] hover:border-[#8B5CF6]/40 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-all duration-200 shadow-md group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              {/* Agent Top */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#201A45] border border-[#6D28D9]/40 text-[#A78BFA] flex items-center justify-center shrink-0">
                    {agent.icon}
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#F1F5F9] group-hover:text-[#A78BFA] transition-colors leading-snug">
                    {agent.name}
                  </h4>
                </div>

                <div className="shrink-0">
                  {renderStatusBadge(effectiveStatus)}
                </div>
              </div>

              {/* Agent Description / Latest Task */}
              <p className="text-xs text-[#A1AEC4] line-clamp-2 leading-relaxed">
                {agent.currentTask || agent.description}
              </p>

              {/* Progress Bar (when backend reports progress) & Real Metadata */}
              <div className="space-y-2 pt-1">
                {hasProgress && (
                  <div className="w-full h-1.5 bg-[#0B1020] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        effectiveStatus === "failed"
                          ? "bg-[#FB7185]"
                          : `bg-gradient-to-r ${agent.progressClass}`
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px] font-mono text-[#A1AEC4]">
                  <span>{agent.lastActive || "—"}</span>
                  <span>{agent.latency || "—"}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
