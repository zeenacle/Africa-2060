import crypto from "node:crypto";
import {
  authenticateAdmin,
  canPerform,
  generateAdminToken,
  hashAdminToken,
  sanitizeAdminUser,
} from "./auth.mjs";
import {
  IMPACT_DIMENSIONS,
  PARTNERSHIP_MODELS,
} from "./domain/asti-defaults.mjs";
import { createEmailService } from "./email.mjs";
import { logger } from "./logger.mjs";
import {
  clean,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
  normalizeProgrammeCode,
  validateActivityPayload,
  validateAdminUserPayload,
  validateBeneficiaryPayload,
  validateContactEnquiry,
  validateImpactIndicatorPayload,
  validateImpactReportPayload,
  validateInstitutionUpdate,
  validateLeadershipPayload,
  validateNewsPayload,
  validatePartnerPayload,
  validatePartnershipEnquiry,
  validateProgrammeReportPayload,
  validateProgrammeUpdate,
  validateRelationshipPayload,
  validUuid,
} from "./validation.mjs";

export function createApiHandler({ config, repository, metrics, startedAt }) {
  const rateBuckets = new Map();
  const emailService = createEmailService(config, repository, metrics);

  function json(res, status, body, id) {
    const payload = JSON.stringify(body);
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Content-Length": Buffer.byteLength(payload),
      ...(id ? { "X-Request-ID": id } : {}),
    });
    res.end(payload);
  }

  function clientKey(req) {
    if (config.trustProxy) {
      const forwarded = String(req.headers["x-forwarded-for"] || "")
        .split(",")[0]
        .trim();
      if (forwarded) return forwarded;
    }
    return req.socket?.remoteAddress || "unknown";
  }

  function allowedOrigin(req) {
    if (!config.allowedOrigins.size) return true;
    const origin = String(req.headers.origin || "");
    return !origin || config.allowedOrigins.has(origin);
  }

  function rateLimited(key) {
    const now = Date.now();
    let bucket = rateBuckets.get(key);
    if (!bucket || now - bucket.start >= config.rateWindowMs) {
      bucket = { start: now, count: 0 };
    }
    bucket.count++;
    rateBuckets.set(key, bucket);
    if (rateBuckets.size > 10000) {
      for (const [k, v] of rateBuckets) {
        if (now - v.start >= config.rateWindowMs) rateBuckets.delete(k);
      }
    }
    return bucket.count > config.rateLimit;
  }

  async function readJson(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > config.maxBody) {
        throw Object.assign(new Error("Request too large."), { status: 413 });
      }
      chunks.push(chunk);
    }
    if (!chunks.length) {
      throw Object.assign(new Error("Request body is required."), {
        status: 400,
      });
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      throw Object.assign(new Error("Invalid JSON."), { status: 400 });
    }
  }

  async function auditEnquiry(submissionId, type, event, meta = {}) {
    try {
      await repository.createAuditEvent({
        id: crypto.randomUUID(),
        submissionId,
        type,
        event,
        metadata: meta,
        createdAt: new Date().toISOString(),
      });
    } catch (e) {
      logger.error("audit_event_failure", {
        submissionId,
        type,
        event,
        error: e.message,
      });
    }
  }

  async function auditAdmin(actor, action, resourceType, resourceId, extra = {}) {
    try {
      await repository.createAdminAuditLog({
        actor_id: actor.id,
        actor_role: actor.role,
        action,
        resource_type: resourceType,
        resource_id: resourceId ? String(resourceId) : null,
        programme_code: extra.programmeCode || null,
        metadata: extra.metadata || {},
        request_id: extra.requestId || null,
      });
    } catch (e) {
      logger.error("admin_audit_failure", {
        action,
        resourceType,
        error: e.message,
      });
    }
  }

  async function requireAuth(req, res, id, permission, context = {}) {
    const actor = await authenticateAdmin(req, config, repository);
    if (!actor) {
      json(res, 401, { message: "Unauthorized." }, id);
      return null;
    }
    if (permission && !canPerform(actor, permission, context)) {
      json(res, 403, { message: "Forbidden for your institutional role." }, id);
      return null;
    }
    return actor;
  }

  function sanitizePublicPartner(partner) {
    return {
      id: partner.id,
      name: partner.name,
      category: partner.category,
      country: partner.country,
      website: partner.website,
      programme_codes: partner.programme_codes,
      collaboration_interests: partner.collaboration_interests,
      agreement_summary: partner.agreement_summary,
    };
  }

  function sanitizePublicImpactReport(report) {
    return {
      id: report.id,
      programme_code: report.programme_code,
      reporting_period: report.reporting_period,
      title: report.title,
      summary: report.summary,
      metrics: report.metrics,
      employment_metrics: report.employment_metrics,
      evidence_references: report.evidence_references,
      verified_at: report.verified_at,
      published_at: report.published_at,
    };
  }

  function sanitizePublicNews(item) {
    return {
      id: item.id,
      slug: item.slug,
      title: item.title,
      category: item.category,
      summary: item.summary,
      body: item.body,
      programme_code: item.programme_code,
      published_at: item.published_at,
    };
  }

  async function handleEnquirySubmission(req, res, type, id) {
    metrics.requests++;
    if (!allowedOrigin(req))
      return json(res, 403, { message: "Origin not allowed." }, id);
    if (rateLimited(clientKey(req)))
      return json(
        res,
        429,
        { message: "Too many submissions. Please try again later." },
        id,
      );
    if (
      !String(req.headers["content-type"] || "")
        .toLowerCase()
        .includes("application/json")
    ) {
      return json(res, 415, { message: "JSON is required." }, id);
    }

    const idem = clean(req.headers["idempotency-key"], 100);
    let body;
    try {
      body = await readJson(req);
    } catch (e) {
      return json(res, e.status || 400, { message: e.message }, id);
    }

    const { errors, data } =
      type === "partnership"
        ? validatePartnershipEnquiry(body || {})
        : validateContactEnquiry(body || {});
    if (errors.length) {
      return json(res, 422, { message: errors[0], errors }, id);
    }

    const submission = {
      id: crypto.randomUUID(),
      requestId: id,
      idempotencyKey: idem || null,
      type,
      data,
      status: "received",
      createdAt: new Date().toISOString(),
    };

    try {
      const existing = idem
        ? await repository.findByIdempotencyKey(type, idem)
        : null;
      if (existing) {
        return json(
          res,
          200,
          {
            ok: true,
            message: "Thank you for your submission. We will get back to you.",
            
          },
          id,
        );
      }
      await repository.createSubmission(submission);
      metrics.submissions++;
      await auditEnquiry(submission.id, type, "submission.received", {
        requestId: id,
        programmeCode: data.programme_code || null,
      });
    } catch (e) {
      logger.error("persistence_failure", { requestId: id, error: e.message });
      return json(
        res,
        503,
        { message: "The enquiry could not be securely stored." },
        id,
      );
    }

    let emailStatus = {
      acknowledgement: "not_configured",
      internal: "not_configured",
    };
    try {
      emailStatus = await emailService.processEnquiryEmails(type, submission);
      await auditEnquiry(
        submission.id,
        type,
        "email.processing_completed",
        emailStatus,
      );
    } catch (err) {
      logger.error("email_processing_failure", {
        
        type,
        error: err.message,
      });
    }

    if (
      config.requireEmail &&
      (emailStatus.acknowledgement !== "sent" ||
        emailStatus.internal !== "sent")
    ) {
      return json(
        res,
        503,
        {
          message:
            "Thank you for your submission. We have received your message and will follow up as soon as possible.",
          submissionId: submission.id,
        },
        id,
      );
    }

    return json(
      res,
      201,
      {
        ok: true,
        message: "Thank you for your submission. We will get back to you.",
        submissionId: submission.id,
      },
      id,
    );
  }

  return async function handleApiRequest(req, res, url, id) {
    const { pathname } = url;
    const method = req.method || "GET";

    // =========================================================================
    // PUBLIC APIs (READ-ONLY INSTITUTIONAL DATA + ENQUIRY INTAKE)
    // =========================================================================

    if (method === "GET" && pathname === "/api/health") {
      const storage = await repository.health();
      const emailConfigured = Boolean(
        config.internalEmail && config.resendApiKey && config.resendFrom,
      );
      const ready = storage.ok && (!config.requireEmail || emailConfigured);
      return json(
        res,
        ready ? 200 : 503,
        {
          ok: ready,
          service: "asti-institutional-web",
          storage: storage.mode,
          emailConfigured,
          time: new Date().toISOString(),
        },
        id,
      );
    }

    if (method === "GET" && pathname === "/api/institution") {
      const [profile, governanceBodies, organogram, missions] =
        await Promise.all([
          repository.getInstitutionProfile(),
          repository.listGovernanceBodies(),
          repository.listLeadership({ publicOnly: true }),
          repository.listInstitutionalMissions(),
        ]);
      return json(
        res,
        200,
        {
          ok: true,
          institution: profile,
          governance_bodies: governanceBodies,
          organogram,
          flagship_missions: missions,
        },
        id,
      );
    }

    if (method === "GET" && pathname === "/api/programmes") {
      const [programmes, leadership] = await Promise.all([
        repository.listProgrammes(),
        repository.listLeadership({
          publicOnly: true,
          layer: "programme_coordinator",
        }),
      ]);
      const coordByCode = new Map(leadership.map((l) => [l.code, l]));
      const items = programmes.map((p) => {
        const coord = coordByCode.get(p.coordinator_leadership_code);
        return {
          ...p,
          coordinator: coord
            ? {
                code: coord.code,
                title: coord.title,
                person_name: coord.person_name,
              }
            : null,
        };
      });
      return json(res, 200, { ok: true, items }, id);
    }

    const publicProgrammeMatch = pathname.match(/^\/api\/programmes\/([a-zA-Z0-9-]+)$/);
    if (method === "GET" && publicProgrammeMatch) {
      const programme = await repository.findProgramme(publicProgrammeMatch[1]);
      if (!programme)
        return json(res, 404, { message: "Programme not found." }, id);
      const [leadership, activities, indicators, reports] = await Promise.all([
        repository.listLeadership({
          publicOnly: true,
          layer: "programme_coordinator",
        }),
        repository.listActivities({
          programmeCode: programme.code,
          status: "active",
          limit: 20,
        }),
        repository.listImpactIndicators({ programmeCode: programme.code }),
        repository.listImpactReports({
          programmeCode: programme.code,
          publicOnly: true,
          limit: 20,
        }),
      ]);
      const coord = leadership.find(
        (l) => l.code === programme.coordinator_leadership_code,
      );
      return json(
        res,
        200,
        {
          ok: true,
          programme: {
            ...programme,
            coordinator: coord
              ? {
                  code: coord.code,
                  title: coord.title,
                  person_name: coord.person_name,
                }
              : null,
          },
          active_activities: activities.map((a) => ({
            id: a.id,
            title: a.title,
            description: a.description,
            location: a.location,
            status: a.status,
            start_date: a.start_date,
            end_date: a.end_date,
          })),
          impact_indicators: indicators.filter((i) => i.is_active),
          verified_impact_reports: reports.map(sanitizePublicImpactReport),
        },
        id,
      );
    }

    if (method === "GET" && pathname === "/api/impact") {
      const programmeCode = url.searchParams.get("programme")
        ? normalizeProgrammeCode(url.searchParams.get("programme"))
        : "";
      const reportingPeriod = clean(url.searchParams.get("period"), 60) || "";
      const [indicators, reports] = await Promise.all([
        repository.listImpactIndicators({
          programmeCode: programmeCode || undefined,
        }),
        repository.listImpactReports({
          programmeCode: programmeCode || undefined,
          reportingPeriod: reportingPeriod || undefined,
          publicOnly: true,
          limit: 100,
        }),
      ]);
      return json(
        res,
        200,
        {
          ok: true,
          framework: {
            dimensions: IMPACT_DIMENSIONS,
            verification_policy:
              "Validated programme results are published by year and programme. Until verification is complete, metrics remain intentionally unreported.",
          },
          indicators: indicators.filter((i) => i.is_active),
          reports: reports.map(sanitizePublicImpactReport),
        },
        id,
      );
    }

    if (method === "GET" && pathname === "/api/partnerships") {
      const verifiedPartners = await repository.listPartners({
        publicOnly: true,
        limit: 100,
      });
      return json(
        res,
        200,
        {
          ok: true,
          collaboration_models: PARTNERSHIP_MODELS,
          verified_partners: verifiedPartners.map(sanitizePublicPartner),
        },
        id,
      );
    }

    if (method === "GET" && pathname === "/api/news") {
      const category = clean(url.searchParams.get("category"), 60) || undefined;
      const programmeCode = url.searchParams.get("programme")
        ? normalizeProgrammeCode(url.searchParams.get("programme")) || undefined
        : undefined;
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit") || 20), 1),
        50,
      );
      const items = await repository.listNews({
        publicOnly: true,
        category,
        programmeCode,
        limit,
      });
      return json(
        res,
        200,
        { ok: true, items: items.map(sanitizePublicNews) },
        id,
      );
    }

    if (
      method === "POST" &&
      (pathname === "/api/partnership-enquiries" ||
        pathname === "/api/partner-enquiries")
    ) {
      return handleEnquirySubmission(req, res, "partnership", id);
    }

    if (method === "POST" && pathname === "/api/contact") {
      return handleEnquirySubmission(req, res, "contact", id);
    }

    if (pathname === "/api/investment-enquiries") {
      return json(
        res,
        410,
        {
          message:
            "This endpoint has been retired under the ASTI institutional framework. Please use /api/partnership-enquiries or /api/contact.",
        },
        id,
      );
    }

    // =========================================================================
    // ADMINISTRATIVE & GOVERNANCE APIs (AUTHENTICATED + RBAC + AUDITED)
    // =========================================================================

    if (!pathname.startsWith("/api/admin/")) {
      return json(res, 404, { message: "API endpoint not found." }, id);
    }

    // ---- Domain A: Institutional Management ----
    if (method === "GET" && pathname === "/api/admin/institution") {
      const actor = await requireAuth(req, res, id, "institution:read");
      if (!actor) return;
      const profile = await repository.getInstitutionProfile();
      return json(res, 200, { ok: true, institution: profile }, id);
    }

    if (method === "PATCH" && pathname === "/api/admin/institution") {
      const actor = await requireAuth(req, res, id, "institution:write");
      if (!actor) return;
      const body = await readJson(req);
      const { errors, data } = validateInstitutionUpdate(body);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const updated = await repository.updateInstitutionProfile(data);
      await auditAdmin(actor, "institution.updated", "institution_profile", "asti", {
        metadata: { fields: Object.keys(data) },
        requestId: id,
      });
      return json(res, 200, { ok: true, institution: updated }, id);
    }

    if (method === "GET" && pathname === "/api/admin/leadership") {
      const actor = await requireAuth(req, res, id, "leadership:read");
      if (!actor) return;
      const layer = clean(url.searchParams.get("layer"), 40) || undefined;
      const items = await repository.listLeadership({ publicOnly: false, layer });
      return json(res, 200, { ok: true, items }, id);
    }

    if (method === "POST" && pathname === "/api/admin/leadership") {
      const actor = await requireAuth(req, res, id, "leadership:write");
      if (!actor) return;
      const body = await readJson(req);
      const { errors, data } = validateLeadershipPayload(body, false);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const created = await repository.createLeadership(data);
      await auditAdmin(actor, "leadership.created", "institutional_leadership", created.id, {
        programmeCode: created.programme_code,
        metadata: { code: created.code, layer: created.layer },
        requestId: id,
      });
      return json(res, 201, { ok: true, item: created }, id);
    }

    const leadershipMatch = pathname.match(/^\/api\/admin\/leadership\/([a-zA-Z0-9_-]+)$/);
    if (method === "PATCH" && leadershipMatch) {
      const actor = await requireAuth(req, res, id, "leadership:write");
      if (!actor) return;
      const body = await readJson(req);
      const { errors, data } = validateLeadershipPayload(body, true);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const updated = await repository.updateLeadership(leadershipMatch[1], data);
      if (!updated)
        return json(res, 404, { message: "Leadership record not found." }, id);
      await auditAdmin(actor, "leadership.updated", "institutional_leadership", updated.id, {
        programmeCode: updated.programme_code,
        metadata: { fields: Object.keys(data) },
        requestId: id,
      });
      return json(res, 200, { ok: true, item: updated }, id);
    }

    // ---- Domain B: Programme Management ----
    if (method === "GET" && pathname === "/api/admin/programmes") {
      const actor = await requireAuth(req, res, id, "programmes:read");
      if (!actor) return;
      let items = await repository.listProgrammes();
      if (actor.role === "programme_coordinator") {
        items = items.filter((p) =>
          actor.assignedProgrammeCodes.includes(p.code),
        );
      }
      return json(res, 200, { ok: true, items }, id);
    }

    const adminProgMatch = pathname.match(/^\/api\/admin\/programmes\/([a-zA-Z0-9-]+)$/);
    if (method === "PATCH" && adminProgMatch) {
      const existing = await repository.findProgramme(adminProgMatch[1]);
      if (!existing)
        return json(res, 404, { message: "Programme not found." }, id);
      const actor = await requireAuth(req, res, id, "programmes:write", {
        programmeCode: existing.code,
      });
      if (!actor) return;
      const body = await readJson(req);
      const { errors, data } = validateProgrammeUpdate(body);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const updated = await repository.updateProgramme(existing.code, data);
      await auditAdmin(actor, "programme.updated", "programme", existing.code, {
        programmeCode: existing.code,
        metadata: { fields: Object.keys(data) },
        requestId: id,
      });
      return json(res, 200, { ok: true, item: updated }, id);
    }

    const assignCoordMatch = pathname.match(
      /^\/api\/admin\/programmes\/([a-zA-Z0-9-]+)\/coordinator$/,
    );
    if (method === "POST" && assignCoordMatch) {
      const existing = await repository.findProgramme(assignCoordMatch[1]);
      if (!existing)
        return json(res, 404, { message: "Programme not found." }, id);
      const actor = await requireAuth(
        req,
        res,
        id,
        "programmes:assign_coordinator",
        { programmeCode: existing.code },
      );
      if (!actor) return;
      const body = await readJson(req);
      const personName = clean(body.person_name, 140);
      if (!personName) {
        return json(res, 422, { message: "person_name is required." }, id);
      }
      const leadershipCode =
        existing.coordinator_leadership_code || `COORD_${existing.code}`;
      const updatedCoord = await repository.updateLeadership(leadershipCode, {
        person_name: personName,
        ...(body.role_description
          ? { role_description: clean(body.role_description, 2000) }
          : {}),
      });
      if (!updatedCoord) {
        return json(
          res,
          404,
          { message: "Coordinator leadership slot not found." },
          id,
        );
      }
      await auditAdmin(
        actor,
        "programme.coordinator_assigned",
        "programme",
        existing.code,
        {
          programmeCode: existing.code,
          metadata: { coordinator: personName, leadershipCode },
          requestId: id,
        },
      );
      return json(
        res,
        200,
        { ok: true, programme: existing.code, coordinator: updatedCoord },
        id,
      );
    }

    const progActivitiesMatch = pathname.match(
      /^\/api\/admin\/programmes\/([a-zA-Z0-9-]+)\/activities$/,
    );
    if (progActivitiesMatch) {
      const prog = await repository.findProgramme(progActivitiesMatch[1]);
      if (!prog) return json(res, 404, { message: "Programme not found." }, id);
      if (method === "GET") {
        const actor = await requireAuth(req, res, id, "activities:read", {
          programmeCode: prog.code,
        });
        if (!actor) return;
        const items = await repository.listActivities({
          programmeCode: prog.code,
          status: clean(url.searchParams.get("status"), 30) || undefined,
        });
        return json(res, 200, { ok: true, items }, id);
      }
      if (method === "POST") {
        const actor = await requireAuth(req, res, id, "activities:write", {
          programmeCode: prog.code,
        });
        if (!actor) return;
        const body = await readJson(req);
        const { errors, data } = validateActivityPayload(body, false);
        if (errors.length)
          return json(res, 422, { message: errors[0], errors }, id);
        const created = await repository.createActivity({
          ...data,
          programme_code: prog.code,
          created_by: actor.id,
        });
        await auditAdmin(
          actor,
          "activity.created",
          "programme_activity",
          created.id,
          {
            programmeCode: prog.code,
            metadata: { title: created.title },
            requestId: id,
          },
        );
        return json(res, 201, { ok: true, item: created }, id);
      }
    }

    const activityByIdMatch = pathname.match(/^\/api\/admin\/activities\/([a-f0-9-]+)$/i);
    if (method === "PATCH" && activityByIdMatch) {
      if (!validUuid(activityByIdMatch[1]))
        return json(res, 400, { message: "Invalid activity ID." }, id);
      const existing = await repository.findActivityById(activityByIdMatch[1]);
      if (!existing)
        return json(res, 404, { message: "Activity not found." }, id);
      const actor = await requireAuth(req, res, id, "activities:write", {
        programmeCode: existing.programme_code,
      });
      if (!actor) return;
      const body = await readJson(req);
      const { errors, data } = validateActivityPayload(body, true);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const updated = await repository.updateActivity(existing.id, data);
      await auditAdmin(
        actor,
        "activity.updated",
        "programme_activity",
        existing.id,
        {
          programmeCode: existing.programme_code,
          metadata: { fields: Object.keys(data) },
          requestId: id,
        },
      );
      return json(res, 200, { ok: true, item: updated }, id);
    }

    const progBeneficiariesMatch = pathname.match(
      /^\/api\/admin\/programmes\/([a-zA-Z0-9-]+)\/beneficiaries$/,
    );
    if (progBeneficiariesMatch) {
      const prog = await repository.findProgramme(progBeneficiariesMatch[1]);
      if (!prog) return json(res, 404, { message: "Programme not found." }, id);
      if (method === "GET") {
        const actor = await requireAuth(req, res, id, "beneficiaries:read", {
          programmeCode: prog.code,
        });
        if (!actor) return;
        const items = await repository.listBeneficiaries({
          programmeCode: prog.code,
        });
        return json(res, 200, { ok: true, items }, id);
      }
      if (method === "POST") {
        const actor = await requireAuth(req, res, id, "beneficiaries:write", {
          programmeCode: prog.code,
        });
        if (!actor) return;
        const body = await readJson(req);
        const { errors, data } = validateBeneficiaryPayload(body);
        if (errors.length)
          return json(res, 422, { message: errors[0], errors }, id);
        const created = await repository.createBeneficiary({
          ...data,
          programme_code: prog.code,
          recorded_by: actor.id,
        });
        await auditAdmin(
          actor,
          "beneficiary_record.created",
          "programme_beneficiary",
          created.id,
          {
            programmeCode: prog.code,
            metadata: {
              cohort: created.cohort_name,
              count: created.participant_count,
            },
            requestId: id,
          },
        );
        return json(res, 201, { ok: true, item: created }, id);
      }
    }

    const progReportsMatch = pathname.match(
      /^\/api\/admin\/programmes\/([a-zA-Z0-9-]+)\/reports$/,
    );
    if (progReportsMatch) {
      const prog = await repository.findProgramme(progReportsMatch[1]);
      if (!prog) return json(res, 404, { message: "Programme not found." }, id);
      if (method === "GET") {
        const actor = await requireAuth(
          req,
          res,
          id,
          "programme_reports:read",
          { programmeCode: prog.code },
        );
        if (!actor) return;
        const items = await repository.listProgrammeReports({
          programmeCode: prog.code,
        });
        return json(res, 200, { ok: true, items }, id);
      }
      if (method === "POST") {
        const actor = await requireAuth(
          req,
          res,
          id,
          "programme_reports:write",
          { programmeCode: prog.code },
        );
        if (!actor) return;
        const body = await readJson(req);
        const { errors, data } = validateProgrammeReportPayload(body);
        if (errors.length)
          return json(res, 422, { message: errors[0], errors }, id);
        const created = await repository.createProgrammeReport({
          ...data,
          programme_code: prog.code,
          submitted_by: actor.id,
        });
        await auditAdmin(
          actor,
          "programme_report.created",
          "programme_report",
          created.id,
          {
            programmeCode: prog.code,
            metadata: { period: created.reporting_period },
            requestId: id,
          },
        );
        return json(res, 201, { ok: true, item: created }, id);
      }
    }

    // ---- Domain C: Partnerships Management ----
    if (method === "GET" && pathname === "/api/admin/partners") {
      const actor = await requireAuth(req, res, id, "partners:read");
      if (!actor) return;
      const items = await repository.listPartners({
        status: clean(url.searchParams.get("status"), 30) || undefined,
        category: clean(url.searchParams.get("category"), 80) || undefined,
        publicOnly: false,
      });
      return json(res, 200, { ok: true, items }, id);
    }

    if (method === "POST" && pathname === "/api/admin/partners") {
      const actor = await requireAuth(req, res, id, "partners:write");
      if (!actor) return;
      const body = await readJson(req);
      const { errors, data } = validatePartnerPayload(body, false);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const created = await repository.createPartner(data);
      await auditAdmin(actor, "partner.created", "partner_organisation", created.id, {
        metadata: { name: created.name, status: created.status },
        requestId: id,
      });
      return json(res, 201, { ok: true, item: created }, id);
    }

    const partnerByIdMatch = pathname.match(/^\/api\/admin\/partners\/([a-f0-9-]+)$/i);
    if (method === "PATCH" && partnerByIdMatch) {
      const actor = await requireAuth(req, res, id, "partners:write");
      if (!actor) return;
      if (!validUuid(partnerByIdMatch[1]))
        return json(res, 400, { message: "Invalid partner ID." }, id);
      const existing = await repository.findPartnerById(partnerByIdMatch[1]);
      if (!existing)
        return json(res, 404, { message: "Partner not found." }, id);
      const body = await readJson(req);
      const { errors, data } = validatePartnerPayload(body, true);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const nextStatus = data.status || existing.status;
      const nextPublic =
        data.is_public !== undefined ? data.is_public : existing.is_public;
      if (nextPublic && nextStatus !== "active") {
        return json(
          res,
          422,
          { message: "Only active, verified partners may be marked public." },
          id,
        );
      }
      const updated = await repository.updatePartner(existing.id, data);
      await auditAdmin(actor, "partner.updated", "partner_organisation", existing.id, {
        metadata: { fields: Object.keys(data), status: updated.status },
        requestId: id,
      });
      return json(res, 200, { ok: true, item: updated }, id);
    }

    const partnerRelMatch = pathname.match(
      /^\/api\/admin\/partners\/([a-f0-9-]+)\/relationships$/i,
    );
    if (partnerRelMatch) {
      if (!validUuid(partnerRelMatch[1]))
        return json(res, 400, { message: "Invalid partner ID." }, id);
      const partner = await repository.findPartnerById(partnerRelMatch[1]);
      if (!partner) return json(res, 404, { message: "Partner not found." }, id);
      if (method === "GET") {
        const actor = await requireAuth(req, res, id, "partners:read");
        if (!actor) return;
        const items = await repository.listRelationships(partner.id);
        return json(res, 200, { ok: true, items }, id);
      }
      if (method === "POST") {
        const actor = await requireAuth(req, res, id, "partners:write");
        if (!actor) return;
        const body = await readJson(req);
        const { errors, data } = validateRelationshipPayload(body);
        if (errors.length)
          return json(res, 422, { message: errors[0], errors }, id);
        const created = await repository.createRelationship({
          ...data,
          partner_id: partner.id,
          recorded_by: actor.id,
        });
        await auditAdmin(
          actor,
          "partner_relationship.recorded",
          "partnership_relationship",
          created.id,
          {
            metadata: {
              partnerId: partner.id,
              interactionType: created.interaction_type,
            },
            requestId: id,
          },
        );
        return json(res, 201, { ok: true, item: created }, id);
      }
    }

    // ---- Domain D: Impact Management ----
    if (method === "GET" && pathname === "/api/admin/impact/indicators") {
      const actor = await requireAuth(req, res, id, "impact:read");
      if (!actor) return;
      const programmeCode = url.searchParams.get("programme")
        ? normalizeProgrammeCode(url.searchParams.get("programme")) || undefined
        : undefined;
      const items = await repository.listImpactIndicators({ programmeCode });
      return json(res, 200, { ok: true, items }, id);
    }

    if (method === "POST" && pathname === "/api/admin/impact/indicators") {
      const body = await readJson(req);
      const { errors, data } = validateImpactIndicatorPayload(body);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const actor = await requireAuth(req, res, id, "impact:write", {
        programmeCode: data.programme_code,
      });
      if (!actor) return;
      const created = await repository.createImpactIndicator(data);
      await auditAdmin(
        actor,
        "impact_indicator.created",
        "impact_indicator",
        created.id,
        {
          programmeCode: created.programme_code,
          metadata: { code: created.code, dimension: created.dimension },
          requestId: id,
        },
      );
      return json(res, 201, { ok: true, item: created }, id);
    }

    if (method === "GET" && pathname === "/api/admin/impact/reports") {
      const actor = await requireAuth(req, res, id, "impact:read");
      if (!actor) return;
      const programmeCode = url.searchParams.get("programme")
        ? normalizeProgrammeCode(url.searchParams.get("programme")) || undefined
        : undefined;
      let items = await repository.listImpactReports({
        programmeCode,
        reportingPeriod: clean(url.searchParams.get("period"), 60) || undefined,
        verificationStatus:
          clean(url.searchParams.get("status"), 30) || undefined,
        publicOnly: false,
      });
      if (actor.role === "programme_coordinator") {
        items = items.filter((r) =>
          actor.assignedProgrammeCodes.includes(r.programme_code),
        );
      }
      return json(res, 200, { ok: true, items }, id);
    }

    if (method === "POST" && pathname === "/api/admin/impact/reports") {
      const body = await readJson(req);
      const { errors, data } = validateImpactReportPayload(body, false);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const actor = await requireAuth(req, res, id, "impact:write", {
        programmeCode: data.programme_code,
      });
      if (!actor) return;
      // Only verifiers (president, governing_board, super_admin) can create directly as verified/published.
      if (
        ["verified", "published", "rejected"].includes(
          data.verification_status,
        ) &&
        !canPerform(actor, "impact:verify")
      ) {
        return json(
          res,
          403,
          {
            message:
              "Programme coordinators may submit draft or submitted impact reports; verification requires executive or board approval.",
          },
          id,
        );
      }
      const now = new Date().toISOString();
      const created = await repository.createImpactReport({
        ...data,
        created_by: actor.id,
        ...(data.verification_status === "verified" ||
        data.verification_status === "published"
          ? { verified_by: actor.id, verified_at: now }
          : {}),
        ...(data.verification_status === "published" ? { published_at: now } : {}),
      });
      await auditAdmin(
        actor,
        "impact_report.created",
        "impact_report",
        created.id,
        {
          programmeCode: created.programme_code,
          metadata: {
            period: created.reporting_period,
            status: created.verification_status,
          },
          requestId: id,
        },
      );
      return json(res, 201, { ok: true, item: created }, id);
    }

    const impactReportMatch = pathname.match(
      /^\/api\/admin\/impact\/reports\/([a-f0-9-]+)$/i,
    );
    if (method === "PATCH" && impactReportMatch) {
      if (!validUuid(impactReportMatch[1]))
        return json(res, 400, { message: "Invalid report ID." }, id);
      const existing = await repository.findImpactReportById(
        impactReportMatch[1],
      );
      if (!existing)
        return json(res, 404, { message: "Impact report not found." }, id);
      const body = await readJson(req);
      const { errors, data } = validateImpactReportPayload(body, true);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);

      const isVerificationAction =
        data.verification_status &&
        ["verified", "published", "rejected"].includes(
          data.verification_status,
        );
      const requiredPerm = isVerificationAction
        ? "impact:verify"
        : "impact:write";
      const actor = await requireAuth(req, res, id, requiredPerm, {
        programmeCode: existing.programme_code,
      });
      if (!actor) return;

      const now = new Date().toISOString();
      if (
        data.verification_status === "verified" ||
        data.verification_status === "published"
      ) {
        data.verified_by = actor.id;
        data.verified_at = existing.verified_at || now;
      }
      if (data.verification_status === "published") {
        data.published_at = existing.published_at || now;
      }
      const updated = await repository.updateImpactReport(existing.id, data);
      await auditAdmin(
        actor,
        isVerificationAction
          ? "impact_report.verification_updated"
          : "impact_report.updated",
        "impact_report",
        existing.id,
        {
          programmeCode: existing.programme_code,
          metadata: { status: updated.verification_status },
          requestId: id,
        },
      );
      return json(res, 200, { ok: true, item: updated }, id);
    }

    // ---- Domain E: Communication Management (Enquiries & News) ----
    if (method === "GET" && pathname === "/api/admin/enquiries") {
      const actor = await requireAuth(req, res, id, "enquiries:read");
      if (!actor) return;
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit") || 50), 1),
        100,
      );
      const type = url.searchParams.get("type");
      const status = url.searchParams.get("status");
      const rawProg = url.searchParams.get("programme");
      const programmeCode = rawProg ? normalizeProgrammeCode(rawProg) : undefined;
      if (type && !ENQUIRY_TYPES.has(type))
        return json(res, 422, { message: "Invalid type." }, id);
      if (status && !ENQUIRY_STATUSES.has(status))
        return json(res, 422, { message: "Invalid status." }, id);
      if (rawProg && !programmeCode)
        return json(res, 422, { message: "Invalid programme code." }, id);

      let rows = await repository.listSubmissions({
        limit,
        type,
        status,
        programmeCode,
      });
      if (actor.role === "programme_coordinator") {
        rows = rows.filter((r) => {
          const code = r.programme_code || r.data?.programme_code;
          return code && actor.assignedProgrammeCodes.includes(code);
        });
      }
      return json(res, 200, { ok: true, items: rows }, id);
    }

    const enquiryEventsMatch = pathname.match(
      /^\/api\/admin\/enquiries\/([a-f0-9-]+)\/events$/i,
    );
    if (method === "GET" && enquiryEventsMatch) {
      const actor = await requireAuth(req, res, id, "enquiries:read");
      if (!actor) return;
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit") || 100), 1),
        200,
      );
      const items = await repository.listAuditEvents({
        submissionId: enquiryEventsMatch[1],
        limit,
      });
      return json(res, 200, { ok: true, items }, id);
    }

    const enquiryPatchMatch = pathname.match(
      /^\/api\/admin\/enquiries\/([a-f0-9-]+)$/i,
    );
    if (method === "PATCH" && enquiryPatchMatch) {
      const actor = await requireAuth(req, res, id, "enquiries:write");
      if (!actor) return;
      const body = await readJson(req);
      const updates = { updatedAt: new Date().toISOString() };
      if (body.status !== undefined) {
        const status = clean(body.status, 30);
        if (!ENQUIRY_STATUSES.has(status))
          return json(res, 422, { message: "Invalid status." }, id);
        updates.status = status;
      }
      if (body.assigned_to !== undefined)
        updates.assigned_to = clean(body.assigned_to, 120) || null;
      if (body.follow_up_notes !== undefined)
        updates.follow_up_notes = clean(body.follow_up_notes, 2000) || null;
      if (Object.keys(updates).length === 1) {
        return json(res, 422, { message: "No valid update fields supplied." }, id);
      }
      const updated = await repository.updateSubmission(
        enquiryPatchMatch[1],
        updates,
      );
      if (!updated)
        return json(res, 404, { message: "Submission not found." }, id);
      await auditEnquiry(
        enquiryPatchMatch[1],
        updated.type,
        "submission.status_changed",
        {
          status: updated.status,
          actorId: actor.id,
        },
      );
      await auditAdmin(
        actor,
        "enquiry.updated",
        "institutional_enquiry",
        enquiryPatchMatch[1],
        {
          metadata: { status: updated.status },
          requestId: id,
        },
      );
      return json(res, 200, { ok: true, item: updated }, id);
    }

    if (method === "GET" && pathname === "/api/admin/news") {
      const actor = await requireAuth(req, res, id, "news:read");
      if (!actor) return;
      const items = await repository.listNews({
        status: clean(url.searchParams.get("status"), 30) || undefined,
        category: clean(url.searchParams.get("category"), 60) || undefined,
        publicOnly: false,
      });
      return json(res, 200, { ok: true, items }, id);
    }

    if (method === "POST" && pathname === "/api/admin/news") {
      const actor = await requireAuth(req, res, id, "news:write");
      if (!actor) return;
      const body = await readJson(req);
      const { errors, data } = validateNewsPayload(body, false);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const created = await repository.createNews({
        ...data,
        author_id: actor.id,
      });
      await auditAdmin(actor, "news.created", "news_update", created.id, {
        programmeCode: created.programme_code,
        metadata: { slug: created.slug, status: created.status },
        requestId: id,
      });
      return json(res, 201, { ok: true, item: created }, id);
    }

    const newsPatchMatch = pathname.match(/^\/api\/admin\/news\/([a-f0-9-]+)$/i);
    if (method === "PATCH" && newsPatchMatch) {
      const actor = await requireAuth(req, res, id, "news:write");
      if (!actor) return;
      if (!validUuid(newsPatchMatch[1]))
        return json(res, 400, { message: "Invalid news ID." }, id);
      const body = await readJson(req);
      const { errors, data } = validateNewsPayload(body, true);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const updated = await repository.updateNews(newsPatchMatch[1], data);
      if (!updated)
        return json(res, 404, { message: "News update not found." }, id);
      await auditAdmin(actor, "news.updated", "news_update", updated.id, {
        programmeCode: updated.programme_code,
        metadata: { status: updated.status },
        requestId: id,
      });
      return json(res, 200, { ok: true, item: updated }, id);
    }

    // ---- Domain F: Administration, Governance & Reporting ----
    if (method === "GET" && pathname === "/api/admin/users") {
      const actor = await requireAuth(req, res, id, "users:manage");
      if (!actor) return;
      const items = await repository.listAdminUsers();
      return json(
        res,
        200,
        { ok: true, items: items.map(sanitizeAdminUser) },
        id,
      );
    }

    if (method === "POST" && pathname === "/api/admin/users") {
      const actor = await requireAuth(req, res, id, "users:manage");
      if (!actor) return;
      const body = await readJson(req);
      const { errors, data } = validateAdminUserPayload(body, false);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const plainToken = generateAdminToken();
      const created = await repository.createAdminUser({
        ...data,
        token_hash: hashAdminToken(plainToken),
      });
      await auditAdmin(actor, "admin_user.created", "admin_user", created.id, {
        metadata: {
          email: created.email,
          role: created.role,
          programmes: created.assigned_programme_codes,
        },
        requestId: id,
      });
      return json(
        res,
        201,
        {
          ok: true,
          user: sanitizeAdminUser(created),
          api_token: plainToken,
          notice:
            "Store this API token securely now. It will not be shown again.",
        },
        id,
      );
    }

    const adminUserPatchMatch = pathname.match(
      /^\/api\/admin\/users\/([a-f0-9-]+)$/i,
    );
    if (method === "PATCH" && adminUserPatchMatch) {
      const actor = await requireAuth(req, res, id, "users:manage");
      if (!actor) return;
      if (!validUuid(adminUserPatchMatch[1]))
        return json(res, 400, { message: "Invalid user ID." }, id);
      const body = await readJson(req);
      const { errors, data } = validateAdminUserPayload(body, true);
      if (errors.length)
        return json(res, 422, { message: errors[0], errors }, id);
      const updated = await repository.updateAdminUser(
        adminUserPatchMatch[1],
        data,
      );
      if (!updated)
        return json(res, 404, { message: "Admin user not found." }, id);
      await auditAdmin(actor, "admin_user.updated", "admin_user", updated.id, {
        metadata: { fields: Object.keys(data) },
        requestId: id,
      });
      return json(res, 200, { ok: true, user: sanitizeAdminUser(updated) }, id);
    }

    if (method === "GET" && pathname === "/api/admin/audit-logs") {
      const actor = await requireAuth(req, res, id, "audit:read");
      if (!actor) return;
      const limit = Math.min(
        Math.max(Number(url.searchParams.get("limit") || 100), 1),
        200,
      );
      const items = await repository.listAdminAuditLogs({
        resourceType:
          clean(url.searchParams.get("resource_type"), 60) || undefined,
        programmeCode: url.searchParams.get("programme")
          ? normalizeProgrammeCode(url.searchParams.get("programme")) ||
            undefined
          : undefined,
        limit,
      });
      return json(res, 200, { ok: true, items }, id);
    }

    if (method === "GET" && pathname === "/api/admin/reports/oversight") {
      const actor = await requireAuth(req, res, id, "oversight:read");
      if (!actor) return;
      const report = await repository.getOversightReport();
      return json(res, 200, { ok: true, report }, id);
    }

    if (method === "GET" && pathname === "/api/admin/metrics") {
      const actor = await requireAuth(req, res, id, "metrics:read");
      if (!actor) return;
      const storage = await repository.health();
      return json(
        res,
        200,
        {
          ok: true,
          metrics: {
            ...metrics,
            uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
          },
          storage,
          time: new Date().toISOString(),
        },
        id,
      );
    }

    if (method === "POST" && pathname === "/api/admin/retention") {
      const actor = await requireAuth(req, res, id, "retention:manage");
      if (!actor) return;
      const dryRun =
        String(req.headers["x-retention-dry-run"] || "true") !== "false";
      if (dryRun) {
        return json(
          res,
          200,
          {
            ok: true,
            dryRun: true,
            submissionDays: config.retentionDays,
            auditRetentionDays: config.auditRetentionDays,
            message: "Set X-Retention-Dry-Run: false to apply retention.",
          },
          id,
        );
      }
      const result = await repository.purgeOlderThan({
        submissionDays: config.retentionDays,
        auditDays: config.auditRetentionDays,
      });
      await auditAdmin(actor, "retention.applied", "system", "retention", {
        metadata: result,
        requestId: id,
      });
      return json(res, 200, { ok: true, dryRun: false, result }, id);
    }

    return json(res, 404, { message: "Admin endpoint not found." }, id);
  };
}

