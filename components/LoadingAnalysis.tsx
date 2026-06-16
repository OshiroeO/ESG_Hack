"use client";

import { useEffect, useState } from "react";

const STEPS = [
  { label: "ดึงข้อมูลรายงานความยั่งยืน", duration: 600 },
  { label: "โหลดงบการเงินและ 56-1 One Report", duration: 700 },
  { label: "ตรวจสอบฐานข้อมูลข่าวและสื่อ", duration: 650 },
  { label: "วิเคราะห์ความสอดคล้องของ ESG claims", duration: 800 },
  { label: "คำนวณ Inconsistency Score", duration: 500 },
  { label: "จัดเตรียมรายงานผล", duration: 350 },
];

interface LoadingAnalysisProps {
  company: string;
  ticker: string;
  onComplete: () => void;
}

export default function LoadingAnalysis({
  company,
  ticker,
  onComplete,
}: LoadingAnalysisProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let stepIndex = 0;
    let elapsed = 0;
    const total = STEPS.reduce((sum, s) => sum + s.duration, 0);

    const runStep = () => {
      if (stepIndex >= STEPS.length) {
        setProgress(100);
        setTimeout(onComplete, 400);
        return;
      }
      setCurrentStep(stepIndex);
      const stepDuration = STEPS[stepIndex].duration;

      const interval = setInterval(() => {
        elapsed += 50;
        setProgress(Math.min((elapsed / total) * 100, 98));
      }, 50);

      setTimeout(() => {
        clearInterval(interval);
        setCompletedSteps((prev) => [...prev, stepIndex]);
        stepIndex++;
        runStep();
      }, stepDuration);
    };

    runStep();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
              {Math.round(progress)}%
            </span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-150 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-2.5">
          {STEPS.map((step, idx) => {
            const isDone = completedSteps.includes(idx);
            const isActive = currentStep === idx && !isDone;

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
                {/* Icon */}
                <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                  {isDone ? (
                    <svg
                      className="w-5 h-5 text-emerald-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  ) : isActive ? (
                    <div className="w-4 h-4 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-slate-700" />
                  )}
                </div>
                {/* Label */}
                <span
                  className={`text-sm font-medium transition-colors ${
                    isDone
                      ? "text-emerald-400"
                      : isActive
                      ? "text-white"
                      : "text-slate-600"
                  }`}
                >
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

        <p className="text-center text-xs text-slate-600 mt-8">
          ระบบใช้ข้อมูลจากรายงานการเงิน รายงานความยั่งยืน และแหล่งข่าวอิสระ
        </p>
      </div>
    </div>
  );
}
