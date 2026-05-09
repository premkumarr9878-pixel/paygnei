# PayGenie — Product Requirements Document

## Original Problem Statement
Build PayGenie — an AI-powered Indian payroll SaaS following the exact spec the user provided (an HTML mockup + complete Supabase + Razorpay logic blueprint). User explicitly chose:
- **Backend / DB / Auth**: Supabase (real, not mocked)
- **Payments**: Razorpay test mode
- **AI Chat**: Originally DeepSeek — switched to Emergent Universal LLM Key (Claude Sonnet 4.5) because the DeepSeek key had ₹0 balance
- **Email**: Resend (key wired)
- **Stack**: React frontend + FastAPI backend (mapped from original Next.js spec)

## Architecture
```
React Frontend
 ├── Supabase JS Client → Auth (signInWithPassword) + CRUD (employees/payslips/leaves) with RLS
 └── FastAPI Backend
      ├── /api/auth/signup        → admin.create_user (auto-confirms email, bypasses Supabase email link)
      ├── /api/setup/check        → reports if 5 tables exist
      ├── /api/razorpay/create-order   → razorpay.orders.create + insert pending subscription
      ├── /api/razorpay/verify-payment → HMAC SHA256(order|payment) check, activates plan
      ├── /api/ai/chat            → emergentintegrations LlmChat (Claude Sonnet 4.5)
      └── /api/email/send         → Resend HTTP
Supabase Postgres (RLS enabled)
 ├── profiles  (id=auth.users.id, name, company, plan)
 ├── employees (org_id → profiles.id, salary, role, ...)
 ├── payslips  (org_id, gross, deductions, net, template, status)
 ├── leaves    (org_id, leave_type, start/end, status)
 └── subscriptions (org_id, razorpay_order_id, status, period_end)
```

## User Personas
- **Indian SMB owner / HR head**: needs fast payroll for 5–500 employees, statutory compliance (PF/ESI/TDS/PT), PDF payslips
- **Finance / Audit team**: needs reports, bulk operations, history, audit trail

## Core Requirements (static)
- Indian payroll math: PF 12%, ESI 0.75%, TDS 10%, PT ₹200, pro-rata net
- 4 payslip templates (Corporate Blue, Minimal White, Glassmorphism, Modern Enterprise)
- 4 plan tiers with feature gates: Free / Pro ₹199 / Business ₹599 / Enterprise ₹999
- Real auth + DB + payment + AI (no mocks)
- Dark/light theme, responsive layout

## What's Implemented (May 2026)
### Backend (FastAPI · /app/backend/server.py)
- `/api/` health · `/api/setup/check` schema gate
- `/api/auth/signup` — admin-confirmed signup (no email verification needed)
- `/api/razorpay/create-order` & `/api/razorpay/verify-payment` (HMAC SHA256)
- `/api/ai/chat` — Claude Sonnet 4.5 via Emergent Universal Key
- `/api/email/send` — Resend transactional email

### Frontend (React · /app/frontend/src)
- **Pages**: Landing (hero+features+templates+4-tier pricing+testimonials), Dashboard, GeneratePayroll, Employees CRUD, BulkUpload, History, Reports (6 charts), Analytics (trends), Leaves, Templates, Settings, Billing
- **Components**: AuthModal (login/register), AppShell (sidebar+topbar+theme), AIChat (FAB), PayslipTemplate (4 designs), SetupGate (one-time SQL helper), Toast
- **Libraries**: supabase-js (auth+CRUD), chart.js (visualizations), papaparse+xlsx (bulk upload), jspdf+html2canvas (PDF export), canvas-confetti (celebrations)
- **State**: AuthContext (session/profile), localStorage (theme)
- **Plan gating**: PLAN_LIMITS (5/50/∞/∞ employees, bulk upload Business+, all templates Pro+, AI chat Pro+)

### Database (Supabase Postgres)
- 5 tables created with RLS (`auth.uid() = org_id` policy)
- Trigger `on_auth_user_created` auto-creates profile row on signup

## Verified Tests
- Backend 8/8 endpoints pass: health, setup-check, signup, signup-duplicate, razorpay-create-order (₹199 Pro), razorpay-zero-amount-rejected, razorpay-bogus-signature, ai-chat (Claude Sonnet 4.5)
- Frontend: landing, register, auto-login, dashboard, navigation all confirmed via screenshots & playwright

## Changelog
- **2026-01-09 (initial)** — MVP shipped: full UI port from HTML mockup, Supabase auth+RLS, Razorpay billing, AI chat, 4 plan tiers
- **2026-01-09 (afternoon)** — Switched AI from DeepSeek (₹0 balance) → Emergent Universal Key Claude Sonnet 4.5 · Updated pricing per user spec (Free/Pro 199/Business 599/Enterprise 999) · Added emp-role/dept/email/pan/uan/bank testids

## Backlog (P0/P1/P2)
### P0 (Should-have for production)
- Replace forced password Test1234! demo with proper Supabase email magic link / OTP
- Tighten CORS_ORIGINS to specific frontend URL (not `*`)
- Add user_id ↔ order_id ownership check inside `/api/razorpay/verify-payment`

### P1 (Nice-to-have)
- Razorpay subscriptions API (auto-renewal) instead of one-shot orders
- Email payslip via Resend (frontend trigger from History page)
- Custom logo upload in Settings (Supabase Storage)
- Multi-workspace support for Enterprise plan
- Audit logs table + UI

### P2 (Future)
- Form 24Q + ECR file generation (statutory reports)
- WhatsApp delivery via Gupshup / Twilio
- Mobile app (React Native using same Supabase backend)
- Analytics: salary benchmarking against industry data

## Next Tasks (immediate)
1. End-to-end retest after testid additions (Employees flow → Payroll → History)
2. Optionally: implement plan gating UI for Business-only features (Bulk Upload, ZIP exports)
3. Watermark on payslips for Free tier (matches Pro feature "Watermark removed")
