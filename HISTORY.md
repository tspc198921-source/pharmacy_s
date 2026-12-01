# HISTORY / CHECKPOINT

Project log and restart guide. **Update this file at the end of every task.**
Repo is public: never put passwords or keys in this file — only where to find them.

---

## ▶ Resume after shutdown (do this first)

1. Start **Docker Desktop** and wait until it is running.
2. In `C:\Users\admin\Desktop\sidora projects\pharmacy\pharmasy_s\pharmacy_s` run:
   ```powershell
   .\scripts\start-cluster.ps1
   ```
   It starts minikube, waits for all pods and opens `minikube tunnel` (click **Yes** on the UAC prompt, keep that window open).
3. Open the apps:

| App | URL |
|---|---|
| Shop | http://shop.local |
| Admin panel | http://admin.local |
| Jenkins | http://jenkins.local |
| Supabase (API / Studio) | http://supabase.local |

4. To continue with Claude Code: start `claude` in `C:\Users\admin\Desktop\sidora projects\pharmacy` and say **"continue"**.
   Claude reads its memory + `CLAUDE.md` + this file.

### Where the credentials are (not stored in git)

**All logins and passwords are collected in `C:SERSDMINDESKTOPSIDORA PROJECTSPHARMACYEDENTIALS.TXT`** (OUTSIDE THE REPO, LOCAL ONLY).


| What | Where |
|---|---|
| Admin panel user `admin@pharmacy.local` | password was given in chat; can be reset in Supabase (auth.users) |
| Jenkins user `admin` | `kubectl -n jenkins get secret jenkins-admin -o jsonpath='{.data.jenkins-admin-password}'` (base64) |
| Supabase DB / Studio / JWT / keys | `k8s/supabase/secrets.values.yaml` (gitignored, local only) |
| CI secrets (DB URL, anon key, service key) | k8s secret `jenkins/pharmacy-ci` |
| Lovable | Claude Code MCP server `lovable` (OAuth, logged in) |
| GitHub | SSH key of this PC (`tspc198921-source`) |

---

## Current state (checkpoint 2026-12-01)

**Everything runs inside minikube** (docker driver, 6 CPU / 16 GB, addons ingress + registry + metrics-server).

| Part | Namespace | Notes |
|---|---|---|
| Supabase (Helm `supabase/supabase` 0.8.0) | `supabase` | Postgres, Auth, Storage, REST, Studio; data in PVCs |
| Jenkins (Helm `jenkins/jenkins` 5.14.5) | `jenkins` | job `pharmacy-shop` polls `main` every 2 min; agents are k8s pods |
| Storefront (Lovable, React/Vite → nginx) | `pharmacy` | http://shop.local |
| Admin panel (react-admin + ra-supabase) | `pharmacy` | http://admin.local |
| Image registry | `kube-system` | minikube registry addon |

**Data:** 100 real medicines in 16 categories, each with price, stock, active ingredient, strength, form,
pack size, description, indications, dosage, side effects, contraindications, storage and a photo.

**Repos**
- `github.com/tspc198921-source/pharmacy_s` (public) — everything; Jenkins deploys from here.
- `github.com/tspc198921-source/greenleaf-pharmacy` (private) — Lovable's storefront repo, synced into `frontend/`
  with `scripts/sync-frontend.ps1`.

**Pipeline (Jenkinsfile):** DB migrations → product photos upload → kaniko builds `frontend` + `admin`
→ deploy to namespace `pharmacy`.

### Open items / known caveats
- 31 medicine photos come from a web image search and are **not licensed** (`supabase/seed-images/credits.json`,
  `webSourced: true`). Fine for local demo — replace before publishing.
- Photos of the 100 seeded medicines are re-linked by every Jenkins build; change them in the repo, not in the admin panel.
- Lovable is on the free plan: 5 credits/day.
- Lovable's own preview always shows "Supabase is not configured" (it can't reach the local cluster) — use shop.local.

---

## History

| Date | What was done |
|---|---|
| 2026-11-30 | Project started from the brief in `own full cicd.txt` (small online shop with products, auth, admin panel, local + GitHub + Jenkins). |
| 2026-11-30 | Supabase schema: profiles (customer/admin roles), categories, products, orders, order_items, RLS, `place_order()` RPC, `product-images` bucket. Tested via API. |
| 2026-11-30 | Requirement: **everything inside minikube**. Installed minikube + Helm; Supabase and Jenkins deployed with Helm; secrets generated locally (`scripts/gen-supabase-secrets.mjs`). |
| 2026-11-30 | Jenkins pipeline with Kubernetes agents + kaniko + in-cluster registry. Fixed: DB password leaking into log, npm 12 vs 10 lockfile, one kaniko container per app. |
| 2026-11-30 | Admin panel built with react-admin + ra-supabase (picked by a research agent; not Lovable). Admin user `admin@pharmacy.local` created. |
| 2026-11-30 | Lovable connected via its MCP server (OAuth). Storefront "GreenCross" generated through the API and imported into `frontend/`. Lovable later linked to GitHub (`greenleaf-pharmacy`); `scripts/sync-frontend.ps1` added. |
| 2026-11-30 | Hosts entries (`*.local` → 127.0.0.1) and `minikube tunnel`; `scripts/start-cluster.ps1` for restarts. |
| 2026-12-01 | 100 real medicines with full details (migration `20261201000000_medicine_catalog.sql`); storefront medicine detail page (Lovable); admin form fields. |
| 2026-12-01 | Photos for all 100 medicines: 69 openly licensed (Wikimedia Commons, Openverse/Flickr, DailyMed), 31 via web search. Credits shown under the photo. Every photo reviewed visually. |
| 2026-12-01 | Checkpoint file `HISTORY.md` created. |
| 2026-12-01 | `credentials.txt` (all logins, local only, outside the repo) created; all logins verified. |
