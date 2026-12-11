import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_GOVERNANCE_BODIES,
  DEFAULT_INSTITUTION_PROFILE,
  DEFAULT_LEADERSHIP,
  DEFAULT_MISSIONS,
  DEFAULT_PROGRAMMES,
} from "./domain/asti-defaults.mjs";

const ROOT = path.dirname(fileURLToPath(new URL("..", import.meta.url)));

function resolveDataDir() {
  return process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : process.env.VERCEL_ENV === "preview"
      ? path.join("/tmp", "asti-data")
      : path.join(ROOT, "data");
}

function cutoffIso(days) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createRepository(config) {
  const mode = (config?.storageMode || process.env.STORAGE_MODE || "local").toLowerCase();
  if (mode === "supabase") return createSupabaseRepository(config);
  if (mode === "local") return createLocalRepository();
  throw new Error(`Unsupported STORAGE_MODE: ${mode}`);
}

function createLocalRepository() {
  const DATA_DIR = resolveDataDir();
  fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });

  const files = {
    submissions: path.join(DATA_DIR, "submissions.ndjson"),
    emailDeliveries: path.join(DATA_DIR, "email-delivery.ndjson"),
    auditEvents: path.join(DATA_DIR, "audit-events.ndjson"),
    adminAuditLogs: path.join(DATA_DIR, "admin-audit-logs.ndjson"),
    institution: path.join(DATA_DIR, "institution-profile.json"),
    governanceBodies: path.join(DATA_DIR, "governance-bodies.json"),
    leadership: path.join(DATA_DIR, "leadership.json"),
    programmes: path.join(DATA_DIR, "programmes.json"),
    missions: path.join(DATA_DIR, "institutional-missions.json"),
    activities: path.join(DATA_DIR, "programme-activities.json"),
    beneficiaries: path.join(DATA_DIR, "programme-beneficiaries.json"),
    programmeReports: path.join(DATA_DIR, "programme-reports.json"),
    partners: path.join(DATA_DIR, "partner-organisations.json"),
    relationships: path.join(DATA_DIR, "partnership-relationships.json"),
    impactIndicators: path.join(DATA_DIR, "impact-indicators.json"),
    impactReports: path.join(DATA_DIR, "impact-reports.json"),
    news: path.join(DATA_DIR, "news-updates.json"),
    adminUsers: path.join(DATA_DIR, "admin-users.json"),
  };

  function readNdjson(file) {
    if (!fs.existsSync(file)) return [];
    return fs
      .readFileSync(file, "utf8")
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  }

  function appendNdjson(file, record) {
    fs.appendFileSync(file, JSON.stringify(record) + "\n", {
      encoding: "utf8",
      mode: 0o600,
    });
  }

  function writeNdjson(file, rows) {
    fs.writeFileSync(
      file,
      rows.map((x) => JSON.stringify(x)).join("\n") + (rows.length ? "\n" : ""),
      { encoding: "utf8", mode: 0o600 },
    );
  }

  function readJson(file, fallback) {
    if (!fs.existsSync(file)) return clone(fallback);
    return JSON.parse(fs.readFileSync(file, "utf8"));
  }

  function writeJson(file, value) {
    fs.writeFileSync(file, JSON.stringify(value, null, 2), {
      encoding: "utf8",
      mode: 0o600,
    });
  }

  // Ensure baseline ASTI institutional files exist without inventing operational data
  if (!fs.existsSync(files.institution)) {
    writeJson(files.institution, {
      ...clone(DEFAULT_INSTITUTION_PROFILE),
      updated_at: new Date().toISOString(),
    });
  }
  if (!fs.existsSync(files.governanceBodies)) {
    writeJson(files.governanceBodies, clone(DEFAULT_GOVERNANCE_BODIES));
  }
  if (!fs.existsSync(files.missions)) {
    writeJson(files.missions, clone(DEFAULT_MISSIONS));
  }
  if (!fs.existsSync(files.leadership)) {
    const now = new Date().toISOString();
    writeJson(
      files.leadership,
      DEFAULT_LEADERSHIP.map((item) => ({
        ...clone(item),
        created_at: now,
        updated_at: now,
      })),
    );
  }
  if (!fs.existsSync(files.programmes)) {
    const now = new Date().toISOString();
    writeJson(
      files.programmes,
      DEFAULT_PROGRAMMES.map((item) => ({
        ...clone(item),
        created_at: now,
        updated_at: now,
      })),
    );
  }

  return {
    mode: "local",

    // ---- Enquiries, Email & Audit Events (Preserved + Extended) ----
    async createSubmission(record) {
      appendNdjson(files.submissions, record);
    },
    async findByIdempotencyKey(type, key) {
      return (
        readNdjson(files.submissions).find(
          (x) => x.type === type && x.idempotencyKey === key,
        ) || null
      );
    },
    async findSubmissionById(id) {
      return readNdjson(files.submissions).find((x) => x.id === id) || null;
    },
    async listSubmissions({ limit = 50, type, status, programmeCode }) {
      return readNdjson(files.submissions)
        .filter((x) => {
          if (type && x.type !== type) return false;
          if (status && x.status !== status) return false;
          if (programmeCode && x.data?.programme_code !== programmeCode)
            return false;
          return true;
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async updateSubmission(id, updates) {
      const rows = readNdjson(files.submissions);
      const index = rows.findIndex((x) => x.id === id);
      if (index < 0) return null;
      if (updates.status !== undefined) rows[index].status = updates.status;
      if (updates.assigned_to !== undefined)
        rows[index].assigned_to = updates.assigned_to;
      if (updates.follow_up_notes !== undefined)
        rows[index].follow_up_notes = updates.follow_up_notes;
      rows[index].updatedAt = updates.updatedAt || new Date().toISOString();
      writeNdjson(files.submissions, rows);
      return rows[index];
    },
    async updateSubmissionStatus(id, status, updatedAt) {
      return this.updateSubmission(id, { status, updatedAt });
    },
    async createEmailDelivery(record) {
      appendNdjson(files.emailDeliveries, record);
    },
    async createAuditEvent(record) {
      appendNdjson(files.auditEvents, record);
    },
    async listAuditEvents({ submissionId, limit = 100 }) {
      return readNdjson(files.auditEvents)
        .filter((x) => !submissionId || x.submissionId === submissionId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },

    // ---- Domain A: Institutional Management ----
    async getInstitutionProfile() {
      return readJson(files.institution, DEFAULT_INSTITUTION_PROFILE);
    },
    async listGovernanceBodies() {
      return readJson(files.governanceBodies, DEFAULT_GOVERNANCE_BODIES).sort(
        (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
      );
    },
    async listInstitutionalMissions() {
      return readJson(files.missions, DEFAULT_MISSIONS).filter(
        (m) => m.is_active !== false,
      );
    },
    async updateInstitutionProfile(updates) {
      const current = readJson(files.institution, DEFAULT_INSTITUTION_PROFILE);
      const next = {
        ...current,
        ...updates,
        updated_at: new Date().toISOString(),
      };
      writeJson(files.institution, next);
      return next;
    },
    async listLeadership({ publicOnly = false, layer } = {}) {
      return readJson(files.leadership, DEFAULT_LEADERSHIP)
        .filter((x) => (!publicOnly || (x.is_public && x.is_active)) && (!layer || x.layer === layer))
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
    },
    async createLeadership(record) {
      const rows = readJson(files.leadership, DEFAULT_LEADERSHIP);
      if (rows.some((x) => x.code === record.code)) {
        throw Object.assign(new Error("Leadership code already exists."), {
          status: 409,
        });
      }
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        person_name: null,
        parent_code: null,
        programme_code: null,
        asset_path: null,
        display_order: rows.length + 1,
        is_public: true,
        is_active: true,
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.leadership, rows);
      return created;
    },
    async updateLeadership(idOrCode, updates) {
      const rows = readJson(files.leadership, DEFAULT_LEADERSHIP);
      const idx = rows.findIndex(
        (x) => x.id === idOrCode || x.code === idOrCode,
      );
      if (idx < 0) return null;
      rows[idx] = {
        ...rows[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      writeJson(files.leadership, rows);
      return rows[idx];
    },

    // ---- Domain B: Programme Management ----
    async listProgrammes() {
      return readJson(files.programmes, DEFAULT_PROGRAMMES).sort(
        (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
      );
    },
    async findProgramme(identifier) {
      const key = String(identifier || "").trim();
      const upper = key.toUpperCase() === "JCP" ? "SDP" : key.toUpperCase();
      const lower =
        key.toLowerCase() === "job-creation"
          ? "sustainable-development"
          : key.toLowerCase();
      return (
        readJson(files.programmes, DEFAULT_PROGRAMMES).find(
          (p) => p.code === upper || p.slug === lower,
        ) || null
      );
    },
    async updateProgramme(code, updates) {
      const rows = readJson(files.programmes, DEFAULT_PROGRAMMES);
      const idx = rows.findIndex((p) => p.code === code.toUpperCase());
      if (idx < 0) return null;
      rows[idx] = {
        ...rows[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      writeJson(files.programmes, rows);
      return rows[idx];
    },
    async listActivities({ programmeCode, status, limit = 100 } = {}) {
      return readJson(files.activities, [])
        .filter(
          (x) =>
            (!programmeCode || x.programme_code === programmeCode) &&
            (!status || x.status === status),
        )
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, limit);
    },
    async findActivityById(id) {
      return readJson(files.activities, []).find((x) => x.id === id) || null;
    },
    async createActivity(record) {
      const rows = readJson(files.activities, []);
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.activities, rows);
      return created;
    },
    async updateActivity(id, updates) {
      const rows = readJson(files.activities, []);
      const idx = rows.findIndex((x) => x.id === id);
      if (idx < 0) return null;
      rows[idx] = {
        ...rows[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      writeJson(files.activities, rows);
      return rows[idx];
    },
    async listBeneficiaries({ programmeCode, limit = 100 } = {}) {
      return readJson(files.beneficiaries, [])
        .filter((x) => !programmeCode || x.programme_code === programmeCode)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, limit);
    },
    async createBeneficiary(record) {
      const rows = readJson(files.beneficiaries, []);
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.beneficiaries, rows);
      return created;
    },
    async listProgrammeReports({ programmeCode, limit = 100 } = {}) {
      return readJson(files.programmeReports, [])
        .filter((x) => !programmeCode || x.programme_code === programmeCode)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, limit);
    },
    async createProgrammeReport(record) {
      const rows = readJson(files.programmeReports, []);
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.programmeReports, rows);
      return created;
    },

    // ---- Domain C: Partnerships Management ----
    async listPartners({ status, category, publicOnly = false, limit = 100 } = {}) {
      return readJson(files.partners, [])
        .filter((x) => {
          if (publicOnly && !(x.is_public && x.status === "active"))
            return false;
          if (status && x.status !== status) return false;
          if (category && x.category !== category) return false;
          return true;
        })
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, limit);
    },
    async findPartnerById(id) {
      return readJson(files.partners, []).find((x) => x.id === id) || null;
    },
    async createPartner(record) {
      const rows = readJson(files.partners, []);
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.partners, rows);
      return created;
    },
    async updatePartner(id, updates) {
      const rows = readJson(files.partners, []);
      const idx = rows.findIndex((x) => x.id === id);
      if (idx < 0) return null;
      rows[idx] = {
        ...rows[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      writeJson(files.partners, rows);
      return rows[idx];
    },
    async listRelationships(partnerId, limit = 100) {
      return readJson(files.relationships, [])
        .filter((x) => x.partner_id === partnerId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, limit);
    },
    async createRelationship(record) {
      const rows = readJson(files.relationships, []);
      const created = {
        id: crypto.randomUUID(),
        ...record,
        created_at: new Date().toISOString(),
      };
      rows.push(created);
      writeJson(files.relationships, rows);
      return created;
    },

    // ---- Domain D: Impact Management ----
    async listImpactIndicators({ programmeCode, dimension } = {}) {
      return readJson(files.impactIndicators, []).filter(
        (x) =>
          (!programmeCode || x.programme_code === programmeCode) &&
          (!dimension || x.dimension === dimension),
      );
    },
    async createImpactIndicator(record) {
      const rows = readJson(files.impactIndicators, []);
      if (rows.some((x) => x.code === record.code)) {
        throw Object.assign(new Error("Indicator code already exists."), {
          status: 409,
        });
      }
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.impactIndicators, rows);
      return created;
    },
    async listImpactReports({
      programmeCode,
      reportingPeriod,
      verificationStatus,
      publicOnly = false,
      limit = 100,
    } = {}) {
      return readJson(files.impactReports, [])
        .filter((x) => {
          if (publicOnly && x.verification_status !== "published") return false;
          if (programmeCode && x.programme_code !== programmeCode) return false;
          if (reportingPeriod && x.reporting_period !== reportingPeriod)
            return false;
          if (verificationStatus && x.verification_status !== verificationStatus)
            return false;
          return true;
        })
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, limit);
    },
    async findImpactReportById(id) {
      return readJson(files.impactReports, []).find((x) => x.id === id) || null;
    },
    async createImpactReport(record) {
      const rows = readJson(files.impactReports, []);
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        verified_by: null,
        verified_at: null,
        published_at: null,
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.impactReports, rows);
      return created;
    },
    async updateImpactReport(id, updates) {
      const rows = readJson(files.impactReports, []);
      const idx = rows.findIndex((x) => x.id === id);
      if (idx < 0) return null;
      rows[idx] = {
        ...rows[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      writeJson(files.impactReports, rows);
      return rows[idx];
    },

    // ---- Domain E: Communication Management (News) ----
    async listNews({ status, category, programmeCode, publicOnly = false, limit = 50 } = {}) {
      return readJson(files.news, [])
        .filter((x) => {
          if (publicOnly && x.status !== "published") return false;
          if (status && x.status !== status) return false;
          if (category && x.category !== category) return false;
          if (programmeCode && x.programme_code !== programmeCode) return false;
          return true;
        })
        .sort((a, b) =>
          (b.published_at || b.created_at).localeCompare(
            a.published_at || a.created_at,
          ),
        )
        .slice(0, limit);
    },
    async createNews(record) {
      const rows = readJson(files.news, []);
      if (rows.some((x) => x.slug === record.slug)) {
        throw Object.assign(new Error("News slug already exists."), {
          status: 409,
        });
      }
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        programme_code: null,
        published_at: record.status === "published" ? now : null,
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.news, rows);
      return created;
    },
    async updateNews(id, updates) {
      const rows = readJson(files.news, []);
      const idx = rows.findIndex((x) => x.id === id);
      if (idx < 0) return null;
      const now = new Date().toISOString();
      const published_at =
        updates.status === "published" && !rows[idx].published_at
          ? now
          : rows[idx].published_at;
      rows[idx] = {
        ...rows[idx],
        ...updates,
        published_at,
        updated_at: now,
      };
      writeJson(files.news, rows);
      return rows[idx];
    },

    // ---- Domain F: Administration & Governance ----
    async listAdminUsers() {
      return readJson(files.adminUsers, []).sort((a, b) =>
        b.created_at.localeCompare(a.created_at),
      );
    },
    async findAdminUserByTokenHash(tokenHash) {
      return (
        readJson(files.adminUsers, []).find((u) => u.token_hash === tokenHash) ||
        null
      );
    },
    async createAdminUser(record) {
      const rows = readJson(files.adminUsers, []);
      if (rows.some((u) => u.email === record.email)) {
        throw Object.assign(new Error("Admin user email already exists."), {
          status: 409,
        });
      }
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        ...record,
        created_at: now,
        updated_at: now,
      };
      rows.push(created);
      writeJson(files.adminUsers, rows);
      return created;
    },
    async updateAdminUser(id, updates) {
      const rows = readJson(files.adminUsers, []);
      const idx = rows.findIndex((u) => u.id === id);
      if (idx < 0) return null;
      rows[idx] = {
        ...rows[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      writeJson(files.adminUsers, rows);
      return rows[idx];
    },
    async createAdminAuditLog(record) {
      appendNdjson(files.adminAuditLogs, {
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...record,
      });
    },
    async listAdminAuditLogs({ resourceType, programmeCode, limit = 100 } = {}) {
      return readNdjson(files.adminAuditLogs)
        .filter(
          (x) =>
            (!resourceType || x.resource_type === resourceType) &&
            (!programmeCode || x.programme_code === programmeCode),
        )
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, limit);
    },
    async getOversightReport() {
      const programmes = readJson(files.programmes, DEFAULT_PROGRAMMES);
      const activities = readJson(files.activities, []);
      const beneficiaries = readJson(files.beneficiaries, []);
      const partners = readJson(files.partners, []);
      const enquiries = readNdjson(files.submissions);
      const impactReports = readJson(files.impactReports, []);
      const news = readJson(files.news, []);
      const auditLogs = readNdjson(files.adminAuditLogs);
      return {
        generated_at: new Date().toISOString(),
        programmes: {
          total: programmes.length,
          active: programmes.filter((p) => p.status === "active").length,
          activities_total: activities.length,
          beneficiary_records_total: beneficiaries.length,
        },
        partnerships: {
          total: partners.length,
          active: partners.filter((p) => p.status === "active").length,
          in_assessment: partners.filter((p) =>
            ["prospect", "assessment", "due_diligence"].includes(p.status),
          ).length,
        },
        enquiries: {
          total: enquiries.length,
          partnership: enquiries.filter((e) =>
            ["partnership", "partner"].includes(e.type),
          ).length,
          contact: enquiries.filter((e) => e.type === "contact").length,
          open: enquiries.filter((e) =>
            ["received", "reviewing"].includes(e.status),
          ).length,
        },
        impact: {
          reports_total: impactReports.length,
          published: impactReports.filter(
            (r) => r.verification_status === "published",
          ).length,
          pending_verification: impactReports.filter(
            (r) => r.verification_status === "submitted",
          ).length,
        },
        communications: {
          news_total: news.length,
          published: news.filter((n) => n.status === "published").length,
        },
        governance: {
          audit_logs_total: auditLogs.length,
        },
      };
    },

    // ---- Retention & Health ----
    async purgeOlderThan({ submissionDays = 365, auditDays = 730 }) {
      const sc = cutoffIso(submissionDays);
      const ac = cutoffIso(auditDays);
      const submissions = readNdjson(files.submissions);
      const keepS = submissions.filter((x) => x.createdAt >= sc);
      const removed = submissions.length - keepS.length;
      writeNdjson(files.submissions, keepS);
      const events = readNdjson(files.auditEvents);
      const keepE = events.filter(
        (x) => x.createdAt >= ac && keepS.some((s) => s.id === x.submissionId),
      );
      writeNdjson(files.auditEvents, keepE);
      return {
        submissionsRemoved: removed,
        auditEventsRemoved: events.length - keepE.length,
      };
    },
    async health() {
      return { ok: true, mode: "local" };
    },
  };
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value)
    throw new Error(`${name} is required when STORAGE_MODE=supabase.`);
  return value;
}

function createSupabaseRepository(config) {
  const url = (config?.supabaseUrl || requireEnv("SUPABASE_URL")).replace(
    /\/$/,
    "",
  );
  const serviceKey =
    config?.supabaseServiceKey || requireEnv("SUPABASE_SERVICE_ROLE_KEY");
  const t = config?.tables || {
    enquiries: process.env.SUPABASE_ENQUIRIES_TABLE || "institutional_enquiries",
    emailDeliveries: process.env.SUPABASE_EMAIL_TABLE || "email_deliveries",
    auditEvents: process.env.SUPABASE_AUDIT_TABLE || "audit_events",
    institutionProfile: "institution_profile",
    governanceBodies: "governance_bodies",
    leadership: "institutional_leadership",
    programmes: "programmes",
    institutionalMissions: "institutional_missions",
    programmeActivities: "programme_activities",
    programmeBeneficiaries: "programme_beneficiaries",
    programmeReports: "programme_reports",
    partners: "partner_organisations",
    partnershipRelationships: "partnership_relationships",
    impactIndicators: "impact_indicators",
    impactReports: "impact_reports",
    newsUpdates: "news_updates",
    adminUsers: "admin_users",
    adminAuditLogs: "admin_audit_logs",
  };

  async function request(pathname, options = {}) {
    const response = await fetch(`${url}/rest/v1/${pathname}`, {
      ...options,
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      const err = new Error(
        `Supabase request failed (${response.status})${detail ? `: ${detail.slice(0, 300)}` : ""}`,
      );
      if (response.status === 409) err.status = 409;
      throw err;
    }
    return response;
  }

  async function select(pathname) {
    const response = await request(pathname, {
      method: "GET",
      headers: { Prefer: "return=representation" },
    });
    return response.json();
  }

  async function insertOne(tableName, body) {
    const response = await request(tableName, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(body),
    });
    const rows = await response.json();
    return rows[0] || null;
  }

  async function patchOne(pathname, body) {
    const response = await request(pathname, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(body),
    });
    const rows = await response.json();
    return rows[0] || null;
  }

  return {
    mode: "supabase",

    // ---- Enquiries, Email & Audit Events ----
    async createSubmission(record) {
      const d = record.data;
      await request(t.enquiries, {
        method: "POST",
        body: JSON.stringify({
          id: record.id,
          type: record.type,
          name: d.name,
          organisation: d.organisation || null,
          email: d.email,
          country: d.country || null,
          area_of_interest: d.interest || null,
          investment_interest: d.investment_interest || null,
          partner_type: d.partner_type || d.institutional_category || null,
          institutional_category: d.institutional_category || null,
          programme_code: d.programme_code || null,
          contribution_areas: d.contribution || [],
          collaboration_interests: d.collaboration_interests || [],
          subject: d.subject || null,
          message: d.message,
          status: record.status,
          request_id: record.requestId,
          idempotency_key: record.idempotencyKey || null,
          created_at: record.createdAt,
          updated_at:
            record.updatedAt || record.createdAt || new Date().toISOString(),
        }),
      });
    },
    async findByIdempotencyKey(type, key) {
      const rows = await select(
        `${t.enquiries}?select=*&type=eq.${encodeURIComponent(type)}&idempotency_key=eq.${encodeURIComponent(key)}&limit=1`,
      );
      return rows[0] || null;
    },
    async findSubmissionById(id) {
      const rows = await select(
        `${t.enquiries}?select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
      );
      return rows[0] || null;
    },
    async listSubmissions({ limit = 50, type, status, programmeCode }) {
      let q = `${t.enquiries}?select=*&order=created_at.desc&limit=${limit}`;
      if (type) q += `&type=eq.${encodeURIComponent(type)}`;
      if (status) q += `&status=eq.${encodeURIComponent(status)}`;
      if (programmeCode)
        q += `&programme_code=eq.${encodeURIComponent(programmeCode)}`;
      return select(q);
    },
    async updateSubmission(id, updates) {
      const payload = { updated_at: updates.updatedAt || new Date().toISOString() };
      if (updates.status !== undefined) payload.status = updates.status;
      if (updates.assigned_to !== undefined)
        payload.assigned_to = updates.assigned_to;
      if (updates.follow_up_notes !== undefined)
        payload.follow_up_notes = updates.follow_up_notes;
      return patchOne(
        `${t.enquiries}?id=eq.${encodeURIComponent(id)}`,
        payload,
      );
    },
    async updateSubmissionStatus(id, status, updatedAt) {
      return this.updateSubmission(id, { status, updatedAt });
    },
    async createEmailDelivery(record) {
      await request(t.emailDeliveries, {
        method: "POST",
        body: JSON.stringify({
          id: record.id,
          submission_id: record.submissionId || null,
          type: record.type,
          kind: record.kind,
          status: record.status,
          provider_id: record.providerId || null,
          error: record.error || null,
          attempt_count: record.attemptCount ?? 1,
          created_at: record.createdAt || new Date().toISOString(),
        }),
      });
    },
    async createAuditEvent(record) {
      await request(t.auditEvents, {
        method: "POST",
        body: JSON.stringify({
          id: record.id,
          submission_id: record.submissionId,
          type: record.type,
          event: record.event,
          metadata: record.metadata ?? {},
          created_at: record.createdAt || new Date().toISOString(),
        }),
      });
    },
    async listAuditEvents({ submissionId, limit = 100 }) {
      let q = `${t.auditEvents}?select=*&order=created_at.desc&limit=${limit}`;
      if (submissionId)
        q += `&submission_id=eq.${encodeURIComponent(submissionId)}`;
      return select(q);
    },

    // ---- Domain A: Institutional Management ----
    async getInstitutionProfile() {
      const rows = await select(`${t.institutionProfile}?select=*&id=eq.asti&limit=1`);
      return rows[0] || clone(DEFAULT_INSTITUTION_PROFILE);
    },
    async listGovernanceBodies() {
      return select(`${t.governanceBodies}?select=*&order=display_order.asc`);
    },
    async listInstitutionalMissions() {
      return select(`${t.institutionalMissions}?select=*&is_active=eq.true`);
    },
    async updateInstitutionProfile(updates) {
      return patchOne(`${t.institutionProfile}?id=eq.asti`, {
        ...updates,
        updated_at: new Date().toISOString(),
      });
    },
    async listLeadership({ publicOnly = false, layer } = {}) {
      let q = `${t.leadership}?select=*&order=display_order.asc`;
      if (publicOnly) q += "&is_public=eq.true&is_active=eq.true";
      if (layer) q += `&layer=eq.${encodeURIComponent(layer)}`;
      return select(q);
    },
    async createLeadership(record) {
      return insertOne(t.leadership, record);
    },
    async updateLeadership(idOrCode, updates) {
      const isUuid = /^[0-9a-f-]{36}$/i.test(idOrCode);
      const col = isUuid ? "id" : "code";
      return patchOne(
        `${t.leadership}?${col}=eq.${encodeURIComponent(idOrCode)}`,
        { ...updates, updated_at: new Date().toISOString() },
      );
    },

    // ---- Domain B: Programme Management ----
    async listProgrammes() {
      return select(`${t.programmes}?select=*&order=display_order.asc`);
    },
    async findProgramme(identifier) {
      const key = String(identifier || "").trim();
      const upper = key.toUpperCase() === "JCP" ? "SDP" : key.toUpperCase();
      const lower =
        key.toLowerCase() === "job-creation"
          ? "sustainable-development"
          : key.toLowerCase();
      const byCode = await select(
        `${t.programmes}?select=*&code=eq.${encodeURIComponent(upper)}&limit=1`,
      );
      if (byCode[0]) return byCode[0];
      const bySlug = await select(
        `${t.programmes}?select=*&slug=eq.${encodeURIComponent(lower)}&limit=1`,
      );
      return bySlug[0] || null;
    },
    async updateProgramme(code, updates) {
      return patchOne(
        `${t.programmes}?code=eq.${encodeURIComponent(code.toUpperCase())}`,
        { ...updates, updated_at: new Date().toISOString() },
      );
    },
    async listActivities({ programmeCode, status, limit = 100 } = {}) {
      let q = `${t.programmeActivities}?select=*&order=created_at.desc&limit=${limit}`;
      if (programmeCode)
        q += `&programme_code=eq.${encodeURIComponent(programmeCode)}`;
      if (status) q += `&status=eq.${encodeURIComponent(status)}`;
      return select(q);
    },
    async findActivityById(id) {
      const rows = await select(
        `${t.programmeActivities}?select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
      );
      return rows[0] || null;
    },
    async createActivity(record) {
      return insertOne(t.programmeActivities, record);
    },
    async updateActivity(id, updates) {
      return patchOne(
        `${t.programmeActivities}?id=eq.${encodeURIComponent(id)}`,
        { ...updates, updated_at: new Date().toISOString() },
      );
    },
    async listBeneficiaries({ programmeCode, limit = 100 } = {}) {
      let q = `${t.programmeBeneficiaries}?select=*&order=created_at.desc&limit=${limit}`;
      if (programmeCode)
        q += `&programme_code=eq.${encodeURIComponent(programmeCode)}`;
      return select(q);
    },
    async createBeneficiary(record) {
      return insertOne(t.programmeBeneficiaries, record);
    },
    async listProgrammeReports({ programmeCode, limit = 100 } = {}) {
      let q = `${t.programmeReports}?select=*&order=created_at.desc&limit=${limit}`;
      if (programmeCode)
        q += `&programme_code=eq.${encodeURIComponent(programmeCode)}`;
      return select(q);
    },
    async createProgrammeReport(record) {
      return insertOne(t.programmeReports, record);
    },

    // ---- Domain C: Partnerships Management ----
    async listPartners({ status, category, publicOnly = false, limit = 100 } = {}) {
      let q = `${t.partners}?select=*&order=updated_at.desc&limit=${limit}`;
      if (publicOnly) q += "&is_public=eq.true&status=eq.active";
      if (status) q += `&status=eq.${encodeURIComponent(status)}`;
      if (category) q += `&category=eq.${encodeURIComponent(category)}`;
      return select(q);
    },
    async findPartnerById(id) {
      const rows = await select(
        `${t.partners}?select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
      );
      return rows[0] || null;
    },
    async createPartner(record) {
      return insertOne(t.partners, record);
    },
    async updatePartner(id, updates) {
      return patchOne(`${t.partners}?id=eq.${encodeURIComponent(id)}`, {
        ...updates,
        updated_at: new Date().toISOString(),
      });
    },
    async listRelationships(partnerId, limit = 100) {
      return select(
        `${t.partnershipRelationships}?select=*&partner_id=eq.${encodeURIComponent(partnerId)}&order=created_at.desc&limit=${limit}`,
      );
    },
    async createRelationship(record) {
      return insertOne(t.partnershipRelationships, record);
    },

    // ---- Domain D: Impact Management ----
    async listImpactIndicators({ programmeCode, dimension } = {}) {
      let q = `${t.impactIndicators}?select=*&order=code.asc`;
      if (programmeCode)
        q += `&programme_code=eq.${encodeURIComponent(programmeCode)}`;
      if (dimension) q += `&dimension=eq.${encodeURIComponent(dimension)}`;
      return select(q);
    },
    async createImpactIndicator(record) {
      return insertOne(t.impactIndicators, record);
    },
    async listImpactReports({
      programmeCode,
      reportingPeriod,
      verificationStatus,
      publicOnly = false,
      limit = 100,
    } = {}) {
      let q = `${t.impactReports}?select=*&order=updated_at.desc&limit=${limit}`;
      if (publicOnly) q += "&verification_status=eq.published";
      if (programmeCode)
        q += `&programme_code=eq.${encodeURIComponent(programmeCode)}`;
      if (reportingPeriod)
        q += `&reporting_period=eq.${encodeURIComponent(reportingPeriod)}`;
      if (verificationStatus)
        q += `&verification_status=eq.${encodeURIComponent(verificationStatus)}`;
      return select(q);
    },
    async findImpactReportById(id) {
      const rows = await select(
        `${t.impactReports}?select=*&id=eq.${encodeURIComponent(id)}&limit=1`,
      );
      return rows[0] || null;
    },
    async createImpactReport(record) {
      return insertOne(t.impactReports, record);
    },
    async updateImpactReport(id, updates) {
      return patchOne(`${t.impactReports}?id=eq.${encodeURIComponent(id)}`, {
        ...updates,
        updated_at: new Date().toISOString(),
      });
    },

    // ---- Domain E: Communication Management (News) ----
    async listNews({ status, category, programmeCode, publicOnly = false, limit = 50 } = {}) {
      let q = `${t.newsUpdates}?select=*&order=published_at.desc.nullslast,created_at.desc&limit=${limit}`;
      if (publicOnly) q += "&status=eq.published";
      if (status) q += `&status=eq.${encodeURIComponent(status)}`;
      if (category) q += `&category=eq.${encodeURIComponent(category)}`;
      if (programmeCode)
        q += `&programme_code=eq.${encodeURIComponent(programmeCode)}`;
      return select(q);
    },
    async createNews(record) {
      const now = new Date().toISOString();
      return insertOne(t.newsUpdates, {
        ...record,
        published_at: record.status === "published" ? now : null,
      });
    },
    async updateNews(id, updates) {
      const now = new Date().toISOString();
      const payload = { ...updates, updated_at: now };
      if (updates.status === "published") payload.published_at = now;
      return patchOne(`${t.newsUpdates}?id=eq.${encodeURIComponent(id)}`, payload);
    },

    // ---- Domain F: Administration & Governance ----
    async listAdminUsers() {
      return select(`${t.adminUsers}?select=*&order=created_at.desc`);
    },
    async findAdminUserByTokenHash(tokenHash) {
      const rows = await select(
        `${t.adminUsers}?select=*&token_hash=eq.${encodeURIComponent(tokenHash)}&limit=1`,
      );
      return rows[0] || null;
    },
    async createAdminUser(record) {
      return insertOne(t.adminUsers, record);
    },
    async updateAdminUser(id, updates) {
      return patchOne(`${t.adminUsers}?id=eq.${encodeURIComponent(id)}`, {
        ...updates,
        updated_at: new Date().toISOString(),
      });
    },
    async createAdminAuditLog(record) {
      await request(t.adminAuditLogs, {
        method: "POST",
        body: JSON.stringify({
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          ...record,
        }),
      });
    },
    async listAdminAuditLogs({ resourceType, programmeCode, limit = 100 } = {}) {
      let q = `${t.adminAuditLogs}?select=*&order=created_at.desc&limit=${limit}`;
      if (resourceType)
        q += `&resource_type=eq.${encodeURIComponent(resourceType)}`;
      if (programmeCode)
        q += `&programme_code=eq.${encodeURIComponent(programmeCode)}`;
      return select(q);
    },
    async getOversightReport() {
      const [
        programmes,
        activities,
        beneficiaries,
        partners,
        enquiries,
        impactReports,
        news,
        auditLogs,
      ] = await Promise.all([
        select(`${t.programmes}?select=code,status`),
        select(`${t.programmeActivities}?select=id`),
        select(`${t.programmeBeneficiaries}?select=id`),
        select(`${t.partners}?select=id,status`),
        select(`${t.enquiries}?select=id,type,status`),
        select(`${t.impactReports}?select=id,verification_status`),
        select(`${t.newsUpdates}?select=id,status`),
        select(`${t.adminAuditLogs}?select=id&limit=1000`),
      ]);
      return {
        generated_at: new Date().toISOString(),
        programmes: {
          total: programmes.length,
          active: programmes.filter((p) => p.status === "active").length,
          activities_total: activities.length,
          beneficiary_records_total: beneficiaries.length,
        },
        partnerships: {
          total: partners.length,
          active: partners.filter((p) => p.status === "active").length,
          in_assessment: partners.filter((p) =>
            ["prospect", "assessment", "due_diligence"].includes(p.status),
          ).length,
        },
        enquiries: {
          total: enquiries.length,
          partnership: enquiries.filter((e) =>
            ["partnership", "partner"].includes(e.type),
          ).length,
          contact: enquiries.filter((e) => e.type === "contact").length,
          open: enquiries.filter((e) =>
            ["received", "reviewing"].includes(e.status),
          ).length,
        },
        impact: {
          reports_total: impactReports.length,
          published: impactReports.filter(
            (r) => r.verification_status === "published",
          ).length,
          pending_verification: impactReports.filter(
            (r) => r.verification_status === "submitted",
          ).length,
        },
        communications: {
          news_total: news.length,
          published: news.filter((n) => n.status === "published").length,
        },
        governance: {
          audit_logs_total: auditLogs.length,
        },
      };
    },

    // ---- Retention & Health ----
    async purgeOlderThan({ submissionDays = 365, auditDays = 730 }) {
      const sCut = cutoffIso(submissionDays);
      const aCut = cutoffIso(auditDays);
      const s = await fetch(
        `${url}/rest/v1/${t.enquiries}?created_at=lt.${encodeURIComponent(sCut)}`,
        {
          method: "DELETE",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            Prefer: "return=representation",
          },
        },
      );
      if (!s.ok)
        throw new Error(
          `Supabase submission retention purge failed (${s.status}).`,
        );
      const removedSubmissions = await s.json().catch(() => []);
      const a = await fetch(
        `${url}/rest/v1/${t.auditEvents}?created_at=lt.${encodeURIComponent(aCut)}`,
        {
          method: "DELETE",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            Prefer: "return=representation",
          },
        },
      );
      if (!a.ok)
        throw new Error(`Supabase audit retention purge failed (${a.status}).`);
      const removedAuditEvents = await a.json().catch(() => []);
      return {
        submissionsRemoved: Array.isArray(removedSubmissions)
          ? removedSubmissions.length
          : null,
        auditEventsRemoved: Array.isArray(removedAuditEvents)
          ? removedAuditEvents.length
          : null,
      };
    },
    async health() {
      try {
        const response = await fetch(
          `${url}/rest/v1/${t.enquiries}?select=id&limit=1`,
          {
            headers: {
              apikey: serviceKey,
              Authorization: `Bearer ${serviceKey}`,
            },
          },
        );
        return { ok: response.ok, mode: "supabase" };
      } catch {
        return { ok: false, mode: "supabase" };
      }
    },
  };
}
