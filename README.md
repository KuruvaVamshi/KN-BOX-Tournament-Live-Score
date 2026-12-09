# KN Box Cricket Tournament

A fast, mobile-first, **100% free (no credit card required)** live scoring and spectator scoreboard web app built with **React + Vite + Tailwind CSS + Supabase + Cloudflare Pages**.

## Local Development (Runs Immediately in Demo Mode)

```bash
npm install
npm run dev
```

Without a `.env` file, the app automatically runs in **Local Demo Mode** (stored in `localStorage` with instant cross-tab `BroadcastChannel` live updates).
- Demo Admin Login: `admin@turfhunter.local` / `turf2026`

## 100% Free Production Setup (Supabase + Cloudflare Pages)

### 1. Supabase Setup (Free Plan — No Credit Card)
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** -> paste and run [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `teams`, `players`, `matches`, `ball_events`, `ball_undo_snapshots`, RLS policies, atomic `record_ball` / `undo_last_ball` / `update_match_state` RPCs, and the public `tournament-media` Storage bucket.
3. Go to **Authentication -> Sign In / Providers -> Email** (or User Signups) and **disable new user signups** so public visitors cannot register admin accounts.
4. Go to **Authentication -> Users -> Add User**, create your tournament admin email/password, and check **Auto Confirm User**.
5. Go to **Project Settings -> API** and copy your **Project URL** and **`anon` `public` key**.
6. Create `.env` locally (see `.env.example`):
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

### 2. Deploy Frontend to Cloudflare Pages (Free Plan — Unlimited Static Bandwidth)
1. Push this repository to GitHub (or run `npm run build` and upload `dist/` directly in Cloudflare Pages).
2. In Cloudflare Dashboard -> **Workers & Pages -> Create -> Pages**:
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Deploy — you get a permanent free HTTPS URL (`https://<project>.pages.dev`), and you can generate/download a free QR code for the turf right inside the app header!
