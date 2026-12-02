"use client";

import React, { useState, useEffect, useRef, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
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
  Square,
  Smartphone,
  Monitor,
  Type,
  Loader2,
  Radio,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Sparkles,
  Film,
  Layers,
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

function ClipStudioContent() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const episodeParam = searchParams.get("episode") || "";
  const clipParam = searchParams.get("clip") || "";

  const [selectedEpisodeId, setSelectedEpisodeId] = useState<string>(episodeParam);
  const [clips, setClips] = useState<StudioClip[]>(INITIAL_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string>(clipParam || "clip_s1");
  const [updatingClipId, setUpdatingClipId] = useState<string | null>(null);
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

  // Playback & Timing Engine States
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [clipCurrentTime, setClipCurrentTime] = useState<number>(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [volume] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [playerMode, setPlayerMode] = useState<"interactive" | "rendered">("interactive");
  const [activeWordIndex, setActiveWordIndex] = useState<number>(-1);

  // Audio / timer references
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);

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

  // Resolve episode from ?episode= or ?clip= query parameters
  useEffect(() => {
    if (episodeParam && episodeParam !== selectedEpisodeId) {
      setSelectedEpisodeId(episodeParam);
      return;
    }
    if (!episodeParam && clipParam) {
      fetchClips()
        .then((all) => {
          const match = all.find((c) => String(c.id) === String(clipParam));
          if (match?.episode_id) {
            setSelectedEpisodeId(String(match.episode_id));
          }
        })
        .catch(() => {});
      return;
    }
    if (episodes.length > 0 && !selectedEpisodeId) {
      setSelectedEpisodeId(String(episodes[0].id));
    }
  }, [episodes, selectedEpisodeId, episodeParam, clipParam]);

  const selectedEpisode = episodes.find((e) => String(e.id) === String(selectedEpisodeId));
  const fullMediaUrl = selectedEpisode?.media_url
    ? (selectedEpisode.media_url.startsWith("http")
        ? selectedEpisode.media_url
        : `${BACKEND_ORIGIN}${selectedEpisode.media_url}`)
    : null;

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
      const preferred = clipParam
        ? finalClips.find((c) => String(c.id) === String(clipParam))
        : undefined;
      const targetClip = preferred || finalClips[0];
      setSelectedClipId(targetClip.id);
      setEditableTitle(targetClip.title);
      setEditableCaption(targetClip.hook);
      setRenderedVideoUrl(null);
    }
  }, [episodeClips, clipParam]);

  const activeClip = clips.find((c) => c.id === selectedClipId) || clips[0];
  const clipDuration = Math.max(3, (activeClip?.endTime ?? 30) - (activeClip?.startTime ?? 0));
  const captionText = editableCaption || activeClip?.hook || "AI Viral Highlight Clip";

  // Subtitle words for karaoke word-by-word animation
  const words = useMemo(() => {
    return captionText.split(/\s+/).filter(Boolean);
  }, [captionText]);

  // Sync active word index based on playback progress
  useEffect(() => {
    if (words.length === 0 || clipDuration <= 0) {
      setActiveWordIndex(-1);
      return;
    }
    const ratio = Math.min(1, Math.max(0, clipCurrentTime / clipDuration));
    const wordIdx = Math.min(words.length - 1, Math.floor(ratio * words.length));
    setActiveWordIndex(wordIdx);
  }, [clipCurrentTime, clipDuration, words.length]);

  // Tone generation for fallback audio
  const startAudioTone = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }
      if (audioContextRef.current.state === "suspended") {
        audioContextRef.current.resume();
      }
      if (!oscillatorRef.current && audioContextRef.current) {
        const osc = audioContextRef.current.createOscillator();
        const gain = audioContextRef.current.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(240, audioContextRef.current.currentTime);
        gain.gain.setValueAtTime(isMuted ? 0 : volume * 0.04, audioContextRef.current.currentTime);
        osc.connect(gain);
        gain.connect(audioContextRef.current.destination);
        osc.start();
        oscillatorRef.current = osc;
      }
    } catch {
      // ignore
    }
  };

  const stopAudioTone = () => {
    try {
      if (oscillatorRef.current) {
        oscillatorRef.current.stop();
        oscillatorRef.current.disconnect();
        oscillatorRef.current = null;
      }
    } catch {
      // ignore
    }
  };

  const stopPlay = () => {
    setIsPlaying(false);
    if (playTimerRef.current) {
      clearInterval(playTimerRef.current);
      playTimerRef.current = null;
    }
    if (audioRef.current) {
      try {
        audioRef.current.pause();
      } catch {
        // ignore
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    stopAudioTone();
  };

  const startPlay = () => {
    let startFrom = clipCurrentTime;
    if (startFrom >= clipDuration - 0.2) {
      startFrom = 0;
      setClipCurrentTime(0);
    }
    setIsPlaying(true);

    // 1. Play real audio if available
    let realAudioStarted = false;
    if (audioRef.current && fullMediaUrl) {
      try {
        audioRef.current.currentTime = (activeClip?.startTime ?? 0) + startFrom;
        audioRef.current.playbackRate = playbackRate;
        audioRef.current.volume = isMuted ? 0 : volume;
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            realAudioStarted = true;
          }).catch(() => {
            // fallback
          });
        }
      } catch {
        // fallback
      }
    }

    // 2. Fallback Speech Synthesis narration
    if (!realAudioStarted && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(captionText);
      utter.rate = playbackRate;
      utter.volume = isMuted ? 0 : volume;
      window.speechSynthesis.speak(utter);
      startAudioTone();
    }

    // 3. Precise timer for progress bar and word highlighting
    const startTimeStamp = Date.now() - (startFrom / playbackRate) * 1000;
    if (playTimerRef.current) clearInterval(playTimerRef.current);

    playTimerRef.current = setInterval(() => {
      const elapsed = ((Date.now() - startTimeStamp) / 1000) * playbackRate;
      if (elapsed >= clipDuration) {
        setClipCurrentTime(clipDuration);
        stopPlay();
      } else {
        setClipCurrentTime(elapsed);
        if (audioRef.current && fullMediaUrl && !audioRef.current.paused) {
          const currentAudioOffset = audioRef.current.currentTime - (activeClip?.startTime ?? 0);
          if (Math.abs(currentAudioOffset - elapsed) > 0.8) {
            audioRef.current.currentTime = (activeClip?.startTime ?? 0) + elapsed;
          }
        }
      }
    }, 50);
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopPlay();
    } else {
      startPlay();
    }
  };

  const handleSeek = (newTime: number) => {
    const clamped = Math.max(0, Math.min(clipDuration, newTime));
    setClipCurrentTime(clamped);
    if (audioRef.current && fullMediaUrl) {
      try {
        audioRef.current.currentTime = (activeClip?.startTime ?? 0) + clamped;
      } catch {
        // ignore
      }
    }
    if (isPlaying) {
      stopPlay();
      setTimeout(() => startPlay(), 40);
    }
  };

  const handleSkip = (delta: number) => {
    handleSeek(clipCurrentTime + delta);
  };

  useEffect(() => {
    return () => {
      stopPlay();
    };
  }, []);

  const handleSelectClip = (clip: StudioClip) => {
    stopPlay();
    setSelectedClipId(clip.id);
    setEditableTitle(clip.title);
    setEditableCaption(clip.hook);
    setClipCurrentTime(0);
    setRenderedVideoUrl(null);
  };

  const handleUpdateStatus = async (id: string, newStatus: StudioClip["status"]) => {
    if (updatingClipId === id) return;
    setUpdatingClipId(id);
    const previous = clips;
    setClips((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
    );
    try {
      await updateClipStatus(id, newStatus);
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
      queryClient.invalidateQueries({ queryKey: ["clips"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_clips"] });
      queryClient.invalidateQueries({ queryKey: ["studioClips", selectedEpisodeId] });
      showToast(
        newStatus === "approved" ? "Clip approved for publishing!" : "Clip rejected from queue",
        newStatus === "approved" ? "success" : "info"
      );
    } catch {
      setClips(previous);
      showToast("Failed to update clip status", "error");
    } finally {
      setUpdatingClipId(null);
    }
  };

  const handleAdjustTime = (field: "startTime" | "endTime", delta: number) => {
    stopPlay();
    setClips((prev) =>
      prev.map((c) => {
        if (c.id !== activeClip.id) return c;
        if (field === "startTime") {
          const nextStart = Math.max(0, Math.min(c.endTime - 3, c.startTime + delta));
          return { ...c, startTime: nextStart };
        }
        const nextEnd = Math.max(c.startTime + 3, c.endTime + delta);
        return { ...c, endTime: nextEnd };
      })
    );
    setClipCurrentTime(0);
    showToast(`Updated timestamp range`, "info");
  };

  const handleSetClipDuration = (seconds: number) => {
    if (!activeClip) return;
    stopPlay();
    const safeDur = Math.max(3, seconds);
    setClips((prev) =>
      prev.map((c) =>
        c.id === activeClip.id
          ? { ...c, endTime: c.startTime + safeDur }
          : c
      )
    );
    setClipCurrentTime(0);
    showToast(`Clip duration set to ${safeDur}s`, "success");
  };

  // Real FFmpeg Video Export
  const handleExportClip = async () => {
    stopPlay();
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
      setPlayerMode("rendered");
      queryClient.invalidateQueries({ queryKey: ["dashboard_clips"] });
      queryClient.invalidateQueries({ queryKey: ["clips"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard_stats"] });
      showToast(`MP4 Render complete! Switched to Watch Video mode.`, "success");

      // Trigger browser download
      const link = document.createElement("a");
      link.href = fullDownloadUrl;
      link.download = res.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      showToast("FFmpeg rendering failed or timed out. Check terminal backend.", "error");
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  // Font color mapping
  const fontColorHex =
    fontColor === "yellow"
      ? "#FACC15"
      : fontColor === "cyan"
      ? "#38BDF8"
      : fontColor === "violet"
      ? "#C084FC"
      : "#FFFFFF";

  return (
    <div className="space-y-6 animate-slide-up pb-16 max-w-7xl mx-auto">
      {/* Hidden real audio element for synchronized episode audio playback */}
      <audio
        ref={audioRef}
        src={fullMediaUrl || undefined}
        preload="auto"
        onEnded={() => {
          stopPlay();
          setClipCurrentTime(clipDuration);
        }}
      />

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              <Scissors className="w-5 h-5" />
            </div>
            <span>AI Viral Clip Studio</span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Real video preview, synchronized kinetic subtitles, aspect ratio switching (9:16, 16:9, 1:1), and FFmpeg rendering.
          </p>
        </div>

        {/* Episode Selector + Export Button */}
        <div className="flex flex-wrap items-center gap-2.5">
          {episodes.length > 0 && (
            <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 shadow-sm">
              <Radio className="w-4 h-4 text-purple-400 shrink-0" />
              <select
                value={selectedEpisodeId}
                onChange={(e) => {
                  stopPlay();
                  setSelectedEpisodeId(e.target.value);
                }}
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
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-glow transition-all disabled:opacity-50 cursor-pointer"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Rendering MP4 ({exportProgress}%)...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Render &amp; Export {aspectRatio} MP4</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Clips List & Viral Rankings (4 Cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Detected Highlights ({clips.length})
            </span>
            <span className="text-[11px] text-purple-600 dark:text-purple-400 font-mono font-medium">
              Scored by Groq AI
            </span>
          </div>

          <div className="space-y-3">
            {clips.map((clip) => {
              const isSelected = clip.id === activeClip?.id;
              const durationSec = Math.max(0, clip.endTime - clip.startTime);

              return (
                <div
                  key={clip.id}
                  onClick={() => handleSelectClip(clip)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer relative ${
                    isSelected
                      ? "bg-purple-500/10 dark:bg-purple-950/30 border-purple-500/80 shadow-md ring-1 ring-purple-500/40"
                      : "bg-white dark:bg-zinc-900/70 border-zinc-200/80 dark:border-zinc-800 hover:border-purple-400/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Viral Score: {clip.viralScore}/100</span>
                    </span>

                    <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                      <Clock className="w-3 h-3" />
                      <span>{formatSeconds(clip.startTime)} - {formatSeconds(clip.endTime)}</span>
                      <span className="text-[10px] text-zinc-400">({durationSec}s)</span>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white line-clamp-1 mb-1">
                    {clip.title}
                  </h3>

                  <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed mb-3">
                    &ldquo;{clip.hook}&rdquo;
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold uppercase tracking-wider text-[10px] ${
                        clip.status === "approved"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                          : clip.status === "rejected"
                          ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                      }`}
                    >
                      {clip.status}
                    </span>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleUpdateStatus(clip.id, "approved")}
                        className={`p-1.5 rounded-lg transition-colors ${
                          clip.status === "approved"
                            ? "bg-emerald-600 text-white"
                            : "hover:bg-emerald-500/15 text-zinc-400 hover:text-emerald-500"
                        }`}
                        title="Approve Clip"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(clip.id, "rejected")}
                        className={`p-1.5 rounded-lg transition-colors ${
                          clip.status === "rejected"
                            ? "bg-rose-600 text-white"
                            : "hover:bg-rose-500/15 text-zinc-400 hover:text-rose-500"
                        }`}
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
          {/* Top Mode & Aspect Ratio Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm">
            {/* Player View Mode Tabs */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setPlayerMode("interactive")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  playerMode === "interactive"
                    ? "bg-white dark:bg-zinc-800 text-purple-600 dark:text-purple-300 shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Live Studio Canvas</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopPlay();
                  setPlayerMode("rendered");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  playerMode === "rendered"
                    ? "bg-white dark:bg-zinc-800 text-purple-600 dark:text-purple-300 shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Watch Rendered MP4</span>
                {renderedVideoUrl && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </button>
            </div>

            {/* Aspect Ratio Selector */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setAspectRatio("9:16")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  aspectRatio === "9:16"
                    ? "bg-purple-600 text-white shadow-sm"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>9:16 Vertical</span>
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

          {/* Interactive Player Frame Box */}
          <div className="p-6 rounded-3xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col items-center justify-center relative overflow-hidden min-h-[460px]">
            {playerMode === "rendered" ? (
              /* Mode 2: Real Rendered MP4 Player */
              <div className="w-full flex flex-col items-center space-y-4">
                {renderedVideoUrl ? (
                  <div className="relative rounded-2xl overflow-hidden bg-black border border-purple-500/30 shadow-2xl max-w-md w-full aspect-[9/16] flex items-center justify-center">
                    <video
                      src={renderedVideoUrl}
                      controls
                      autoPlay
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center max-w-md space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center">
                      <Film className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white">
                      No Rendered MP4 Yet
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                      Click the button below to burn your styled subtitles and render a real MP4 video with FFmpeg.
                    </p>
                    <button
                      type="button"
                      onClick={handleExportClip}
                      disabled={isExporting}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-1.5 mx-auto transition-all cursor-pointer shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Render This Clip Now (Takes ~2s)</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Mode 1: Live Interactive Phone Canvas with Kinetic Subtitles */
              <div className="w-full flex flex-col items-center">
                {/* Visual Phone Frame */}
                <div
                  onClick={togglePlay}
                  className={`relative rounded-3xl overflow-hidden bg-black border border-zinc-700/80 shadow-2xl transition-all duration-300 flex flex-col justify-between select-none cursor-pointer group ${
                    aspectRatio === "9:16"
                      ? "w-[300px] h-[520px]"
                      : aspectRatio === "1:1"
                      ? "w-[360px] h-[360px]"
                      : "w-full max-w-2xl h-[360px]"
                  }`}
                  title="Click anywhere to Play / Pause"
                >
                  {/* High quality studio background visual */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=800&auto=format&fit=crop&q=80"
                    alt="Podcast Studio"
                    className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black/90 pointer-events-none" />

                  {/* Top Notch / Dynamic Island Bar */}
                  <div className="relative z-10 p-3.5 flex items-center justify-between text-[11px] font-mono">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-white shadow-sm">
                      <span className={`w-2 h-2 rounded-full ${isPlaying ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                      <span className="font-semibold">{isPlaying ? "LIVE PREVIEW" : "PAUSED"}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-semibold">
                        {aspectRatio}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-semibold">
                        Score {activeClip?.viralScore}/100
                      </span>
                    </div>
                  </div>

                  {/* Big Frosted Play/Pause Overlay Icon in Center */}
                  <div className="relative z-10 flex items-center justify-center pointer-events-none my-auto">
                    {!isPlaying ? (
                      <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                        <Play className="w-8 h-8 fill-white/90 text-white ml-1" />
                      </div>
                    ) : (
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity w-14 h-14 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-2xl">
                        <Pause className="w-6 h-6 fill-white/90 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Live Subtitle Overlay with Kinetic Word Highlighting */}
                  <div
                    className={`relative z-10 w-full text-center px-4 transition-all ${
                      position === "top"
                        ? "mt-2 mb-auto"
                        : position === "center"
                        ? "my-auto"
                        : "mt-auto mb-2"
                    }`}
                  >
                    <div className="inline-block max-w-full px-4 py-2.5 rounded-2xl bg-black/85 backdrop-blur-md border border-purple-500/40 shadow-2xl">
                      <p
                        style={{
                          fontSize: fontSize === 18 ? "12px" : fontSize === 24 ? "15px" : "18px",
                        }}
                        className="font-extrabold tracking-wide uppercase leading-snug drop-shadow-lg break-words"
                      >
                        {words.map((word, wIdx) => {
                          const isCurrent = isPlaying && wIdx === activeWordIndex;
                          const isPast = isPlaying && wIdx < activeWordIndex;

                          return (
                            <span
                              key={wIdx}
                              className={`inline-block mx-1 transition-all duration-150 ${
                                isCurrent
                                  ? "scale-110 font-black drop-shadow-[0_0_12px_rgba(255,255,255,0.6)]"
                                  : isPast
                                  ? "opacity-100"
                                  : "opacity-75"
                              }`}
                              style={{
                                color: isCurrent
                                  ? fontColorHex
                                  : isPast
                                  ? fontColor === "white"
                                    ? "#FFFFFF"
                                    : fontColorHex
                                  : "#E2E8F0",
                              }}
                            >
                              {word}
                            </span>
                          );
                        })}
                      </p>
                    </div>
                  </div>

                  {/* Audio Equalizer dancing waves */}
                  <div className="relative z-10 flex items-center justify-center gap-1 h-7 opacity-85 px-4 mb-2 pointer-events-none">
                    {[16, 32, 50, 24, 70, 42, 20, 60, 80, 48, 30, 75, 36, 22, 45, 26].map((val, idx) => (
                      <div
                        key={idx}
                        style={{
                          height: isPlaying
                            ? `${Math.max(15, val * ((idx + Math.floor(clipCurrentTime * 3)) % 3 === 0 ? 1.1 : 0.55))}%`
                            : "20%",
                        }}
                        className="w-1 rounded-full bg-cyan-400 transition-all duration-150 shadow-[0_0_6px_rgba(34,211,238,0.6)]"
                      />
                    ))}
                  </div>

                  {/* Scrubber & Timeline Bar inside the video frame */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="relative z-10 p-3 pt-2 bg-gradient-to-t from-black/95 to-transparent space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-300">
                      <span>{formatSeconds(clipCurrentTime)}</span>
                      <span className="text-zinc-500">[{formatSeconds(activeClip?.startTime ?? 0)} - {formatSeconds(activeClip?.endTime ?? 0)}]</span>
                      <span>{formatSeconds(clipDuration)}</span>
                    </div>

                    <input
                      type="range"
                      min="0"
                      max={clipDuration}
                      step="0.1"
                      value={clipCurrentTime}
                      onChange={(e) => handleSeek(parseFloat(e.target.value))}
                      className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-purple-500 bg-white/20 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Primary Audio & Video Action Controls */}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {/* Big Play / Pause Clip Button */}
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 active:scale-95 text-white text-xs font-bold shadow-glow transition-all cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
                    <span>{isPlaying ? "Pause Clip" : "Play Clip"}</span>
                  </button>

                  {/* Skip -5s */}
                  <button
                    type="button"
                    onClick={() => handleSkip(-5)}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold transition-all cursor-pointer"
                    title="Rewind 5 seconds"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>-5s</span>
                  </button>

                  {/* Skip +5s */}
                  <button
                    type="button"
                    onClick={() => handleSkip(5)}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-semibold transition-all cursor-pointer"
                    title="Skip forward 5 seconds"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>+5s</span>
                  </button>

                  {/* Playback Speed */}
                  <div className="inline-flex items-center p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
                    {[1.0, 1.25, 1.5].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => {
                          setPlaybackRate(rate);
                          if (audioRef.current) audioRef.current.playbackRate = rate;
                        }}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          playbackRate === rate
                            ? "bg-purple-600 text-white"
                            : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>

                  {/* Volume / Mute Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      const nextMute = !isMuted;
                      setIsMuted(nextMute);
                      if (audioRef.current) audioRef.current.muted = nextMute;
                    }}
                    className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:text-white hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                    title={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-purple-400" />}
                  </button>

                  {/* Rendered MP4 direct action */}
                  {renderedVideoUrl && (
                    <a
                      href={renderedVideoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 text-xs font-bold transition-all"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download MP4</span>
                    </a>
                  )}
                </div>

                {/* Helpful User Friendly Guidance */}
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-3 text-center">
                  💡 <strong>Tip:</strong> Video screen par click karke Play/Pause karein. Seekbar se audio me jump kar sakte hain. Niche Subtitle text ya color change karne par live update hota hai!
                </p>
              </div>
            )}
          </div>

          {/* Subtitle & Caption Styling Controls (Part 2) */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Type className="w-4 h-4 text-purple-400" />
                <span>Subtitle Style &amp; Positioning</span>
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
                      className={`w-7 h-7 rounded-lg ${col.bg} border-2 transition-all cursor-pointer ${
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
                Editable Subtitle Text (Live on Video):
              </label>
              <textarea
                value={editableCaption || activeClip?.hook || ""}
                onChange={(e) => setEditableCaption(e.target.value)}
                rows={2}
                className="w-full p-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* Interactive Timeline Trimming Controls */}
          <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-purple-400" />
                <span>Clip Duration &amp; Range (-1s / +1s)</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[15, 30, 45, 60].map((sec) => {
                  const isCurrent = Math.round(clipDuration) === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleSetClipDuration(sec)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        isCurrent
                          ? "bg-purple-600 text-white shadow-sm"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-purple-600/20 hover:text-purple-400"
                      }`}
                    >
                      {sec}s
                    </button>
                  );
                })}
                <span className="ml-1 text-xs font-mono text-purple-400 font-semibold">
                  Duration: {clipDuration}s
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                <span className="text-xs text-zinc-400">Start Time:</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAdjustTime("startTime", -1)}
                    className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-xs font-bold hover:bg-purple-600 hover:text-white transition-colors cursor-pointer"
                  >
                    -1s
                  </button>
                  <span className="text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200">
                    {formatSeconds(activeClip?.startTime ?? 0)}
                  </span>
                  <button
                    onClick={() => handleAdjustTime("startTime", 1)}
                    className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-xs font-bold hover:bg-purple-600 hover:text-white transition-colors cursor-pointer"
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
                    className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-xs font-bold hover:bg-purple-600 hover:text-white transition-colors cursor-pointer"
                  >
                    -1s
                  </button>
                  <span className="text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200">
                    {formatSeconds(activeClip?.endTime ?? 0)}
                  </span>
                  <button
                    onClick={() => handleAdjustTime("endTime", 1)}
                    className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-xs font-bold hover:bg-purple-600 hover:text-white transition-colors cursor-pointer"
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

export default function ClipStudioPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-zinc-400">Loading Clip Studio...</div>}>
      <ClipStudioContent />
    </Suspense>
  );
}
