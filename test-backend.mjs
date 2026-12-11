import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { buildAcknowledgementEmail, buildInternalNotificationEmail } from "./backend/email.mjs";


test("ASTI enquiry emails contain no public submission reference", () => {
  const submission = {
    id: "private-internal-id-123",
    createdAt: "2026-12-11T10:00:00.000Z",
    data: {
      name: "Amina Bello",
      organisation: "Example Institution",
      email: "amina@example.org",
      country: "Nigeria",
      institutional_category: "Universities & Research",
      programme_code: "YEP",
      collaboration_interests: ["Research & Evidence"],
      subject: "Youth participation",
      message: "Please contact our institution about collaboration.",
    },
  };

  const acknowledgement = buildAcknowledgementEmail("partnership", submission);
  const internal = buildInternalNotificationEmail("partnership", submission);

  for (const email of [acknowledgement, internal]) {
    assert.equal(email.html.includes(submission.id), false);
    assert.doesNotMatch(email.html, /reference number|submission reference|keep this reference/i);
  }
  assert.match(acknowledgement.html, /Thank you for your submission/);
  assert.match(internal.html, /Example Institution/);
  assert.match(internal.html, /amina@example\.org/);
  assert.match(internal.html, /Please contact our institution about collaboration/);
});

const PORT = "4199";
const BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_TOKEN = "test-super-admin-token-for-asti-verification";

let dir;
let server;

test.before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "asti-test-"));
  server = spawn(process.execPath, ["server.mjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT,
      ADMIN_API_TOKEN: ADMIN_TOKEN,
      STORAGE_MODE: "local",
      DATA_DIR: dir,
      ALLOW_LOCAL_STORAGE: "true",
      RATE_LIMIT_PER_MINUTE: "200",
      ALLOWED_ORIGINS: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("server start timeout")),
      15000,
    );
    server.stdout.on("data", (d) => {
      if (String(d).includes("server_started")) {
        clearTimeout(timer);
        resolve();
      }
    });
    server.stderr.on("data", (d) => process.stderr.write(d));
    server.on("exit", (c) => reject(new Error(`server exited ${c}`)));
  });
});

test.after(async () => {
  if (server) {
    server.kill("SIGTERM");
    await new Promise((r) => server.on("exit", r));
  }
  if (dir) {
    await rm(dir, { recursive: true, force: true });
  }
});

