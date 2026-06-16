import { describe, it, expect } from "vitest";
import { extractClaims } from "@/lib/analysisEngine/extractClaims";
import { gatherEvidence } from "@/lib/analysisEngine/gatherEvidence";
import { scoreClaim } from "@/lib/analysisEngine/scoreClaim";
import { db } from "@/lib/mockDb";

describe("extractClaims", () => {
  it("returns claims array for known ticker (GPE)", async () => {
    const claims = await extractClaims("GPE");
    expect(Array.isArray(claims)).toBe(true);
    expect(claims.length).toBeGreaterThan(0);
  }, 5000);

  it("each claim has required fields", async () => {
    const claims = await extractClaims("CWU");
    claims.forEach((c) => {
      expect(c.text).toBeTruthy();
      expect(["Environmental", "Social", "Governance"]).toContain(c.category);
      expect(c.pageReference).toBeTruthy();
    });
  }, 5000);

  it("returns fallback claims for unknown ticker", async () => {
    const claims = await extractClaims("XXXX");
    expect(claims.length).toBeGreaterThan(0);
    // fallback ต้องครบ 3 หมวด
    const categories = claims.map((c) => c.category);
    expect(categories).toContain("Environmental");
    expect(categories).toContain("Social");
    expect(categories).toContain("Governance");
  }, 5000);

  it("is case-insensitive for ticker", async () => {
    const upper = await extractClaims("GPE");
    const lower = await extractClaims("gpe");
    expect(upper.length).toBe(lower.length);
  }, 10000);

  it("returns same claim count as seeded analysis for SRA", async () => {
    const claims = await extractClaims("SRA");
    const seeded = db.getAnalysis("SRA");
    expect(claims.length).toBe(seeded?.claims.length);
  }, 5000);
}, );

describe("gatherEvidence", () => {
  it("returns evidence array for known claim", async () => {
    const analysis = db.getAnalysis("GPE")!;
    const firstClaim = analysis.claims[0];
    const evidence = await gatherEvidence(firstClaim.text, "GPE");
    expect(Array.isArray(evidence)).toBe(true);
    expect(evidence.length).toBeGreaterThan(0);
  }, 5000);

  it("each evidence item has required fields", async () => {
    const analysis = db.getAnalysis("CWU")!;
    const claim = analysis.claims[0];
    const evidence = await gatherEvidence(claim.text, "CWU");
    evidence.forEach((ev) => {
      expect(ev.description).toBeTruthy();
      expect(ev.source).toBeTruthy();
      expect(["financial", "news", "report"]).toContain(ev.type);
    });
  }, 5000);

  it("returns fallback evidence for unknown ticker", async () => {
    const evidence = await gatherEvidence("some claim text", "XXXX");
    expect(evidence.length).toBeGreaterThan(0);
    expect(evidence[0].description).toBeTruthy();
  }, 5000);

  it("returns fallback evidence for unmatched claim text", async () => {
    const evidence = await gatherEvidence("คำกล่าวอ้างที่ไม่มีในระบบ", "GPE");
    expect(evidence.length).toBeGreaterThan(0);
  }, 5000);
});

describe("scoreClaim", () => {
  it("returns valid verdict and score for known claim", async () => {
    const analysis = db.getAnalysis("GPE")!;
    const claim = analysis.claims[0];
    const result = await scoreClaim(claim.text, "GPE", claim.evidence);

    expect(["supported", "contradicted", "no_evidence"]).toContain(result.verdict);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.reasoning).toBeTruthy();
  }, 5000);

  it("contradicted claims score >= 65", async () => {
    const analysis = db.getAnalysis("GPE")!;
    const contradicted = analysis.claims.filter((c) => c.verdict === "contradicted");
    expect(contradicted.length).toBeGreaterThan(0);

    for (const claim of contradicted.slice(0, 2)) {
      const result = await scoreClaim(claim.text, "GPE", claim.evidence);
      expect(result.verdict).toBe("contradicted");
      expect(result.score).toBeGreaterThanOrEqual(65);
    }
  }, 15000);

  it("supported claims score < 35", async () => {
    const analysis = db.getAnalysis("CWU")!;
    const supported = analysis.claims.filter((c) => c.verdict === "supported");
    expect(supported.length).toBeGreaterThan(0);

    const result = await scoreClaim(supported[0].text, "CWU", supported[0].evidence);
    expect(result.verdict).toBe("supported");
    expect(result.score).toBeLessThan(35);
  }, 5000);

  it("returns default no_evidence for unknown ticker", async () => {
    const result = await scoreClaim("some claim", "XXXX", []);
    expect(result.verdict).toBe("no_evidence");
    expect(result.score).toBe(50);
  }, 5000);
});

describe("Score consistency: verdict ↔ score range", () => {
  it("all GPE claims have score matching their verdict range", async () => {
    const analysis = db.getAnalysis("GPE")!;
    for (const claim of analysis.claims) {
      const result = await scoreClaim(claim.text, "GPE", claim.evidence);
      if (result.verdict === "supported") {
        expect(result.score).toBeLessThan(35);
      } else if (result.verdict === "contradicted") {
        expect(result.score).toBeGreaterThanOrEqual(65);
      } else {
        expect(result.score).toBeGreaterThanOrEqual(35);
        expect(result.score).toBeLessThan(65);
      }
    }
  }, 30000);
});
