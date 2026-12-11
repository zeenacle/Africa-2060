const nav = document.getElementById("mainNav");
const menuToggle = document.getElementById("menuToggle");

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    const opened = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(opened));
    menuToggle.textContent = opened ? "✕" : "☰";
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      nav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.textContent = "☰";
      menuToggle.focus();
    }
  });
}

const homeNav = document.getElementById("navLinks");
const homeMenuToggle = document.getElementById("mobileMenuToggle");

if (homeMenuToggle && homeNav) {
  homeMenuToggle.addEventListener("click", () => {
    const opened = homeNav.classList.toggle("open");
    homeMenuToggle.setAttribute("aria-expanded", String(opened));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && homeNav.classList.contains("open")) {
      homeNav.classList.remove("open");
      homeMenuToggle.setAttribute("aria-expanded", "false");
      homeMenuToggle.focus();
    }
  });
}

document.querySelectorAll("[data-page]").forEach((link) => {
  if (link.tagName === "A") {
    link.classList.toggle(
      "active",
      link.dataset.page === document.body.dataset.page,
    );
  }
});

const year = document.getElementById("year");
if (year) year.textContent = String(new Date().getFullYear());

const currentYear = document.getElementById("currentYear");
if (currentYear) currentYear.textContent = String(new Date().getFullYear());

function makeIdempotencyKey() {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeText(value) {
  return String(value ?? "");
}

function setupInstitutionalForm(form) {
  const endpoint = form.dataset.api;
  if (!endpoint) return;
  const statusEl =
    form.querySelector(".status") || document.getElementById("formStatus");
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const formData = new FormData(form);
    const payload = {};
    for (const [key, rawValue] of formData.entries()) {
      const value = String(rawValue);
      if (key === "collaboration_interests") {
        if (!Array.isArray(payload[key])) payload[key] = [];
        payload[key].push(value);
      } else {
        payload[key] = value;
      }
    }

    const originalLabel = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting…";
    }
    if (statusEl) {
      statusEl.classList.remove("show", "error");
      statusEl.textContent = "";
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Idempotency-Key": makeIdempotencyKey(),
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          result.message || "Your enquiry could not be submitted right now.",
        );
      }

      if (statusEl) {
        const ref = result.submissionId
          ? ` Reference: ${escapeText(result.submissionId)}.`
          : "";
        statusEl.textContent = `${result.message || "Your enquiry has been received."}${ref}`;
        statusEl.classList.remove("error");
        statusEl.classList.add("show");
      }
      form.reset();
    } catch (error) {
      if (statusEl) {
        statusEl.textContent =
          error instanceof Error
            ? error.message
            : "Your enquiry could not be submitted. Please try again.";
        statusEl.classList.add("show", "error");
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalLabel;
      }
    }
  });
}

document
  .querySelectorAll("form[data-api]")
  .forEach((form) => setupInstitutionalForm(form));

async function hydrateVerifiedImpact() {
  const container = document.getElementById("verifiedImpactContainer");
  if (!container) return;
  try {
    const response = await fetch("/api/impact", {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return;
    const payload = await response.json();
    const reports = Array.isArray(payload.reports) ? payload.reports : [];
    if (!reports.length) return;

    const list = document.createElement("div");
    list.className = "verified-reports-grid";
    for (const report of reports) {
      const card = document.createElement("article");
      card.className = "verified-report-card";
      const tag = document.createElement("span");
      tag.textContent = `${report.programme_code || ""} · ${report.reporting_period || ""}`;
      const title = document.createElement("h3");
      title.textContent = report.title || "Verified Programme Report";
      const summary = document.createElement("p");
      summary.textContent = report.summary || "";
      card.append(tag, title, summary);
      list.append(card);
    }
    container.replaceChildren(list);
    container.hidden = false;
  } catch {
    // Keep the static institutional message intact if API is unreachable.
  }
}

async function hydratePublishedNews() {
  const container = document.getElementById("publishedNewsGrid");
  if (!container) return;
  try {
    const response = await fetch("/api/news", {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return;
    const payload = await response.json();
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (!items.length) return;

    const fragment = document.createDocumentFragment();
    for (const item of items) {
      const article = document.createElement("article");
      const category = document.createElement("span");
      category.textContent = item.category || "Institutional update";
      const title = document.createElement("h3");
      title.textContent = item.title || "";
      const summary = document.createElement("p");
      summary.textContent = item.summary || item.body || "";
      article.append(category, title, summary);
      fragment.append(article);
    }
    container.prepend(fragment);
  } catch {
    // Keep static editorial programme cards intact.
  }
}

hydrateVerifiedImpact();
hydratePublishedNews();

const orgExpandAll = document.getElementById("orgExpandAll");
const orgCollapseAll = document.getElementById("orgCollapseAll");
if (orgExpandAll && orgCollapseAll) {
  const detailsList = Array.from(
    document.querySelectorAll("#organogram-diagram details.org-details"),
  );
  orgExpandAll.addEventListener("click", () => {
    detailsList.forEach((el) => {
      el.open = true;
    });
    orgExpandAll.setAttribute("aria-pressed", "true");
  });
  orgCollapseAll.addEventListener("click", () => {
    detailsList.forEach((el) => {
      el.open = false;
    });
    orgExpandAll.setAttribute("aria-pressed", "false");
  });
}



// Progressive reveal for editorial sections and institutional cards.
// Content remains visible when IntersectionObserver is unavailable.
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const candidates = document.querySelectorAll(
    "main > section, .page-hero .container, .org-card, .org-support-item, .programme, .programme-card, .focus-card, .org-photo-card"
  );
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver((entries, activeObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      activeObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -36px 0px" });

  candidates.forEach((element, index) => {
    element.classList.add("motion-reveal");
    element.dataset.motionDelay = String(index % 4);
    observer.observe(element);
  });
})();

// Close either navigation pattern after a selection and keep its state accessible.
document.querySelectorAll("#mainNav a, #navLinks a").forEach((link) => {
  link.addEventListener("click", () => {
    const menu = link.closest("nav, .nav-links");
    if (!menu) return;
    menu.classList.remove("open");
    const toggle = menu.id === "mainNav"
      ? document.getElementById("menuToggle")
      : document.getElementById("mobileMenuToggle");
    if (toggle) {
      toggle.setAttribute("aria-expanded", "false");
      if (toggle.id === "menuToggle") toggle.textContent = "☰";
    }
  });
});