test("frontend routes, assets, redirects, security boundaries, and zero Reciprocity content", async () => {
  const routes = [
    "/",
    "/about/",
    "/work/",
    "/programmes/",
    "/programmes/youth-empowerment/",
    "/programmes/entrepreneurship-innovation/",
    "/programmes/economic-development/",
    "/programmes/leadership-development/",
    "/programmes/strategic-partnership/",
    "/programmes/job-creation/",
    "/impact/",
    "/partnerships/",
    "/news/",
    "/contact/",
  ];

  const retiredTerms = [
    /reciprocity/i,
    /20%\s*equity/i,
    /10,000,000\s*founders/i,
    /founder creation system/i,
    /build the companies that build africa/i,
  ];

  for (const route of routes) {
    const res = await fetch(`${BASE}${route}`);
    assert.equal(res.status, 200, `Expected 200 for ${route}`);
    const html = await res.text();
    assert.ok(html.includes("ASTI"), `Expected ASTI branding on ${route}`);
    for (const pattern of retiredTerms) {
      assert.ok(
        !pattern.test(html),
        `Found retired term ${pattern} on ${route}`,
      );
    }
  }

  // Homepage title & founders check
  const homeHtml = await (await fetch(`${BASE}/`)).text();
  assert.ok(
    homeHtml.includes("<title>ASTI | Transforming Lives. Building Africa.</title>"),
  );
  const aboutHtml = await (await fetch(`${BASE}/about/`)).text();
  for (const founder of [
    "Mr. Agada Edward",
    "Mr. Zinkur Dashe",
    "Mr. Jude Jacob",
    "David Yakubu",
  ]) {
    assert.ok(aboutHtml.includes(founder), `Missing founder ${founder}`);
  }

  // Organogram page governance & institutional structure verification
  const workHtml = await (await fetch(`${BASE}/work/`)).text();
  for (const requiredText of [
    "Zeenacle Network",
    "ASTI Governing Board",
    "22 Members Total",
    "Senate Council",
    "15 Members",
    "Senate President",
    "Deputy Senate President",
    "Senate Clerk",
    "Board of Trustees",
    "7 Members",
    "Chairperson",
    "Vice-Chairperson",
    "Secretary",
    "Director of Programmes",
    "Director of Operations &amp; Administration",
    "Director of Finance &amp; Compliance",
    "Director of Strategy, Partnerships &amp; Resource Mobilisation",
    "Director of Communications &amp; Public Engagement",
    "Sustainable Development",
    "The 100 Million Jobs Mission",
    "Not a Seventh Programme",
    "Finance &amp; Accounting",
    "Legal &amp; Compliance",
    "Human Resources",
    "Monitoring, Evaluation &amp; Learning (MEL)",
    "Communications &amp; Media",
    "Technology &amp; Digital Systems",
    "Administration &amp; Logistics",
    "An Institutional Framework for Stewardship, Leadership and Delivery",
    "A Coordinated Structure with Clear Lines of Responsibility",
  ]) {
    assert.ok(
      workHtml.includes(requiredText),
      `Missing required organogram text: ${requiredText}`,
    );
  }
  for (const forbidden of [
    /founder/i,
    /agada/i,
    /zinkur/i,
    /jude jacob/i,
    /david yakubu/i,
    /job creation coordinator/i,
  ]) {
    assert.ok(
      !forbidden.test(workHtml),
      `Forbidden text matched on Organogram page: ${forbidden}`,
    );
  }

  // Assets load cleanly
  for (const asset of [
    "/styles.css",
    "/script.js",
    "/favicon.svg",
    "/assets/asti-logo.png",
    "/assets/founder-agada-edward.svg",
    "/assets/founder-zinkur-dashe.svg",
    "/assets/founder-jude-jacob.svg",
    "/assets/founder-david-yakubu.svg",
  ]) {
    const res = await fetch(`${BASE}${asset}`);
    assert.equal(res.status, 200, `Expected 200 for asset ${asset}`);
  }

  // Legacy redirects
  for (const [from, to] of [
    ["/organogram/", "/work/"],
    ["/partners/", "/partnerships/"],
    ["/programmes/sustainable-development/", "/programmes/job-creation/"],
    ["/about.html", "/about/"],
  ]) {
    const res = await fetch(`${BASE}${from}`, { redirect: "manual" });
    assert.equal(res.status, 301, `Expected 301 for ${from}`);
    assert.equal(res.headers.get("location"), to);
  }

  // Retired Reciprocity routes and sensitive files return 404
  for (const blocked of [
    "/vision/",
    "/system/",
    "/founders/",
    "/sectors/",
    "/invest/",
    "/server.mjs",
    "/.env",
    "/backend/config.mjs",
    "/supabase/migrations/005_asti_institutional_architecture.sql",
  ]) {
    const res = await fetch(`${BASE}${blocked}`);
    assert.equal(res.status, 404, `Expected 404 for ${blocked}`);
  }
});

