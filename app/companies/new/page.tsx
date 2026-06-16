"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Step = 1 | 2 | 3;
type AnimDir = "right" | "left";

const SECTORS = [
  { id: "Energy",      icon: "⚡", active: "bg-orange-50 border-orange-400 text-orange-700" },
  { id: "Materials",   icon: "⛏️", active: "bg-stone-50 border-stone-400 text-stone-700" },
  { id: "Utilities",   icon: "💧", active: "bg-blue-50 border-blue-400 text-blue-700" },
  { id: "Agriculture", icon: "🌾", active: "bg-green-50 border-green-400 text-green-700" },
  { id: "Technology",  icon: "💻", active: "bg-violet-50 border-violet-400 text-violet-700" },
  { id: "Finance",     icon: "🏦", active: "bg-indigo-50 border-indigo-400 text-indigo-700" },
  { id: "Healthcare",  icon: "🏥", active: "bg-rose-50 border-rose-400 text-rose-700" },
  { id: "Consumer",    icon: "🛒", active: "bg-amber-50 border-amber-400 text-amber-700" },
];

const DOC_TYPES = [
  {
    name: "56-1 One Report",
    icon: "⭐",
    badge: "แนะนำที่สุด",
    badgeColor: "bg-emerald-100 text-emerald-700 border-emerald-200",
    desc: "รายงานประจำปีที่บริษัทจดทะเบียนต้องยื่น ก.ล.ต. ทุกปี มีข้อมูล ESG ครบที่สุด",
    steps: [
      "เปิด set.or.th",
      "ค้นหาชื่อบริษัทหรือ Ticker ช่อง \"ค้นหา\" บนสุด",
      "คลิกชื่อบริษัท → เลือกเมนู \"สารสนเทศ\"",
      "เลือก \"แบบ 56-1 One Report\" → ดาวน์โหลด PDF ปีล่าสุด",
    ],
    url: "https://www.set.or.th",
    urlLabel: "ไปที่ set.or.th",
  },
  {
    name: "Sustainability Report",
    icon: "🌱",
    badge: "ถ้ามี",
    badgeColor: "bg-blue-50 text-blue-600 border-blue-200",
    desc: "รายงานความยั่งยืนแยกต่างหาก บางบริษัทออกเพิ่มเติมจาก 56-1 มีรายละเอียด ESG ลึกกว่า",
    steps: [
      "ไปที่เว็บไซต์บริษัทโดยตรง",
      "ค้นหาหัวข้อ \"นักลงทุนสัมพันธ์\" หรือ \"Investor Relations\"",
      "ดูในส่วน \"รายงาน\" หรือ \"Downloads\"",
    ],
    url: null,
    urlLabel: null,
  },
  {
    name: "Annual Report (56-2)",
    icon: "📋",
    badge: "สำรอง",
    badgeColor: "bg-gray-100 text-gray-600 border-gray-200",
    desc: "รายงานประจำปีแบบย่อ มีข้อมูล ESG น้อยกว่า 56-1 แต่ใช้แทนได้ถ้าหาไม่เจอ",
    steps: [
      "ไปที่ set.or.th",
      "ค้นหาบริษัท → เลือก \"สารสนเทศ\" → \"รายงานประจำปี (56-2)\"",
    ],
    url: "https://www.set.or.th",
    urlLabel: "ไปที่ set.or.th",
  },
];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, i) => CURRENT_YEAR - 1 - i);

