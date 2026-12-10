import {
  COLLABORATION_INTERESTS,
  INSTITUTIONAL_CATEGORIES,
  PROGRAMME_CODES,
} from "./domain/asti-defaults.mjs";
import { ADMIN_ROLES } from "./auth.mjs";

const PROGRAMME_SET = new Set(PROGRAMME_CODES);
const CATEGORY_SET = new Set(INSTITUTIONAL_CATEGORIES);
const INTEREST_SET = new Set(COLLABORATION_INTERESTS);

const LEGACY_PARTNER_CATEGORY_MAP = {
  Investors: "Private Sector",
  "Corporate Partners": "Private Sector",
  "Sponsors & Foundations": "Development Organisations",
  Institutions: "Universities & Research",
};

export const ENQUIRY_TYPES = new Set([
  "partnership",
  "partner",
  "contact",
  "investment",
]);
export const ENQUIRY_STATUSES = new Set([
  "received",
  "reviewing",
  "closed",
  "spam",
]);
export const PROGRAMME_STATUSES = new Set([
  "planned",
  "active",
  "paused",
  "concluded",
]);
export const ACTIVITY_STATUSES = new Set([
  "planned",
  "active",
  "completed",
  "cancelled",
]);
export const PARTICIPATION_STATUSES = new Set([
  "enrolled",
  "active",
  "completed",
  "withdrawn",
]);
export const PROGRAMME_REPORT_STATUSES = new Set([
  "draft",
  "submitted",
  "reviewed",
  "approved",
]);
export const PARTNER_STATUSES = new Set([
  "prospect",
  "assessment",
  "due_diligence",
  "active",
  "paused",
  "concluded",
]);
export const RELATIONSHIP_TYPES = new Set([
  "enquiry_review",
  "assessment",
  "due_diligence",
  "meeting",
  "agreement",
  "follow_up",
  "review",
]);
export const IMPACT_DIMENSION_KEYS = new Set([
  "reach",
  "capability",
  "opportunity",
  "outcome",
]);
export const IMPACT_VERIFICATION_STATUSES = new Set([
  "draft",
  "submitted",
  "verified",
  "published",
  "rejected",
]);
export const NEWS_CATEGORIES = new Set([
  "Programme update",
  "Development insight",
  "Opportunity notice",
  "Institutional announcement",
]);
export const NEWS_STATUSES = new Set(["draft", "published", "archived"]);
export const LEADERSHIP_LAYERS = new Set([
  "network",
  "governing_board",
  "senate_council",
  "board_of_trustees",
  "presidency",
  "executive_directorate",
  "programme_coordinator",
  "support_function",
]);

export function clean(value, max = 1000) {
  return String(value ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

export function cleanMultiline(value, max = 5000) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

export function validEmail(value) {
  const v = clean(value, 254).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? v : "";
}

export function validUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(value || ""),
  );
}

export function normalizeProgrammeCode(value) {
  const code = clean(value, 20).toUpperCase();
  if (code === "JCP") return "SDP";
  return PROGRAMME_SET.has(code) ? code : "";
}

