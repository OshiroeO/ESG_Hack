/**
 * runAnalysis.ts — Orchestrator หลักของ Analysis Engine
 *
 * รัน async หลัง API route ตอบ 202 แล้ว
 * อัปเดต job steps ระหว่างทางให้ frontend poll ได้
 *
 * TODO (Production): ย้ายมาอยู่ใน Vercel Queue consumer
 *   แทนที่จะ fire-and-forget จาก API route
 */

import { db } from "@/lib/mockDb";
import { extractClaims } from "./extractClaims";
import { gatherEvidence } from "./gatherEvidence";
import { scoreClaim } from "./scoreClaim";
import type { Claim, CompanyAnalysis } from "@/types";

const setStep = (jobId: string, index: number, status: "active" | "done" | "error") => {
  const job = db.getJob(jobId);
  if (!job) return;
  const steps = [...job.steps];
  steps[index] = { ...steps[index], status };
  const doneCount = steps.filter((s) => s.status === "done").length;
  db.updateJob(jobId, {
    steps,
    progress: Math.round((doneCount / steps.length) * 100),
  });
};

export async function runAnalysis(jobId: string, ticker: string): Promise<void> {
  const company = db.getCompany(ticker);
  if (!company) {
    db.updateJob(jobId, {
      status: "error",
      errorMessage: `ไม่พบบริษัท ${ticker} ในระบบ`,
      completedAt: new Date().toISOString(),
    });
    return;
  }

  db.updateJob(jobId, { status: "running" });

  try {
    // ── Step 0: ดึงข้อมูลรายงาน ──────────────────────────────────────────────
    setStep(jobId, 0, "active");
    const latestReport = db.getLatestReport(ticker);
    const reportUrl = latestReport?.blobUrl;
    await new Promise((r) => setTimeout(r, 800));
    setStep(jobId, 0, "done");

    // ── Step 1: โหลดงบการเงิน ─────────────────────────────────────────────────
    setStep(jobId, 1, "active");
    await new Promise((r) => setTimeout(r, 700));
    setStep(jobId, 1, "done");

    // ── Step 2: ตรวจสอบแหล่งข่าว ─────────────────────────────────────────────
    setStep(jobId, 2, "active");
    await new Promise((r) => setTimeout(r, 600));
    setStep(jobId, 2, "done");

    // ── Step 3: Extract ESG claims ────────────────────────────────────────────
    setStep(jobId, 3, "active");
    const rawClaims = await extractClaims(ticker, reportUrl);
    setStep(jobId, 3, "done");

    // ── Step 4: Score แต่ละ claim ─────────────────────────────────────────────
    setStep(jobId, 4, "active");

    const claims: Claim[] = [];
    for (let i = 0; i < rawClaims.length; i++) {
      const raw = rawClaims[i];
      const evidence = await gatherEvidence(raw.text, ticker);
      const scored = await scoreClaim(raw.text, ticker, evidence);

      claims.push({
        id: `${ticker.toLowerCase()}-c${i + 1}`,
        text: raw.text,
        category: raw.category,
        verdict: scored.verdict,
        score: scored.score,
        evidence,
      });
    }

    const overallScore = Math.round(
      claims.reduce((sum, c) => sum + c.score, 0) / (claims.length || 1)
    );

    setStep(jobId, 4, "done");

    // ── Step 5: จัดเตรียมรายงาน ──────────────────────────────────────────────
    setStep(jobId, 5, "active");

    const result: CompanyAnalysis = {
      ticker: company.ticker,
      company: company.company,
      sector: company.sector,
      overallScore,
      claims,
    };

    db.saveAnalysis(result);
    await new Promise((r) => setTimeout(r, 350));
    setStep(jobId, 5, "done");

    // ── Complete ──────────────────────────────────────────────────────────────
    db.updateJob(jobId, {
      status: "done",
      progress: 100,
      result,
      completedAt: new Date().toISOString(),
    });
  } catch (err) {
    db.updateJob(jobId, {
      status: "error",
      errorMessage: err instanceof Error ? err.message : "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ",
      completedAt: new Date().toISOString(),
    });
  }
}
