@AGENTS.md

# ESG Greenwashing Detector — Project Guide

เครื่องมือช่วย analyst ตรวจสอบว่าคำกล่าวอ้างด้าน ESG ของบริษัทจดทะเบียน
สอดคล้องกับข้อมูลจริง (งบการเงิน / รายงานอิสระ / ข่าว) หรือไม่

---

## Quick Start

```bash
npm run dev          # http://localhost:3000
npm run build        # production build
npx tsc --noEmit     # type-check (ถ้า tsc ใน PATH พัง ใช้: node node_modules/typescript/lib/tsc.js --noEmit)
```

> **Note:** Next.js 16 ใช้ Turbopack เป็น default
> ถ้าเจอ error "React Client Manifest" ให้ลบ `.next/` แล้ว restart server
> อย่าแก้ `next.config.ts` ระหว่างที่ server รันอยู่ เพราะ hot-reload จะทำให้ Turbopack manifest พัง

---

## Prototype Status — Phase ที่เสร็จแล้ว

| Phase | สถานะ | รายละเอียด |
|-------|--------|------------|
| 1 — Setup | ✅ | Next.js 16 + TS + Tailwind v4 + Recharts, types, mock data, lib |
| 2 — Company List | ✅ | หน้าแรก grid 4 cards, score blurred, ปุ่มวิเคราะห์ |
| 3 — Loading | ✅ | Dark-screen 6-step animation ~3.5 วินาที |
| 4 — Dashboard | ✅ | Header, score badge, stat cards, claim list expandable |
| 5 — Charts | ✅ | Verdict donut + E/S/G bar chart (Recharts) |
| 6 — Polish | ✅ | Animations, hover states, responsive, smooth expand/collapse |

**ทุก Phase เสร็จแล้ว** — prototype พร้อม present

---

## โครงสร้างไฟล์

```
/app
  page.tsx                      หน้าหลัก — รายชื่อบริษัท 4 การ์ด
  layout.tsx                    Root layout + metadata
  globals.css                   Tailwind import + custom keyframes (fade-in, slide-up)
  analyze/[ticker]/page.tsx     หน้าวิเคราะห์ — loading → result dashboard

/components
  CompanyCard.tsx               Card บนหน้าหลัก (hover lift, sector accent bar, lock icon)
  LoadingAnalysis.tsx           Dark-screen loading ปลอม 6 steps
  ScoreBadge.tsx                แสดง score + สี (เขียว/เหลือง/แดง) — 3 size: sm/md/lg
  ClaimCard.tsx                 Expandable claim card + smooth slide animation
  charts/
    VerdictDonut.tsx            Pie/donut chart สัดส่วน supported/contradicted/no_evidence
    CategoryBar.tsx             Bar chart avg score แยก Environmental/Social/Governance

/data
  companies.json                รายชื่อ 4 บริษัท (ticker, company, sector)
  analysis.json                 ผลวิเคราะห์ 4 บริษัท รวม 20 claims

/types
  index.ts                      Verdict, Evidence, Claim, CompanyAnalysis, CompanySummary

/lib
  getCompanyAnalysis.ts         getCompanies() + getCompanyAnalysis(ticker) + sync version
```

---

## Data Schema

```typescript
type Verdict = "supported" | "contradicted" | "no_evidence"

interface Claim {
  id: string
  text: string                   // คำกล่าวอ้าง ESG ภาษาไทย
  category: "Environmental" | "Social" | "Governance"
  verdict: Verdict
  score: number                  // 0–100 (สูง = ขัดแย้ง/เสี่ยงมาก)
  evidence: Evidence[]
}

interface Evidence {
  description: string
  source: string                 // แหล่งที่มา เช่น "56-1 One Report 2024, หน้า 42"
  type: "financial" | "news" | "report"
}

interface CompanyAnalysis {
  ticker: string
  company: string
  sector: string
  overallScore: number           // 0–100 aggregate risk score
  claims: Claim[]
}
```

