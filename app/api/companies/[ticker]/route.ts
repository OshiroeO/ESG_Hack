import { db } from "@/lib/mockDb";
import { NextResponse } from "next/server";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker } = await params;
  const company = db.getCompany(ticker);
  if (!company) {
    return NextResponse.json({ error: "ไม่พบบริษัท" }, { status: 404 });
  }
  return NextResponse.json(company);
}
