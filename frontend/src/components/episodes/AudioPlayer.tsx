"use client";

import React, { useRef, useState, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Headphones,
  Video,
  Eye,
  EyeOff,
} from "lucide-react";
import { formatSeconds } from "@/lib/utils";

interface AudioPlayerProps {
  episodeTitle: string;
  durationInSeconds: number;
  currentTime: number;
  onTimeUpdate: React.Dispatch<React.SetStateAction<number>>;
  onSeek: (time: number) => void;
  mediaUrl?: string;
}

export function AudioPlayer({
  episodeTitle,
  durationInSeconds,
  currentTime,
  onTimeUpdate,
  onSeek,
  mediaUrl,
}: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [volume, setVolume] = useState<number>(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [realMediaReady, setRealMediaReady] = useState(false);
  const [realDuration, setRealDuration] = useState<number | null>(null);
  const [showVideo, setShowVideo] = useState(true);

  const mediaElementRef = useRef<HTMLMediaElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastTickTimeRef = useRef<number>(0);

  const isVideoFile = Boolean(
    mediaUrl && /\.(mp4|mov|webm|mkv)(\?|$)/i.test(mediaUrl)
  );
  const effectiveDuration =
    realDuration && realDuration > 1 ? realDuration : durationInSeconds;

  // Reset media state when URL changes
  useEffect(() => {
    setIsPlaying(false);
    setRealMediaReady(false);
    setRealDuration(null);
  }, [mediaUrl]);

  // Sync volume & playback rate to real HTML5 media element
  useEffect(() => {
    if (mediaElementRef.current) {
      mediaElementRef.current.volume = isMuted ? 0 : volume;
      mediaElementRef.current.playbackRate = playbackRate;
    }
  }, [volume, isMuted, playbackRate]);

  // Sync external seek (from transcript/clip/chapter click) into HTML5 media element
  useEffect(() => {
    if (realMediaReady && mediaElementRef.current) {
      if (Math.abs(mediaElementRef.current.currentTime - currentTime) > 0.8) {
        mediaElementRef.current.currentTime = Math.min(
          currentTime,
          mediaElementRef.current.duration || currentTime
        );
      }
    }
  }, [currentTime, realMediaReady]);

  // Play/pause handler for real media OR silent visual timeline when external (e.g. YouTube)
  useEffect(() => {
    if (realMediaReady && mediaElementRef.current) {
      if (isPlaying) {
        mediaElementRef.current.play().catch(() => {
          setIsPlaying(false);
        });
      } else {
        mediaElementRef.current.pause();
      }
      return;
    }

    if (!isPlaying) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      return;
    }

    lastTickTimeRef.current = performance.now();
    const tick = () => {
      const now = performance.now();
      const delta = (now - lastTickTimeRef.current) / 1000;
      lastTickTimeRef.current = now;

      onTimeUpdate((prev) => {
        const next = prev + delta * playbackRate;
        if (next >= effectiveDuration) {
          setIsPlaying(false);
          return effectiveDuration;
        }
        return next;
      });

      animationFrameRef.current = requestAnimationFrame(tick);
    };
    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, playbackRate, effectiveDuration, onTimeUpdate, realMediaReady]);

  const togglePlay = () => {
    setIsPlaying((prev) => !prev);
  };

  const skipForward = () => {
    const nextTime = Math.min(currentTime + 10, effectiveDuration);
    if (realMediaReady && mediaElementRef.current) {
      mediaElementRef.current.currentTime = nextTime;
    }
    onSeek(nextTime);
  };

  const skipBackward = () => {
    const nextTime = Math.max(currentTime - 10, 0);
    if (realMediaReady && mediaElementRef.current) {
      mediaElementRef.current.currentTime = nextTime;
    }
    onSeek(nextTime);
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    if (realMediaReady && mediaElementRef.current) {
      mediaElementRef.current.currentTime = newTime;
    }
    onSeek(newTime);
  };

  const handleSpeedToggle = () => {
    const speeds = [1, 1.25, 1.5, 2];
    const currentIndex = speeds.indexOf(playbackRate);
    setPlaybackRate(speeds[(currentIndex + 1) % speeds.length]);
  };

  return (
    <div className="bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-zinc-800/80 rounded-2xl p-4 shadow-md sticky top-20 z-10 backdrop-blur-md space-y-3">
      {/* Real HTML5 Video or Audio Element */}
      {mediaUrl && isVideoFile && (
        <div className={showVideo ? "rounded-xl overflow-hidden bg-black border border-zinc-800 max-h-64 flex justify-center" : "hidden"}>
          <video
            ref={(el) => {
              mediaElementRef.current = el;
            }}
            src={mediaUrl}
            preload="metadata"
            playsInline
            onClick={togglePlay}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (d && isFinite(d) && d > 1) {
                setRealDuration(d);
                setRealMediaReady(true);
              }
            }}
            onTimeUpdate={(e) => {
              if (realMediaReady) {
                onTimeUpdate(e.currentTarget.currentTime);
              }
            }}
            onEnded={() => setIsPlaying(false)}
            onError={() => setRealMediaReady(false)}
            className="max-h-64 w-auto object-contain cursor-pointer"
          />
        </div>
      )}

      {mediaUrl && !isVideoFile && (
        <audio
          ref={(el) => {
            mediaElementRef.current = el;
          }}
          src={mediaUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (d && isFinite(d) && d > 1) {
              setRealDuration(d);
              setRealMediaReady(true);
            }
          }}
          onTimeUpdate={(e) => {
            if (realMediaReady) {
              onTimeUpdate(e.currentTarget.currentTime);
            }
          }}
          onEnded={() => setIsPlaying(false)}
          onError={() => setRealMediaReady(false)}
          className="hidden"
        />
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-brand-500/10 text-brand-500 shrink-0">
            {isVideoFile ? (
              <Video className="w-4 h-4" />
            ) : (
              <Headphones className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {episodeTitle}
            </h4>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {realMediaReady
                ? "Click any transcript line, clip, or chapter to jump here"
                : mediaUrl
                ? "Loading media..."
                : "Timestamp Navigator • Click any transcript line or clip to jump"}
            </p>
          </div>
        </div>

        {/* Playback rate, Video toggle & Volume controls */}
        <div className="flex items-center gap-2.5">
          {isVideoFile && (
            <button
              type="button"
              onClick={() => setShowVideo((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:bg-brand-500 hover:text-white transition-colors"
              title={showVideo ? "Hide video preview" : "Show video preview"}
            >
              {showVideo ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{showVideo ? "Hide Video" : "Show Video"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSpeedToggle}
            className="px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-[11px] font-mono font-medium text-zinc-700 dark:text-zinc-300 hover:bg-brand-500 hover:text-white transition-colors"
            title="Change playback speed"
          >
            {playbackRate}x
          </button>

          <div className="flex items-center gap-1.5 text-zinc-400">
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="p-1 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-16 h-1 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
            />
          </div>
        </div>
      </div>

      {/* Main Scrubber Slider */}
      <div className="space-y-1">
        <input
          type="range"
          min="0"
          max={effectiveDuration || 100}
          step="0.5"
          value={Math.min(currentTime, effectiveDuration || 100)}
          onChange={handleSliderChange}
          className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-brand-500 focus:outline-none"
        />
        <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
          <span>{formatSeconds(currentTime)}</span>
          <span>{formatSeconds(effectiveDuration)}</span>
        </div>
      </div>

      {/* Central transport buttons */}
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={skipBackward}
          className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          title="Back 10 seconds"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={togglePlay}
          className="w-9 h-9 rounded-full bg-brand-600 hover:bg-brand-500 text-white flex items-center justify-center shadow-glow transition-all"
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={skipForward}
          className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          title="Forward 10 seconds"
        >
          <RotateCw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
