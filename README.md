# Klinik Aisiyah Moyudan — Clinic Management System

Integrated clinic management application for **Klinik Pratama Aisiyah Moyudan** featuring Electronic Medical Records (EMR), Triage, Queue Display, Pharmacy, Cashier/Batch Invoicing, Telemedicine, Financial Reports, BPJS Bridging UI, and server-side Gemini AI assistance.

## Tech Stack
- **Framework**: SolidJS 2 (`solid-js`, `@solidjs/web`, `@solidjs/vite-plugin` with SSR & `'use server'` server functions)
- **Build & Styling**: Vite 8, TypeScript, Tailwind CSS v4 (CSS variables theme system for `system` / `light` / `dark`)
- **Database**: Node.js built-in SQLite (`node:sqlite` / `DatabaseSync`, WAL mode)
- **AI**: Google GenAI SDK (`@google/genai`) executed server-side in `server/aiFunctions.ts`
- **Icons**: `lucide`

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in values as needed:
   | Variable | Description | Default |
   | --- | --- | --- |
   | `GEMINI_API_KEY` | API key for server-side Gemini AI insights, scribe, ICD-10, risk score, and TTS | *(empty — AI returns fallback/notice)* |
   | `CLINIC_ADMIN_PASSCODE` | Fixed staff login passcode. If empty, the first user sets a passcode via the initial setup screen (stored hashed in SQLite). | *(empty)* |
   | `DEV_SKIP_AUTH_PASSCODE` | Set to `true` in local development to allow role login without entering a passcode. Never active in production. | `false` |
   | `SESSION_SECRET` | Optional HMAC secret (min 16 chars) for signing staff session tokens across server restarts. | *(random per process)* |
   | `SQLITE_DB_PATH` | Path to the SQLite database file (auto-created and seeded on first run). | `./data/clinic.sqlite` |
   | `PORT` | Server port. | `3000` |

3. **Run the app**
   ```bash
   npm run dev     # Start dev server on http://localhost:3000
   npm run lint    # Type-check with tsc --noEmit
   npm run build   # Build production client & SSR Node server
   npm run start   # Run production server (node dist/server/node.js)
   ```

## Authentication & Roles (RBAC)
All routes and server functions require an authenticated staff session issued through `StaffAuthGate` (`server/auth.ts`):
- **`ADMIN`**: Full access across all screens, doctor management, settings, financial reports, and audit logs.
- **`DOCTOR`**: Dashboard, medical records (EMR + AI tools), patients, scheduler, telemedicine, doctors, referrals.
- **`NURSE`**: Dashboard, patients, triage, reservations, pharmacy, medical records, referrals.

## Project Structure
- `App.tsx`, `Document.tsx`, `clientSetup.ts` — SSR document shell, hydration setup, auth gate, and client bootstrappers
- `routes/AppRoutes.tsx` — Client route switcher and `ProtectedRoute` RBAC guard
- `screens/` — Top-level application screens (Dashboard, Patients, Triage, MedicalRecords, Pharmacy, Cashier, Telemedicine, QueueDisplay, Settings, etc.)
- `components/` — Modular UI components grouped by domain
- `server/` — Server-only SQLite schema/queries (`dbSchema.ts`, `db.ts`, `dbClinical.ts`), auth (`auth.ts`, `authFunctions.ts`), clinic CRUD (`clinicFunctions.ts`), and Gemini AI server functions (`aiFunctions.ts`)
- `services/` — Client reactive store (`clinicStore.tsx`), router, auth client, theme, i18n (`id`/`jv`), announcements, notifications, and sync monitor
- `.agents/` — Feature inventory (`features.md`), roadmap (`planned-features.md`), and audit/implementation plans (`plans/`)
