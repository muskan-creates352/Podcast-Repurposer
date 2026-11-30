"use client";

import React from "react";

interface FormattedTextProps {
  text: string;
  className?: string;
}

function renderInlineFormatting(line: string): React.ReactNode[] {
  // Split by **bold** and [MM:SS] timestamp tokens
  const parts = line.split(/(\*\*[^*]+\*\*|\[\d{1,2}:\d{2}(?:\s*-\s*\d{1,2}:\d{2})?\])/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-zinc-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^\[\d{1,2}:\d{2}(?:\s*-\s*\d{1,2}:\d{2})?\]$/.test(part)) {
      return (
        <span
          key={idx}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-purple-500/15 text-purple-600 dark:text-purple-300 font-mono text-[11px] font-semibold border border-purple-500/25"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function FormattedText({ text, className = "" }: FormattedTextProps) {
  if (!text) return null;
  const lines = text.split("\n");

  return (
    <div className={`space-y-2 ${className}`}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trimEnd();
        const trimmed = line.trim();

        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }

        if (/^---+$/.test(trimmed)) {
          return <hr key={idx} className="border-zinc-200 dark:border-zinc-800 my-3" />;
        }

        if (trimmed.startsWith("#### ")) {
          return (
            <h5
              key={idx}
              className="text-xs sm:text-sm font-bold text-purple-600 dark:text-purple-300 pt-2 tracking-tight"
            >
              {renderInlineFormatting(trimmed.slice(5))}
            </h5>
          );
        }

        if (trimmed.startsWith("### ")) {
          return (
            <h4
              key={idx}
              className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white pt-1 tracking-tight"
            >
              {renderInlineFormatting(trimmed.slice(4))}
            </h4>
          );
        }

        if (trimmed.startsWith("## ")) {
          return (
            <h3
              key={idx}
              className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white pt-2 tracking-tight"
            >
              {renderInlineFormatting(trimmed.slice(3))}
            </h3>
          );
        }

        if (trimmed.startsWith("# ") && !trimmed.startsWith("#AI") && !trimmed.startsWith("#Podcast") && !trimmed.startsWith("#Creator") && !trimmed.startsWith("#Shorts") && !trimmed.startsWith("#Video")) {
          return (
            <h2
              key={idx}
              className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white pb-1 tracking-tight"
            >
              {renderInlineFormatting(trimmed.slice(2))}
            </h2>
          );
        }

        if (/^[-•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-purple-500 font-bold mt-0.5">•</span>
              <span className="flex-1 leading-relaxed">
                {renderInlineFormatting(trimmed.replace(/^[-•]\s+/, ""))}
              </span>
            </div>
          );
        }

        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineFormatting(line)}
          </p>
        );
      })}
    </div>
  );
}
