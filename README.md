# NammaGram — Smart Community Tourism & Local Connect Platform

A full-stack, role-based, permission-enforced Community Tourism Web Application built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, **Prisma ORM**, and **Leaflet / OpenStreetMap**.

## Key Architecture & Modules

### 1. Security & Authentication (`src/lib/security.ts`, `src/lib/auth.ts`, `src/lib/permissions.ts`)
- **Password Hashing**: Node `crypto.scryptSync` with random per-user 16-byte salt and `crypto.timingSafeEqual`.
- **Sessions**: Server-side PostgreSQL `sessions` table storing SHA-256 hashed tokens, `HttpOnly`, `SameSite=Lax` cookies, IP/User-Agent tracking, and immediate session revocation on logout, password reset, suspension, or block.
- **Granular RBAC & Per-User Permissions**:
  - 5 system roles (`TOURIST`, `COMMUNITY_MEMBER`, `BUSINESS_OWNER`, `GUIDE`, `SUPER_ADMIN`).
  - 17 database-backed permissions (`view_destinations`, `create_destinations`, `edit_destinations`, `delete_destinations`, `upload_images`, `upload_videos`, `publish_events`, `publish_reviews`, `manage_businesses`, `manage_guides`, `moderate_reviews`, `moderate_content`, `manage_users`, `manage_permissions`, `access_analytics`, `manage_settings`, `create_bookings`).
  - Effective permissions resolve dynamically from `role_permissions` + `user_permissions` (`GRANT` / `DENY`) + global `platform_settings` toggles, enforced in every backend API route.
- **First-Time Protected Owner Initialization**:
  - Public signup (`/api/auth/signup`) strictly blocks `SUPER_ADMIN` registration.
  - One-time setup at `/admin/setup` verifies server-side `OWNER_SETUP_SECRET` using constant-time comparison, creates the sole `SUPER_ADMIN`, sets `ownerInitialized = true`, and permanently locks `/api/admin/setup` (`410 Gone`).
  - Owner authenticates exclusively through `/admin/login`, with protected recovery via `OWNER_RECOVERY_SECRET` (`/api/admin/recover`).
- **Explicit Device Media Permission Rules**:
  - Zero automatic scanning of private device galleries or cameras.
  - `MediaUploader` prompts explicit user consent (`Allow Once`, `Always Allow Selected`, `Deny`) before opening file selection. Users can revoke consent at any time in `/settings`.
  - Backend validates `consentGranted=true`, user/global upload limits, MIME type, and actual binary magic bytes before storing files in `storage/uploads/`.

### 2. Local Development & Running

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure `.env`** (see `.env.example`):
   Set `DATABASE_URL`, `SESSION_SECRET`, `OWNER_SETUP_SECRET`, and `OWNER_RECOVERY_SECRET`.
3. **Start PostgreSQL** (either external PostgreSQL or the included local PGlite PostgreSQL wire server):
   ```bash
   npm run db:local
   ```
4. **Push schema & seed database**:
   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```
5. **Run app**:
   ```bash
   npm run dev
   ```
6. **Initialize Platform Owner**:
   Visit `/admin/setup` and enter the `OWNER_SETUP_SECRET` from `.env`, then sign in at `/admin/login`.
