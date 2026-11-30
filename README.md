# Pharmacy Shop

Small online pharmacy: product catalog, cart & checkout, registration/login, and an admin panel
for managing products (descriptions, images, stock), categories and orders.

| Part      | Tech                                                           |
|-----------|----------------------------------------------------------------|
| Backend   | Supabase (local): Postgres, Auth, Storage, RLS, REST           |
| Frontend  | React + Vite (generated with Lovable) → nginx container        |
| Runtime   | minikube (Kubernetes)                                          |
| CI/CD     | Jenkins (`Jenkinsfile`)                                        |

## Layout

```
supabase/migrations/   database schema, RLS policies, storage bucket, place_order()
supabase/seed.sql      demo categories & products
frontend/              Lovable app + Dockerfile + nginx.conf
k8s/                   Kubernetes manifests
docs/lovable-prompt.md prompt used to generate the frontend
Jenkinsfile            pipeline: migrations → build → image → deploy
```

## Local development

```powershell
npm ci
npx supabase start          # Studio: http://127.0.0.1:54323  API: http://127.0.0.1:54321
npx supabase db reset       # re-apply migrations + seed
npx supabase status         # show keys / URLs
```

Make a user an admin (after they register), in Studio's SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Emails sent by Auth (confirmation etc.) are visible in Mailpit: http://127.0.0.1:54324

## Deploy

Jenkins runs the `Jenkinsfile` on every push to `main`:
1. `supabase db push` — applies new migrations
2. builds the frontend Docker image and loads it into minikube
3. `kubectl apply` + rolling update in namespace `pharmacy`

Open the site: `minikube service -n pharmacy pharmacy-frontend --url`
