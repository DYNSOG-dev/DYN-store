# DOYEN (DYN) store — Next.js + Supabase
## Setup (≈10 min)
1. **Supabase**: create a free project → SQL Editor → paste & run `supabase/schema.sql` (tables, stock functions, storage buckets, seed: 1 featured + 2 archive items).
2. Copy `.env.example` → `.env.local`; fill from Supabase → Project Settings → API (URL + **service_role** key), and set `ADMIN_PASSWORD` + `ADMIN_SECRET`.
3. `npm install && npm run dev` → http://localhost:3000 (admin at `/admin`).
4. Admin → upload your Bank QR, add product photos. Test a purchase, then Approve or Cancel it.
## Deploy
Push to GitHub → import in Vercel → add the 4 env vars → Deploy. Add your domain under Vercel → Domains. Put the link in your IG/TikTok bio.
## Notes
- Stock is deducted/restored atomically in Postgres (`place_order` / `cancel_order`), so two buyers can't oversell.
- Receipts are in a **private** bucket; admin sees them via 1-hour signed links. Orders are only reachable through server routes (RLS on, no public policies).
- Service-role key stays server-side only. Never prefix it with NEXT_PUBLIC_.
