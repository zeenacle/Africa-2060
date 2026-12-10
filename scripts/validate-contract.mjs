import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const migrationDir = path.join(ROOT, "supabase", "migrations");
const migrations = fs
  .readdirSync(migrationDir)
  .filter((x) => x.endsWith(".sql"))
  .sort();
const sql = migrations
  .map((x) => fs.readFileSync(path.join(migrationDir, x), "utf8"))
  .join("\n");
const openapi = fs.readFileSync(path.join(ROOT, "openapi.yaml"), "utf8");
const env = fs.readFileSync(path.join(ROOT, ".env.example"), "utf8");
const apiSource =
  fs.readFileSync(path.join(ROOT, "server.mjs"), "utf8") +
  "\n" +
  fs.readFileSync(path.join(ROOT, "backend", "api.mjs"), "utf8");

const requiredSqlTokens = [
  "institutional_enquiries",
  "email_deliveries",
  "audit_events",
  "institution_profile",
  "governance_bodies",
  "institutional_leadership",
  "programmes",
  "institutional_missions",
  "programme_activities",
  "programme_beneficiaries",
  "programme_reports",
  "partner_organisations",
  "partnership_relationships",
  "impact_indicators",
  "impact_reports",
  "news_updates",
  "admin_users",
  "admin_audit_logs",
  "idempotency_key",
  "attempt_count",
  "updated_at",
];
for (const token of requiredSqlTokens) {
  if (!sql.includes(token)) {
    throw new Error(`Database contract missing: ${token}`);
  }
}

const requiredEndpoints = [
  "/api/health",
  "/api/institution",
  "/api/programmes",
  "/api/impact",
  "/api/partnerships",
  "/api/news",
  "/api/partnership-enquiries",
  "/api/contact",
  "/api/admin/institution",
  "/api/admin/leadership",
  "/api/admin/programmes",
  "/api/admin/partners",
  "/api/admin/impact/indicators",
  "/api/admin/impact/reports",
  "/api/admin/news",
  "/api/admin/enquiries",
  "/api/admin/users",
  "/api/admin/audit-logs",
  "/api/admin/reports/oversight",
  "/api/admin/metrics",
  "/api/admin/retention",
];
for (const endpoint of requiredEndpoints) {
  if (!openapi.includes(endpoint)) {
    throw new Error(`OpenAPI contract missing: ${endpoint}`);
  }
  if (!apiSource.includes(endpoint)) {
    throw new Error(`Server/API route missing: ${endpoint}`);
  }
}

for (const key of [
  "STORAGE_MODE",
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_ENQUIRIES_TABLE",
  "SUPABASE_EMAIL_TABLE",
  "SUPABASE_AUDIT_TABLE",
  "ADMIN_API_TOKEN",
  "PUBLIC_ORIGIN",
]) {
  if (!env.includes(`${key}=`)) {
    throw new Error(`Environment handoff missing: ${key}`);
  }
}

if (/donation|donate|paymenttransaction/i.test(apiSource + openapi + sql)) {
  throw new Error(
    "Disallowed donation/payment infrastructure detected in backend contract.",
  );
}

const rollbackPath = path.join(
  ROOT,
  "supabase",
  "rollbacks",
  "005_asti_institutional_architecture_rollback.sql",
);
if (!fs.existsSync(rollbackPath)) {
  throw new Error("Missing rollback script for migration 005.");
}

console.log(
  JSON.stringify({
    ok: true,
    migrations,
    publicEndpoints: 9,
    adminEndpoints: 22,
    message: "ASTI institutional backend contract checks passed.",
  }),
);
