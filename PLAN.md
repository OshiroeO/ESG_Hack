# ESG Greenwashing Detector — Production Roadmap

> **สถานะปัจจุบัน:** Prototype Phase 1–6 เสร็จครบแล้ว (mock data, ไม่มี API จริง)
> **เป้าหมาย doc นี้:** วางแผน transition จาก prototype → production MVP อย่างละเอียด
> ก่อนลงมือทำ phase ไหน ให้อ่าน section นั้นให้จบก่อน

---

## สารบัญ

1. [Architecture Overview](#1-architecture-overview)
2. [Tech Stack Decisions](#2-tech-stack-decisions)
3. [Database Schema](#3-database-schema)
4. [API Contract](#4-api-contract)
5. [AI Prompt Design](#5-ai-prompt-design)
6. [Phase Breakdown](#6-phase-breakdown)
7. [Environment Variables](#7-environment-variables)
8. [Git Branching Strategy](#8-git-branching-strategy)
9. [Open Questions / Decisions Pending](#9-open-questions--decisions-pending)

---

## 1. Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                        BROWSER                               │
│  Next.js App Router (frontend + API routes รวมกัน)           │
│  pages: / | /analyze/[ticker] | /upload | /admin            │
└────────────────┬────────────────────────────────────────────-┘
                 │ fetch / Server Actions
┌────────────────▼─────────────────────────────────────────────┐
│                    NEXT.JS API ROUTES                        │
│  /api/companies      — CRUD บริษัท                          │
│  /api/analyze        — trigger analysis job                  │
│  /api/job/[id]       — poll job status                       │
│  /api/upload         — รับ PDF → Vercel Blob                 │
└──────┬───────────────────────┬──────────────────────────-────┘
       │                       │
┌──────▼──────┐      ┌─────────▼──────────┐
│  Neon DB    │      │   Vercel Blob      │
│ (PostgreSQL)│      │   (PDF storage)    │
│  via Drizzle│      └────────────────────┘
└──────┬──────┘
       │
┌──────▼──────────────────────────────────────────────────────┐
│                    ANALYSIS ENGINE                          │
│                                                             │
│  Step 1: PDF → Text (Claude Vision หรือ pdf-parse)         │
│  Step 2: Text → ESG Claims (Claude API)                    │
│  Step 3: Claims + Evidence → Verdict + Score (Claude API)  │
│                                                             │
│  รัน async ผ่าน Vercel Functions (timeout 300s)            │
└──────┬──────────────────────┬──────────────────────────────-┘
       │                      │
┌──────▼──────┐    ┌──────────▼──────────┐
│ Claude API  │    │  External Data      │
│ (Anthropic) │    │  - SET/ข่าว         │
│             │    │  - Financial DB     │
└─────────────┘    └─────────────────────┘
```

### Flow หลัก (Happy Path)

```
1. User เพิ่มบริษัท (ticker) ในระบบ
2. User อัปโหลด PDF รายงาน ESG ของบริษัทนั้น
3. กด "วิเคราะห์"
4. System:
   a. สร้าง analysis job (status: pending) ใน DB
   b. ส่ง PDF ไปให้ Claude อ่านและ extract ESG claims
   c. สำหรับแต่ละ claim → ดึง evidence จาก financial data + news
   d. ส่ง claim + evidence ให้ Claude ตัดสิน verdict + score
   e. บันทึกผลลงDB (status: done)
5. Frontend poll job status จนเสร็จ แล้วแสดง dashboard
```

---

## 2. Tech Stack Decisions

### คงไว้จาก prototype
| Component | Technology | เหตุผล |
|-----------|-----------|--------|
| Framework | Next.js 16 App Router | ใช้อยู่แล้ว, API routes ใน project เดียวกัน |
| UI | Tailwind CSS v4 + Recharts | ใช้อยู่แล้ว |
| Language | TypeScript strict | ใช้อยู่แล้ว |

### เพิ่มใหม่
| Component | Technology | เหตุผล |
|-----------|-----------|--------|
| Database | **Neon** (PostgreSQL serverless) | Vercel Marketplace native, free tier ดี, serverless = ไม่ต้องจัดการ connection pool |
| ORM | **Drizzle ORM** | TypeScript-first, เร็ว, schema เป็น code, migrate ง่าย |
| File Storage | **Vercel Blob** | อยู่ใน Vercel ecosystem เดิม, simple API |
| AI | **Claude API** (claude-sonnet-4-6) | อ่าน PDF โดยตรง (vision), ภาษาไทยดี, structured output |
| Job Queue | **Vercel Functions** + DB polling | ง่ายที่สุดสำหรับ MVP — ไม่ต้องตั้ง queue service แยก |
| Auth | **Clerk** | เร็วที่สุด, Vercel Marketplace, Next.js native |
| PDF Parse | **Claude Vision** (primary) | ส่ง PDF เป็น base64 ให้ Claude อ่านตรง — ไม่ต้องติดตั้ง lib เพิ่ม |

> **ทำไมไม่ใช้ Vercel Queues?** ยังเป็น beta, อาจซับซ้อนเกิน MVP ทำ polling แทนก่อน
> **ทำไมไม่ใช้ LangChain?** ซับซ้อนเกินความจำเป็น — เรียก Claude API ตรงง่ายกว่า

---

## 3. Database Schema

```sql
-- ใช้ Drizzle ORM, code อยู่ที่ /db/schema.ts

TABLE companies
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
  ticker      varchar(10) UNIQUE NOT NULL       -- "GPE", "CWU"
  name        text NOT NULL                     -- "GreenPath Energy"
  sector      text NOT NULL
  created_at  timestamp DEFAULT now()

TABLE report_files
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid()
  company_id   uuid REFERENCES companies(id)
  filename     text NOT NULL
  blob_url     text NOT NULL                    -- Vercel Blob URL
  report_year  int
  uploaded_at  timestamp DEFAULT now()

TABLE analyses
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid()
  company_id      uuid REFERENCES companies(id)
  status          text NOT NULL DEFAULT 'pending'
                  -- pending | running | done | error
  overall_score   int                           -- 0–100, null ถ้ายังไม่เสร็จ
  model_used      text                          -- "claude-sonnet-4-6"
  error_message   text                          -- ถ้า status = error
  triggered_at    timestamp DEFAULT now()
  completed_at    timestamp

TABLE claims
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid()
  analysis_id  uuid REFERENCES analyses(id)
  text         text NOT NULL
  category     text NOT NULL    -- Environmental | Social | Governance
  verdict      text NOT NULL    -- supported | contradicted | no_evidence
  score        int NOT NULL     -- 0–100
  sequence     int              -- ลำดับใน report

TABLE evidence
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid()
  claim_id     uuid REFERENCES claims(id)
  description  text NOT NULL
  source       text NOT NULL
  type         text NOT NULL    -- financial | news | report
```

### Indexes ที่ต้องมี
```sql
CREATE INDEX ON analyses(company_id, triggered_at DESC);
CREATE INDEX ON claims(analysis_id);
CREATE INDEX ON evidence(claim_id);
CREATE UNIQUE INDEX ON companies(ticker);
```

---

## 4. API Contract

### Companies
```
GET  /api/companies
     → 200: CompanySummary[]

POST /api/companies
     body: { ticker, name, sector }
     → 201: Company
     → 409: ticker ซ้ำ
```

### Upload
```
POST /api/upload
     multipart/form-data: { file: PDF, ticker, reportYear }
     → 201: { fileId, blobUrl }
     → 400: ไม่ใช่ PDF / ไม่พบ company
     → 413: ไฟล์ใหญ่เกิน 20MB
```

### Analysis
```
POST /api/analyze
     body: { ticker, fileId? }   -- fileId optional ถ้ามี report ล่าสุดอยู่แล้ว
     → 202: { jobId, status: "pending" }
     → 404: ไม่พบ company
     → 429: มี job ที่ยัง running อยู่

GET  /api/analyze/[ticker]
     → 200: CompanyAnalysis (latest done analysis)
     → 404: ไม่พบ / ยังไม่เคยวิเคราะห์
     → 202: { status: "running", jobId } ถ้ายังประมวลผลอยู่

GET  /api/job/[jobId]
     → 200: { jobId, status, progress?, completedAt?, result? }
     -- frontend poll ทุก 2 วิ จนได้ status: "done" | "error"
```

### Response Types (ตรงกับ /types/index.ts เดิม)
```typescript
interface CompanyAnalysis {
  ticker: string
  company: string
  sector: string
  overallScore: number
  claims: Claim[]
}
// Claim, Evidence — เหมือนเดิม ไม่ต้องเปลี่ยน frontend
```

---

## 5. AI Prompt Design

### Prompt 1 — Extract ESG Claims จาก PDF

```
ระบบ: คุณคือผู้เชี่ยวชาญด้าน ESG ที่อ่านรายงานความยั่งยืนของบริษัทจดทะเบียน

ผู้ใช้:
อ่านข้อความต่อไปนี้จากรายงาน ESG ของบริษัท {company} ({ticker})
แล้วแยก ESG claims ทั้งหมดที่สามารถตรวจสอบได้ (verifiable claims)

ข้อความ:
<report_text>
{text}
</report_text>

ส่งคืนเป็น JSON array:
[
  {
    "text": "คำกล่าวอ้างเต็มประโยค",
    "category": "Environmental|Social|Governance",
    "page_reference": "หน้า X"
  }
]

กฎ:
- เอาเฉพาะข้อความที่ตรวจสอบได้จากข้อมูลภายนอก (ตัวเลข, เป้าหมาย, การรับรอง)
- ไม่เอา opinion หรือ vision ที่ไม่มีตัวเลขประกอบ
- ไม่เกิน 10 claims ต่อรายงาน เลือกที่สำคัญที่สุด
```

### Prompt 2 — Verdict + Score สำหรับแต่ละ Claim

```
ระบบ: คุณคือนักวิเคราะห์ ESG อิสระที่ตรวจสอบความน่าเชื่อถือของคำกล่าวอ้าง

ผู้ใช้:
บริษัท: {company} ({ticker})
คำกล่าวอ้าง: "{claim_text}"
หมวด: {category}

หลักฐานที่รวบรวมได้:
<evidence>
{evidence_list}
</evidence>

วิเคราะห์และส่งคืน JSON:
{
  "verdict": "supported|contradicted|no_evidence",
  "score": 0-100,
  "reasoning": "เหตุผลสั้นๆ ภาษาไทย",
  "evidence_used": [
    {
      "description": "สิ่งที่พบ",
      "source": "แหล่งที่มา",
      "type": "financial|news|report"
    }
  ]
}

นิยาม score:
- 0–34: supported — หลักฐานยืนยันชัดเจน
- 35–64: no_evidence — หาหลักฐานไม่พบหรือไม่สมบูรณ์
- 65–100: contradicted — หลักฐานขัดแย้งกับคำกล่าวอ้าง
```

> **ข้อสำคัญ:** ใช้ `tool_use` / structured output ของ Claude API เสมอ
> อย่า parse JSON จาก text ธรรมดา เพราะจะ hallucinate format

---

## 6. Phase Breakdown

> ทำ Phase ตามลำดับ อย่าข้าม
> แต่ละ Phase มี "เกณฑ์ผ่าน" ชัดเจน ผ่านแล้วค่อย commit แล้วขึ้น Phase ถัดไป

---

### Phase A — Git + DB Foundation
**เวลาประมาณ:** 1 วัน

**งาน:**
1. ✅ Setup git branching (main / develop) — ทำหลัง doc นี้เสร็จ
2. สร้าง Neon database ผ่าน Vercel Marketplace
3. ติดตั้ง Drizzle ORM + drizzle-kit
4. เขียน schema ที่ `/db/schema.ts` (ตาม Section 3)
5. `npm run db:migrate` ครั้งแรก
6. Seed DB ด้วย 4 บริษัทจาก mock data
7. สร้าง `/api/companies` (GET)
8. แก้ `getCompanies()` ใน lib ให้ดึงจาก DB แทน JSON

**เกณฑ์ผ่าน:**
- `GET /api/companies` คืน 4 บริษัทจาก DB จริง
- หน้าแรก render ได้เหมือนเดิม (ไม่ต้องเปลี่ยน UI)

**commands ที่ต้องใช้:**
```bash
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit
```

**ไฟล์ใหม่ที่ต้องสร้าง:**
```
/db
  schema.ts      -- Drizzle table definitions
  index.ts       -- connection + db export
  seed.ts        -- seed script ใส่ mock companies
/drizzle.config.ts
```

---

### Phase B — File Upload + PDF Storage
**เวลาประมาณ:** 1 วัน

**งาน:**
1. เพิ่ม Vercel Blob ผ่าน Vercel Marketplace (หรือ `@vercel/blob`)
2. สร้าง `POST /api/upload` — รับ PDF, อัปโหลดไป Blob, บันทึก URL ลง DB
3. สร้างหน้า `/upload` — form upload PDF + เลือก ticker + ปีรายงาน
4. Validate: ต้องเป็น PDF, ขนาดไม่เกิน 20MB

**เกณฑ์ผ่าน:**
- อัปโหลด PDF แล้วเห็น URL ใน Vercel Blob dashboard
- บันทึก record ใน `report_files` table ถูกต้อง

**commands:**
```bash
npm install @vercel/blob
```

---

### Phase C — Analysis Engine (Core)
**เวลาประมาณ:** 3–4 วัน — Phase นี้สำคัญที่สุด

**งาน:**
1. ติดตั้ง Anthropic SDK
2. เขียน `lib/extractClaims.ts` — ส่ง PDF URL → Claude → ESG claims[]
3. เขียน `lib/gatherEvidence.ts` — สำหรับแต่ละ claim ดึง evidence (ก่อนใช้ mock evidence ก็ได้)
4. เขียน `lib/scoreClaim.ts` — ส่ง claim + evidence → Claude → verdict + score
5. เขียน `lib/runAnalysis.ts` — orchestrate ทั้ง 3 ขั้นตอน, บันทึกลง DB ระหว่างทาง
6. สร้าง `POST /api/analyze` — สร้าง job ใน DB, เรียก `runAnalysis()` async
7. สร้าง `GET /api/job/[jobId]` — poll status
8. แก้ `GET /api/analyze/[ticker]` — ดึงจาก DB แทน mock

**เกณฑ์ผ่าน:**
- กด "วิเคราะห์" แล้วระบบ extract claims จาก PDF จริงได้
- ได้ verdict + score จาก Claude (ไม่ใช่ mock)
- ผลบันทึกลง DB และดึงมาแสดงหน้า dashboard ได้

**commands:**
```bash
npm install @anthropic-ai/sdk
```

**ไฟล์ใหม่:**
```
/lib
  extractClaims.ts
  gatherEvidence.ts   -- Phase D จะ implement จริง, ตอนนี้ return mock evidence
  scoreClaim.ts
  runAnalysis.ts      -- orchestrator
```

> **หมายเหตุ:** `gatherEvidence.ts` ใน Phase C ให้ return mock evidence ก่อนได้
> Phase D จะ implement การดึงข้อมูลจริง
> วิธีนี้ทำให้ test Claude scoring ได้โดยไม่ต้องรอ data source

---

### Phase D — Evidence Sources
**เวลาประมาณ:** 3–5 วัน (ขึ้นกับ data source ที่เลือก)

**งาน:**
1. เลือก source สำหรับแต่ละประเภท (ดู Open Questions)
2. เขียน adapter แต่ละ source ใน `/lib/evidence/`
3. แก้ `gatherEvidence.ts` ให้เรียก adapter จริง
4. Cache ผล evidence ใน DB เพื่อไม่ต้อง refetch ทุกครั้ง

**เกณฑ์ผ่าน:**
- ดึง financial data จากแหล่งจริงได้
- ดึง news ที่เกี่ยวข้องกับบริษัทได้
- Evidence ที่แสดงใน ClaimCard มาจากข้อมูลจริง

**ตัวเลือก source (ต้องตัดสินใจ — ดู Section 9):**
```
Financial: SET API / Morningstar / scraping 56-1 จาก set.or.th
News:      NewsAPI.org (English) / มีเดียมอนิเตอร์ (Thai)
Report:    ดึงจาก Blob URL ที่ upload ไว้แล้ว
```

---

### Phase E — Frontend → Real API
**เวลาประมาณ:** 1–2 วัน

**งาน:**
1. แก้ `app/analyze/[ticker]/page.tsx`:
   - เรียก `POST /api/analyze` แทน mock
   - Poll `GET /api/job/[jobId]` ทุก 2 วิ
   - `LoadingAnalysis` แสดง step จาก job status จริง
2. แก้ `app/page.tsx`:
   - เรียก `GET /api/companies` จาก DB
3. สร้างหน้า `/upload` ให้ user อัปโหลด PDF
4. สร้างหน้า `/companies/new` ให้ user เพิ่มบริษัทใหม่
5. Error states: ถ้า analysis ล้มเหลว แสดง error message ชัดเจน

**เกณฑ์ผ่าน:**
- Flow ทั้งหมดทำงานได้โดยไม่มี mock data

---

### Phase F — Auth + Production Hardening
**เวลาประมาณ:** 2 วัน

**งาน:**
1. ติดตั้ง Clerk (Vercel Marketplace)
2. Middleware protect `/upload`, `/companies/new`, `/api/analyze`, `/api/upload`
3. Rate limiting — ไม่ให้ trigger analysis ซ้ำถ้า job กำลังรันอยู่
4. Cost guard — ประมาณ token ก่อน call Claude, reject ถ้าใหญ่เกิน
5. Error monitoring (Sentry หรือ Vercel Log Drains)
6. Deploy production ที่ Vercel

**เกณฑ์ผ่าน:**
- ต้อง login ก่อนใช้งาน
- Production URL ใช้งานได้จริง

---

## 7. Environment Variables

สร้างไฟล์ `.env.local` (ห้าม commit) และ `.env.example` (commit ได้):

```bash
# .env.example

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Neon Database
DATABASE_URL=postgresql://...

# Vercel Blob
BLOB_READ_WRITE_TOKEN=vercel_blob_...

# Clerk Auth (Phase F)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...

# Optional: News API (Phase D)
NEWS_API_KEY=...

# App Config
NEXT_PUBLIC_MAX_PDF_SIZE_MB=20
ANALYSIS_TIMEOUT_MS=120000
```

---

## 8. Git Branching Strategy

```
main ─────────────────────────────────────────── production
  │
  └─ develop ────────────────────────────────── integration
       │
       ├─ feature/phase-a-db-foundation
       ├─ feature/phase-b-upload
       ├─ feature/phase-c-analysis-engine
       ├─ feature/phase-d-evidence-sources
       ├─ feature/phase-e-real-api
       └─ feature/phase-f-auth
```

### กฎ
- **ห้าม push ตรงไปที่ `main`** — merge ผ่าน PR เสมอ
- **`develop`** — merge feature branch ที่ผ่าน เกณฑ์ผ่าน แล้วเท่านั้น
- **`main`** — merge จาก `develop` เมื่อพร้อม deploy production
- Branch ชื่อ: `feature/`, `fix/`, `chore/`
- Commit message: `feat:`, `fix:`, `chore:`, `docs:`

### Setup commands (ทำหลัง doc นี้เสร็จ)
```bash
git checkout -b develop
git push -u origin develop

# เริ่ม Phase A
git checkout -b feature/phase-a-db-foundation
```

---

## 9. Open Questions / Decisions Pending

สิ่งที่ต้องตัดสินใจก่อนเริ่ม Phase D:

| คำถาม | ตัวเลือก | หมายเหตุ |
|-------|---------|----------|
| Financial data source | SET API / Morningstar / Scraping 56-1 PDF | SET API ต้องสมัครขอ access, scraping ง่ายกว่าแต่ brittle |
| News source | NewsAPI.org / Google News RSS / scraping ข่าว | NewsAPI มี free tier 100 req/day |
| ภาษาของ analysis | ไทยทั้งหมด / อังกฤษ / ผสม | Claude ทำไทยได้ดีแต่ financial term มักเป็นอังกฤษ |
| จำกัด claims ต่อรายงาน | 5 / 10 / ไม่จำกัด | เพิ่ม cost ถ้า claims มาก |
| Public หรือ private | ต้อง login / ไม่ต้อง | ถ้า public ต้องระวัง cost explosion |

---

## 10. Cost Estimate (Claude API)

สมมติ claude-sonnet-4-6 pricing ($3/MTok input, $15/MTok output):

| งาน | Tokens ประมาณ | ราคาต่อครั้ง |
|-----|-------------|------------|
| อ่าน PDF (50 หน้า) | ~40K input | ~$0.12 |
| Extract claims (10 claims) | ~5K output | ~$0.075 |
| Score 10 claims | ~20K input + 5K output | ~$0.135 |
| **รวมต่อการวิเคราะห์ 1 บริษัท** | | **~$0.33** |

> ประมาณ 3 บาทต่อการวิเคราะห์ 1 บริษัท — ยอมรับได้สำหรับ prototype

---

*อัปเดตล่าสุด: 2026-06-16 | สถานะ: วางแผนเสร็จ รอเริ่ม Phase A*