export default function NewCompanyPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>(1);
  const [animDir, setAnimDir] = useState<AnimDir>("right");

  // Form state
  const [ticker, setTicker] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [sector, setSector] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [year, setYear] = useState(CURRENT_YEAR - 1);
  const [dragging, setDragging] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const go = (next: Step, dir: AnimDir) => {
    setAnimDir(dir);
    setStep(next);
    setError("");
  };

  const handleFile = (f: File | null) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      setError("รองรับเฉพาะไฟล์ .pdf เท่านั้น");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setError("ไฟล์ใหญ่เกิน 20MB");
      return;
    }
    setError("");
    setFile(f);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");

    // 1. Create company
    const coRes = await fetch("/api/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker: ticker.toUpperCase(), company: companyName, sector }),
    });
    const coData = await coRes.json();
    if (!coRes.ok) {
      setError(coData.error ?? "สร้างบริษัทไม่สำเร็จ");
      setSubmitting(false);
      return;
    }

    // 2. Upload file (optional)
    if (file) {
      const form = new FormData();
      form.append("file", file);
      form.append("ticker", ticker.toUpperCase());
      form.append("reportYear", year.toString());
      await fetch("/api/upload", { method: "POST", body: form });
    }

    // 3. Navigate to analyze
    router.push(`/analyze/${ticker.toUpperCase()}`);
  };

  const step1Valid = ticker.trim().length >= 2 && companyName.trim().length >= 2 && sector;
  const selectedSector = SECTORS.find((s) => s.id === sector);

  const animClass =
    animDir === "right"
      ? "[animation:slide-in-right_0.25s_ease_both]"
      : "[animation:slide-in-left_0.25s_ease_both]";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Nav */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center gap-3">
          <button
            onClick={() => router.push("/")}
            className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="w-px h-5 bg-gray-200" />
          <span className="text-sm font-bold text-gray-900">เพิ่มบริษัทใหม่</span>

          {/* Step indicator compact */}
          <div className="ml-auto flex items-center gap-1.5">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`flex items-center gap-1.5 ${s < step ? "cursor-pointer" : ""}`}
                onClick={() => s < step && go(s as Step, "left")}
              >
                <div
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center transition-all duration-300 ${
                    s < step
                      ? "bg-emerald-500 text-white"
                      : s === step
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {s < step ? (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : s}
                </div>
                {s < 3 && <div className={`w-5 h-px transition-colors duration-300 ${s < step ? "bg-emerald-300" : "bg-gray-200"}`} />}
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        {/* Step labels */}
        <div className="flex gap-2 mb-8 [animation:fade-in_0.3s_ease_both]">
          {[
            { n: 1, label: "ข้อมูลบริษัท" },
            { n: 2, label: "อัปโหลดเอกสาร" },
            { n: 3, label: "ยืนยัน" },
          ].map(({ n, label }) => (
            <div
              key={n}
              className={`text-xs font-semibold px-3 py-1 rounded-full transition-all duration-300 ${
                n === step
                  ? "bg-indigo-100 text-indigo-700"
                  : n < step
                  ? "text-emerald-600"
                  : "text-gray-400"
              }`}
            >
              {n < step ? "✓ " : ""}{label}
            </div>
          ))}
        </div>

        {/* ─── Step 1: Company Info ──────────────────────────────────────── */}
        {step === 1 && (
          <div key={1} className={animClass}>
            <h1 className="text-2xl font-black text-gray-900 mb-1">ข้อมูลบริษัท</h1>
            <p className="text-sm text-gray-500 mb-7">กรอกข้อมูลพื้นฐานของบริษัทที่ต้องการวิเคราะห์</p>

            <div className="space-y-5">
              {/* Ticker */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                  Ticker Symbol
                  <span className="ml-2 text-xs font-normal text-gray-400">เช่น PTT, GULF, ADVANC</span>
                </label>
                <input
                  type="text"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  placeholder="เช่น CPF"
                  maxLength={10}
                  className="w-full text-lg border border-gray-200 rounded-xl px-4 py-3 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono font-black text-indigo-600 uppercase tracking-widest placeholder:text-sm placeholder:font-normal placeholder:text-gray-300 placeholder:tracking-normal"
                />
                <p className="text-xs text-gray-400 mt-1.5">ตัวอักษรภาษาอังกฤษและตัวเลขเท่านั้น</p>
              </div>

              {/* Company name */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <label className="block text-sm font-bold text-gray-700 mb-1.5">ชื่อบริษัท</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="เช่น Charoen Pokphand Foods PCL"
                  className="w-full text-sm border border-gray-200 rounded-xl px-4 py-3 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-800 placeholder:text-gray-300"
                />
              </div>

              {/* Sector */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <label className="block text-sm font-bold text-gray-700 mb-3">
                  กลุ่มธุรกิจ (Sector)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SECTORS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSector(s.id)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold border-2 transition-all flex items-center gap-1.5 ${
                        sector === s.id
                          ? `${s.active} scale-[1.02]`
                          : "bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      <span>{s.icon}</span>
                      <span>{s.id}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => step1Valid && go(2, "right")}
              disabled={!step1Valid}
              className="w-full mt-6 py-3.5 rounded-2xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-sm shadow-indigo-200"
            >
              ถัดไป — อัปโหลดเอกสาร
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

        {/* ─── Step 2: Upload Document ───────────────────────────────────── */}
        {step === 2 && (
          <div key={2} className={animClass}>
            <h1 className="text-2xl font-black text-gray-900 mb-1">อัปโหลดเอกสาร ESG</h1>
            <p className="text-sm text-gray-500 mb-7">
              ระบบจะใช้ไฟล์นี้วิเคราะห์ความสอดคล้องของ claims{" "}
              <span className="font-semibold text-gray-600">— ข้ามขั้นตอนนี้ได้ถ้าต้องการลองด้วยข้อมูลตัวอย่าง</span>
            </p>

            {/* Document Guide */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-5">
              <button
                type="button"
                onClick={() => setGuideOpen(!guideOpen)}
                className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-base">📖</div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-gray-800">ต้องใช้ไฟล์อะไร? หาจากไหน?</p>
                    <p className="text-xs text-gray-400 mt-0.5">คลิกเพื่อดูคำแนะนำ</p>
                  </div>
                </div>
                <svg
                  className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${guideOpen ? "rotate-180" : ""}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Guide content */}
              <div
                className="grid transition-all duration-300 ease-in-out"
                style={{ gridTemplateRows: guideOpen ? "1fr" : "0fr" }}
              >
                <div className="overflow-hidden">
                  <div className="px-5 pb-5 border-t border-gray-100 space-y-4 pt-4">
                    {DOC_TYPES.map((doc) => (
                      <div key={doc.name} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                        <div className="flex items-start gap-3">
                          <span className="text-xl mt-0.5">{doc.icon}</span>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <p className="text-sm font-bold text-gray-800">{doc.name}</p>
                              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${doc.badgeColor}`}>
                                {doc.badge}
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mb-2.5">{doc.desc}</p>
                            <div className="space-y-1">
                              {doc.steps.map((s, i) => (
                                <div key={i} className="flex items-start gap-2">
                                  <span className="text-xs font-bold text-gray-400 mt-0.5 shrink-0">{i + 1}.</span>
                                  <span className="text-xs text-gray-600">{s}</span>
                                </div>
                              ))}
                            </div>
                            {doc.url && (
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 mt-2.5 hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {doc.urlLabel}
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}

                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2">
                      <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <p className="text-xs text-amber-700">
                        <strong>นามสกุลไฟล์:</strong> .pdf เท่านั้น &nbsp;|&nbsp; <strong>ขนาดสูงสุด:</strong> 20MB
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Year selector */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-5">
              <label className="block text-sm font-bold text-gray-700 mb-3">ปีของรายงาน</label>
              <div className="flex flex-wrap gap-2">
                {YEARS.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYear(y)}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all ${
                      year === y
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-200"
                        : "bg-gray-50 text-gray-600 border-gray-200 hover:border-indigo-300"
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>

            {/* File upload zone */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-5">
              <label className="block text-sm font-bold text-gray-700 mb-3">ไฟล์ PDF</label>
              <div
                className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer ${
                  dragging
                    ? "border-indigo-400 bg-indigo-50/50"
                    : file
                    ? "border-emerald-300 bg-emerald-50/40"
                    : "border-gray-200 hover:border-indigo-300 hover:bg-slate-50/50"
                }`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0] ?? null); }}
                onClick={() => fileRef.current?.click()}
              >
                <input ref={fileRef} type="file" accept=".pdf" className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />

                {file ? (
                  <div className="flex flex-col items-center gap-2 [animation:scale-in_0.2s_ease_both]">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-2xl">📄</div>
                    <p className="text-sm font-bold text-emerald-700">{file.name}</p>
                    <p className="text-xs text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setFile(null); }}
                      className="text-xs text-red-400 hover:text-red-600 mt-1 font-medium"
                    >
                      เปลี่ยนไฟล์
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 ${dragging ? "bg-indigo-100 border border-indigo-200" : "bg-gray-100 border border-gray-200"}`}>
                      <svg className={`w-6 h-6 transition-colors ${dragging ? "text-indigo-500" : "text-gray-400"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                          d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <p className="text-sm font-semibold text-gray-700">ลากวางหรือคลิกเลือกไฟล์</p>
                    <p className="text-xs text-gray-400">PDF เท่านั้น · ขนาดสูงสุด 20MB</p>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 mb-4 [animation:scale-in_0.15s_ease_both]">
                <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => go(1, "left")}
                className="px-5 py-3.5 rounded-2xl text-sm font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition-all"
              >
                ← ย้อนกลับ
              </button>
              <button
                onClick={() => go(3, "right")}
                className="flex-1 py-3.5 rounded-2xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 shadow-sm shadow-indigo-200"
              >
                {file ? "ถัดไป — ยืนยัน" : "ถัดไป — ข้ามขั้นตอนนี้"}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* ─── Step 3: Confirm ──────────────────────────────────────────── */}
        {step === 3 && (
          <div key={3} className={animClass}>
            <h1 className="text-2xl font-black text-gray-900 mb-1">ยืนยันและเริ่มวิเคราะห์</h1>
            <p className="text-sm text-gray-500 mb-7">ตรวจสอบข้อมูลอีกครั้งก่อนเริ่ม</p>

            {/* Review card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-5">
              <div className="bg-gradient-to-r from-indigo-50 to-violet-50 border-b border-gray-100 p-5">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-white border border-indigo-100 shadow-sm flex items-center justify-center text-2xl">
                    {selectedSector?.icon ?? "🏢"}
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-gray-900">{companyName}</h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-mono font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded text-sm">{ticker}</span>
                      <span className="text-sm text-gray-500">{sector}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${file ? "bg-emerald-100" : "bg-gray-100"}`}>
                    {file ? "📄" : "📊"}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-700">เอกสาร</p>
                    <p className="text-xs text-gray-500">
                      {file ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB) — ปี ${year}` : "ใช้ข้อมูล mock ตัวอย่าง"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                    <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-700">สิ่งที่จะเกิดขึ้น</p>
                    <p className="text-xs text-gray-500">ระบบจะวิเคราะห์ ESG claims และคำนวณ Inconsistency Score</p>
                  </div>
                </div>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 mb-4 [animation:scale-in_0.15s_ease_both]">
                <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => go(2, "left")}
                disabled={submitting}
                className="px-5 py-3.5 rounded-2xl text-sm font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 transition-all disabled:opacity-40"
              >
                ← ย้อนกลับ
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 py-3.5 rounded-2xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-200"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    กำลังสร้าง...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    เริ่มวิเคราะห์เลย
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
