# CLAUDE.md

Pharmacy online shop: local Supabase backend, Lovable-generated React frontend, minikube runtime, Jenkins CI/CD. See README.md for layout and commands.

## Conventions
- Supabase CLI is a devDependency: always `npx supabase ...` (config: `supabase/config.jsonc`).
- Schema changes = new file in `supabase/migrations/` (never edit applied migrations); test with `npx supabase db reset`.
- All tables have RLS; admin checks go through `public.is_admin()`. Checkout only via RPC `place_order`.
- Frontend is generated in Lovable (prompt: `docs/lovable-prompt.md`), not hand-written — keep edits minimal.
- Env vars for frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Status (2026-11-30)
- Done: schema/RLS/storage/seed (verified via API), Jenkinsfile, k8s manifest, frontend Dockerfile.
- Todo: import Lovable frontend into `frontend/`, install minikube, install Jenkins + credentials
  (`supabase-db-url`, `supabase-publishable-key`) and a job on `main`.
