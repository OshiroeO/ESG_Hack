import { db } from "@/lib/mockDb";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker } = await params;

  // ตรวจว่ามี running job อยู่ไหม
  const running = db.getRunningJob(ticker);
  if (running) {
    return NextResponse.json(
      { status: "running", jobId: running.jobId },
      { status: 202 }
    );
  }

  const analysis = db.getAnalysis(ticker);
  if (!analysis) {
    return NextResponse.json(
      { error: "ยังไม่มีผลวิเคราะห์ — กด Analyze เพื่อเริ่ม" },
      { status: 404 }
    );
  }

  return NextResponse.json(analysis);
}
