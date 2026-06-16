/**
 * gatherEvidence.ts — รวบรวมหลักฐานจากแหล่งข้อมูลภายนอก
 *
 * TODO (Phase D): เชื่อม data sources จริง
 *
 *   Financial data:
 *     const setData = await fetchSETFinancials(ticker)       // SET API / scraping
 *     const annualReport = await fetchAnnualReport(ticker)   // 56-1 PDF
 *
 *   News:
 *     const news = await newsApi.getEverything({             // newsapi.org
 *       q: `${companyName} ESG`,
 *       language: "th",
 *       from: subDays(new Date(), 365).toISOString(),
 *     })
 *
 *   จากนั้นส่งให้ Claude เพื่อ filter evidence ที่เกี่ยวข้องกับ claim นั้นๆ
 */

import type { Evidence } from "@/types";
import rawAnalyses from "@/data/analysis.json";
import type { CompanyAnalysis } from "@/types";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function gatherEvidence(
  claimText: string,
  ticker: string
): Promise<Evidence[]> {
  // MOCK: simulate fetching financial data + news (~900ms)
  await delay(900);

  const analysis = (rawAnalyses as CompanyAnalysis[]).find(
    (a) => a.ticker === ticker.toUpperCase()
  );

  if (!analysis) {
    return [
      {
        description: "ไม่พบรายงานการเงินที่สามารถยืนยันหรือโต้แย้งคำกล่าวอ้างนี้ได้",
        source: "ระบบค้นหาข้อมูล",
        type: "report",
      },
    ];
  }

  // จับคู่ claim จาก text
  const claim = analysis.claims.find((c) =>
    c.text.slice(0, 20) === claimText.slice(0, 20)
  );

  return claim?.evidence ?? [
    {
      description: "ไม่พบหลักฐานที่เกี่ยวข้องโดยตรงกับคำกล่าวอ้างนี้",
      source: "ระบบค้นหาข้อมูล",
      type: "report",
    },
  ];
}
