import crypto from "node:crypto";
import { logger } from "./logger.mjs";

function escapeHtml(v) {
  return String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function emailShell({ preheader, eyebrow, title, intro, body, footerNote = "" }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ASTI | Transforming Lives. Building Africa.</title></head><body style="margin:0;background:#f4f6f9;color:#17263e;font-family:Arial,Helvetica,sans-serif;"><div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f6f9;"><tr><td align="center" style="padding:32px 16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:680px;background:#ffffff;border:1px solid #e4e9f0;"><tr><td style="padding:0;"><div style="height:6px;background:#d52b3b;"></div><div style="padding:28px 34px 22px;background:#102b55;"><div style="font-size:18px;letter-spacing:3px;font-weight:700;color:#ffffff;">ASTI</div><div style="margin-top:8px;font-size:10px;letter-spacing:2px;color:#f1e5c6;">AFRICAN SOCIO-ECONOMIC TRANSFORMATIVE INITIATIVE · TRANSFORMING LIVES. BUILDING AFRICA.</div></div><div style="padding:34px;"><div style="font-size:10px;letter-spacing:2.2px;font-weight:700;color:#d52b3b;">${escapeHtml(eyebrow)}</div><h1 style="margin:12px 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;font-weight:600;color:#102b55;">${escapeHtml(title)}</h1><div style="height:1px;background:#e4e9f0;margin:0 0 24px;"></div><p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#17263e;">${intro}</p>${body}<div style="height:1px;background:#e4e9f0;margin:30px 0 20px;"></div><p style="margin:0;font-size:12px;line-height:1.6;color:#718096;">${footerNote || "ASTI — African Socio-Economic Transformative Initiative · Under the Zeenacle Network"}</p></div><div style="padding:20px 34px;background:#081a33;"><div style="font-size:10px;letter-spacing:1.8px;color:#f1e5c6;">TRANSFORMING LIVES. BUILDING AFRICA.</div><div style="margin-top:8px;font-size:11px;color:#a9b8cd;">An independent Pan-African development initiative</div></div></td></tr></table></td></tr></table></body></html>`;
}

function fieldRow(label, value) {
  return `<tr><td style="padding:9px 0;font-size:10px;letter-spacing:1.2px;font-weight:700;color:#102b55;text-transform:uppercase;vertical-align:top;width:34%;">${escapeHtml(label)}</td><td style="padding:9px 0;font-size:14px;line-height:1.5;color:#17263e;">${escapeHtml(value || "—")}</td></tr>`;
}

export function buildAcknowledgementEmail(type, submission) {
  const isPartnership = type === "partnership" || type === "partner";
  const label = isPartnership ? "Partnership enquiry" : "General enquiry";
  const action = isPartnership
    ? "Our Strategic Partnership team will review your organisation, institutional category and proposed collaboration and determine the appropriate next step."
    : "Our team will review your message and respond as appropriate.";
  const body = `<p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#17263e;">Thank you for contacting ASTI. We have received your message and appreciate your interest in advancing Africa's development.</p><p style="margin:0 0 18px;font-size:15px;line-height:1.7;color:#17263e;">${escapeHtml(action)}</p><div style="margin:24px 0;padding:18px 20px;background:#f4f6f9;border-left:4px solid #d52b3b;"><div style="font-size:10px;letter-spacing:1.6px;font-weight:700;color:#102b55;">REFERENCE NUMBER</div><div style="margin-top:7px;font-family:monospace;font-size:13px;color:#17263e;">${escapeHtml(submission.id)}</div></div><p style="margin:0;font-size:13px;line-height:1.65;color:#718096;">Please keep this reference number for your records. This email confirms receipt of your enquiry and does not represent a formal partnership agreement or institutional commitment.</p>`;
  return {
    subject: `ASTI — ${label} received`,
    html: emailShell({
      preheader: `Your ${label.toLowerCase()} has been received by ASTI.`,
      eyebrow: "ENQUIRY CONFIRMED",
      title: "Thank you for reaching out to ASTI.",
      intro: `Dear ${escapeHtml(submission.data.name)},`,
      body,
    }),
  };
}

export function buildInternalNotificationEmail(type, submission) {
  const d = submission.data;
  const isPartnership = type === "partnership" || type === "partner";
  const title = isPartnership ? "New partnership enquiry" : "New contact enquiry";
  const eyebrow = isPartnership ? "NEW PARTNERSHIP ENQUIRY" : "NEW CONTACT ENQUIRY";
  const extra = isPartnership
    ? fieldRow("Institutional Category", d.institutional_category || d.partner_type) +
      fieldRow("Programme", d.programme_code || "Institution-wide") +
      fieldRow(
        "Collaboration Interests",
        (d.collaboration_interests || d.contribution || []).join(", "),
      )
    : fieldRow("Enquiry Type / Subject", d.subject) +
      fieldRow("Programme", d.programme_code || "General");

  const body = `<div style="margin:0 0 24px;padding:18px 20px;background:#f4f6f9;border-left:4px solid #102b55;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${fieldRow("Submission ID", submission.id)}${fieldRow("Received", submission.createdAt)}${fieldRow("Name", d.name)}${fieldRow("Organisation", d.organisation)}${fieldRow("Email", d.email)}${fieldRow("Country", d.country)}${extra}</table></div><div style="font-size:10px;letter-spacing:1.6px;font-weight:700;color:#102b55;margin-bottom:8px;">MESSAGE</div><div style="padding:18px 20px;background:#ffffff;border:1px solid #e4e9f0;font-size:15px;line-height:1.7;color:#17263e;">${escapeHtml(d.message).replaceAll("\n", "<br>")}</div>`;

  return {
    subject: `ASTI — ${title} from ${d.organisation || d.name}`,
    html: emailShell({
      preheader: `${title} — reference ${submission.id}`,
      eyebrow,
      title,
      intro:
        "A new enquiry has been submitted through the ASTI website for review.",
      body,
      footerNote:
        "You can reply directly to this email to continue the conversation with the enquirer.",
    }),
  };
}

export function createEmailService(config, repository, metrics) {
  async function sendEmail(to, subject, html, replyTo) {
    if (!config.resendApiKey || !config.resendFrom)
      return { status: "not_configured" };
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: config.resendFrom,
          to: [to],
          subject,
          html,
          ...(replyTo ? { reply_to: replyTo } : {}),
        }),
        signal: controller.signal,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const err = new Error(
          result?.message || `Email provider returned ${response.status}.`,
        );
        err.retryable = response.status === 429 || response.status >= 500;
        throw err;
      }
      return { status: "sent", providerId: result?.id || null };
    } catch (error) {
      if (error.name === "AbortError") {
        const timeoutError = new Error("Email provider request timed out.");
        timeoutError.retryable = true;
        throw timeoutError;
      }
      if (typeof error.retryable !== "boolean") error.retryable = true;
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    async processEnquiryEmails(type, submission) {
      const out = {
        acknowledgement: "not_configured",
        internal: "not_configured",
      };
      const log = async (
        kind,
        status,
        providerId = null,
        error = null,
        attempt = 1,
      ) => {
        try {
          await repository.createEmailDelivery({
            id: crypto.randomUUID(),
            submissionId: submission.id,
            type,
            kind,
            status,
            providerId,
            error,
            attemptCount: attempt,
            createdAt: new Date().toISOString(),
          });
        } catch (err) {
          logger.error("email_delivery_log_failure", {
            submissionId: submission.id,
            type,
            kind,
            error: err.message,
          });
        }
      };

      if (!config.internalEmail || !config.resendApiKey || !config.resendFrom) {
        metrics.emailNotConfigured += 2;
        await log("acknowledgement", "not_configured");
        await log("internal", "not_configured");
        return out;
      }

      async function deliver(kind, to, subject, html, replyTo) {
        for (let attempt = 1; attempt <= config.emailMaxAttempts; attempt++) {
          try {
            const r = await sendEmail(to, subject, html, replyTo);
            await log(kind, "sent", r.providerId, null, attempt);
            metrics.emailSent++;
            return "sent";
          } catch (e) {
            const message = e.message.slice(0, 300);
            const retry = e.retryable !== false;
            const finalAttempt = !retry || attempt === config.emailMaxAttempts;
            await log(
              kind,
              finalAttempt ? "failed" : "retrying",
              null,
              message,
              attempt,
            );
            if (!finalAttempt) {
              await new Promise((resolve) =>
                setTimeout(resolve, config.emailRetryBaseMs * 2 ** (attempt - 1)),
              );
            } else {
              metrics.emailFailed++;
            }
          }
        }
        return "failed";
      }

      const ack = buildAcknowledgementEmail(type, submission);
      out.acknowledgement = await deliver(
        "acknowledgement",
        submission.data.email,
        ack.subject,
        ack.html,
      );

      const internal = buildInternalNotificationEmail(type, submission);
      out.internal = await deliver(
        "internal",
        config.internalEmail,
        internal.subject,
        internal.html,
        submission.data.email,
      );

      return out;
    },
  };
}

