import { db } from "@/lib/mockDb";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const ticker = formData.get("ticker") as string | null;
  const reportYearRaw = formData.get("reportYear") as string | null;

  if (!file || !ticker || !reportYearRaw) {
    return NextResponse.json(
      { error: "ต้องส่ง file, ticker, และ reportYear" },
      { status: 400 }
    );
  }

  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json(
      { error: "รองรับเฉพาะไฟล์ .pdf เท่านั้น" },
      { status: 400 }
    );
  }

  const maxBytes = 20 * 1024 * 1024; // 20MB
  if (file.size > maxBytes) {
    return NextResponse.json(
      { error: "ไฟล์ใหญ่เกิน 20MB" },
      { status: 413 }
    );
  }

  if (!db.getCompany(ticker)) {
    return NextResponse.json(
      { error: `ไม่พบบริษัท ${ticker.toUpperCase()} ในระบบ` },
      { status: 404 }
    );
  }

  const reportYear = parseInt(reportYearRaw, 10);
  if (isNaN(reportYear)) {
    return NextResponse.json({ error: "reportYear ต้องเป็นตัวเลข" }, { status: 400 });
  }

  // TODO (Phase B): อัปโหลดไป Vercel Blob จริง
  //   const { url } = await put(file.name, file, { access: "public" })
  //   blobUrl = url
  const mockBlobUrl = `/mock-storage/${ticker.toUpperCase()}/${file.name}`;

  const report = db.createReport({
    ticker: ticker.toUpperCase(),
    filename: file.name,
    blobUrl: mockBlobUrl,
    reportYear,
  });

  return NextResponse.json(
    {
      fileId: report.id,
      filename: report.filename,
      blobUrl: report.blobUrl,
      message: "อัปโหลดสำเร็จ (mock — ไม่ได้บันทึกไฟล์จริง)",
    },
    { status: 201 }
  );
}
