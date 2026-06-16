import { db } from "@/lib/mockDb";
import { runAnalysis } from "@/lib/analysisEngine/runAnalysis";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  const { ticker } = body as { ticker?: string };

  if (!ticker) {
    return NextResponse.json({ error: "ต้องระบุ ticker" }, { status: 400 });
  }

  const company = db.getCompany(ticker);
  if (!company) {
    return NextResponse.json(
      { error: `ไม่พบบริษัท ${ticker.toUpperCase()} ในระบบ` },
      { status: 404 }
    );
  }

  // ป้องกัน trigger ซ้ำถ้ายัง running อยู่
  const running = db.getRunningJob(ticker);
  if (running) {
    return NextResponse.json(
      { jobId: running.jobId, status: "running", message: "มี job ที่กำลังรันอยู่" },
      { status: 202 }
    );
  }

  const job = db.createJob(ticker);

  // Fire-and-forget: รัน analysis ใน background
  // TODO (Phase A): ย้ายไป Vercel Queue เพื่อ reliability ใน production
  void runAnalysis(job.jobId, ticker);

  return NextResponse.json(
    { jobId: job.jobId, status: "pending" },
    { status: 202 }
  );
}
