# ASTI — Supabase & Deployment Handoff

No Supabase secret belongs in the repository, browser code, chat, screenshots, or public documentation.

## 1. Apply additive database migrations

In the Supabase SQL Editor, run the files below in exact filename order (migrations `001`–`004` are preserved untouched; `005` is strictly additive and preserves all existing enquiry/audit records):

1. `supabase/migrations/001_institutional_enquiries.sql`
2. `supabase/migrations/002_backend_hardening.sql`
3. `supabase/migrations/003_audit_events.sql`
4. `supabase/migrations/004_contract_hardening.sql`
5. `supabase/migrations/005_asti_institutional_architecture.sql`

If rollback of migration `005` is ever required, see `supabase/rollbacks/005_asti_institutional_architecture_rollback.sql`.

## 2. Environment configuration

Production settings remain backward-compatible with existing variables:
- `NODE_ENV=production`
- `STORAGE_MODE=supabase`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `PUBLIC_ORIGIN` and `ALLOWED_ORIGINS`
- `ADMIN_API_TOKEN` (>= 32 characters, server-only)
- `RESEND_API_KEY`, `RESEND_FROM`, `ASTI_INTERNAL_EMAIL` (falls back automatically to `AFRICA2060_INTERNAL_EMAIL` if already configured)
- `REQUIRE_EMAIL=true`

## 3. Verification before deployment

```text
npm ci
npm run contract:check
npm run check
npm test
npm run preflight
```
