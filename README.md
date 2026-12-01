# EcoTrack — AI-Powered Smart Campus Waste Management System

**Innovation Carnival 2027** · Built for rapid 4-day delivery with real database persistence, photo storage, AI waste classification, role-based dashboards, and Vercel deployment.

## Architecture & Tech Stack
- **Frontend**: HTML5 semantic markup, CSS3 (`src/styles/`), JavaScript ES6+, React.js (JSX), Vite, Tailwind CSS, React Router DOM, Lucide React, Recharts.
- **Backend**: Supabase Authentication, PostgreSQL Database, Row Level Security (RLS), Storage (`waste-images` bucket), Realtime subscriptions, and Deno Edge Function (`classify-waste`).
- **AI Vision**: Gemini Vision API (`gemini-2.5-flash`) via Supabase Edge Function (`supabase/functions/classify-waste/index.ts`), with automatic in-browser visual analyzer fallback when no Gemini key is configured.
- **Deployment**: GitHub + Vercel (`vercel.json` included for SPA routing).

---

## 1. Local Setup

```bash
npm install
cp .env.example .env
```

Fill in `.env` with your Supabase credentials:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Start the development server:
```bash
npm run dev
```

---

## 2. Supabase Backend Setup (5 Minutes)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and execute the entire contents of `supabase/schema.sql`.
   - Creates `profiles`, `campus_zones`, `waste_reports`, and `report_logs`.
   - Creates triggers for automatic profile provisioning, staff assignment timestamps, and automatic Eco Points rewards on resolution.
   - Enables Row Level Security (RLS) policies for Students, Cleaning Staff, and Admins.
   - Creates the public `waste-images` Storage bucket and storage policies.
   - Seeds the 6 physical campus zones (`BLK-A`, `LIB-01`, `FOOD-01`, `LAB-04`, `HST-Q1`, `SPT-02`).
3. *(Optional for single-step demo testing)* In **Authentication → Providers → Email**, you can disable **Confirm email** so new Student/Staff/Admin accounts sign in immediately during live demos.

### Optional: Deploy Gemini AI Edge Function
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_ID
supabase secrets set GEMINI_API_KEY=YOUR_GEMINI_API_KEY
supabase functions deploy classify-waste
```
*(If not deployed yet, you can also set `VITE_GEMINI_API_KEY` in `.env` or rely on the built-in In-Browser Visual Analyzer fallback.)*

---

## 3. Deploy to Vercel (Public HTTPS URL)

1. Push this repository to **GitHub**.
2. Import the repository in **Vercel** (`Framework Preset: Vite`).
3. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Click **Deploy** — Vercel builds `dist/` and serves the live HTTPS URL (`vercel.json` handles all React Router routes).
