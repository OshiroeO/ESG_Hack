/**
 * extractClaims.ts — ดึง ESG claims จากรายงานของบริษัท
 *
 * TODO (Phase C): แทนที่ด้วย Claude API
 *   const response = await anthropic.messages.create({
 *     model: "claude-sonnet-4-6",
 *     max_tokens: 2000,
 *     messages: [{ role: "user", content: [
 *       { type: "document", source: { type: "url", url: reportUrl } },
 *       { type: "text", text: EXTRACT_CLAIMS_PROMPT }
 *     ]}]
 *   })
 *   return JSON.parse(response.content[0].text)
 */

import type { Claim } from "@/types";
import rawAnalyses from "@/data/analysis.json";
import type { CompanyAnalysis } from "@/types";

export interface RawClaim {
  text: string;
  category: "Environmental" | "Social" | "Governance";
  pageReference: string;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function extractClaims(
  ticker: string,
  _reportUrl?: string // TODO: ส่ง URL ให้ Claude อ่าน PDF จริง
): Promise<RawClaim[]> {
  // MOCK: simulate Claude reading PDF (~1.2s)
  await delay(1200);

  const analysis = (rawAnalyses as CompanyAnalysis[]).find(
    (a) => a.ticker === ticker.toUpperCase()
  );

  if (!analysis) {
    // บริษัทใหม่ที่ไม่มีใน mock data
    return [
      {
        text: "บริษัทมุ่งมั่นสู่ความเป็นกลางทางคาร์บอนภายในปี 2050",
        category: "Environmental",
        pageReference: "หน้า 12",
      },
      {
        text: "บริษัทให้ความสำคัญกับการพัฒนาทรัพยากรบุคคลและสวัสดิการพนักงาน",
        category: "Social",
        pageReference: "หน้า 28",
      },
      {
        text: "คณะกรรมการมีความหลากหลายและมีกระบวนการกำกับดูแลที่โปร่งใส",
        category: "Governance",
        pageReference: "หน้า 45",
      },
    ];
  }

  // คืน claims จาก mock data (เฉพาะ text + category)
  return analysis.claims.map((c: Claim, i: number) => ({
    text: c.text,
    category: c.category,
    pageReference: `หน้า ${10 + i * 5}`,
  }));
}
