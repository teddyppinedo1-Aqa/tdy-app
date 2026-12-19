# TDY — Finanzas Solidarias (Social Fintech PWA)

> **Category:** Social Good · **Live Demo (AWS Amplify Gen 3):** https://tdy-app.amplify.app · **Mirror (Vercel):** https://tdyapp.vercel.app

**TDY** is a minimalist, mobile-first **Progressive Web App (PWA)** built to replace predatory informal lending (*"gota a gota"*, 20%–40% monthly interest) in the Peruvian Amazon (Iquitos) and Latin America with **transparent, legally compliant solidarity microcredit** for **women entrepreneurs, students (universities & technical institutes), and seniors (+60)**.

---

## Key Features (v2.0)

1. **Minimalist Mobile-First UX + Easy-Read Mode (+60):**
   - Designed for non-technical micro-entrepreneurs and older adults: **1 screen = 1 primary action**, 4-tab bottom navigation (`Inicio`, `Mi Grupo`, `Puntos`, `Impacto`), exact amounts in Peruvian Soles (`S/`), and a high-contrast *Lectura Fácil* toggle.
   - Personalized downloadable **PDF Agreement & Guide (`TDY-ACUERDO-v2.0`)** + 1-tap WhatsApp summary during onboarding.
2. **Legally Compliant Peruvian Financial Engine (`src/lib/financial-engine.ts`):**
   - Strictly enforces **Ley 31143 / BCRP** caps (`6.48%` max TEM compensatory, `<= 0.97%` TEM moratory, `1-day` technical grace period, penalty-free daily proportional prepayment).
   - **6-Cycle Standard Ladder (`S/ 50 -> S/ 500`):** progressive interest reduction from **6.48% down to a sustainable 5.00% TEM floor**.
   - **VIP Ambassador Ladder (Bronze / Silver / Gold):** unlocks dynamic mentoring slots (2 → 4 → 6 duplas) and VIP caps up to `S/ 1,000` at `5.00%` TEM, protected by an automatic **10% active fund concentration guard** and default-freeze safeguard.
3. **4-Layer Antifraud & Group Solidarity (`src/lib/security-solidarity-engine.ts`):**
   - Immutable Yape/Plin/Bim wallet binding, 6-digit PIN, 5-second dynamic-code video confirmation via WhatsApp, and mandatory **group co-approval quorum**.
   - Day-1 grace early group alert with **2 rescue modalities** (Friendly Rescue vs. Liberating Payment with Default Report & Subrogation).
   - **Privacy by Design (Ley 32183 & Ley 29733):** zero contacts/gallery/GPS permissions (`Permissions-Policy` locked) + automated Google Drive video purge script (`scripts/google-drive-video-purge.gs`).
4. **Audited Monthly Impact Cases & Desktop Admin Backoffice:**
   - 1 audited crowdfunding case per vertical each month paid directly to verified suppliers (0% fee).
   - Desktop-optimized Backoffice with CSV reconciliation, Gemini Flash OCR receipt pre-reading (`/api/ocr-receipt`), and security controls.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Testing:** Vitest (`28/28` unit tests covering BCRP math, VIP tiers, S1–S4 continuity, impact & antifraud engines)
- **Hosting & CI/CD:** AWS Amplify Gen 3 (`amplify.jsonc`, `us-east-2`, automated GitHub deploys from `main` → `production` and feature branches/PRs → `preview`)
- **Database Schema:** PostgreSQL-ready (`supabase/schema.sql`, compatible with AWS Amplify Serverless PostgreSQL)
- **AI & Zero-Cost Ops:** Gemini Flash API (receipt OCR), Google Apps Script (Ley 29733 video auto-purge)

---

## Local Setup & Verification

```bash
npm install
npm run test
npm run dev
```

Open `http://localhost:3000` and use the top **Demo** selector to explore:
- **Rosaura (Emprendedora):** active loan, pending group co-approval & Day-1 grace alert.
- **Don Aurelio (+60):** Easy-Read high-contrast mode + trusted family digital assistant.
- **Marisol (Embajadora Plata VIP):** VIP Ambassador ladder + 10% fund guard.
- **Admin Backoffice:** desktop reconciliation, OCR, security & video purge panel.

---

## License

See [LICENSE](./LICENSE). All Rights Reserved — Evaluation Only.
