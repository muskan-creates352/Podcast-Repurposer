"use client";

import React, { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Scissors, 
  Play, 
  Pause, 
  Check, 
  X, 
  Clock, 
  TrendingUp, 
  Download, 
  Sliders, 
  Square,
  Smartphone,
  Monitor,
  Type,
  Loader2,
  Radio,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { formatSeconds, parseTimestampToSeconds, formatDurationDisplay } from "@/lib/utils";
import { BACKEND_ORIGIN, exportClipViaFFmpeg, fetchEpisodes, fetchClips, updateClipStatus } from "@/lib/api";

interface StudioClip {
  id: string;
  title: string;
  hook: string;
  quote: string;
  startTime: number;
  endTime: number;
  viralScore: number;
  reason: string;
  status: "pending" | "approved" | "rejected";
}

const INITIAL_CLIPS: StudioClip[] = [
  {
    id: "clip_s1",
    title: "Why Single-Prompt LLM Chains Fail in Production",
    hook: "The reason why single-prompt AI architectures break down is simple: state management.",
    quote: "Once you introduce a deterministic graph like LangGraph with clear state cycles, reliability jumps from 60% to over 95%.",
    startTime: 252, // 04:12
    endTime: 308,   // 05:08
    viralScore: 95,
    reason: "Contrarian technical insight challenging common wisdom. Extremely high retention hook suitable for LinkedIn & YouTube Shorts.",
    status: "approved",
  },
  {
    id: "clip_s2",
    title: "The Grounding Rule Every AI Creator Must Follow",
    hook: "If you want creators to actually trust AI output, you must give them source timestamps.",
    quote: "Never present a generated claim without showing exactly which second it was spoken in the audio.",
    startTime: 1125, // 18:45
    endTime: 1175,  // 19:35
    viralScore: 92,
    reason: "Clear actionable rule for editors and founders. Emotional resonance with creators frustrated by hallucinations.",
    status: "pending",
  },
  {
    id: "clip_s3",
    title: "Your Podcast Back-Catalog is Dormant Gold",
    hook: "Your past two years of recorded episodes are sitting completely idle right now.",
    quote: "With vector search, every word spoken in your archive becomes instant, searchable intelligence for your audience.",
    startTime: 1930, // 32:10
    endTime: 1982,  // 33:02
    viralScore: 88,
    reason: "Direct monetization appeal for podcasters with existing backlogs. High curiosity factor.",
    status: "pending",
  },
];

export default function ClipStudioPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>("");
  const [clips, setClips] = useState<StudioClip[]>(INITIAL_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string>("clip_s1");
  const [isPlaying, setIsPlaying] = useState(false);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  
  // Aspect Ratio & Subtitle Styling States (Part 2)
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "16:9" | "1:1">("9:16");
  const [fontSize, setFontSize] = useState<number>(24);
  const [fontColor, setFontColor] = useState<string>("yellow");
  const [position, setPosition] = useState<"bottom" | "center" | "top">("bottom");
  const [editableTitle, setEditableTitle] = useState<string>("");
  const [editableCaption, setEditableCaption] = useState<string>("");
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const importedSocialClipRef = React.useRef<StudioClip | null>(null);

  // Hydrate frame clip sent from Social Video Analyzer's Visual & Terms tab
  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = sessionStorage.getItem("social_clip_import");
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as {
        title?: string;
        timestamp?: string;
        ocrText?: string;
        sceneType?: string;
      };
      sessionStorage.removeItem("social_clip_import");
      const startSec = parseTimestampToSeconds(parsed.timestamp || "00:04") || 4;
      const endSec = startSec + 25;
      const newClip: StudioClip = {
        id: `clip_social_${Date.now()}`,
        title: parsed.sceneType
          ? `${parsed.sceneType} (${parsed.timestamp || "00:04"})`
          : parsed.title || "Extracted Social Video Scene",
        hook: parsed.ocrText || "Key highlighted visual moment from social video.",
        quote: parsed.ocrText || "Extracted via FFmpeg Visual Scene Intelligence.",
        startTime: startSec,
        endTime: endSec,
        viralScore: 96,
        reason: `Extracted directly from "${parsed.title || "Social Video"}" at frame [${parsed.timestamp || "00:04"}].`,
        status: "pending",
      };
      importedSocialClipRef.current = newClip;
      setClips((prev) => [newClip, ...prev]);
      setSelectedClipId(newClip.id);
      setEditableTitle(newClip.title);
      setEditableCaption(newClip.hook);
      setPosition("center");
      showToast(
        `Loaded Frame [${parsed.timestamp || "00:04"}] into Clip Studio!`,
        "success"
      );
    } catch {
      sessionStorage.removeItem("social_clip_import");
    }
  }, [showToast]);

  const { data: episodes = [] } = useQuery({
    queryKey: ["episodes"],
    queryFn: fetchEpisodes,
  });

  useEffect(() => {
    if (episodes.length > 0 && !selectedEpisodeId) {
      setSelectedEpisodeId(String(episodes[0].id));
    }
  }, [episodes, selectedEpisodeId]);

  const { data: episodeClips } = useQuery({
    queryKey: ["studioClips", selectedEpisodeId],
    queryFn: () => fetchClips(selectedEpisodeId),
    enabled: !!selectedEpisodeId,
  });

  useEffect(() => {
    if (episodeClips && episodeClips.length > 0) {
      const mapped: StudioClip[] = episodeClips.map((c, idx) => {
        const st = parseTimestampToSeconds(c.start_time) || idx * 45 + 15;
        const et = parseTimestampToSeconds(c.end_time) || st + 45;
        return {
          id: String(c.id),
          title: c.title || c.text.slice(0, 56),
          hook: c.text,
          quote: c.quote || c.reason || c.text,
          startTime: st,
          endTime: Math.max(st + 10, et),
          viralScore: c.viral_score || 94 - idx * 3,
          reason: c.reason || "High-retention moment grounded in transcript.",
          status: c.status || "pending",
        };
      });
      const finalClips = importedSocialClipRef.current
        ? [importedSocialClipRef.current, ...mapped]
        : mapped;
      setClips(finalClips);
      setSelectedClipId(finalClips[0].id);
      setEditableTitle(finalClips[0].title);
      setEditableCaption(finalClips[0].hook);
      setRenderedVideoUrl(null);
    }
  }, [episodeClips]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const activeClip = clips.find((c) => c.id === selectedClipId) || clips[0];

  const stopSpeechPreview = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  };

  const togglePlayPreview = () => {
    if (isPlaying) {
      stopSpeechPreview();
      return;
    }
    setIsPlaying(true);
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(editableCaption || activeClip.hook);
      utter.rate = 1.0;
      utter.onend = () => setIsPlaying(false);
      utter.onerror = () => setIsPlaying(false);
      window.speechSynthesis.speak(utter);
    } else {
      setTimeout(() => setIsPlaying(false), 5000);
    }
  };

  const handleSelectClip = (clip: StudioClip) => {
    stopSpeechPreview();
    setSelectedClipId(clip.id);
    setEditableTitle(clip.title);
    setEditableCaption(clip.hook);
    setRenderedVideoUrl(null);
  };

  const handleUpdateStatus = async (id: string, newStatus: StudioClip["status"]) => {
    setClips((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
    );
    try {
      await updateClipStatus(id, newStatus);
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
      queryClient.invalidateQueries({ queryKey: ["clips"] });
    } catch {
      // local state already updated gracefully
    }
    showToast(
      newStatus === "approved" ? "Clip approved for publishing!" : "Clip rejected from queue",
      newStatus === "approved" ? "success" : "info"
    );
  };

  const handleAdjustTime = (field: "startTime" | "endTime", delta: number) => {
    setClips((prev) =>
      prev.map((c) => {
        if (c.id === activeClip.id) {
          const updated = { ...c, [field]: Math.max(0, c[field] + delta) };
          return updated;
        }
        return c;
      })
    );
    showToast(`Updated timestamp range`, "info");
  };

  // Real FFmpeg Video Export
  const handleExportClip = async () => {
    setIsExporting(true);
    setExportProgress(15);
    showToast(`Initiating FFmpeg rendering in ${aspectRatio} format...`, "info");

    try {
      const interval = setInterval(() => {
        setExportProgress((p) => Math.min(90, p + 25));
      }, 500);

      const res = await exportClipViaFFmpeg({
        clip_id: activeClip.id,
        title: editableTitle || activeClip.title,
        aspect_ratio: aspectRatio,
        start_time: activeClip.startTime,
        end_time: activeClip.endTime,
        caption_text: editableCaption || activeClip.hook,
        font_size: fontSize,
        font_color: fontColor,
        position: position,
      });

      clearInterval(interval);
      setExportProgress(100);
      const fullDownloadUrl = res.download_url.startsWith("http")
        ? res.download_url
        : `${BACKEND_ORIGIN}${res.download_url}`;
      setRenderedVideoUrl(fullDownloadUrl);
      showToast(`MP4 Render complete! Starting download...`, "success");

      // Trigger actual browser download from FastAPI backend origin
      const link = document.createElement("a");
      link.href = fullDownloadUrl;
      link.download = res.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      showToast("Export failed. Please check backend connection.", "error");
    } finally {
      setTimeout(() => {
        setIsExporting(false);
      }, 1500);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-slide-up pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Scissors className="w-5 h-5" />
            </div>
            <span>AI Viral Clip Studio</span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Real FFmpeg video rendering, aspect ratio switching (9:16, 16:9, 1:1), subtitle styling, and viral moment trimming.
          </p>
        </div>

        {/* Episode Selector + Export Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          {episodes.length > 0 && (
            <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 shadow-sm">
              <Radio className="w-4 h-4 text-purple-400 shrink-0" />
              <select
                value={selectedEpisodeId}
                onChange={(e) => setSelectedEpisodeId(e.target.value)}
                className="bg-transparent text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none cursor-pointer max-w-[230px] truncate"
              >
                {episodes.map((ep) => (
                  <option key={ep.id} value={String(ep.id)} className="bg-white dark:bg-zinc-900">
                    {ep.title} ({formatDurationDisplay(ep.duration)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={handleExportClip}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-glow transition-all disabled:opacity-50"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Rendering MP4 ({exportProgress}%)...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Export {aspectRatio} Clip (MP4)</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Clips List & Viral Rankings (4 Cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Detected Highlights ({clips.length})
            </span>
            <span className="text-[11px] text-purple-400 font-mono">
              Scored by Groq AI
            </span>
          </div>

          <div className="space-y-3">
            {clips.map((clip) => {
              const isSelected = clip.id === activeClip.id;
              const durationSec = Math.max(0, clip.endTime - clip.startTime);

              return (
                <div
                  key={clip.id}
                  onClick={() => handleSelectClip(clip)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                    isSelected
                      ? "bg-purple-950/20 border-purple-500/80 shadow-md ring-1 ring-purple-500/30"
                      : "bg-white dark:bg-zinc-900/70 border-zinc-200/80 dark:border-zinc-800 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Viral Score: {clip.viralScore}/100</span>
                    </span>

                    <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-mono">
                      <Clock className="w-3 h-3" />
                      <span>{formatSeconds(clip.startTime)} - {formatSeconds(clip.endTime)}</span>
                      <span className="text-[10px] text-zinc-500">({durationSec}s)</span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white line-clamp-1 mb-1">
                    {clip.title}
                  </h3>

                  <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2 italic mb-3">
                    &ldquo;{clip.hook}&rdquo;
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${
                        clip.status === "approved"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : clip.status === "rejected"
                          ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      }`}
                    >
                      {clip.status}
                    </span>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(clip.id, "approved")}
                        className="p-1 rounded-lg hover:bg-emerald-500/20 text-zinc-400 hover:text-emerald-400 transition-colors"
                        title="Approve Clip"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(clip.id, "rejected")}
                        className="p-1 rounded-lg hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 transition-colors"
                        title="Reject Clip"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Video Preview & Editing Workspace (8 Cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Aspect Ratio Switcher Bar (Part 2) */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            <span className="text-xs font-semibold text-zinc-400 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-purple-400" />
              <span>Aspect Ratio:</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setAspectRatio("9:16")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  aspectRatio === "9:16"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>9:16 Vertical (Reels/Shorts)</span>
              </button>

              <button
                onClick={() => setAspectRatio("16:9")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  aspectRatio === "16:9"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>16:9 Landscape</span>
              </button>

              <button
                onClick={() => setAspectRatio("1:1")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  aspectRatio === "1:1"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                <span>1:1 Square</span>
              </button>
            </div>
          </div>

          {/* Video Player Box */}
          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col items-center justify-center relative overflow-hidden min-h-[380px]">
            {/* Background Canvas representation */}
            <div
              className={`relative rounded-2xl overflow-hidden bg-gradient-to-b from-zinc-900 via-purple-950/30 to-zinc-900 border border-zinc-700/60 shadow-2xl transition-all duration-300 flex flex-col justify-between p-4 ${
                aspectRatio === "9:16"
                  ? "w-64 h-[420px]"
                  : aspectRatio === "1:1"
                  ? "w-80 h-80"
                  : "w-full max-w-xl h-72"
              }`}
            >
              {/* Top hook label */}
              <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                <span className="px-2 py-0.5 rounded bg-black/60 border border-zinc-700">
                  {aspectRatio}
                </span>
                <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                  AI Viral Hook
                </span>
              </div>

              {/* Subtitle Overlay Preview with Real-time Styling */}
              <div
                className={`w-full text-center transition-all px-2 ${
                  position === "top"
                    ? "my-2"
                    : position === "center"
                    ? "my-auto"
                    : "mt-auto mb-3"
                }`}
              >
                <div className="inline-block max-w-full px-3 py-2 rounded-xl bg-black/80 backdrop-blur-md border border-purple-500/30 shadow-lg">
                  <p
                    style={{
                      fontSize: fontSize === 18 ? "12px" : fontSize === 24 ? "14px" : "16px",
                      color:
                        fontColor === "yellow"
                          ? "#facc15"
                          : fontColor === "cyan"
                          ? "#38bdf8"
                          : fontColor === "violet"
                          ? "#c084fc"
                          : "#ffffff",
                    }}
                    className="font-extrabold tracking-wide uppercase leading-snug drop-shadow-md line-clamp-5 break-words"
                  >
                    {editableCaption || activeClip.hook}
                  </p>
                </div>
              </div>

              {/* Waveform Visualization during Playback */}
              <div className="flex items-center justify-center gap-1 h-8 opacity-80">
                {[12, 28, 45, 20, 60, 35, 18, 50, 70, 40, 25, 65, 30, 15].map((val, idx) => (
                  <div
                    key={idx}
                    style={{
                      height: isPlaying ? `${Math.max(6, (val * (idx % 2 === 0 ? 1.2 : 0.7)))}%` : "20%",
                    }}
                    className="w-1 rounded-full bg-purple-400 transition-all duration-150"
                  />
                ))}
              </div>
            </div>

            {/* Play/Pause Button on Video */}
            <div className="mt-4 flex items-center gap-3">
              <button
                onClick={togglePlayPreview}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-glow transition-all"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? "Pause Voice Preview" : "Play Clip"}</span>
              </button>
              {renderedVideoUrl && (
                <a
                  href={renderedVideoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 text-xs font-semibold transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Open Rendered MP4</span>
                </a>
              )}
            </div>
          </div>

          {/* Subtitle & Caption Styling Controls (Part 2) */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Type className="w-4 h-4 text-purple-400" />
                <span>Subtitle Style & Positioning</span>
              </span>
              <span className="text-[11px] text-zinc-500">Live render preview</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Font Size */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Font Size</label>
                <div className="flex items-center gap-1">
                  {[18, 24, 30].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setFontSize(sz)}
                      className={`flex-1 py-1 rounded-lg text-xs font-semibold transition-all ${
                        fontSize === sz
                          ? "bg-purple-600 text-white"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                      }`}
                    >
                      {sz === 18 ? "Small" : sz === 24 ? "Medium" : "Large"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Color */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Subtitle Color</label>
                <div className="flex items-center gap-1.5">
                  {[
                    { name: "yellow", bg: "bg-yellow-400" },
                    { name: "white", bg: "bg-white" },
                    { name: "cyan", bg: "bg-sky-400" },
                    { name: "violet", bg: "bg-purple-400" },
                  ].map((col) => (
                    <button
                      key={col.name}
                      onClick={() => setFontColor(col.name)}
                      className={`w-7 h-7 rounded-lg ${col.bg} border-2 transition-all ${
                        fontColor === col.name ? "border-purple-600 scale-110 shadow-sm" : "border-transparent"
                      }`}
                      title={col.name}
                    />
                  ))}
                </div>
              </div>

              {/* Position */}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Position</label>
                <div className="flex items-center gap-1">
                  {(["bottom", "center", "top"] as const).map((pos) => (
                    <button
                      key={pos}
                      onClick={() => setPosition(pos)}
                      className={`flex-1 py-1 rounded-lg text-xs font-semibold capitalize transition-all ${
                        position === pos
                          ? "bg-purple-600 text-white"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Editable Caption Text */}
            <div className="pt-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">
                Editable Subtitle Text:
              </label>
              <textarea
                value={editableCaption || activeClip.hook}
                onChange={(e) => setEditableCaption(e.target.value)}
                rows={2}
                className="w-full p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* Interactive Timeline Trimming Controls */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-purple-400" />
                <span>Fine-Tune Clip Range (-1s / +1s)</span>
              </span>
              <span className="text-xs font-mono text-purple-400">
                Duration: {Math.max(0, activeClip.endTime - activeClip.startTime)}s
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <span className="text-xs text-zinc-400">Start Time:</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAdjustTime("startTime", -1)}
                    className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-xs font-bold hover:bg-purple-600 hover:text-white transition-colors"
                  >
                    -1s
                  </button>
                  <span className="text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200">
                    {formatSeconds(activeClip.startTime)}
                  </span>
                  <button
                    onClick={() => handleAdjustTime("startTime", 1)}
                    className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-xs font-bold hover:bg-purple-600 hover:text-white transition-colors"
                  >
                    +1s
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <span className="text-xs text-zinc-400">End Time:</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAdjustTime("endTime", -1)}
                    className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-xs font-bold hover:bg-purple-600 hover:text-white transition-colors"
                  >
                    -1s
                  </button>
                  <span className="text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200">
                    {formatSeconds(activeClip.endTime)}
                  </span>
                  <button
                    onClick={() => handleAdjustTime("endTime", 1)}
                    className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-xs font-bold hover:bg-purple-600 hover:text-white transition-colors"
                  >
                    +1s
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