test("public institutional, programme, impact, partnership, and news APIs", async () => {
  const health = await fetch(`${BASE}/api/health`);
  assert.equal(health.status, 200);
  const healthJson = await health.json();
  assert.equal(healthJson.ok, true);
  assert.equal(healthJson.service, "asti-institutional-web");

  const inst = await (await fetch(`${BASE}/api/institution`)).json();
  assert.equal(inst.institution.short_name, "ASTI");
  assert.equal(inst.institution.umbrella_network, "Zeenacle Network");
  assert.equal(inst.institution.governing_board_total_seats, 22);
  assert.equal(inst.institution.senate_council_seats, 15);
  assert.equal(inst.institution.board_of_trustees_seats, 7);
  assert.equal(inst.governance_bodies.length, 3);
  assert.ok(inst.organogram.some((n) => n.code === "ZEENACLE_NETWORK"));
  assert.ok(inst.organogram.some((n) => n.code === "GOVERNING_BOARD"));
  assert.ok(inst.organogram.some((n) => n.code === "SENATE_COUNCIL"));
  assert.ok(inst.organogram.some((n) => n.code === "BOARD_OF_TRUSTEES"));
  assert.ok(inst.organogram.some((n) => n.code === "PRESIDENT"));
  assert.equal(
    inst.organogram.filter((n) => n.layer === "executive_directorate").length,
    5,
  );
  assert.equal(
    inst.organogram.filter((n) => n.layer === "programme_coordinator").length,
    6,
  );
  assert.equal(
    inst.organogram.filter((n) => n.layer === "support_function").length,
    7,
  );
  assert.equal(
    inst.organogram.filter((n) => n.layer === "founder").length,
    0,
  );
  assert.equal(inst.flagship_missions[0].code, "MISSION_100M_JOBS");
  assert.equal(inst.flagship_missions[0].home_programme_code, "SDP");

  const progs = await (await fetch(`${BASE}/api/programmes`)).json();
  assert.equal(progs.items.length, 6);
  assert.deepEqual(
    progs.items.map((p) => p.code),
    ["YEP", "EIP", "EDP", "LDP", "SPP", "SDP"],
  );

  const sdpBySlug = await fetch(`${BASE}/api/programmes/sustainable-development`);
  assert.equal(sdpBySlug.status, 200);
  assert.equal((await sdpBySlug.json()).programme.code, "SDP");

  const yepByCode = await fetch(`${BASE}/api/programmes/YEP`);
  assert.equal(yepByCode.status, 200);
  assert.equal((await yepByCode.json()).programme.slug, "youth-empowerment");

  // No fabricated impact figures or unverified partners
  const impact = await (await fetch(`${BASE}/api/impact`)).json();
  assert.equal(impact.framework.dimensions.length, 4);
  assert.deepEqual(impact.reports, []);

  const partnerships = await (await fetch(`${BASE}/api/partnerships`)).json();
  assert.equal(partnerships.collaboration_models.length, 4);
  assert.deepEqual(partnerships.verified_partners, []);

  const news = await (await fetch(`${BASE}/api/news`)).json();
  assert.deepEqual(news.items, []);

  // Retired investment endpoint returns 410 Gone
  const retired = await fetch(`${BASE}/api/investment-enquiries`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({}),
  });
  assert.equal(retired.status, 410);
});

test("public partnership & contact enquiries with idempotency, validation, and honeypot", async () => {
  // Partnership enquiry
  let res = await fetch(`${BASE}/api/partnership-enquiries`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "idempotency-key": "partner-key-1",
    },
    body: JSON.stringify({
      name: "Dr. Amina Bello",
      organisation: "Federal University of Technology",
      email: "amina@fut.edu.ng",
      country: "Nigeria",
      institutional_category: "Universities & Research",
      programme_code: "YEP",
      collaboration_interests: ["Research & Evidence", "Skills & Placements"],
      message: "Exploring youth employability research and placement support.",
    }),
  });
  assert.equal(res.status, 201);
  const firstPartner = await res.json();
  assert.equal(firstPartner.message, "Thank you for your submission. We will get back to you.");
  assert.equal(Object.hasOwn(firstPartner, "submissionId"), false);

  // Idempotent retry
  res = await fetch(`${BASE}/api/partnership-enquiries`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "idempotency-key": "partner-key-1",
    },
    body: JSON.stringify({
      name: "Dr. Amina Bello",
      organisation: "Federal University of Technology",
      email: "amina@fut.edu.ng",
      institutional_category: "Universities & Research",
      message: "Exploring youth employability research and placement support.",
    }),
  });
  assert.equal(res.status, 200);
  const repeatedPartner = await res.json();
  assert.equal(repeatedPartner.message, "Thank you for your submission. We will get back to you.");
  assert.equal(Object.hasOwn(repeatedPartner, "submissionId"), false);

  // Honeypot rejection
  res = await fetch(`${BASE}/api/contact`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Bot",
      email: "bot@example.com",
      message: "Spam message",
      website: "https://spam.invalid",
    }),
  });
  assert.equal(res.status, 422);

  // Contact enquiry
  res = await fetch(`${BASE}/api/contact`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "idempotency-key": "contact-key-1",
    },
    body: JSON.stringify({
      name: "Chinedu Okafor",
      email: "chinedu@example.org",
      subject: "Youth participation",
      programme_code: "SDP",
      message: "Requesting details on upcoming Sustainable Development and 100 Million Jobs cohorts.",
    }),
  });
  assert.equal(res.status, 201);
  const contact = await res.json();
  assert.equal(contact.message, "Thank you for your submission. We will get back to you.");
  assert.equal(Object.hasOwn(contact, "submissionId"), false);
});

