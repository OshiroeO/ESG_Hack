"use client";

import { useEffect, useState } from "react";
import type { JobStep } from "@/lib/mockDb";

interface LoadingAnalysisProps {
  company: string;
  ticker: string;
  onComplete: () => void;
  /** Real job steps จาก API — ถ้าส่งมาจะใช้แทน fake timer */
  steps?: JobStep[];
  progress?: number;
}

// Fallback: fake step labels เผื่อไม่มี steps จาก API
const FALLBACK_STEPS = [
  "ดึงข้อมูลรายงานความยั่งยืน",
  "โหลดงบการเงินและ 56-1 One Report",
  "ตรวจสอบฐานข้อมูลข่าวและสื่อ",
  "วิเคราะห์ความสอดคล้องของ ESG claims",
  "คำนวณ Inconsistency Score",
  "จัดเตรียมรายงานผล",
];
const FALLBACK_DURATIONS = [600, 700, 650, 800, 500, 350];

export default function LoadingAnalysis({
  company,
  ticker,
  onComplete,
  steps: externalSteps,
  progress: externalProgress,
}: LoadingAnalysisProps) {
  // ── Fake-timer mode (fallback เมื่อไม่มี externalSteps) ──────────────────
  const [fakeStep, setFakeStep] = useState(0);
  const [fakeDone, setFakeDone] = useState<number[]>([]);
  const [fakeProgress, setFakeProgress] = useState(0);

  useEffect(() => {
    if (externalSteps) return; // ใช้ real mode แทน

    let stepIndex = 0;
    let elapsed = 0;
    const total = FALLBACK_DURATIONS.reduce((s, d) => s + d, 0);

    const runStep = () => {
      if (stepIndex >= FALLBACK_STEPS.length) {
        setFakeProgress(100);
        setTimeout(onComplete, 400);
        return;
      }
      setFakeStep(stepIndex);
      const dur = FALLBACK_DURATIONS[stepIndex];
      const iv = setInterval(() => {
        elapsed += 50;
        setFakeProgress(Math.min((elapsed / total) * 100, 98));
      }, 50);
      setTimeout(() => {
        clearInterval(iv);
        setFakeDone((prev) => [...prev, stepIndex]);
        stepIndex++;
        runStep();
      }, dur);
    };
    runStep();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSteps]);

  // ── Real mode: เมื่อ externalSteps ทุกตัว done ────────────────────────────
  useEffect(() => {
    if (!externalSteps) return;
    const allDone = externalSteps.every((s) => s.status === "done");
    if (allDone) {
      setTimeout(onComplete, 500);
    }
  }, [externalSteps, onComplete]);

  // ── Render ────────────────────────────────────────────────────────────────
  const displaySteps = externalSteps
    ? externalSteps
    : FALLBACK_STEPS.map((label, i) => ({
        label,
        status: (
          fakeDone.includes(i) ? "done"
          : fakeStep === i ? "active"
          : "pending"
        ) as JobStep["status"],
      }));

  const displayProgress = externalSteps ? (externalProgress ?? 0) : fakeProgress;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-4 py-1.5 mb-4">
            <span className="text-xs font-semibold text-indigo-300 uppercase tracking-widest">
              ESG Analysis Engine
            </span>
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">
            กำลังวิเคราะห์{" "}
            <span className="text-indigo-400">{company}</span>
          </h2>
          <p className="text-slate-400 text-sm font-mono">[{ticker}]</p>
        </div>

        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-medium text-slate-400">Progress</span>
            <span className="text-xs font-mono font-bold text-indigo-400">
              {Math.round(displayProgress)}%
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-300 ease-linear"
              style={{ width: `${displayProgress}%` }}
            />
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-2.5">
          {displaySteps.map((step, idx) => {
            const isDone = step.status === "done";
            const isActive = step.status === "active";

            return (
              <div
                key={idx}
                className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all duration-300 ${
                  isDone
                    ? "bg-emerald-950/40 border-emerald-800/40"
                    : isActive
                    ? "bg-indigo-950/60 border-indigo-700/50"
                    : "bg-slate-900/30 border-slate-800/30"
                }`}
              >
                <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                  {isDone ? (
                    <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : isActive ? (
                    <div className="w-4 h-4 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-slate-700" />
                  )}
                </div>
                <span className={`text-sm font-medium transition-colors ${
                  isDone ? "text-emerald-400" : isActive ? "text-white" : "text-slate-600"
                }`}>
                  {step.label}
                </span>
                {isActive && (
                  <div className="ml-auto flex gap-0.5">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="w-1 h-1 rounded-full bg-indigo-400 animate-bounce"
                        style={{ animationDelay: `${i * 150}ms` }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-slate-500 mt-8">
          ระบบใช้ข้อมูลจากรายงานการเงิน รายงานความยั่งยืน และแหล่งข่าวอิสระ
        </p>

        {/* Back link */}
        <div className="flex justify-center mt-6">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            กลับหน้าหลัก
          </a>
        </div>
      </div>
    </div>
  );
}
