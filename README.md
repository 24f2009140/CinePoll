# CINEMA POLL

A standalone, full-stack movie voting web application built with **React + Vite + TypeScript**, **Tailwind CSS**, **Vercel Serverless API Routes**, and **Supabase (PostgreSQL)**.

---

## Features

- **Cinematic Comic-Book UI:** Dark obsidian palette (`#08090D`), subtle halftone textures, drifting atmospheric spotlights, sharp typography (`Anton`, `Barlow Condensed`, `Inter`, `JetBrains Mono`), and `prefers-reduced-motion` support.
- **Segmented Roll-Number Entry:** Fixed `VD` and `A` segments with auto-advance, backspace navigation, arrow navigation, full paste support, and instant per-box inline validation.
  - Allowed years (`YY`): `24`, `25`, `26`
  - Allowed section (`S`): `1`, `5`
  - Allowed branch prefixes (`XXXX` first two digits): `66`, `05`, `01`, `03`, `25`, `02`
  - Invalid digits highlight their box in red with an underlined `invalid` label directly below the box.
- **High-Resolution Movie Posters (Exact Order):**
  1. **Demon Slayer: Mugen Train** `[Otaku bolte]`
  2. **Avengers: Infinity War** `[Marvel Fan]`
  3. **Salaar: Part 1 — Ceasefire** `[TFI Bhakt]`
- **Desktop & Mobile Interactions:** Hover lift + glow + `VOTE` reveal on desktop; tap-to-expand + `VOTE` reveal on mobile; explicit confirmation modal before locking a vote.
- **Strict One-Vote Enforcement:**
  - Server-side validation in Vercel API routes (`POST /api/check-status`, `POST /api/vote`, `GET /api/results`).
  - PostgreSQL `UNIQUE` constraint on normalized `roll_number` protects against duplicate and simultaneous race-condition votes.
  - Row Level Security (RLS) blocks all direct public access (`anon` / `authenticated`).
  - `SUPABASE_SERVICE_ROLE_KEY` is used **only** on the server — never exposed in frontend code.
- **Hidden Pre-Vote Results:** Vote counts and percentages are never returned until the server confirms a recorded vote for the roll number, and subsequent refreshes require an HMAC-signed vote receipt token.
- **Live IST Countdown:** Timezone-accurate countdown to `2027-01-27T00:00:00+05:30` (27 January 2027, 00:00:00 IST).

---

## Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**.
3. Paste and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `public.votes` with `UNIQUE (roll_number)`, format `CHECK`, movie ID `CHECK`, and indexes.
   - Enables RLS and revokes all direct privileges from `PUBLIC`, `anon`, and `authenticated`.
   - Creates `public.get_vote_counts()` restricted to `service_role`.
4. Go to **Project Settings → API** and copy:
   - **Project URL** (`SUPABASE_URL`)
   - **service_role secret key** (`SUPABASE_SERVICE_ROLE_KEY`) — **never** put this in a `VITE_*` variable.

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
VOTE_RECEIPT_SECRET=replace-with-a-random-64-hex-character-secret
```

Generate `VOTE_RECEIPT_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Local Development

```bash
npm install
npm run build
```

For testing both frontend and Vercel `/api/*` routes locally, use the Vercel CLI:

```bash
npx vercel dev
```

---

## Vercel Deployment

1. Push this repository to GitHub.
2. Import the repository in [vercel.com](https://vercel.com).
3. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
4. Add the environment variables in **Project Settings → Environment Variables**:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `VOTE_RECEIPT_SECRET`
5. Deploy.