test("RBAC, programme scoping, impact verification workflow, partners, news, audit logs, and oversight", async () => {
  // Unauthenticated admin access rejected
  for (const endpoint of [
    "/api/admin/enquiries",
    "/api/admin/programmes",
    "/api/admin/partners",
    "/api/admin/users",
    "/api/admin/reports/oversight",
    "/api/admin/metrics",
  ]) {
    const res = await fetch(`${BASE}${endpoint}`);
    assert.equal(res.status, 401, `Expected 401 for ${endpoint}`);
  }

  const superHeaders = {
    authorization: `Bearer ${ADMIN_TOKEN}`,
    "content-type": "application/json",
  };

  // Provision programme coordinator scoped ONLY to YEP
  const createCoordRes = await fetch(`${BASE}/api/admin/users`, {
    method: "POST",
    headers: superHeaders,
    body: JSON.stringify({
      email: "yep.coordinator@asti.org",
      full_name: "YEP Coordinator",
      role: "programme_coordinator",
      assigned_programme_codes: ["YEP"],
    }),
  });
  assert.equal(createCoordRes.status, 201);
  const coordPayload = await createCoordRes.json();
  assert.ok(coordPayload.api_token);
  assert.equal(coordPayload.user.token_hash, undefined);
  const yepHeaders = {
    authorization: `Bearer ${coordPayload.api_token}`,
    "content-type": "application/json",
  };

  // Provision governing board member
  const createBoardRes = await fetch(`${BASE}/api/admin/users`, {
    method: "POST",
    headers: superHeaders,
    body: JSON.stringify({
      email: "board.member@asti.org",
      full_name: "Board Reviewer",
      role: "governing_board",
    }),
  });
  assert.equal(createBoardRes.status, 201);
  const boardPayload = await createBoardRes.json();
  const boardHeaders = {
    authorization: `Bearer ${boardPayload.api_token}`,
    "content-type": "application/json",
  };

  // YEP coordinator can manage YEP activities, beneficiaries, and submit draft impact reports
  const actRes = await fetch(`${BASE}/api/admin/programmes/YEP/activities`, {
    method: "POST",
    headers: yepHeaders,
    body: JSON.stringify({
      title: "Abuja Youth Digital Readiness Assessment",
      description: "Baseline skills and employability needs assessment.",
      location: "Abuja, Nigeria",
      status: "active",
    }),
  });
  assert.equal(actRes.status, 201);
  const activity = (await actRes.json()).item;

  const benRes = await fetch(`${BASE}/api/admin/programmes/YEP/beneficiaries`, {
    method: "POST",
    headers: yepHeaders,
    body: JSON.stringify({
      activity_id: activity.id,
      cohort_name: "Baseline Assessment Group",
      location: "Abuja",
      participant_count: 40,
      participation_status: "enrolled",
      notes: "Internal operational record only.",
    }),
  });
  assert.equal(benRes.status, 201);

  // YEP coordinator CANNOT write to SDP or create admin users or publish impact reports directly
  const forbiddenSdp = await fetch(
    `${BASE}/api/admin/programmes/SDP/activities`,
    {
      method: "POST",
      headers: yepHeaders,
      body: JSON.stringify({
        title: "Unauthorized SDP Activity",
        description: "Should fail RBAC scope check.",
      }),
    },
  );
  assert.equal(forbiddenSdp.status, 403);

  const forbiddenUsers = await fetch(`${BASE}/api/admin/users`, {
    headers: yepHeaders,
  });
  assert.equal(forbiddenUsers.status, 403);

  const forbiddenPublish = await fetch(`${BASE}/api/admin/impact/reports`, {
    method: "POST",
    headers: yepHeaders,
    body: JSON.stringify({
      programme_code: "YEP",
      reporting_period: "2026-Q4",
      title: "Unverified publish attempt",
      summary: "Should be blocked from direct publication.",
      verification_status: "published",
    }),
  });
  assert.equal(forbiddenPublish.status, 403);

  // YEP coordinator submits a report for verification
  const submitReport = await fetch(`${BASE}/api/admin/impact/reports`, {
    method: "POST",
    headers: yepHeaders,
    body: JSON.stringify({
      programme_code: "YEP",
      reporting_period: "2026-Q4",
      title: "YEP Baseline Assessment Summary",
      summary: "Initial needs assessment verified with institutional partners.",
      metrics: { assessments_completed: 1 },
      evidence_references: [{ type: "assessment_doc", ref: "YEP-2026-01" }],
      verification_status: "submitted",
    }),
  });
  assert.equal(submitReport.status, 201);
  const report = (await submitReport.json()).item;

  // Still NOT visible on public /api/impact while unverified
  let pubImpact = await (await fetch(`${BASE}/api/impact`)).json();
  assert.equal(pubImpact.reports.length, 0);

  // Governing Board verifies and publishes the report
  const verifyRes = await fetch(
    `${BASE}/api/admin/impact/reports/${report.id}`,
    {
      method: "PATCH",
      headers: boardHeaders,
      body: JSON.stringify({ verification_status: "published" }),
    },
  );
  assert.equal(verifyRes.status, 200);

  // Now visible on public /api/impact (without leaking internal created_by or beneficiary notes)
  pubImpact = await (await fetch(`${BASE}/api/impact`)).json();
  assert.equal(pubImpact.reports.length, 1);
  assert.equal(pubImpact.reports[0].programme_code, "YEP");
  assert.equal(pubImpact.reports[0].created_by, undefined);

  // Governing Board CANNOT mutate institutional profile
  const boardWriteInst = await fetch(`${BASE}/api/admin/institution`, {
    method: "PATCH",
    headers: boardHeaders,
    body: JSON.stringify({ tagline: "Unauthorized edit" }),
  });
  assert.equal(boardWriteInst.status, 403);

  // Assign coordinator to SDP
  const assignRes = await fetch(
    `${BASE}/api/admin/programmes/SDP/coordinator`,
    {
      method: "POST",
      headers: superHeaders,
      body: JSON.stringify({ person_name: "Coordinator Name Placeholder" }),
    },
  );
  assert.equal(assignRes.status, 200);

  // Partner lifecycle: cannot mark prospect as public
  const badPartner = await fetch(`${BASE}/api/admin/partners`, {
    method: "POST",
    headers: superHeaders,
    body: JSON.stringify({
      name: "Exploratory Org",
      category: "Private Sector",
      status: "prospect",
      is_public: true,
    }),
  });
  assert.equal(badPartner.status, 422);

  // Create prospective partner, log assessment interaction, then promote to active & public
  const partnerRes = await fetch(`${BASE}/api/admin/partners`, {
    method: "POST",
    headers: superHeaders,
    body: JSON.stringify({
      name: "Abuja Skills Consortium",
      category: "Universities & Research",
      country: "Nigeria",
      contact_name: "Director of Partnerships",
      contact_email: "private-contact@consortium.ng",
      programme_codes: ["YEP", "SDP"],
      status: "assessment",
      is_public: false,
    }),
  });
  assert.equal(partnerRes.status, 201);
  const partner = (await partnerRes.json()).item;

  const relRes = await fetch(
    `${BASE}/api/admin/partners/${partner.id}/relationships`,
    {
      method: "POST",
      headers: superHeaders,
      body: JSON.stringify({
        interaction_type: "due_diligence",
        summary: "Completed institutional safeguarding and governance check.",
        next_action: "Execute formal collaboration agreement.",
      }),
    },
  );
  assert.equal(relRes.status, 201);

  const activatePartner = await fetch(
    `${BASE}/api/admin/partners/${partner.id}`,
    {
      method: "PATCH",
      headers: superHeaders,
      body: JSON.stringify({
        status: "active",
        is_public: true,
        agreement_summary: "Verified research and apprenticeship collaboration.",
      }),
    },
  );
  assert.equal(activatePartner.status, 200);

  // Public partnerships endpoint exposes active partner WITHOUT contact_email
  const pubPartners = await (await fetch(`${BASE}/api/partnerships`)).json();
  assert.equal(pubPartners.verified_partners.length, 1);
  assert.equal(pubPartners.verified_partners[0].name, "Abuja Skills Consortium");
  assert.equal(pubPartners.verified_partners[0].contact_email, undefined);

  // News create & publish workflow
  const newsRes = await fetch(`${BASE}/api/admin/news`, {
    method: "POST",
    headers: superHeaders,
    body: JSON.stringify({
      title: "ASTI Institutional Framework Activated",
      category: "Institutional announcement",
      summary: "ASTI publishes its governance organogram and six programmes.",
      body: "Full announcement body.",
      status: "published",
    }),
  });
  assert.equal(newsRes.status, 201);
  const pubNews = await (await fetch(`${BASE}/api/news`)).json();
  assert.equal(pubNews.items.length, 1);

  // Enquiries management + audit trail
  const enqList = await (
    await fetch(`${BASE}/api/admin/enquiries`, { headers: superHeaders })
  ).json();
  assert.ok(enqList.items.length >= 2);
  const firstId = enqList.items[0].id;
  const patchEnq = await fetch(`${BASE}/api/admin/enquiries/${firstId}`, {
    method: "PATCH",
    headers: superHeaders,
    body: JSON.stringify({
      status: "reviewing",
      follow_up_notes: "Assigned to Strategic Partnership Coordinator.",
    }),
  });
  assert.equal(patchEnq.status, 200);
  const eventsRes = await (
    await fetch(`${BASE}/api/admin/enquiries/${firstId}/events`, {
      headers: superHeaders,
    })
  ).json();
  assert.ok(eventsRes.items.some((e) => e.event === "submission.received"));
  assert.ok(
    eventsRes.items.some((e) => e.event === "submission.status_changed"),
  );

  // Governance audit logs, oversight report, metrics, and retention
  const auditLogs = await (
    await fetch(`${BASE}/api/admin/audit-logs`, { headers: boardHeaders })
  ).json();
  assert.ok(auditLogs.items.length >= 6);

  const oversight = await (
    await fetch(`${BASE}/api/admin/reports/oversight`, { headers: boardHeaders })
  ).json();
  assert.equal(oversight.report.programmes.total, 6);
  assert.equal(oversight.report.partnerships.active, 1);
  assert.equal(oversight.report.impact.published, 1);

  const metricsRes = await (
    await fetch(`${BASE}/api/admin/metrics`, { headers: superHeaders })
  ).json();
  assert.ok(metricsRes.metrics.submissions >= 2);

  const dryRet = await (
    await fetch(`${BASE}/api/admin/retention`, {
      method: "POST",
      headers: superHeaders,
    })
  ).json();
  assert.equal(dryRet.dryRun, true);

  const applyRet = await (
    await fetch(`${BASE}/api/admin/retention`, {
      method: "POST",
      headers: { ...superHeaders, "x-retention-dry-run": "false" },
    })
  ).json();
  assert.equal(applyRet.dryRun, false);
});
