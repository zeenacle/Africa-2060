# ASTI | Transforming Lives. Building Africa.

Official web application and institutional backend for **ASTI (African Socio-Economic Transformative Initiative)** under the **Zeenacle Network**.

## Institutional Structure

```text
Zeenacle Network
  ↓
Governing Board
  ↓
President
  ↓
Six Programme Coordinators:
  1. Youth Empowerment Programme (YEP)
  2. Entrepreneurship & Innovation Programme (EIP)
  3. Economic Development Programme (EDP)
  4. Leadership Development Programme (LDP)
  5. Strategic Partnership Programme (SPP)
  6. Job Creation Programme (JCP)
```

## Frontend Routes

- `/` — Homepage
- `/about/` — About ASTI & Founders
- `/work/` — Institutional Organogram & Governance Roles
- `/programmes/` — Six Programmes Directory
- `/programmes/youth-empowerment/` — Youth Empowerment Programme (YEP)
- `/programmes/entrepreneurship-innovation/` — Entrepreneurship & Innovation Programme (EIP)
- `/programmes/economic-development/` — Economic Development Programme (EDP)
- `/programmes/leadership-development/` — Leadership Development Programme (LDP)
- `/programmes/strategic-partnership/` — Strategic Partnership Programme (SPP)
- `/programmes/job-creation/` — Job Creation Programme (JCP)
- `/impact/` — Measurement Framework & Verified Results
- `/partnerships/` — Collaboration Models & Partnership Enquiry Form
- `/news/` — News & Insights
- `/contact/` — Contact Enquiry Form

## Local Development & Verification

```bash
npm install
npm run check
npm run contract:check
npm test
npm start
```

See [API.md](./API.md), [backend/README.md](./backend/README.md), and [SUPABASE_HANDOFF.md](./SUPABASE_HANDOFF.md) for API, RBAC, and database details.
