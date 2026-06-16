"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CompanyCard from "@/components/CompanyCard";
import type { Company } from "@/lib/mockDb";

export default function HomePage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/companies")
      .then((r) => r.json())
      .then((data) => { setCompanies(data); setLoading(false); });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Nav */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-indigo-600 rounded-lg flex items-center justify-center shadow-sm shadow-indigo-200">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="text-sm font-bold text-gray-900 tracking-tight">
              ESG Greenwashing Detector
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => router.push("/upload")}
              className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-indigo-600 bg-gray-50 hover:bg-indigo-50 border border-gray-200 hover:border-indigo-200 px-3 py-1.5 rounded-lg transition-all">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              อัปโหลดรายงาน
            </button>
            <button onClick={() => router.push("/companies/new")}
              className="flex items-center gap-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg transition-all shadow-sm shadow-indigo-200">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="hidden sm:inline">เพิ่มบริษัท</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-6 py-10 [animation:slide-up_0.5s_ease_both]">
          <div className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-full px-3 py-1 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-xs font-semibold text-indigo-600 uppercase tracking-widest">
              ESG Intelligence
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900 mb-3 leading-tight">
            ตรวจจับ <span className="text-indigo-600">Greenwashing</span>
            <br className="hidden sm:block" /> ในรายงาน ESG
          </h1>
          <p className="text-gray-500 text-sm sm:text-base max-w-xl leading-relaxed">
            วิเคราะห์ความสอดคล้องระหว่างคำกล่าวอ้างด้าน ESG กับงบการเงิน
            รายงานอิสระ และแหล่งข่าว — ช่วย analyst ระบุจุดเสี่ยงก่อนตัดสินใจ
          </p>
          <div className="flex flex-wrap gap-6 mt-6">
            {[
              { value: loading ? "..." : companies.length, label: "บริษัทในระบบ" },
              { value: "20+", label: "Claims วิเคราะห์แล้ว" },
              { value: "3", label: "ประเภทแหล่งข้อมูล" },
            ].map((s) => (
              <div key={s.label} className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-indigo-600 tabular-nums">{s.value}</span>
                <span className="text-xs text-gray-400 font-medium">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-6 [animation:fade-in_0.6s_ease_both]">
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Verdict:</span>
          {[
            { color: "bg-emerald-500", label: "สอดคล้อง", desc: "หลักฐานยืนยัน" },
            { color: "bg-amber-400", label: "ไม่มีหลักฐาน", desc: "ตรวจสอบไม่ได้" },
            { color: "bg-red-500", label: "ขัดแย้ง", desc: "หลักฐานโต้แย้ง" },
          ].map((v) => (
            <div key={v.label} className="flex items-center gap-2 group">
              <span className={`w-2 h-2 rounded-full ${v.color} group-hover:scale-125 transition-transform`} />
              <span className="text-xs text-gray-600 font-semibold">{v.label}</span>
              <span className="text-xs text-gray-400 hidden sm:inline">— {v.desc}</span>
            </div>
          ))}
        </div>

        {/* Company grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm animate-pulse">
                <div className="flex gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gray-200" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                  </div>
                </div>
                <div className="h-12 bg-gray-100 rounded-xl mb-4" />
                <div className="h-9 bg-gray-200 rounded-xl" />
              </div>
            ))}
          </div>
        ) : companies.length === 0 ? (
          // Empty state
          <div className="text-center py-20 [animation:fade-in_0.4s_ease_both]">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 border border-gray-200 flex items-center justify-center text-2xl mx-auto mb-4">🏢</div>
            <h2 className="text-lg font-bold text-gray-800 mb-1">ยังไม่มีบริษัทในระบบ</h2>
            <p className="text-sm text-gray-500 mb-5">เพิ่มบริษัทแรกเพื่อเริ่มวิเคราะห์ ESG</p>
            <button onClick={() => router.push("/companies/new")}
              className="inline-flex items-center gap-2 bg-indigo-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:bg-indigo-700 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              เพิ่มบริษัทแรก
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {companies.map((company, i) => (
              <div key={company.ticker} style={{ animation: `slide-up 0.4s ease ${i * 80}ms both` }}>
                <CompanyCard company={company} />
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-14 pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-gray-400">ข้อมูลทั้งหมดเป็น mock data — ไม่ใช่ข้อมูลของบริษัทจริง</p>
          <p className="text-xs text-gray-300 font-mono">ESG Greenwashing Detector · Prototype</p>
        </div>
      </main>
    </div>
  );
}
