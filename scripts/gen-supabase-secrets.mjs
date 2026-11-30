// Generates k8s/supabase/secrets.values.yaml (gitignored) with fresh random credentials
// and HS256-signed anon / service_role API keys. Run once:  node scripts/gen-supabase-secrets.mjs
import { createHmac, randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';

const out = new URL('../k8s/supabase/secrets.values.yaml', import.meta.url);
if (existsSync(out) && !process.argv.includes('--force')) {
  console.error('secrets.values.yaml already exists (use --force to regenerate - this breaks existing logins/data access).');
  process.exit(1);
}

const rnd = (n) => randomBytes(n).toString('hex');            // 2n hex chars
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwtSecret = rnd(32);
const sign = (role) => {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url({ alg: 'HS256', typ: 'JWT' });
  const body = b64url({ role, iss: 'supabase', iat: now, exp: now + 10 * 365 * 24 * 3600 });
  const sig = createHmac('sha256', jwtSecret).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
};

const yaml = `# GENERATED - DO NOT COMMIT. Regenerate with: node scripts/gen-supabase-secrets.mjs --force
secret:
  jwt:
    secret: "${jwtSecret}"
    anonKey: "${sign('anon')}"
    serviceKey: "${sign('service_role')}"
  db:
    password: "${rnd(16)}"
    database: "postgres"
  analytics:
    publicAccessToken: "${rnd(16)}"
    privateAccessToken: "${rnd(16)}"
  smtp:
    username: "unused"
    password: "unused"
  dashboard:
    username: "supabase"
    password: "${rnd(12)}"
    openAiApiKey: "unused"
  s3:
    keyId: "${rnd(16)}"
    accessKey: "${rnd(32)}"
  realtime:
    secretKeyBase: "${randomBytes(48).toString('base64')}"
    dbEncKey: "${rnd(8)}"
  meta:
    cryptoKey: "${rnd(16)}"
  minio:
    user: "supa-storage"
    password: "${rnd(12)}"
`;
writeFileSync(out, yaml);
console.log('wrote', out.pathname);
