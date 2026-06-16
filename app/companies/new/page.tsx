"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const SECTORS = ["Energy", "Materials", "Utilities", "Agriculture", "Technology", "Finance", "Healthcare", "Consumer"];

export default function NewCompanyPage() {
  const router = useRouter();
  const [form, setForm] = useState({ ticker: "", company: "", sector: "" });
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    const res = await fetch("/api/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();

    if (!res.ok) {
      setErrorMsg(data.error ?? "เกิดข้อผิดพลาด");
      setStatus("error");
      return;
    }

    router.push(`/upload?ticker=${data.ticker}`);
  };

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-xl mx-auto px-6 h-14 flex items-center gap-3">
          <button onClick={() => router.push("/")}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-all">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="w-px h-5 bg-gray-200" />
          <span className="text-sm font-bold text-gray-900">เพิ่มบริษัทใหม่</span>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-6 py-10 [animation:slide-up_0.4s_ease_both]">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-gray-900 mb-1">เพิ่มบริษัทเข้าระบบ</h1>
          <p className="text-sm text-gray-500">หลังจากเพิ่มแล้ว ระบบจะพาไปที่หน้าอัปโหลดรายงาน ESG</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5">
          {/* Ticker */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">
              Ticker Symbol
              <span className="ml-1 text-xs font-normal text-gray-400">(ตัวอักษรใหญ่ เช่น PTT, GULF)</span>
            </label>
            <input
              type="text"
              value={form.ticker}
              onChange={set("ticker")}
              placeholder="เช่น ADVANC"
              required
              maxLength={10}
              className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono font-bold text-indigo-600 uppercase placeholder:font-normal placeholder:text-gray-400 placeholder:normal-case"
              onInput={(e) => {
                (e.target as HTMLInputElement).value = (e.target as HTMLInputElement).value.toUpperCase();
              }}
            />
          </div>

          {/* Company name */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1.5">ชื่อบริษัท</label>
            <input
              type="text"
              value={form.company}
              onChange={set("company")}
              placeholder="เช่น Advanced Info Service"
              required
              className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2.5 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-800 placeholder:text-gray-400"
            />
          </div>

          {/* Sector */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Sector</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SECTORS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, sector: s }))}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                    form.sector === s
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-gray-50 text-gray-600 border-gray-200 hover:border-indigo-300"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Error */}
          {status === "error" && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3">
              <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              <p className="text-sm text-red-700">{errorMsg}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={!form.ticker || !form.company || !form.sector || status === "loading"}
            className="w-full py-3 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
          >
            {status === "loading" ? (
              <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                เพิ่มบริษัทและไปอัปโหลดรายงาน
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
