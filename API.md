# ASTI Institutional API Contract

Official full name: **African Socio-Economic Transformative Initiative**. Short name: **ASTI**.

## Public endpoints

### Read-only institutional APIs
- `GET /api/health` — Storage and email readiness (`503` if a required production dependency is unavailable).
- `GET /api/institution` — Institutional identity, governance bodies, and the public organogram hierarchy (Zeenacle Network → Governing Board → President → Executive Directorates → Six Programme Coordinators). Founders are not included in the organogram.
- `GET /api/programmes` — Lists all six official ASTI programmes (`YEP`, `EIP`, `EDP`, `LDP`, `SPP`, `SDP`).
- `GET /api/programmes/:identifier` — Programme detail by canonical code (`YEP`, `EIP`, `EDP`, `LDP`, `SPP`, `SDP`) or the corresponding programme slug (`youth-empowerment`, `entrepreneurship-innovation`, `economic-development`, `leadership-development`, `strategic-partnership`, `sustainable-development`), including active public activities, active indicators, and verified published impact reports.
- `GET /api/impact` — ASTI's four-pillar measurement framework (`Reach`, `Capability`, `Opportunity`, `Outcome`) and strictly verified/published impact reports (`?programme=&period=`).
- `GET /api/partnerships` — Collaboration models and formally active, public-approved partners only.
- `GET /api/news` — Published institutional news and updates (`?category=&programme=&limit=`).

### Public enquiry intake
Public `POST` requests enforce origin checks, IP rate limiting, JSON content-type, payload size limits, honeypot (`website`) spam validation, and optional `Idempotency-Key` deduplication.

- `POST /api/partnership-enquiries` (alias: `POST /api/partner-enquiries`)
  - Required: `name`, `organisation`, `email`, `institutional_category`, `message`
  - Optional: `country`, `programme_code`, `collaboration_interests[]`, `website` (honeypot)
- `POST /api/contact`
  - Required: `name`, `email`, `message`
  - Optional: `organisation`, `country`, `subject`, `programme_code`, `website` (honeypot)

*(Note: The legacy `/api/investment-enquiries` route is retired and returns `410 Gone`.)*

## Administrative & governance endpoints

All `/api/admin/*` endpoints require `Authorization: Bearer <token>` and enforce role-based access control (`super_admin`, `governing_board`, `president`, `programme_coordinator`, `communications_admin`) with programme-level scoping for coordinators. All administrative mutations are logged in `admin_audit_logs`.

- **Institutional Management**: `GET/PATCH /api/admin/institution`, `GET/POST /api/admin/leadership`, `PATCH /api/admin/leadership/:id`
- **Programme Management**: `GET /api/admin/programmes`, `PATCH /api/admin/programmes/:code`, `POST /api/admin/programmes/:code/coordinator`, `GET/POST /api/admin/programmes/:code/activities`, `PATCH /api/admin/activities/:id`, `GET/POST /api/admin/programmes/:code/beneficiaries`, `GET/POST /api/admin/programmes/:code/reports`
- **Partnerships Management**: `GET/POST /api/admin/partners`, `PATCH /api/admin/partners/:id`, `GET/POST /api/admin/partners/:id/relationships`
- **Impact Management**: `GET/POST /api/admin/impact/indicators`, `GET/POST /api/admin/impact/reports`, `PATCH /api/admin/impact/reports/:id` (verification/publishing requires `president`, `governing_board`, or `super_admin`)
- **Communication Management**: `GET /api/admin/enquiries`, `PATCH /api/admin/enquiries/:id`, `GET /api/admin/enquiries/:id/events`, `GET/POST /api/admin/news`, `PATCH /api/admin/news/:id`
- **Governance & Operations**: `GET/POST /api/admin/users`, `PATCH /api/admin/users/:id`, `GET /api/admin/audit-logs`, `GET /api/admin/reports/oversight`, `GET /api/admin/metrics`, `POST /api/admin/retention`
