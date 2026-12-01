# CLAUDE.md

Pharmacy online shop: local Supabase backend, Lovable-generated React frontend, minikube runtime, Jenkins CI/CD. See README.md for layout and commands.

## Conventions
- Supabase CLI is a devDependency: always `npx supabase ...` (config: `supabase/config.jsonc`).
- Schema changes = new file in `supabase/migrations/` (never edit applied migrations); test with `npx supabase db reset`.
- All tables have RLS; admin checks go through `public.is_admin()`. Checkout only via RPC `place_order`.
- Frontend is generated in Lovable (prompt: `docs/lovable-prompt.md`), not hand-written — keep edits minimal.
- Env vars for frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.

- EVERYTHING runs inside minikube (Supabase, Jenkins, apps). See README for namespaces/URLs.
- Never commit `k8s/supabase/secrets.values.yaml`; CI secrets live in k8s secret `jenkins/pharmacy-ci`.
- Storefront = Lovable; admin panel = react-admin + ra-supabase in `admin/` (NOT Lovable).
- Admin auth uses anon key + user JWT so RLS applies; never ship the service-role key to a browser.

- Storefront source of truth is Lovable project `fdd00a96-18a2-4bec-8523-609f8e4b512a` (Lovable MCP server `lovable`).
  Change it via `send_message`; Lovable auto-syncs to private repo `tspc198921-source/greenleaf-pharmacy`.
  Then run `scripts/sync-frontend.ps1` (copies from that repo into `frontend/`, keeps our Dockerfile/nginx.conf/lockfile).
- Dockerfiles install npm 12.0.2 to match lockfiles written locally; one kaniko container per app in the Jenkinsfile.

## Working rule
After every finished task: update memory + this status section + `HISTORY.md` (checkpoint/log), commit & push,
and confirm the stack is shutdown-safe. Read `HISTORY.md` first when resuming.
After a PC restart: `.\scripts\start-cluster.ps1` (Docker Desktop must be running).

## Status (2026-11-30)
- Done and verified: minikube; Supabase + Jenkins via Helm; schema; storefront (shop.local) and admin (admin.local)
  deployed by Jenkins build #8; signup + checkout e2e OK.
- 2026-12-01: 100-medicine catalog (migration 20261201000000) with detail fields; storefront detail page
  and admin form updated (Jenkins build #13). Lovable is on the free plan (5 credits/day) — batch requests.
- 2026-12-01: photos for all 100 medicines (`supabase/seed-images/`, uploaded by Jenkins stage "Product photos").
  31 of them (credits.json `webSourced: true`) are NOT openly licensed — replace before publishing the shop.
  Small storefront edits can be committed straight to the Lovable repo (set `core.autocrlf input` there), then sync.
