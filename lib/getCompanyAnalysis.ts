import type { CompanyAnalysis, CompanySummary } from "@/types";
import analysisData from "@/data/analysis.json";
import companiesData from "@/data/companies.json";

export function getCompanies(): CompanySummary[] {
  return companiesData as CompanySummary[];
}

export async function getCompanyAnalysis(
  ticker: string
): Promise<CompanyAnalysis | null> {
  await new Promise((resolve) =>
    setTimeout(resolve, 2500 + Math.random() * 1000)
  );
  const result = (analysisData as CompanyAnalysis[]).find(
    (c) => c.ticker === ticker.toUpperCase()
  );
  return result ?? null;
}

export function getCompanyAnalysisSync(
  ticker: string
): CompanyAnalysis | null {
  const result = (analysisData as CompanyAnalysis[]).find(
    (c) => c.ticker === ticker.toUpperCase()
  );
  return result ?? null;
}
