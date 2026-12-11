# ASTI Backend Architecture

Node.js (ESM, Node >= 22) HTTP API and dual-mode repository (`local` for dev/test and `supabase` for production) structured around ASTI's six institutional domains:

1. **Institutional Management** — Institutional identity, Zeenacle Network → Governing Board → President → Programme Coordinators hierarchy, and founders.
2. **Programme Management** — Six official programmes (`YEP`, `EIP`, `EDP`, `LDP`, `SPP`, `JCP`), coordinators, activities, beneficiary participation records, and programme reports.
3. **Partnerships Management** — Partnership enquiries, partner organisations with lifecycle stages (`prospect` → `assessment` → `due_diligence` → `active` → `paused`/`concluded`), and relationship logs.
4. **Impact Management** — Four-dimension indicators (`reach`, `capability`, `opportunity`, `outcome`) and evidence-backed impact reports requiring executive/board verification before publication.
5. **Communication Management** — Contact enquiries, institutional news/updates, and ASTI-branded Resend transactional emails with retries and delivery logs.
6. **Administration & Governance** — Role-based access control (`super_admin`, `governing_board`, `president`, `programme_coordinator`, `communications_admin`), programme-scoped coordinator access, comprehensive `admin_audit_logs`, oversight reporting, metrics, and retention.

## Security boundary
- `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `ADMIN_API_TOKEN` are strictly server-side.
- All Supabase tables enforce Row Level Security with no public policies.
- Public endpoints never expose internal notes, beneficiary records, contact emails of partner orgs, unverified impact reports, draft news, or admin credentials.
