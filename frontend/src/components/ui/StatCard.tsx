import React from "react";
import Link from "next/link";
import { TrendingUp, ArrowUpRight } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: string;
  tooltip?: string;
  icon: React.ReactNode;
  variant?: "default" | "brand" | "amber" | "emerald";
  href?: string;
  onClick?: () => void;
}

export function StatCard({
  title,
  value,
  subtitle,
  trend,
  tooltip,
  icon,
  variant = "default",
  href,
  onClick,
}: StatCardProps) {
  const iconBgClasses = {
    default: "bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300",
    brand: "bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
    emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
  };

  const cardContent = (
    <div
      title={tooltip}
      className="h-full relative group bg-white dark:bg-[#171E35] border border-zinc-200/80 dark:border-white/[0.08] rounded-2xl p-5 shadow-sm hover:border-brand-500/50 dark:hover:border-brand-500/50 transition-all duration-200 flex flex-col justify-between"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-[11px] font-semibold text-zinc-500 dark:text-[#A1AEC4] uppercase tracking-wider truncate group-hover:text-brand-500 dark:group-hover:text-brand-400 transition-colors">
              {title}
            </p>
            {href && (
              <ArrowUpRight className="w-3.5 h-3.5 text-brand-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            )}
          </div>
          <div className="mt-2.5 flex items-baseline gap-2 min-w-0">
            <h3 className="text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums text-zinc-900 dark:text-[#F1F5F9] truncate">
              {value}
            </h3>
            {trend && (
              <span className="inline-flex items-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                <TrendingUp className="w-3 h-3 mr-0.5" />
                {trend}
              </span>
            )}
          </div>
        </div>
        <div className={`p-2.5 rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-105 ${iconBgClasses[variant]}`}>
          {icon}
        </div>
      </div>

      {subtitle && (
        <p className="mt-3 text-xs text-zinc-500 dark:text-[#A1AEC4] truncate">
          {subtitle}
        </p>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-2xl">
        {cardContent}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="block w-full h-full text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-2xl">
        {cardContent}
      </button>
    );
  }

  return <div className="h-full">{cardContent}</div>;
}
