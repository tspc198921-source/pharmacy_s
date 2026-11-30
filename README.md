# Pharmacy Shop

Small online pharmacy: product catalog, cart & checkout, registration/login, and an admin panel
for managing products (descriptions, images, stock), categories and orders.
**Everything runs inside minikube.**

| Part        | Tech                                                         | In cluster (namespace)        | URL                    |
|-------------|--------------------------------------------------------------|-------------------------------|------------------------|
| Backend     | Supabase (Helm `supabase/supabase`): Postgres, Auth, Storage | `supabase`                    | http://supabase.local  |
| Storefront  | React + Vite, generated with Lovable → nginx                 | `pharmacy` / pharmacy-frontend | http://shop.local      |
| Admin panel | react-admin + ra-supabase → nginx                            | `pharmacy` / pharmacy-admin    | http://admin.local     |
| CI/CD       | Jenkins (Helm `jenkins/jenkins`), Kubernetes agents, Kaniko  | `jenkins`                     | http://jenkins.local   |
| Images      | minikube `registry` addon                                    | `kube-system`                 | —                      |

## Layout

```
supabase/migrations/     database schema, RLS, storage bucket, place_order()
supabase/seed.sql        demo categories & products
frontend/                storefront (Lovable) + Dockerfile + nginx.conf
admin/                   admin panel (react-admin)
k8s/apps/                Deployment/Service/Ingress per app (IMAGE filled in by Jenkins)
k8s/supabase/            Helm values (secrets.values.yaml is generated, gitignored)
k8s/jenkins/             Helm values (job defined via JCasC) + RBAC for agents
scripts/                 helper scripts
docs/lovable-prompt.md   prompt used to generate the storefront
Jenkinsfile              migrations → kaniko build → deploy
```

## Cluster setup (one time)

```powershell
minikube start --driver=docker --cpus=6 --memory=16g --disk-size=60g --addons=ingress,registry,metrics-server
helm repo add jenkins https://charts.jenkins.io
helm repo add supabase https://supabase-community.github.io/supabase-kubernetes

# Supabase
node scripts/gen-supabase-secrets.mjs
helm upgrade --install supabase supabase/supabase -n supabase --create-namespace `
  -f k8s/supabase/values.yaml -f k8s/supabase/secrets.values.yaml

# Jenkins (admin password in secret jenkins/jenkins-admin)
kubectl create namespace jenkins
kubectl -n jenkins create secret generic jenkins-admin --from-literal=jenkins-admin-user=admin --from-literal=jenkins-admin-password=<pw>
kubectl -n jenkins create secret generic pharmacy-ci `
  --from-literal=SUPABASE_DB_URL=postgresql://postgres:<db pw>@supabase-supabase-db.supabase.svc.cluster.local:5432/postgres `
  --from-literal=VITE_SUPABASE_URL=http://supabase.local `
  --from-literal=VITE_SUPABASE_PUBLISHABLE_KEY=<anon key>
helm upgrade --install jenkins jenkins/jenkins -n jenkins -f k8s/jenkins/values.yaml
kubectl apply -f k8s/jenkins/rbac.yaml
```

## After a PC restart

Start Docker Desktop, then run `.\scripts\start-cluster.ps1`. It starts minikube, waits for all pods
and opens `minikube tunnel` in an admin window. All data (database, images, Jenkins) is kept in volumes.

## Accessing the apps

Run `minikube tunnel` (keep it open) and add to `C:\Windows\System32\drivers\etc\hosts`:

```
127.0.0.1 shop.local admin.local supabase.local jenkins.local
```

Supabase Studio: `kubectl -n supabase port-forward svc/supabase-supabase-studio 3000` → http://localhost:3000

Make a user an admin (after they register), in Studio's SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

## Deploy flow

Jenkins job `pharmacy-shop` polls `main` every 2 minutes. Each build runs in an agent pod:
1. `supabase db push` against the in-cluster Postgres
2. Kaniko builds `frontend/` and `admin/` (if present) → `registry.kube-system.svc.cluster.local`
3. `kubectl apply` + rollout in namespace `pharmacy`

## Local dev (optional, outside the cluster)

`npx supabase start` runs a throw-away Supabase in Docker for quick schema experiments.
