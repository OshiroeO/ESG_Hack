/**
 * mockDb.ts — In-memory store ที่ใช้แทน Neon DB + Drizzle
 *
 * TODO (Phase A): แทนที่ทั้งไฟล์นี้ด้วย Drizzle + Neon
 *   1. npm install drizzle-orm @neondatabase/serverless
 *   2. สร้าง /db/schema.ts (ตาม PLAN.md Section 3)
 *   3. export db จาก /db/index.ts
 *   4. แก้ทุก import จาก "@/lib/mockDb" → "@/db"
 *
 * Interface ของ function ทุกตัวออกแบบให้ตรงกับที่ Drizzle จะ generate
 * เพื่อให้ swap ได้โดยไม่แก้ caller code
 */

import type { CompanyAnalysis, CompanySummary } from "@/types";
import rawCompanies from "@/data/companies.json";
import rawAnalyses from "@/data/analysis.json";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Company extends CompanySummary {
  id: string;
  createdAt: string;
}

export interface ReportFile {
  id: string;
  ticker: string;
  filename: string;
  blobUrl: string; // TODO: real Vercel Blob URL
  reportYear: number;
  uploadedAt: string;
}

export interface JobStep {
  label: string;
  status: "pending" | "active" | "done" | "error";
}

export interface Job {
  jobId: string;
  ticker: string;
  status: "pending" | "running" | "done" | "error";
  steps: JobStep[];
  progress: number;
  result?: CompanyAnalysis;
  errorMessage?: string;
  triggeredAt: string;
  completedAt?: string;
}

// ─── Seed data ────────────────────────────────────────────────────────────────

const _companies = new Map<string, Company>(
  (rawCompanies as CompanySummary[]).map((c, i) => [
    c.ticker,
    { ...c, id: `company-${i + 1}`, createdAt: new Date().toISOString() },
  ])
);

const _analyses = new Map<string, CompanyAnalysis>(
  (rawAnalyses as CompanyAnalysis[]).map((a) => [a.ticker, a])
);

const _reports = new Map<string, ReportFile[]>();
const _jobs = new Map<string, Job>();

// ─── DB API (interface ตรงกับ Drizzle) ────────────────────────────────────────

export const db = {
  // ── Companies ───────────────────────────────────────────────────────────────

  getCompanies(): Company[] {
    return Array.from(_companies.values());
  },

  getCompany(ticker: string): Company | null {
    return _companies.get(ticker.toUpperCase()) ?? null;
  },

  createCompany(data: { ticker: string; company: string; sector: string }): Company {
    const company: Company = {
      id: crypto.randomUUID(),
      ticker: data.ticker.toUpperCase(),
      company: data.company,
      sector: data.sector,
      createdAt: new Date().toISOString(),
    };
    _companies.set(company.ticker, company);
    return company;
  },

  // ── Analyses ────────────────────────────────────────────────────────────────

  getAnalysis(ticker: string): CompanyAnalysis | null {
    return _analyses.get(ticker.toUpperCase()) ?? null;
  },

  saveAnalysis(analysis: CompanyAnalysis): void {
    _analyses.set(analysis.ticker.toUpperCase(), analysis);
  },

  // ── Jobs ────────────────────────────────────────────────────────────────────

  createJob(ticker: string): Job {
    const job: Job = {
      jobId: crypto.randomUUID(),
      ticker: ticker.toUpperCase(),
      status: "pending",
      progress: 0,
      steps: ANALYSIS_STEPS.map((label) => ({ label, status: "pending" })),
      triggeredAt: new Date().toISOString(),
    };
    _jobs.set(job.jobId, job);
    return job;
  },

  getJob(jobId: string): Job | null {
    return _jobs.get(jobId) ?? null;
  },

  updateJob(jobId: string, update: Partial<Omit<Job, "jobId">>): void {
    const job = _jobs.get(jobId);
    if (job) _jobs.set(jobId, { ...job, ...update });
  },

  getRunningJob(ticker: string): Job | null {
    for (const job of _jobs.values()) {
      if (job.ticker === ticker.toUpperCase() && job.status === "running") {
        return job;
      }
    }
    return null;
  },

  // ── Reports ─────────────────────────────────────────────────────────────────

  createReport(data: Omit<ReportFile, "id" | "uploadedAt">): ReportFile {
    const report: ReportFile = {
      id: crypto.randomUUID(),
      ...data,
      uploadedAt: new Date().toISOString(),
    };
    const list = _reports.get(data.ticker) ?? [];
    list.unshift(report);
    _reports.set(data.ticker, list);
    return report;
  },

  getReports(ticker: string): ReportFile[] {
    return _reports.get(ticker.toUpperCase()) ?? [];
  },

  getLatestReport(ticker: string): ReportFile | null {
    return _reports.get(ticker.toUpperCase())?.[0] ?? null;
  },
};

// ─── Step labels (shared with analysis engine) ───────────────────────────────

export const ANALYSIS_STEPS = [
  "ดึงข้อมูลรายงานความยั่งยืน",
  "โหลดงบการเงินและ 56-1 One Report",
  "ตรวจสอบฐานข้อมูลข่าวและสื่อ",
  "วิเคราะห์ความสอดคล้องของ ESG claims",
  "คำนวณ Inconsistency Score",
  "จัดเตรียมรายงานผล",
] as const;
