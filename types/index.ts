export type Verdict = "supported" | "contradicted" | "no_evidence";

export interface Evidence {
  description: string;
  source: string;
  type: "financial" | "news" | "report";
}

export interface Claim {
  id: string;
  text: string;
  category: "Environmental" | "Social" | "Governance";
  verdict: Verdict;
  score: number;
  evidence: Evidence[];
}

export interface CompanyAnalysis {
  ticker: string;
  company: string;
  sector: string;
  overallScore: number;
  claims: Claim[];
}

export interface CompanySummary {
  ticker: string;
  company: string;
  sector: string;
}
