import crypto from "node:crypto";

export const ADMIN_ROLES = new Set([
  "super_admin",
  "governing_board",
  "senate_council",
  "board_of_trustees",
  "president",
  "executive_director",
  "programme_coordinator",
  "communications_admin",
]);

const ROLE_PERMISSIONS = {
  super_admin: new Set(["*"]),
  governing_board: new Set([
    "institution:read",
    "leadership:read",
    "programmes:read",
    "activities:read",
    "beneficiaries:read",
    "programme_reports:read",
    "partners:read",
    "enquiries:read",
    "impact:read",
    "impact:verify",
    "news:read",
    "audit:read",
    "oversight:read",
    "metrics:read",
  ]),
  senate_council: new Set([
    "institution:read",
    "leadership:read",
    "programmes:read",
    "activities:read",
    "programme_reports:read",
    "partners:read",
    "impact:read",
    "news:read",
    "oversight:read",
  ]),
  board_of_trustees: new Set([
    "institution:read",
    "leadership:read",
    "programmes:read",
    "activities:read",
    "beneficiaries:read",
    "programme_reports:read",
    "partners:read",
    "enquiries:read",
    "impact:read",
    "impact:verify",
    "news:read",
    "audit:read",
    "oversight:read",
    "metrics:read",
  ]),
  executive_director: new Set([
    "institution:read",
    "leadership:read",
    "programmes:read",
    "programmes:write",
    "activities:read",
    "activities:write",
    "beneficiaries:read",
    "beneficiaries:write",
    "programme_reports:read",
    "programme_reports:write",
    "partners:read",
    "partners:write",
    "enquiries:read",
    "enquiries:write",
    "impact:read",
    "impact:write",
    "news:read",
    "news:write",
    "oversight:read",
  ]),
  president: new Set([
    "institution:read",
    "institution:write",
    "leadership:read",
    "leadership:write",
    "programmes:read",
    "programmes:write",
    "programmes:assign_coordinator",
    "activities:read",
    "activities:write",
    "beneficiaries:read",
    "beneficiaries:write",
    "programme_reports:read",
    "programme_reports:write",
    "partners:read",
    "partners:write",
    "enquiries:read",
    "enquiries:write",
    "impact:read",
    "impact:write",
    "impact:verify",
    "news:read",
    "news:write",
    "audit:read",
    "oversight:read",
    "metrics:read",
  ]),
  programme_coordinator: new Set([
    "institution:read",
    "leadership:read",
    "programmes:read",
    "programmes:write",
    "activities:read",
    "activities:write",
    "beneficiaries:read",
    "beneficiaries:write",
    "programme_reports:read",
    "programme_reports:write",
    "enquiries:read",
    "impact:read",
    "impact:write",
  ]),
  communications_admin: new Set([
    "institution:read",
    "programmes:read",
    "enquiries:read",
    "enquiries:write",
    "news:read",
    "news:write",
  ]),
};

export function hashAdminToken(token) {
  return crypto.createHash("sha256").update(String(token)).digest("hex");
}

export function generateAdminToken() {
  return `asti_${crypto.randomBytes(24).toString("hex")}`;
}

function timingSafeMatch(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function authenticateAdmin(req, config, repository) {
  const header = String(req.headers.authorization || "");
  if (!header.startsWith("Bearer ")) return null;
  const rawToken = header.slice(7).trim();
  if (!rawToken) return null;

  if (config.adminToken && timingSafeMatch(rawToken, config.adminToken)) {
    return {
      id: "root-admin-token",
      email: config.internalEmail || "admin@asti.local",
      fullName: "System Administrator",
      role: "super_admin",
      assignedProgrammeCodes: [],
      isRootToken: true,
    };
  }

  const tokenHash = hashAdminToken(rawToken);
  const user = await repository.findAdminUserByTokenHash(tokenHash);
  if (!user || !user.is_active) return null;
  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    assignedProgrammeCodes: Array.isArray(user.assigned_programme_codes)
      ? user.assigned_programme_codes
      : [],
    isRootToken: false,
  };
}

export function canPerform(actor, permission, context = {}) {
  if (!actor || !actor.role) return false;
  const perms = ROLE_PERMISSIONS[actor.role];
  if (!perms) return false;
  if (!perms.has("*") && !perms.has(permission)) return false;

  if (actor.role === "programme_coordinator" && context.programmeCode) {
    const code = String(context.programmeCode).toUpperCase();
    return actor.assignedProgrammeCodes.includes(code);
  }
  return true;
}

export function sanitizeAdminUser(user) {
  if (!user) return null;
  const { token_hash: _ignored, ...safe } = user;
  return safe;
}

