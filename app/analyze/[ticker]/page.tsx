"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import LoadingAnalysis from "@/components/LoadingAnalysis";
import ScoreBadge, { getScoreConfig } from "@/components/ScoreBadge";
import ClaimCard from "@/components/ClaimCard";
import VerdictDonut from "@/components/charts/VerdictDonut";
import CategoryBar from "@/components/charts/CategoryBar";
import type { CompanyAnalysis } from "@/types";
import type { Job } from "@/lib/mockDb";

const SECTOR_ICONS: Record<string, string> = {
  Energy: "⚡", Materials: "⛏️", Utilities: "💧", Agriculture: "🌾",
};
const SECTOR_ACCENT: Record<string, string> = {
  Energy: "from-orange-500 to-amber-400",
  Materials: "from-slate-500 to-stone-400",
  Utilities: "from-blue-500 to-cyan-400",
  Agriculture: "from-green-500 to-teal-400",
};

type Phase = "checking" | "loading" | "result" | "error";
type VerdictFilter = "all" | "supported" | "contradicted" | "no_evidence";
type CategoryFilter = "all" | "Environmental" | "Social" | "Governance";

export default function AnalyzePage() {
  const params = useParams();
  const router = useRouter();
  const ticker = (params.ticker as string).toUpperCase();

  const [phase, setPhase] = useState<Phase>("checking");
  const [job, setJob] = useState<Omit<Job, "result"> & { hasResult?: boolean } | null>(null);
  const [analysis, setAnalysis] = useState<CompanyAnalysis | null>(null);
  const [companyName, setCompanyName] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState("");
  const [visible, setVisible] = useState(false);
  const [confirmReanalyze, setConfirmReanalyze] = useState(false);
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  // ── Load cached result or trigger new analysis ───────────────────────────
  useEffect(() => {
    const init = async () => {
      // Pre-fetch company name in parallel to show on loading screen
      fetch(`/api/companies/${ticker}`)
        .then((r) => r.ok ? r.json() : null)
        .then((co) => { if (co?.company) setCompanyName(co.company); });

      // 1. ตรวจว่ามีผลเดิมอยู่ไหม
      const res = await fetch(`/api/analyze/${ticker}`);
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data);
        setCompanyName(data.company);
        setPhase("result");
        setTimeout(() => setVisible(true), 50);
        return;
      }

      // 2. ถ้ายังไม่มี → trigger analysis ใหม่
      const triggerRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker }),
      });

      if (!triggerRes.ok) {
        const err = await triggerRes.json();
        setErrorMsg(err.error ?? "เกิดข้อผิดพลาด");
        setPhase("error");
        return;
      }

      const { jobId } = await triggerRes.json();
      setPhase("loading");
      startPolling(jobId);
    };

    init();
    return () => stopPolling();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticker]);

  // ── Polling ──────────────────────────────────────────────────────────────
  const startPolling = useCallback((jobId: string) => {
    const poll = async () => {
      const res = await fetch(`/api/job/${jobId}`);
      if (!res.ok) return;
      const jobData = await res.json();
      setJob(jobData);

      if (jobData.status === "done") {
        stopPolling();
        const anaRes = await fetch(`/api/analyze/${ticker}`);
        if (anaRes.ok) {
          const data = await anaRes.json();
          setAnalysis(data);
          setCompanyName(data.company);
          setPhase("result");
          setTimeout(() => setVisible(true), 50);
        }
        return;
      }

      if (jobData.status === "error") {
        stopPolling();
        setErrorMsg(jobData.errorMessage ?? "การวิเคราะห์ล้มเหลว");
        setPhase("error");
        return;
      }

      pollRef.current = setTimeout(poll, 1500);
    };

    poll();
  }, [ticker]);

  const stopPolling = () => {
    if (pollRef.current) clearTimeout(pollRef.current);
  };

  const handleReanalyze = async () => {
    if (!confirmReanalyze) {
      setConfirmReanalyze(true);
      // auto-reset confirm state after 4s
      setTimeout(() => setConfirmReanalyze(false), 4000);
      return;
    }
    setConfirmReanalyze(false);
    setAnalysis(null);
    setPhase("checking");
    setVisible(false);
    setVerdictFilter("all");
    setCategoryFilter("all");

    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker }),
    });
    if (!res.ok) {
      const err = await res.json();
      setErrorMsg(err.error ?? "เกิดข้อผิดพลาด");
      setPhase("error");
      return;
    }
    const { jobId } = await res.json();
    setPhase("loading");
    startPolling(jobId);
  };

  // ── Error state ───────────────────────────────────────────────────────────
  if (phase === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center [animation:slide-up_0.4s_ease_both]">
          <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-2xl mx-auto mb-4">⚠️</div>
          <h2 className="text-lg font-bold text-gray-800 mb-1">เกิดข้อผิดพลาด</h2>
          <p className="text-sm text-gray-500 mb-5 max-w-xs">{errorMsg}</p>
          <button onClick={() => router.push("/")}
            className="inline-flex items-center gap-2 bg-indigo-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            กลับหน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  // ── Loading / Checking state ──────────────────────────────────────────────
  if (phase === "checking" || phase === "loading") {
    return (
      <LoadingAnalysis
        company={companyName || ticker}
        ticker={ticker}
        onComplete={() => {}}
        steps={job?.steps}
        progress={job?.progress}
      />
    );
  }

  if (!analysis) return null;

  // ── Derived stats ─────────────────────────────────────────────────────────
  const verdictCounts = ["supported", "contradicted", "no_evidence"].map((v) => ({
    verdict: v,
    count: analysis.claims.filter((c) => c.verdict === v).length,
  }));
  const supportedCount = verdictCounts.find((v) => v.verdict === "supported")?.count ?? 0;
  const contradictedCount = verdictCounts.find((v) => v.verdict === "contradicted")?.count ?? 0;
  const noEvidenceCount = verdictCounts.find((v) => v.verdict === "no_evidence")?.count ?? 0;
  const flaggedCount = analysis.claims.filter(
    (c) => c.verdict === "contradicted" || c.verdict === "no_evidence"
  ).length;
  const categoryStats = ["Environmental", "Social", "Governance"].map((cat) => {
    const cc = analysis.claims.filter((c) => c.category === cat);
    return {
      category: cat,
      avgScore: cc.length > 0 ? Math.round(cc.reduce((s, c) => s + c.score, 0) / cc.length) : 0,
    };
  });
  const scoreCfg = getScoreConfig(analysis.overallScore);
  const sectorIcon = SECTOR_ICONS[analysis.sector] ?? "🏢";
  const sectorAccent = SECTOR_ACCENT[analysis.sector] ?? "from-indigo-500 to-violet-400";

  // ── Filtered claims ───────────────────────────────────────────────────────
  const filteredClaims = analysis.claims
    .filter((c) => verdictFilter === "all" || c.verdict === verdictFilter)
    .filter((c) => categoryFilter === "all" || c.category === categoryFilter)
    .sort((a, b) => b.score - a.score);

  const statCards = [
    { label: "Claims ทั้งหมด", value: analysis.claims.length, color: "text-gray-900", sub: "รายการที่ตรวจสอบ" },
    { label: "ต้องตรวจสอบ", value: flaggedCount, color: "text-red-600", sub: "ขัดแย้ง + ไม่มีหลักฐาน" },
    { label: "สอดคล้อง", value: supportedCount, color: "text-emerald-600", sub: "มีหลักฐานยืนยัน" },
    { label: "ขัดแย้งชัดเจน", value: contradictedCount, color: "text-red-600", sub: "หลักฐานโต้แย้ง" },
  ];

  const verdictFilterOptions: { id: VerdictFilter; label: string; count: number; activeColor: string }[] = [
    { id: "all", label: "ทั้งหมด", count: analysis.claims.length, activeColor: "bg-gray-800 text-white border-gray-800" },
    { id: "contradicted", label: "ขัดแย้ง", count: contradictedCount, activeColor: "bg-red-600 text-white border-red-600" },
    { id: "no_evidence", label: "ไม่มีหลักฐาน", count: noEvidenceCount, activeColor: "bg-amber-500 text-white border-amber-500" },
    { id: "supported", label: "สอดคล้อง", count: supportedCount, activeColor: "bg-emerald-600 text-white border-emerald-600" },
  ];

  const categoryFilterOptions: { id: CategoryFilter; label: string; short: string }[] = [
    { id: "all", label: "ทุกหมวด", short: "All" },
    { id: "Environmental", label: "Environmental", short: "E" },
    { id: "Social", label: "Social", short: "S" },
    { id: "Governance", label: "Governance", short: "G" },
  ];

  return (
    <div className={`min-h-screen bg-slate-50 transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}>
      {/* Nav */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center gap-3">
          <button onClick={() => router.push("/")}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-all">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="w-px h-5 bg-gray-200" />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-indigo-600 rounded-md flex items-center justify-center shadow-sm shadow-indigo-200">
              <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="text-sm font-bold text-gray-900 hidden sm:inline">ESG Greenwashing Detector</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            {/* Re-analyze: two-step confirm */}
            {confirmReanalyze ? (
              <div className="flex items-center gap-2 [animation:fade-in_0.15s_ease_both]">
                <span className="text-xs text-gray-500">วิเคราะห์ใหม่ใช่ไหม?</span>
                <button
                  onClick={handleReanalyze}
                  className="text-xs font-bold text-white bg-red-500 hover:bg-red-600 px-3 py-1.5 rounded-lg transition-colors"
                >
                  ยืนยัน
                </button>
                <button
                  onClick={() => setConfirmReanalyze(false)}
                  className="text-xs font-semibold text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors"
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              <button onClick={handleReanalyze}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                วิเคราะห์ใหม่
              </button>
            )}
            <span className="text-xs text-gray-400 tabular-nums hidden sm:inline">
              {new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-5">
        {/* Company header */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden [animation:slide-up_0.4s_ease_both]">
          <div className={`h-1.5 bg-gradient-to-r ${sectorAccent}`} />
          <div className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-6">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl flex-shrink-0">
                  {sectorIcon}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h1 className="text-xl font-black text-gray-900 truncate">{analysis.company}</h1>
                    <span className="text-sm font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 flex-shrink-0">
                      {analysis.ticker}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400 font-medium">{analysis.sector} Sector</p>
                </div>
              </div>
              <div className="flex flex-col items-start sm:items-end gap-1 flex-shrink-0">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">
                  Inconsistency Score
                </p>
                <ScoreBadge score={analysis.overallScore} size="lg" />
              </div>
            </div>
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 [animation:slide-up_0.4s_ease_0.08s_both]">
          {statCards.map((stat) => (
            <div key={stat.label}
              className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md hover:-translate-y-px transition-all duration-150">
              <div className={`text-3xl font-black tabular-nums leading-none ${stat.color}`}>{stat.value}</div>
              <div className="text-xs font-bold text-gray-700 mt-2">{stat.label}</div>
              <div className="text-xs text-gray-400 mt-0.5">{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [animation:slide-up_0.4s_ease_0.16s_both]">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-bold text-gray-800">สัดส่วน Verdict</h2>
            <p className="text-xs text-gray-400 mt-0.5 mb-3">การกระจายผลวิเคราะห์ของ claims ทั้งหมด</p>
            <VerdictDonut data={verdictCounts} />
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-bold text-gray-800">Score เฉลี่ยตามหมวด E / S / G</h2>
            <p className="text-xs text-gray-400 mt-0.5 mb-3">ยิ่งสูง = ความเสี่ยง Greenwashing มากในหมวดนั้น</p>
            <CategoryBar data={categoryStats} />
          </div>
        </div>

        {/* Claims section */}
        <div className="[animation:slide-up_0.4s_ease_0.24s_both]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900">รายการ ESG Claims</h2>
              <p className="text-xs text-gray-400 mt-0.5">คลิก claim เพื่อดูหลักฐาน</p>
            </div>
            <div className={`text-sm font-bold px-3 py-1.5 rounded-lg border ${scoreCfg.bg} ${scoreCfg.border} ${scoreCfg.color} flex-shrink-0`}>
              {flaggedCount}/{analysis.claims.length} flagged
            </div>
          </div>

          {/* Filter bar */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-3 mb-4 flex flex-wrap gap-2 items-center">
            {/* Verdict filters */}
            {verdictFilterOptions.map((f) => (
              <button
                key={f.id}
                onClick={() => setVerdictFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  verdictFilter === f.id
                    ? f.activeColor
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:border-gray-300"
                }`}
              >
                {f.label}
                <span className={`ml-1.5 ${verdictFilter === f.id ? "opacity-80" : "text-gray-400"}`}>
                  {f.count}
                </span>
              </button>
            ))}

            {/* Divider */}
            <div className="w-px h-5 bg-gray-200 mx-1" />

            {/* Category filters */}
            {categoryFilterOptions.map((f) => (
              <button
                key={f.id}
                onClick={() => setCategoryFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  categoryFilter === f.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:border-indigo-200"
                }`}
              >
                {f.short}
              </button>
            ))}

            {/* Active filter indicator */}
            {(verdictFilter !== "all" || categoryFilter !== "all") && (
              <button
                onClick={() => { setVerdictFilter("all"); setCategoryFilter("all"); }}
                className="ml-auto text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                ล้าง filter
              </button>
            )}
          </div>

          {/* Results summary when filtered */}
          {(verdictFilter !== "all" || categoryFilter !== "all") && (
            <p className="text-xs text-gray-400 mb-3">
              แสดง {filteredClaims.length} จาก {analysis.claims.length} claims
            </p>
          )}

          {/* Claims list */}
          <div className="space-y-2.5">
            {filteredClaims.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-gray-200 [animation:fade-in_0.2s_ease_both]">
                <p className="text-gray-400 text-sm font-medium">ไม่มี claim ที่ตรงกับตัวกรองที่เลือก</p>
                <button
                  onClick={() => { setVerdictFilter("all"); setCategoryFilter("all"); }}
                  className="mt-3 text-xs text-indigo-600 font-semibold hover:underline"
                >
                  ล้าง filter ทั้งหมด
                </button>
              </div>
            ) : (
              filteredClaims.map((claim, idx) => (
                <ClaimCard key={claim.id} claim={claim} index={idx} />
              ))
            )}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 [animation:fade-in_0.5s_ease_0.4s_both]">
          <svg className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-xs text-amber-700 leading-relaxed">
            <strong>ข้อมูลสาธิต:</strong>{" "}
            ผลวิเคราะห์นี้มาจาก mock data เพื่อวัตถุประสงค์ในการ prototype เท่านั้น
            ไม่ใช่การวิเคราะห์ของบริษัทจริง
          </p>
        </div>
        <div className="h-4" />
      </main>
    </div>
  );
}
