"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { CompanySummary } from "@/types";
import { getScoreConfig } from "@/components/ScoreBadge";

const SECTOR_ICONS: Record<string, string> = {
  Energy: "⚡", Materials: "⛏️", Utilities: "💧", Agriculture: "🌾",
  Technology: "💻", Finance: "🏦", Healthcare: "🏥", Consumer: "🛒",
};

const SECTOR_GRADIENT: Record<string, string> = {
  Energy:      "from-orange-50/90 to-white",
  Materials:   "from-stone-50/90 to-white",
  Utilities:   "from-sky-50/90 to-white",
  Agriculture: "from-green-50/90 to-white",
  Technology:  "from-violet-50/90 to-white",
  Finance:     "from-indigo-50/90 to-white",
  Healthcare:  "from-rose-50/90 to-white",
  Consumer:    "from-amber-50/90 to-white",
};

const SECTOR_LEFT: Record<string, string> = {
  Energy:      "border-l-orange-400",
  Materials:   "border-l-stone-500",
  Utilities:   "border-l-sky-400",
  Agriculture: "border-l-green-500",
  Technology:  "border-l-violet-400",
  Finance:     "border-l-indigo-400",
  Healthcare:  "border-l-rose-400",
  Consumer:    "border-l-amber-400",
};

const SECTOR_SHADOW: Record<string, string> = {
  Energy:      "shadow-orange-200/60",
  Materials:   "shadow-stone-200/60",
  Utilities:   "shadow-sky-200/60",
  Agriculture: "shadow-green-200/60",
  Technology:  "shadow-violet-200/60",
  Finance:     "shadow-indigo-200/60",
  Healthcare:  "shadow-rose-200/60",
  Consumer:    "shadow-amber-200/60",
};

const SECTOR_TAG: Record<string, string> = {
  Energy:      "bg-orange-50 text-orange-700 border-orange-200",
  Materials:   "bg-stone-50 text-stone-700 border-stone-200",
  Utilities:   "bg-sky-50 text-sky-700 border-sky-200",
  Agriculture: "bg-green-50 text-green-700 border-green-200",
  Technology:  "bg-violet-50 text-violet-700 border-violet-200",
  Finance:     "bg-indigo-50 text-indigo-700 border-indigo-200",
  Healthcare:  "bg-rose-50 text-rose-700 border-rose-200",
  Consumer:    "bg-amber-50 text-amber-700 border-amber-200",
};

interface CompanyCardProps {
  company: CompanySummary;
  score?: number;
}

export default function CompanyCard({ company, score }: CompanyCardProps) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);

  const hasScore = score !== undefined;

  // Count-up animation for score
  useEffect(() => {
    if (!hasScore) return;
    const duration = 700;
    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * score));
      if (progress < 1) requestAnimationFrame(animate);
    };
    const id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, [score, hasScore]);

  const gradient = SECTOR_GRADIENT[company.sector] ?? "from-gray-50/90 to-white";
  const leftBorder = SECTOR_LEFT[company.sector] ?? "border-l-indigo-400";
  const hoverShadow = SECTOR_SHADOW[company.sector] ?? "shadow-indigo-200/60";
  const tagColor = SECTOR_TAG[company.sector] ?? "bg-gray-50 text-gray-700 border-gray-200";
  const icon = SECTOR_ICONS[company.sector] ?? "🏢";
  const scoreCfg = hasScore ? getScoreConfig(score) : null;

  return (
    <div
      className={`
        relative bg-gradient-to-br ${gradient}
        rounded-2xl border border-gray-200/80 border-l-4 ${leftBorder}
        overflow-hidden cursor-pointer select-none
        transition-all duration-200 ease-out
        ${hovered ? `shadow-xl ${hoverShadow} -translate-y-1.5` : "shadow-sm"}
      `}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setPressing(false); }}
      onMouseDown={() => setPressing(true)}
      onMouseUp={() => setPressing(false)}
      onClick={() => router.push(`/analyze/${company.ticker}`)}
      style={{ transform: pressing ? "scale(0.97)" : undefined }}
    >
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl bg-white/80 border border-white shadow-sm flex items-center justify-center text-lg flex-shrink-0
                transition-transform duration-200 ${hovered ? "scale-110" : ""}`}
            >
              {icon}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-gray-900 leading-tight truncate">
                {company.company}
              </h3>
              <span className="text-xs font-mono font-black text-indigo-600 mt-0.5 inline-block tracking-wider">
                {company.ticker}
              </span>
            </div>
          </div>
          <span className={`text-xs font-semibold px-2 py-1 rounded-full border shrink-0 ml-2 ${tagColor}`}>
            {company.sector}
          </span>
        </div>

        {/* Score section */}
        {hasScore ? (
          <div
            className={`flex items-center justify-between mb-4 p-3 rounded-xl border ${scoreCfg!.bg} ${scoreCfg!.border} [animation:scale-in_0.3s_ease_both]`}
          >
            <div>
              <p className="text-xs text-gray-500 font-medium mb-0.5">Inconsistency Score</p>
              <div className="flex items-baseline gap-1">
                <span className={`text-2xl font-black tabular-nums leading-none ${scoreCfg!.color}`}>
                  {displayScore}
                </span>
                <span className="text-xs text-gray-400">/ 100</span>
              </div>
            </div>
            <div className={`text-right`}>
              <span className={`text-xs font-bold px-2 py-1 rounded-full border ${scoreCfg!.bg} ${scoreCfg!.border} ${scoreCfg!.color}`}>
                {scoreCfg!.label}
              </span>
              {/* Mini gauge */}
              <div className="mt-1.5 w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${scoreCfg!.bar}`}
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 mb-4 p-3 bg-white/60 rounded-xl border border-gray-100">
            <div className="flex-1">
              <p className="text-xs text-gray-400 font-medium mb-2">Inconsistency Score</p>
              <div className="h-5 bg-gray-200/80 rounded w-16 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-[shimmer_1.5s_infinite]" />
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
          </div>
        )}

        {/* CTA */}
        <div
          className={`w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white
            flex items-center justify-center gap-2 transition-all duration-150
            ${hasScore
              ? "bg-gray-800 hover:bg-gray-900 shadow-sm"
              : "bg-indigo-600 hover:bg-indigo-700 shadow-sm shadow-indigo-200/60"
            } ${hovered ? "shadow-md" : ""}`}
        >
          {hasScore ? (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              ดูผลวิเคราะห์
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              วิเคราะห์
            </>
          )}
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-200 ${hovered ? "translate-x-0.5" : ""}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>
  );
}
