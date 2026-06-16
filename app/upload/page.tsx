"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Company } from "@/lib/mockDb";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, i) => CURRENT_YEAR - i);

export default function UploadPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [ticker, setTicker] = useState(searchParams.get("ticker") ?? "");
  const [year, setYear] = useState(CURRENT_YEAR - 1);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [resultMsg, setResultMsg] = useState("");

  useEffect(() => {
    fetch("/api/companies")
      .then((r) => r.json())
      .then(setCompanies);
  }, []);

  const handleFile = (f: File | null) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      setResultMsg("รองรับเฉพาะไฟล์ .pdf เท่านั้น");
      setStatus("error");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setResultMsg("ไฟล์ใหญ่เกิน 20MB");
      setStatus("error");
      return;
    }
    setFile(f);
    setStatus("idle");
    setResultMsg("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !ticker) return;

    setStatus("uploading");
    const form = new FormData();
    form.append("file", file);
    form.append("ticker", ticker);
    form.append("reportYear", year.toString());

    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json();

    if (!res.ok) {
      setResultMsg(data.error ?? "อัปโหลดไม่สำเร็จ");
      setStatus("error");
      return;
    }

    setStatus("success");
    setResultMsg(`อัปโหลด "${file.name}" สำเร็จ`);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Nav */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center gap-3">
          <button onClick={() => router.push("/")}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-all">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="w-px h-5 bg-gray-200" />
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-indigo-600 rounded-md flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="text-sm font-bold text-gray-900">อัปโหลดรายงาน ESG</span>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10 [animation:slide-up_0.4s_ease_both]">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-gray-900 mb-1">อัปโหลด PDF รายงาน</h1>
          <p className="text-sm text-gray-500">
            56-1 One Report, Sustainability Report, หรือ Annual Report ที่มี ESG disclosure
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Company select */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <label className="block text-sm font-bold text-gray-700 mb-3">
              เลือกบริษัท
            </label>
            <select
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              required
              className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-800"
            >
              <option value="">-- เลือกบริษัท --</option>
              {companies.map((c) => (
                <option key={c.ticker} value={c.ticker}>
                  {c.company} ({c.ticker})
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-2">
              ยังไม่มีบริษัทที่ต้องการ?{" "}
              <button type="button" onClick={() => router.push("/companies/new")}
                className="text-indigo-600 font-semibold hover:underline">
                เพิ่มบริษัทใหม่
              </button>
            </p>
          </div>

          {/* Year */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <label className="block text-sm font-bold text-gray-700 mb-3">
              ปีของรายงาน
            </label>
            <div className="flex flex-wrap gap-2">
              {YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setYear(y)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                    year === y
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:border-indigo-300"
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {/* File drop zone */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <label className="block text-sm font-bold text-gray-700 mb-3">
              ไฟล์ PDF
            </label>
            <div
              className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer ${
                dragging
                  ? "border-indigo-400 bg-indigo-50"
                  : file
                  ? "border-emerald-300 bg-emerald-50"
                  : "border-gray-200 hover:border-indigo-300 hover:bg-slate-50"
              }`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFile(e.dataTransfer.files[0] ?? null);
              }}
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
              />
              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-xl">📄</div>
                  <p className="text-sm font-semibold text-emerald-700">{file.name}</p>
                  <p className="text-xs text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  <button type="button" onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="text-xs text-red-500 hover:text-red-700 mt-1">
                    เปลี่ยนไฟล์
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-gray-700">ลากวาง หรือคลิกเพื่อเลือกไฟล์</p>
                  <p className="text-xs text-gray-400">PDF เท่านั้น, ขนาดสูงสุด 20MB</p>
                </div>
              )}
            </div>
          </div>

          {/* Status message */}
          {status === "error" && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              <p className="text-sm text-red-700">{resultMsg}</p>
            </div>
          )}
          {status === "success" && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-4 h-4 text-emerald-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                <p className="text-sm font-semibold text-emerald-700">{resultMsg}</p>
              </div>
              <button
                type="button"
                onClick={() => router.push(`/analyze/${ticker}`)}
                className="text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 px-4 py-2 rounded-xl transition-colors"
              >
                วิเคราะห์บริษัทนี้เลย →
              </button>
            </div>
          )}

          {/* Submit */}
          {status !== "success" && (
            <button
              type="submit"
              disabled={!file || !ticker || status === "uploading"}
              className="w-full py-3 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {status === "uploading" ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  กำลังอัปโหลด...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  อัปโหลดรายงาน
                </>
              )}
            </button>
          )}
        </form>

        <p className="text-center text-xs text-gray-400 mt-8">
          ไฟล์ที่อัปโหลดจะถูกใช้เพื่อวิเคราะห์ ESG claims เท่านั้น
          (mock mode — ไม่มีการบันทึกไฟล์จริง)
        </p>
      </main>
    </div>
  );
}