export function slugify(value) {
  return clean(value, 140)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export function validateStringArray(value, maxItems = 20, maxLen = 200) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => clean(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function validatePartnershipEnquiry(body = {}) {
  const errors = [];
  if (clean(body.website, 200)) errors.push("Spam validation failed.");

  const name = clean(body.name, 120);
  if (!name) errors.push("Name is required.");

  const organisation = clean(body.organisation, 160);
  if (!organisation) errors.push("Organisation is required.");

  const email = validEmail(body.email);
  if (!email) errors.push("A valid email is required.");

  const rawCategory = clean(
    body.institutional_category || body.partner_type,
    80,
  );
  const institutional_category =
    LEGACY_PARTNER_CATEGORY_MAP[rawCategory] || rawCategory;
  if (!CATEGORY_SET.has(institutional_category)) {
    errors.push(
      `Institutional category must be one of: ${INSTITUTIONAL_CATEGORIES.join(", ")}.`,
    );
  }

  const rawProgramme = clean(body.programme_code, 20);
  const programme_code = rawProgramme
    ? normalizeProgrammeCode(rawProgramme)
    : "";
  if (rawProgramme && !programme_code) {
    errors.push("Invalid programme code.");
  }

  const rawInterests = Array.isArray(body.collaboration_interests)
    ? body.collaboration_interests
    : Array.isArray(body.contribution)
      ? body.contribution
      : [];
  const collaboration_interests = rawInterests
    .map((v) => clean(v, 80))
    .filter((v) => INTEREST_SET.has(v))
    .slice(0, 6);

  const country = clean(body.country, 100);
  const interest = clean(body.interest, 200);
  const message = cleanMultiline(body.message, 5000);
  if (!message) errors.push("Message is required.");

  return {
    errors,
    data: {
      name,
      organisation,
      email,
      country,
      institutional_category,
      partner_type: institutional_category,
      programme_code: programme_code || null,
      collaboration_interests,
      contribution: collaboration_interests,
      interest: interest || institutional_category,
      message,
    },
  };
}

export function validateContactEnquiry(body = {}) {
  const errors = [];
  if (clean(body.website, 200)) errors.push("Spam validation failed.");

  const name = clean(body.name, 120);
  if (!name) errors.push("Name is required.");

  const email = validEmail(body.email);
  if (!email) errors.push("A valid email is required.");

  const organisation = clean(body.organisation, 160);
  const country = clean(body.country, 100);
  const subject = clean(body.subject || body.enquiry_type, 200) || "General enquiry";

  const rawProgramme = clean(body.programme_code, 20);
  const programme_code = rawProgramme
    ? normalizeProgrammeCode(rawProgramme)
    : "";
  if (rawProgramme && !programme_code) {
    errors.push("Invalid programme code.");
  }

  const message = cleanMultiline(body.message, 5000);
  if (!message) errors.push("Message is required.");

  return {
    errors,
    data: {
      name,
      organisation,
      email,
      country,
      subject,
      programme_code: programme_code || null,
      message,
    },
  };
}

export function validateInstitutionUpdate(body = {}) {
  const updates = {};
  const fields = [
    ["short_name", 40],
    ["full_name", 160],
    ["tagline", 160],
    ["umbrella_network", 120],
    ["founding_origin", 160],
    ["description", 2000],
    ["mission", 2000],
    ["vision", 2000],
  ];
  for (const [key, max] of fields) {
    if (body[key] !== undefined) {
      const value = clean(body[key], max);
      if (!value) return { errors: [`${key} cannot be empty.`], data: null };
      updates[key] = value;
    }
  }
  if (body.core_values !== undefined) {
    const values = validateStringArray(body.core_values, 12, 80);
    if (!values.length)
      return { errors: ["core_values must be a non-empty array."], data: null };
    updates.core_values = values;
  }
  if (!Object.keys(updates).length) {
    return { errors: ["At least one valid field is required."], data: null };
  }
  return { errors: [], data: updates };
}

export function validateLeadershipPayload(body = {}, partial = false) {
  const errors = [];
  const data = {};
  if (!partial || body.code !== undefined) {
    const code = clean(body.code, 60)
      .toUpperCase()
      .replace(/[^A-Z0-9_]/g, "_");
    if (!code) errors.push("Leadership code is required.");
    else data.code = code;
  }
  if (!partial || body.layer !== undefined) {
    const layer = clean(body.layer, 40);
    if (!LEADERSHIP_LAYERS.has(layer)) errors.push("Invalid leadership layer.");
    else data.layer = layer;
  }
  if (!partial || body.title !== undefined) {
    const title = clean(body.title, 140);
    if (!title) errors.push("Title is required.");
    else data.title = title;
  }
  if (body.person_name !== undefined) {
    data.person_name = clean(body.person_name, 140) || null;
  }
  if (!partial || body.role_description !== undefined) {
    const role_description = cleanMultiline(body.role_description, 2000);
    if (!role_description) errors.push("Role description is required.");
    else data.role_description = role_description;
  }
  if (body.parent_code !== undefined) {
    data.parent_code = clean(body.parent_code, 60).toUpperCase() || null;
  }
  if (body.programme_code !== undefined) {
    const raw = clean(body.programme_code, 20);
    if (raw) {
      const code = normalizeProgrammeCode(raw);
      if (!code) errors.push("Invalid programme_code.");
      else data.programme_code = code;
    } else {
      data.programme_code = null;
    }
  }
  if (body.asset_path !== undefined) {
    data.asset_path = clean(body.asset_path, 240) || null;
  }
  if (body.display_order !== undefined) {
    const n = Number(body.display_order);
    if (!Number.isInteger(n) || n < 0 || n > 1000)
      errors.push("display_order must be an integer between 0 and 1000.");
    else data.display_order = n;
  }
  if (body.is_public !== undefined) data.is_public = Boolean(body.is_public);
  if (body.is_active !== undefined) data.is_active = Boolean(body.is_active);
  if (partial && !Object.keys(data).length) {
    errors.push("At least one updatable field is required.");
  }
  return { errors, data };
}

export function validateProgrammeUpdate(body = {}) {
  const errors = [];
  const data = {};
  if (body.name !== undefined) {
    const name = clean(body.name, 160);
    if (!name) errors.push("Programme name cannot be empty.");
    else data.name = name;
  }
  if (body.tagline !== undefined) data.tagline = clean(body.tagline, 400);
  if (body.summary !== undefined) data.summary = clean(body.summary, 600);
  if (body.overview !== undefined)
    data.overview = cleanMultiline(body.overview, 3000);
  if (body.objectives !== undefined)
    data.objectives = validateStringArray(body.objectives, 12, 300);
  if (body.intervention_areas !== undefined)
    data.intervention_areas = validateStringArray(
      body.intervention_areas,
      12,
      200,
    );
  if (body.flagship_initiatives !== undefined)
    data.flagship_initiatives = validateStringArray(
      body.flagship_initiatives,
      12,
      200,
    );
  if (body.expected_outcomes !== undefined)
    data.expected_outcomes = validateStringArray(
      body.expected_outcomes,
      12,
      200,
    );
  if (body.status !== undefined) {
    const status = clean(body.status, 30);
    if (!PROGRAMME_STATUSES.has(status))
      errors.push("Invalid programme status.");
    else data.status = status;
  }
  if (!Object.keys(data).length && !errors.length) {
    errors.push("At least one valid programme field is required.");
  }
  return { errors, data };
}

export function validateActivityPayload(body = {}, partial = false) {
  const errors = [];
  const data = {};
  if (!partial || body.title !== undefined) {
    const title = clean(body.title, 200);
    if (!title) errors.push("Activity title is required.");
    else data.title = title;
  }
  if (!partial || body.description !== undefined) {
    const description = cleanMultiline(body.description, 4000);
    if (!description) errors.push("Activity description is required.");
    else data.description = description;
  }
  if (body.location !== undefined)
    data.location = clean(body.location, 160) || null;
  if (body.status !== undefined) {
    const status = clean(body.status, 30);
    if (!ACTIVITY_STATUSES.has(status)) errors.push("Invalid activity status.");
    else data.status = status;
  } else if (!partial) {
    data.status = "planned";
  }
  if (body.start_date !== undefined)
    data.start_date = clean(body.start_date, 20) || null;
  if (body.end_date !== undefined)
    data.end_date = clean(body.end_date, 20) || null;
  if (body.delivery_partners !== undefined) {
    data.delivery_partners = validateStringArray(
      body.delivery_partners,
      20,
      140,
    );
  } else if (!partial) {
    data.delivery_partners = [];
  }
  if (partial && !Object.keys(data).length) {
    errors.push("At least one field is required.");
  }
  return { errors, data };
}

export function validateBeneficiaryPayload(body = {}) {
  const errors = [];
  const cohort_name = clean(body.cohort_name, 160);
  if (!cohort_name) errors.push("cohort_name is required.");
  const participant_count = Number(body.participant_count ?? 0);
  if (
    !Number.isInteger(participant_count) ||
    participant_count < 0 ||
    participant_count > 10000000
  ) {
    errors.push("participant_count must be a non-negative integer.");
  }
  const participation_status = clean(body.participation_status || "enrolled", 30);
  if (!PARTICIPATION_STATUSES.has(participation_status)) {
    errors.push("Invalid participation_status.");
  }
  const activity_id = body.activity_id ? clean(body.activity_id, 60) : null;
  if (activity_id && !validUuid(activity_id)) {
    errors.push("activity_id must be a valid UUID.");
  }
  return {
    errors,
    data: {
      activity_id,
      cohort_name,
      location: clean(body.location, 160) || null,
      demographic_group: clean(body.demographic_group, 120) || null,
      participant_count,
      participation_status,
      notes: cleanMultiline(body.notes, 2000) || null,
    },
  };
}

export function validateProgrammeReportPayload(body = {}) {
  const errors = [];
  const reporting_period = clean(body.reporting_period, 60);
  if (!reporting_period) errors.push("reporting_period is required.");
  const title = clean(body.title, 200);
  if (!title) errors.push("title is required.");
  const summary = cleanMultiline(body.summary, 4000);
  if (!summary) errors.push("summary is required.");
  const status = clean(body.status || "submitted", 30);
  if (!PROGRAMME_REPORT_STATUSES.has(status))
    errors.push("Invalid report status.");
  return {
    errors,
    data: {
      reporting_period,
      title,
      summary,
      outputs: validateStringArray(body.outputs, 20, 300),
      challenges: cleanMultiline(body.challenges, 2000) || null,
      next_steps: cleanMultiline(body.next_steps, 2000) || null,
      status,
    },
  };
}

export function validatePartnerPayload(body = {}, partial = false) {
  const errors = [];
  const data = {};
  if (!partial || body.name !== undefined) {
    const name = clean(body.name, 160);
    if (!name) errors.push("Partner organisation name is required.");
    else data.name = name;
  }
  if (!partial || body.category !== undefined) {
    const category = clean(body.category, 80);
    if (!CATEGORY_SET.has(category)) errors.push("Invalid partner category.");
    else data.category = category;
  }
  if (body.country !== undefined) data.country = clean(body.country, 100) || null;
  if (body.website !== undefined) data.website = clean(body.website, 240) || null;
  if (body.contact_name !== undefined)
    data.contact_name = clean(body.contact_name, 120) || null;
  if (body.contact_email !== undefined) {
    const raw = clean(body.contact_email, 254);
    if (raw) {
      const email = validEmail(raw);
      if (!email) errors.push("Invalid contact_email.");
      else data.contact_email = email;
    } else {
      data.contact_email = null;
    }
  }
  if (body.programme_codes !== undefined) {
    const codes = Array.isArray(body.programme_codes)
      ? body.programme_codes.map(normalizeProgrammeCode).filter(Boolean)
      : [];
    data.programme_codes = [...new Set(codes)];
  } else if (!partial) {
    data.programme_codes = [];
  }
  if (body.collaboration_interests !== undefined) {
    data.collaboration_interests = validateStringArray(
      body.collaboration_interests,
      10,
      100,
    );
  } else if (!partial) {
    data.collaboration_interests = [];
  }
  if (body.status !== undefined) {
    const status = clean(body.status, 30);
    if (!PARTNER_STATUSES.has(status)) errors.push("Invalid partner status.");
    else data.status = status;
  } else if (!partial) {
    data.status = "prospect";
  }
  if (body.agreement_summary !== undefined) {
    data.agreement_summary = cleanMultiline(body.agreement_summary, 3000) || null;
  }
  if (body.next_follow_up_at !== undefined) {
    data.next_follow_up_at = clean(body.next_follow_up_at, 40) || null;
  }
  if (body.source_enquiry_id !== undefined) {
    const eid = clean(body.source_enquiry_id, 60);
    if (eid && !validUuid(eid))
      errors.push("source_enquiry_id must be a valid UUID.");
    else data.source_enquiry_id = eid || null;
  }
  if (body.is_public !== undefined) {
    data.is_public = Boolean(body.is_public);
  } else if (!partial) {
    data.is_public = false;
  }
  // ASTI institutional safeguard: prospective/exploratory partners cannot be marked public.
  if (data.is_public === true && data.status && data.status !== "active") {
    errors.push("Only active, verified partners may be marked public.");
  }
  if (partial && !Object.keys(data).length && !errors.length) {
    errors.push("At least one valid partner field is required.");
  }
  return { errors, data };
}

export function validateRelationshipPayload(body = {}) {
  const errors = [];
  const interaction_type = clean(body.interaction_type, 40);
  if (!RELATIONSHIP_TYPES.has(interaction_type)) {
    errors.push("Invalid interaction_type.");
  }
  const summary = cleanMultiline(body.summary, 3000);
  if (!summary) errors.push("summary is required.");
  return {
    errors,
    data: {
      interaction_type,
      summary,
      next_action: clean(body.next_action, 400) || null,
      follow_up_date: clean(body.follow_up_date, 20) || null,
    },
  };
}

export function validateImpactIndicatorPayload(body = {}) {
  const errors = [];
  const programme_code = normalizeProgrammeCode(body.programme_code);
  if (!programme_code) errors.push("Valid programme_code is required.");
  const dimension = clean(body.dimension, 30).toLowerCase();
  if (!IMPACT_DIMENSION_KEYS.has(dimension)) {
    errors.push("dimension must be reach, capability, opportunity, or outcome.");
  }
  const code = clean(body.code, 60)
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "_");
  if (!code) errors.push("Indicator code is required.");
  const name = clean(body.name, 160);
  if (!name) errors.push("Indicator name is required.");
  const description = cleanMultiline(body.description, 2000);
  if (!description) errors.push("Indicator description is required.");
  const unit = clean(body.unit, 60);
  if (!unit) errors.push("Indicator unit is required.");
  return {
    errors,
    data: {
      programme_code,
      dimension,
      code,
      name,
      description,
      unit,
      target_description: clean(body.target_description, 400) || null,
      is_active: body.is_active !== false,
    },
  };
}

export function validateImpactReportPayload(body = {}, partial = false) {
  const errors = [];
  const data = {};
  if (!partial || body.programme_code !== undefined) {
    const programme_code = normalizeProgrammeCode(body.programme_code);
    if (!programme_code) errors.push("Valid programme_code is required.");
    else data.programme_code = programme_code;
  }
  if (!partial || body.reporting_period !== undefined) {
    const reporting_period = clean(body.reporting_period, 60);
    if (!reporting_period) errors.push("reporting_period is required.");
    else data.reporting_period = reporting_period;
  }
  if (!partial || body.title !== undefined) {
    const title = clean(body.title, 200);
    if (!title) errors.push("title is required.");
    else data.title = title;
  }
  if (!partial || body.summary !== undefined) {
    const summary = cleanMultiline(body.summary, 4000);
    if (!summary) errors.push("summary is required.");
    else data.summary = summary;
  }
  if (body.metrics !== undefined) {
    if (typeof body.metrics !== "object" || body.metrics === null || Array.isArray(body.metrics)) {
      errors.push("metrics must be an object.");
    } else {
      data.metrics = body.metrics;
    }
  } else if (!partial) {
    data.metrics = {};
  }
  if (body.employment_metrics !== undefined) {
    if (
      typeof body.employment_metrics !== "object" ||
      body.employment_metrics === null ||
      Array.isArray(body.employment_metrics)
    ) {
      errors.push("employment_metrics must be an object.");
    } else {
      data.employment_metrics = body.employment_metrics;
    }
  } else if (!partial) {
    data.employment_metrics = {};
  }
  if (body.evidence_references !== undefined) {
    if (!Array.isArray(body.evidence_references)) {
      errors.push("evidence_references must be an array.");
    } else {
      data.evidence_references = body.evidence_references.slice(0, 20);
    }
  } else if (!partial) {
    data.evidence_references = [];
  }
  if (body.verification_status !== undefined) {
    const vs = clean(body.verification_status, 30);
    if (!IMPACT_VERIFICATION_STATUSES.has(vs)) {
      errors.push("Invalid verification_status.");
    } else {
      data.verification_status = vs;
    }
  } else if (!partial) {
    data.verification_status = "draft";
  }
  if (partial && !Object.keys(data).length && !errors.length) {
    errors.push("At least one valid field is required.");
  }
  return { errors, data };
}

export function validateNewsPayload(body = {}, partial = false) {
  const errors = [];
  const data = {};
  if (!partial || body.title !== undefined) {
    const title = clean(body.title, 200);
    if (!title) errors.push("title is required.");
    else data.title = title;
  }
  if (!partial || body.slug !== undefined) {
    const slug = slugify(body.slug || body.title || "");
    if (!slug) errors.push("Valid slug is required.");
    else data.slug = slug;
  }
  if (!partial || body.category !== undefined) {
    const category = clean(body.category, 60);
    if (!NEWS_CATEGORIES.has(category)) errors.push("Invalid news category.");
    else data.category = category;
  }
  if (!partial || body.summary !== undefined) {
    const summary = cleanMultiline(body.summary, 600);
    if (!summary) errors.push("summary is required.");
    else data.summary = summary;
  }
  if (!partial || body.body !== undefined) {
    const content = cleanMultiline(body.body, 15000);
    if (!content) errors.push("body is required.");
    else data.body = content;
  }
  if (body.programme_code !== undefined) {
    const raw = clean(body.programme_code, 20);
    if (raw) {
      const code = normalizeProgrammeCode(raw);
      if (!code) errors.push("Invalid programme_code.");
      else data.programme_code = code;
    } else {
      data.programme_code = null;
    }
  }
  if (body.status !== undefined) {
    const status = clean(body.status, 30);
    if (!NEWS_STATUSES.has(status)) errors.push("Invalid news status.");
    else data.status = status;
  } else if (!partial) {
    data.status = "draft";
  }
  if (partial && !Object.keys(data).length && !errors.length) {
    errors.push("At least one valid field is required.");
  }
  return { errors, data };
}

export function validateAdminUserPayload(body = {}, partial = false) {
  const errors = [];
  const data = {};
  if (!partial || body.email !== undefined) {
    const email = validEmail(body.email);
    if (!email) errors.push("Valid email is required.");
    else data.email = email;
  }
  if (!partial || body.full_name !== undefined) {
    const full_name = clean(body.full_name, 140);
    if (!full_name) errors.push("full_name is required.");
    else data.full_name = full_name;
  }
  if (!partial || body.role !== undefined) {
    const role = clean(body.role, 40);
    if (!ADMIN_ROLES.has(role)) errors.push("Invalid administrative role.");
    else data.role = role;
  }
  if (body.assigned_programme_codes !== undefined) {
    if (!Array.isArray(body.assigned_programme_codes)) {
      errors.push("assigned_programme_codes must be an array.");
    } else {
      const normalized = body.assigned_programme_codes
        .map(normalizeProgrammeCode)
        .filter(Boolean);
      if (normalized.length !== body.assigned_programme_codes.length) {
        errors.push("assigned_programme_codes contains an invalid code.");
      } else {
        data.assigned_programme_codes = [...new Set(normalized)];
      }
    }
  } else if (!partial) {
    data.assigned_programme_codes = [];
  }
  if (body.is_active !== undefined) {
    data.is_active = Boolean(body.is_active);
  } else if (!partial) {
    data.is_active = true;
  }
  if (partial && !Object.keys(data).length && !errors.length) {
    errors.push("At least one valid field is required.");
  }
  return { errors, data };
}

