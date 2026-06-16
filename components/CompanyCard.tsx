"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CompanySummary } from "@/types";

const SECTOR_ICONS: Record<string, string> = {
  Energy: "⚡",
  Materials: "⛏️",
  Utilities: "💧",
  Agriculture: "🌾",
};

const SECTOR_COLORS: Record<string, string> = {
  Energy: "bg-orange-50 text-orange-700 border-orange-200",
  Materials: "bg-stone-50 text-stone-700 border-stone-200",
  Utilities: "bg-blue-50 text-blue-700 border-blue-200",
  Agriculture: "bg-green-50 text-green-700 border-green-200",
};

const SECTOR_ACCENT: Record<string, string> = {
  Energy: "from-orange-400 to-amber-400",
  Materials: "from-stone-400 to-slate-400",
  Utilities: "from-blue-400 to-cyan-400",
  Agriculture: "from-green-400 to-teal-400",
};

interface CompanyCardProps {
  company: CompanySummary;
}

export default function CompanyCard({ company }: CompanyCardProps) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);
  const [pressing, setPressing] = useState(false);

  const sectorColor =
    SECTOR_COLORS[company.sector] ?? "bg-gray-50 text-gray-700 border-gray-200";
  const icon = SECTOR_ICONS[company.sector] ?? "🏢";
  const accent = SECTOR_ACCENT[company.sector] ?? "from-indigo-400 to-violet-400";

  return (
    <div
      className={`relative bg-white rounded-2xl border overflow-hidden cursor-pointer
        transition-all duration-200 ease-out
        ${hovered ? "border-indigo-200 shadow-xl shadow-indigo-100/60 -translate-y-1" : "border-gray-200 shadow-sm"}
      `}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setPressing(false); }}
      onMouseDown={() => setPressing(true)}
      onMouseUp={() => setPressing(false)}
      onClick={() => router.push(`/analyze/${company.ticker}`)}
      style={{ transform: pressing ? "scale(0.98) translateY(0px)" : undefined }}
    >
      {/* Top accent bar */}
      <div
        className={`h-1 w-full bg-gradient-to-r ${accent} transition-opacity duration-200 ${hovered ? "opacity-100" : "opacity-0"}`}
      />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-lg border border-indigo-100
              transition-transform duration-200 ${hovered ? "scale-110" : ""}`}>
              {icon}
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 leading-tight">
                {company.company}
              </h3>
              <span className="text-xs font-mono font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded mt-0.5 inline-block border border-indigo-100">
                {company.ticker}
              </span>
            </div>
          </div>
          <span className={`text-xs font-semibold px-2 py-1 rounded-full border shrink-0 ${sectorColor}`}>
            {company.sector}
          </span>
        </div>

        {/* Locked score placeholder */}
        <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex-1">
            <p className="text-xs text-gray-400 font-medium mb-2">Inconsistency Score</p>
            <div className="h-6 bg-gray-200/80 rounded-md w-20 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-[shimmer_1.5s_infinite]" />
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
        </div>

        {/* CTA */}
        <div
          className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white
            flex items-center justify-center gap-2
            transition-all duration-150
            ${hovered
              ? "bg-indigo-600 shadow-md shadow-indigo-200"
              : "bg-indigo-500"
            }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          วิเคราะห์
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
