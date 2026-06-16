"use client";

import { useState } from "react";
import type { Claim } from "@/types";
import { getScoreConfig } from "./ScoreBadge";

const VERDICT_CONFIG = {
  supported: {
    label: "สอดคล้อง",
    icon: "✓",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    text: "text-emerald-700",
    leftBar: "bg-emerald-500",
    pillBg: "bg-emerald-100",
  },
  contradicted: {
    label: "ขัดแย้ง",
    icon: "✗",
    bg: "bg-red-50",
    border: "border-red-200",
    text: "text-red-700",
    leftBar: "bg-red-500",
    pillBg: "bg-red-100",
  },
  no_evidence: {
    label: "ไม่มีหลักฐาน",
    icon: "?",
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-700",
    leftBar: "bg-amber-400",
    pillBg: "bg-amber-100",
  },
};

const CATEGORY_COLORS: Record<string, string> = {
  Environmental: "text-teal-700 bg-teal-50 border-teal-200",
  Social: "text-violet-700 bg-violet-50 border-violet-200",
  Governance: "text-blue-700 bg-blue-50 border-blue-200",
};

const SOURCE_ICONS = {
  financial: "📊",
  news: "📰",
  report: "📄",
};

const SOURCE_LABELS = {
  financial: "ข้อมูลการเงิน",
  news: "แหล่งข่าว",
  report: "รายงาน",
};

interface ClaimCardProps {
  claim: Claim;
  index: number;
}

export default function ClaimCard({ claim, index }: ClaimCardProps) {
  const [expanded, setExpanded] = useState(false);
  const verdict = VERDICT_CONFIG[claim.verdict];
  const scoreCfg = getScoreConfig(claim.score);
  const catColor =
    CATEGORY_COLORS[claim.category] ?? "text-gray-700 bg-gray-50 border-gray-200";

  return (
    <div
      className={`rounded-2xl border overflow-hidden transition-all duration-200
        ${expanded ? "shadow-md" : "shadow-sm hover:shadow-md hover:-translate-y-px"}
        ${verdict.bg} ${verdict.border}`}
    >
      <div className="flex">
        {/* Left verdict bar */}
        <div className={`w-1 shrink-0 ${verdict.leftBar} transition-all duration-200 ${expanded ? "opacity-100" : "opacity-60"}`} />

        <div className="flex-1 min-w-0">
          {/* Clickable header */}
          <button
            className="w-full text-left px-5 py-4 hover:bg-black/[0.02] active:bg-black/[0.04] transition-colors duration-100"
            onClick={() => setExpanded(!expanded)}
          >
            <div className="flex items-start gap-4">
              {/* Index number */}
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-white/70 border border-current/20 flex items-center justify-center text-xs font-bold text-gray-500 mt-0.5">
                {index + 1}
              </span>

              <div className="flex-1 min-w-0">
                {/* Tags */}
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${catColor}`}>
                    {claim.category}
                  </span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${verdict.pillBg} ${verdict.border} ${verdict.text}`}>
                    {verdict.icon} {verdict.label}
                  </span>
                </div>
                {/* Claim text */}
                <p className="text-sm font-medium text-gray-800 leading-relaxed">
                  &ldquo;{claim.text}&rdquo;
                </p>
              </div>

              {/* Score + chevron */}
              <div className="flex-shrink-0 flex items-center gap-3 pl-2">
                <div className="text-right">
                  <div className={`text-2xl font-black tabular-nums leading-none ${scoreCfg.color}`}>
                    {claim.score}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">/ 100</div>
                </div>
                <div className={`w-7 h-7 rounded-full bg-white/60 border border-current/10 flex items-center justify-center transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}>
                  <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          </button>

          {/* Smooth expand/collapse via CSS grid trick */}
          <div
            className="grid transition-all duration-300 ease-in-out"
            style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
          >
            <div className="overflow-hidden">
              <div className="px-5 pb-5 pt-1 border-t border-black/5">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 mt-3">
                  หลักฐานที่พบ
                  <span className="ml-2 font-normal text-gray-400 normal-case tracking-normal">
                    ({claim.evidence.length} รายการ)
                  </span>
                </p>
                <div className="space-y-2.5">
                  {claim.evidence.map((ev, i) => (
                    <div
                      key={i}
                      className="bg-white/80 rounded-xl p-4 border border-white/60 shadow-sm
                        transition-all duration-150 hover:bg-white hover:shadow-md"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center text-base">
                          {SOURCE_ICONS[ev.type]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <span className="text-xs font-semibold text-gray-500">
                              {SOURCE_LABELS[ev.type]}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 leading-relaxed mb-2">
                            {ev.description}
                          </p>
                          <div className="flex items-center gap-1.5 bg-gray-50 rounded-lg px-2.5 py-1.5 border border-gray-100">
                            <svg className="w-3 h-3 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            <span className="text-xs text-gray-500 font-medium">
                              {ev.source}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
