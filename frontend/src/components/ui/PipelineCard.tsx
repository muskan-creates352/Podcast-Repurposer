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
  // Map or match existing agents
  const transcriptionAgent =
    agents.find((a) => a.id === "agent_asr" || a.name.toLowerCase().includes("transcription")) ||
    agents[0] || {
      id: "agent_asr",
      name: "Transcription Engine",
      description: "Transcribing Ep 104: Prompt Engineering...",
      status: "running",
      latency: "1.2s avg",
    };

  const highlightAgent =
    agents.find((a) => a.id === "agent_highlight" || a.name.toLowerCase().includes("highlight") || a.name.toLowerCase().includes("clip")) ||
    agents[1] || {
      id: "agent_highlight",
      name: "Highlight / Clip Agent",
      description: "Extracted 3 viral clips with verified justification",
      status: "processing",
      latency: "2.4s avg",
    };

  const contentAgent =
    agents.find((a) => a.id === "agent_content" || a.name.toLowerCase().includes("content")) ||
    agents[2] || {
      id: "agent_content",
      name: "Multi-Format Content Agent",
      description: "Drafted 3 formats (Blog, Social, Show Notes)",
      status: "completed",
      latency: "3.1s avg",
    };

  const pipelineAgents = [
    {
      ...transcriptionAgent,
      icon: <Activity className="w-5 h-5 text-[#A78BFA]" />,
      defaultDesc: "Transcribing Ep 104: Prompt Engineering...",
      progressClass: "from-[#8B5CF6] to-[#38CDE8]",
      defaultLatency: "1.2s avg",
      defaultStatus: "running" as const,
    },
    {
      ...highlightAgent,
      icon: <Scissors className="w-5 h-5 text-[#A78BFA]" />,
      defaultDesc: "Extracted 3 viral clips with verified justification",
      progressClass: "from-[#38CDE8] to-[#3B82F6]",
      defaultLatency: "2.4s avg",
      defaultStatus: "processing" as const,
    },
    {
      ...contentAgent,
      icon: <FileText className="w-5 h-5 text-[#A78BFA]" />,
      defaultDesc: "Drafted 3 formats (Blog, Social, Show Notes)",
      progressClass: "from-[#8B5CF6] to-[#6366F1]",
      defaultLatency: "3.1s avg",
      defaultStatus: "completed" as const,
    },
  ];

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "running":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/20 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34D399] animate-pulse" />
            <span>Running</span>
          </span>
        );
      case "processing":
      case "transcribing":
      case "waiting":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#38CDE8]/10 text-[#38CDE8] border border-[#38CDE8]/20 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38CDE8] animate-pulse" />
            <span>Processing</span>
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
      case "ready":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#A78BFA]/10 text-[#A78BFA] border border-[#A78BFA]/20 whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[#A78BFA]" />
            <span>Ready</span>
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
              Parallel execution & state machine orchestration
            </p>
          </div>
        </div>

        {/* Operational Status Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0E2E28] border border-[#10B981]/30 text-[#34D399] text-xs font-medium self-start sm:self-auto">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34D399] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34D399]" />
          </span>
          <span>All Systems Operational</span>
        </div>
      </div>

      {/* 3 Agent Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {pipelineAgents.map((agent) => {
          const effectiveStatus = (agent.status || agent.defaultStatus) as string;
          const isRunning = effectiveStatus === "running";
          const isProcessing = effectiveStatus === "processing" || effectiveStatus === "transcribing" || effectiveStatus === "waiting";
          const progressPercent = isRunning ? 80 : isProcessing ? 65 : 100;

          return (
            <Link
              key={agent.id}
              href="/review"
              className="bg-[#151D32] hover:bg-[#1C2542] border border-white/[0.08] hover:border-[#8B5CF6]/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4 transition-all duration-200 shadow-md group cursor-pointer"
            >
              {/* Agent Top: Icon + Name + Badge without awkward truncation */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#201A45] border border-[#6D28D9]/40 text-[#A78BFA] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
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

              {/* Agent Description */}
              <p className="text-xs text-[#A1AEC4] line-clamp-2 leading-relaxed">
                {agent.currentTask || agent.description || agent.defaultDesc}
              </p>

              {/* Progress Bar & Latency */}
              <div className="space-y-1.5 pt-1">
                <div className="w-full h-1.5 bg-[#0B1020] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${agent.progressClass} transition-all duration-500`}
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-end">
                  <span className="text-[11px] font-mono text-[#A1AEC4]">
                    {agent.latency || agent.defaultLatency}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
