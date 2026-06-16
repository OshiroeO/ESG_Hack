import { db } from "@/lib/mockDb";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;
  const job = db.getJob(jobId);

  if (!job) {
    return NextResponse.json({ error: "ไม่พบ job" }, { status: 404 });
  }

  // ไม่คืน result ใน response นี้ (หนักเกินไปสำหรับ polling)
  // frontend ดึง result จาก GET /api/analyze/[ticker] เมื่อ status=done
  const { result: _result, ...jobWithoutResult } = job;

  return NextResponse.json({
    ...jobWithoutResult,
    hasResult: !!job.result,
  });
}
