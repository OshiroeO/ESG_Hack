import { db } from "@/lib/mockDb";
import { NextResponse } from "next/server";

export async function GET() {
  const companies = db.getCompanies();
  return NextResponse.json(companies);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { ticker, company, sector } = body as {
    ticker?: string;
    company?: string;
    sector?: string;
  };

  if (!ticker || !company || !sector) {
    return NextResponse.json(
      { error: "ต้องระบุ ticker, company, และ sector" },
      { status: 400 }
    );
  }

  if (db.getCompany(ticker)) {
    return NextResponse.json(
      { error: `Ticker ${ticker.toUpperCase()} มีอยู่ในระบบแล้ว` },
      { status: 409 }
    );
  }

  const created = db.createCompany({ ticker, company, sector });
  return NextResponse.json(created, { status: 201 });
}
