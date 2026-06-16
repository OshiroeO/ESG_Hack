/**
 * scoreClaim.ts — ให้ Claude ตัดสิน verdict + score
 *
 * TODO (Phase C): แทนที่ด้วย Claude API พร้อม structured output
 *   const response = await anthropic.messages.create({
 *     model: "claude-sonnet-4-6",
 *     max_tokens: 1000,
 *     tools: [{ name: "score_claim", input_schema: SCORE_SCHEMA }],
 *     tool_choice: { type: "tool", name: "score_claim" },
 *     messages: [{ role: "user", content: buildScoringPrompt(claim, evidence) }]
 *   })
 *   return response.content[0].input as ScoredClaim
 */

import type { Evidence, Verdict } from "@/types";
import rawAnalyses from "@/data/analysis.json";
import type { CompanyAnalysis } from "@/types";

export interface ScoredClaim {
  verdict: Verdict;
  score: number;
  reasoning: string;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function scoreClaim(
  claimText: string,
  ticker: string,
  _evidence: Evidence[] // TODO: ส่งให้ Claude พร้อม evidence จริง
): Promise<ScoredClaim> {
  // MOCK: simulate Claude scoring (~600ms per claim)
  await delay(600);

  const analysis = (rawAnalyses as CompanyAnalysis[]).find(
    (a) => a.ticker === ticker.toUpperCase()
  );

  const existing = analysis?.claims.find(
    (c) => c.text.slice(0, 20) === claimText.slice(0, 20)
  );

  if (existing) {
    return {
      verdict: existing.verdict,
      score: existing.score,
      reasoning: `จากหลักฐานที่พบ claim นี้มี verdict: ${existing.verdict}`,
    };
  }

  // default สำหรับบริษัทใหม่ที่ไม่มีใน mock
  return {
    verdict: "no_evidence",
    score: 50,
    reasoning: "ไม่พบหลักฐานเพียงพอในการตัดสิน",
  };
}