---

## Mock Companies

| Ticker | บริษัท | Sector | overallScore | ลักษณะเคส |
|--------|--------|--------|-------------|-----------|
| GPE | GreenPath Energy | Energy | 74 | เคสเลวร้าย — หลายขัดแย้ง (ถ่านหิน vs. คำอ้าง net-zero) |
| NMC | NovaMine Corp | Materials | 61 | เคสกลาง — บางดี บางขัดแย้ง |
| CWU | ClearWater Utilities | Utilities | 24 | เคสดี — ส่วนใหญ่ supported |
| SRA | SunRise Agro | Agriculture | 47 | เคสกลาง — ปนกัน |

---

## Score Logic

| ช่วงคะแนน | สี | ความหมาย |
|-----------|----|----------|
| 0–34 | เขียว (emerald) | สอดคล้องดี |
| 35–64 | เหลือง (amber) | ควรตรวจสอบ |
| 65–100 | แดง (red) | ความเสี่ยงสูง |

ดูได้ที่ `components/ScoreBadge.tsx:getScoreConfig()`

---

## User Flow

```
/ (homepage)
  └─ กดปุ่ม "วิเคราะห์" บน CompanyCard
       └─ /analyze/[ticker]
            ├─ phase="loading"  → LoadingAnalysis (6 steps, ~3.5 วิ)
            └─ phase="result"   → Dashboard (fade-in)
                  ├─ Company header + sector gradient
                  ├─ Overall ScoreBadge (lg)
                  ├─ Stat cards (4 ตัว)
                  ├─ Charts (donut + bar)
                  └─ ClaimCards (sorted by score desc, expandable)
```

---

## ข้อจำกัดของ Prototype นี้

- **ไม่มี API จริง** — ข้อมูลทั้งหมดมาจาก `/data/*.json`
- **ไม่มี localStorage** — state อยู่ใน React memory ระหว่าง session
- **Loading ปลอม** — `setTimeout` จำลอง delay ไม่ได้ call backend จริง
- **Mock data ไม่ใช่ข้อมูลบริษัทจริง** — ห้ามใช้ตัดสินใจลงทุน

---

## สิ่งที่ต้องทำถ้าต่อ Phase ถัดไป (Real API)

1. **Backend** — เชื่อม Anthropic API อ่าน PDF รายงาน ESG แล้ว extract claims
2. **ข้อมูลการเงิน** — ดึงจาก SET API / Morningstar / Bloomberg
3. **ข้อมูลข่าว** — ดึงจาก NewsAPI / Google News RSS
4. **Auth** — ถ้าจะเปิดให้หลายคนใช้
5. **DB** — เก็บผลวิเคราะห์ไว้ไม่ต้อง re-run ทุกครั้ง
6. **เพิ่มบริษัท** — ตอนนี้มีแค่ 4 ใน mock data

---

## Known Issues / Gotchas

- **Turbopack + config change = crash** — ถ้าแก้ `next.config.ts` ระหว่าง dev server รัน
  จะเกิด "React Client Manifest" error → แก้ด้วย `rm -rf .next && npm run dev`
- **`npx tsc` อาจพัง** เพราะ symlink ใน `.bin/` — ใช้ `node node_modules/typescript/lib/tsc.js --noEmit` แทน
- **cSpell warnings** บน Thai text — ไม่ใช่ error จริง เป็นแค่ spell checker ที่ไม่รู้ภาษาไทย

---

## Stack

| เทคโนโลยี | Version | หมายเหตุ |
|-----------|---------|----------|
| Next.js | 16.2.9 | App Router, Turbopack default |
| React | 19.2.4 | |
| TypeScript | 5.9.3 | strict mode |
| Tailwind CSS | v4 | ไม่ใช้ `tailwind.config.js` — config อยู่ใน `globals.css` |
| Recharts | 3.8.x | สำหรับ chart ทั้งหมด |
