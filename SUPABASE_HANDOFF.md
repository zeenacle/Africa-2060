# ASTI — Supabase & Deployment Handoff

No Supabase secret belongs in the repository, browser code, chat, screenshots, or public documentation.

## 1. Database migrations

For a fresh project, apply migrations in filename order:

1. `supabase/migrations/001_institutional_enquiries.sql`
2. `supabase/migrations/002_backend_hardening.sql`
3. `supabase/migrations/003_audit_events.sql`
4. `supabase/migrations/004_contract_hardening.sql`
5. `supabase/migrations/005_asti_institutional_architecture.sql`
6. `supabase/migrations/006_restrict_rls_auto_enable.sql`
7. `supabase/migrations/007_correct_asti_full_name.sql`
7. `supabase/migrations/007_correct_asti_full_name.sql`

Migration `004` is idempotent so it can safely run where the contract constraints already exist. Migration `005` adds ASTI's institutional architecture and seed data without replacing enquiry, email-delivery, or audit records. Migration `006` removes direct API-role execution from the RLS auto-enable SECURITY DEFINER helper while leaving its database event trigger enabled. Migration `007` corrects the institution profile's official full name to **African Socio-Economic Transformative Initiative**; migration `005` remains unchanged as historical migration content. Migration `007` corrects the institution profile's official full name to **African Socio-Economic Transformative Initiative**; migration `005` remains unchanged as historical migration content.

If rollback of migration `005` is ever required, see `supabase/rollbacks/005_asti_institutional_architecture_rollback.sql`. Do not run that rollback as part of routine deployment.

## 2. Existing ASTI project state (2026-12-11)

The existing Supabase project is `advrnpkjbjjokvsejrpy`. Migrations `004`, `005`, `006`, and `007` were applied to this live project through the Supabase migration tool. The full-name correction in migration `007` was applied twice; both executions are idempotent and leave the same approved value. The live migration ledger therefore contains two timestamped entries with the name `007_correct_asti_full_name`; do not treat this as two different schema changes. The earlier `001`–`003` schema objects were already present in the database, but were not represented in its migration ledger at the time of inspection; reconcile that history deliberately before adopting automated migration deployment. Do not blindly replay or fabricate migration-ledger entries.

## 3. Environment configuration

Production backend settings:
- `NODE_ENV=production`
- `STORAGE_MODE=supabase`
- `SUPABASE_URL` (existing project URL)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; never expose to browser code)
- `PUBLIC_ORIGIN` and `ALLOWED_ORIGINS`
- `ADMIN_API_TOKEN` (>= 32 characters, server-only)
- `RESEND_API_KEY`, `RESEND_FROM`, `ASTI_INTERNAL_EMAIL` (the backend also accepts legacy `AFRICA2060_INTERNAL_EMAIL`)
- `REQUIRE_EMAIL=true` when both acknowledgement and internal notification email delivery are fully configured.

Never put service-role or secret keys in `NEXT_PUBLIC_*` variables.

## 4. Verification before deployment

Run:

```text
npm ci
npm run contract:check
npm run check
npm test
npm run preflight
```

After deployment, verify `GET /api/health`, `GET /api/institution`, and `GET /api/programmes`. Then test an enquiry using an explicitly designated test address and confirm its database, audit, and email-delivery records.
