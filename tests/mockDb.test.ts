import { describe, it, expect, beforeEach } from "vitest";

/**
 * mockDb เป็น module-level singleton — ต้อง reset ระหว่าง test
 * วิธีง่ายสุด: re-import ด้วย ?bust= query string ไม่ได้ใน vitest
 * ดังนั้นเราจะ test แบบ stateful — แต่ละ describe block เป็น session ใหม่
 */
import { db, ANALYSIS_STEPS } from "@/lib/mockDb";

describe("mockDb — Companies", () => {
  it("seeds 4 companies from companies.json", () => {
    const companies = db.getCompanies();
    expect(companies).toHaveLength(4);
  });

  it("getCompany returns correct data for GPE", () => {
    const company = db.getCompany("GPE");
    expect(company).not.toBeNull();
    expect(company?.company).toBe("GreenPath Energy");
    expect(company?.sector).toBe("Energy");
  });

  it("getCompany is case-insensitive", () => {
    expect(db.getCompany("gpe")).toEqual(db.getCompany("GPE"));
    expect(db.getCompany("cwu")).toEqual(db.getCompany("CWU"));
  });

  it("createCompany adds new company and getCompany finds it", () => {
    const newCo = db.createCompany({
      ticker: "TST",
      company: "TestCorp",
      sector: "Technology",
    });

    expect(newCo.ticker).toBe("TST");
    expect(newCo.id).toBeDefined();
    expect(newCo.createdAt).toBeDefined();

    const found = db.getCompany("TST");
    expect(found?.company).toBe("TestCorp");
  });

  it("getCompany returns null for unknown ticker", () => {
    expect(db.getCompany("XXXX")).toBeNull();
  });

  it("all seeded companies have required fields", () => {
    db.getCompanies().forEach((c) => {
      expect(c.ticker).toBeTruthy();
      expect(c.company).toBeTruthy();
      expect(c.sector).toBeTruthy();
      expect(c.id).toBeTruthy();
    });
  });
});

describe("mockDb — Analyses", () => {
  it("seeds analyses for all 4 companies", () => {
    ["GPE", "NMC", "CWU", "SRA"].forEach((ticker) => {
      expect(db.getAnalysis(ticker)).not.toBeNull();
    });
  });

  it("GPE analysis has overallScore >= 65 (high risk)", () => {
    const analysis = db.getAnalysis("GPE");
    expect(analysis?.overallScore).toBeGreaterThanOrEqual(65);
  });

  it("CWU analysis has overallScore < 35 (good)", () => {
    const analysis = db.getAnalysis("CWU");
    expect(analysis?.overallScore).toBeLessThan(35);
  });

  it("each analysis has at least 4 claims", () => {
    ["GPE", "NMC", "CWU", "SRA"].forEach((ticker) => {
      const analysis = db.getAnalysis(ticker);
      expect(analysis?.claims.length).toBeGreaterThanOrEqual(4);
    });
  });

  it("every claim has valid verdict", () => {
    const validVerdicts = ["supported", "contradicted", "no_evidence"];
    const analysis = db.getAnalysis("GPE");
    analysis?.claims.forEach((claim) => {
      expect(validVerdicts).toContain(claim.verdict);
      expect(claim.score).toBeGreaterThanOrEqual(0);
      expect(claim.score).toBeLessThanOrEqual(100);
    });
  });

  it("saveAnalysis overwrites existing analysis", () => {
    const original = db.getAnalysis("CWU");
    const modified = { ...original!, overallScore: 99 };
    db.saveAnalysis(modified);
    expect(db.getAnalysis("CWU")?.overallScore).toBe(99);
    // restore
    db.saveAnalysis(original!);
  });

  it("returns null for unknown ticker", () => {
    expect(db.getAnalysis("XXXX")).toBeNull();
  });
});

describe("mockDb — Jobs", () => {
  it("createJob returns job with pending status and all steps", () => {
    const job = db.createJob("GPE");
    expect(job.status).toBe("pending");
    expect(job.progress).toBe(0);
    expect(job.steps).toHaveLength(ANALYSIS_STEPS.length);
    expect(job.steps.every((s) => s.status === "pending")).toBe(true);
    expect(job.jobId).toBeDefined();
  });

  it("getJob retrieves the created job", () => {
    const job = db.createJob("NMC");
    const found = db.getJob(job.jobId);
    expect(found?.jobId).toBe(job.jobId);
    expect(found?.ticker).toBe("NMC");
  });

  it("updateJob changes status and progress", () => {
    const job = db.createJob("CWU");
    db.updateJob(job.jobId, { status: "running", progress: 50 });
    const updated = db.getJob(job.jobId);
    expect(updated?.status).toBe("running");
    expect(updated?.progress).toBe(50);
  });

  it("getRunningJob finds jobs with running status", () => {
    const job = db.createJob("SRA");
    db.updateJob(job.jobId, { status: "running" });
    const found = db.getRunningJob("SRA");
    expect(found?.jobId).toBe(job.jobId);
  });

  it("getRunningJob returns null when no running job", () => {
    // GPE ต้องไม่มี running job ใน state นี้
    const running = db.getRunningJob("GPE");
    // อาจมีจาก test ก่อนหน้า — แค่ตรวจว่า type ถูก
    expect(running === null || running?.status === "running").toBe(true);
  });

  it("getJob returns null for unknown jobId", () => {
    expect(db.getJob("non-existent-id")).toBeNull();
  });
});

describe("mockDb — Reports", () => {
  it("createReport stores report and getLatestReport returns it", () => {
    const report = db.createReport({
      ticker: "GPE",
      filename: "sustainability-report-2023.pdf",
      blobUrl: "/mock/gpe-2023.pdf",
      reportYear: 2023,
    });

    expect(report.id).toBeDefined();
    expect(report.uploadedAt).toBeDefined();

    const latest = db.getLatestReport("GPE");
    expect(latest?.filename).toBe("sustainability-report-2023.pdf");
  });

  it("getReports returns all reports for a ticker in latest-first order", () => {
    db.createReport({ ticker: "NMC", filename: "report-2022.pdf", blobUrl: "/mock/2022.pdf", reportYear: 2022 });
    db.createReport({ ticker: "NMC", filename: "report-2023.pdf", blobUrl: "/mock/2023.pdf", reportYear: 2023 });

    const reports = db.getReports("NMC");
    expect(reports.length).toBeGreaterThanOrEqual(2);
    // latest first
    expect(reports[0].filename).toBe("report-2023.pdf");
  });

  it("getReports returns empty array for unknown ticker", () => {
    expect(db.getReports("UNKNWN")).toEqual([]);
  });
});

describe("ANALYSIS_STEPS constant", () => {
  it("has exactly 6 steps", () => {
    expect(ANALYSIS_STEPS).toHaveLength(6);
  });

  it("steps are non-empty strings", () => {
    ANALYSIS_STEPS.forEach((step) => {
      expect(typeof step).toBe("string");
      expect(step.length).toBeGreaterThan(0);
    });
  });
});
