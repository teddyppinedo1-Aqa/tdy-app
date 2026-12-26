# TDY — Finanzas Solidarias (Social Good PWA on AWS Amplify Gen 3)

> **Category:** `#social-good` · **Live Production URL:** https://tdy-app.amplify.app · **Region:** `us-east-2`

**TDY** is a minimalist, mobile-first **Progressive Web App (PWA)** built on **AWS Amplify Gen 3 (Fullstack: Next.js 15 + Managed Serverless PostgreSQL + Amplify Auth + RLS)** to help underserved women entrepreneurs, students (education), and seniors (+60, health & small trade) in **Iquitos, Peruvian Amazon**, escape predatory informal lending (*"gota a gota"*, 20%–40% monthly interest) through **gradual, non-assistentialist community sponsorship**.

---

## Live Architecture on AWS Amplify Gen 3 (`us-east-2`)

- **Frontend Hosting:** Next.js 15 App Router deployed via `@aws-amplifygen3/adapter-nextjs` on the **AWS Amplify Basic ($0/month)** tier with managed AWS WAF firewall.
- **Database & RLS (`migrations/`):** AWS Amplify Gen 3 **Serverless PostgreSQL** with strict Row Level Security (`public.tdy_graduation_cases`, `public.tdy_sponsor_pledges` with mandatory `PENDIENTE_VERIFICACION` → `VERIFICADO` workflow, and `public.tdy_member_profiles` owner-only RLS `(select auth.uid()) = owner_id`).
- **Authentication:** Real email/password sign-up & sign-in via `@aws-amplifygen3/backend-client-js` (`backend.auth`) alongside a clearly labeled Demo Profile selector for hackathon judges.
- **Honest Receipt Pre-Reading (`/api/ocr-receipt`):** Optional `gemini-2.5-flash` assistance that never fabricates operation numbers and always requires human reconciliation against bank/wallet statements.
- **Privacy by Design (Ley 29733 & D.S. 016-2024-JUS — Peru):** Zero contacts, gallery, or background GPS permissions (`Permissions-Policy` locked in `next.config.ts`).

---

## Core Modules

1. **Stage 1 — Gradual Sponsorship (*Red de Impulsores* — Live on AWS PostgreSQL):**
   - Verified cases across **women entrepreneurs, education, and senior health/trade** paid directly to verified suppliers (0% fee).
   - **Anti-dependency 4-month graduation ramp:** Month 1 (`100/0%`, or voluntary *Initial Commitment* in Soles from Day 1) → Month 2 (`75/25%`) → Month 3 (`50/50%`) → Month 4 (`25/75%`) → Month 5 (**100% autonomous Graduation**).
   - **Shared Sponsor Network (*Red de Impulsores*):** multiple individuals, brands, or *Anonymous Sponsors* co-fund a case from `S/ 20/month` (1–4 months), earning visible **Impact Seals (Bronze / Silver / Gold / Diamond)**.
   - **Security Hardening:** every new pledge enters as `PENDIENTE_VERIFICACION` in PostgreSQL so unverified pledges cannot inflate cases or leaderboards.
2. **Accessible Minimalist UX:**
   - Mobile-first 4-tab layout (`Inicio`, `Mi Grupo`, `Puntos`, `Impacto`), high-contrast **Easy-Read Mode (+60)**, personalized printable **PDF Guide (`TDY-ACUERDO-v3.0`)** with direct section anchors, and 3 user-chosen badge themes (*Águila / Honor / Comercio*) with gender selector.
3. **Stage 2 — Future Roadmap Simulator (Credit Escalation):**
   - Clearly labeled simulator for future post-graduation solidarity microcredit (subject to formal Peruvian SBS registration and legal opinion before handling any credit funds; minors 16–17 are strictly excluded from credit per Art. 448 Civil Code).

---

## Local Verification & Testing

```bash
npm install
npm run test          # 33/33 Vitest unit tests passing
npm run build         # Next.js 15 production build
node scripts/simulate-bots.mjs https://preview-v7ep--tdy-app.amplify.app
```

## License

Licensed under the **Apache License 2.0 (`Apache-2.0`)** (OSI-approved Open Source License; excludes trademark rights to "TDY"). See [LICENSE](./LICENSE).
