import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApiHandler } from "./backend/api.mjs";
import { loadConfig } from "./backend/config.mjs";
import { logger } from "./backend/logger.mjs";
import { createRepository } from "./backend/repository.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = loadConfig();
const PORT = CONFIG.port;
const STARTED_AT = Date.now();

const metrics = {
  requests: 0,
  errors: 0,
  submissions: 0,
  emailSent: 0,
  emailFailed: 0,
  emailNotConfigured: 0,
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

const LEGACY_REDIRECTS = new Map([
  ["/organogram", "/work/"],
  ["/organogram/", "/work/"],
  ["/partner", "/partnerships/"],
  ["/partner/", "/partnerships/"],
  ["/partners", "/partnerships/"],
  ["/partners/", "/partnerships/"],
  ["/programmes/sustainable-development", "/programmes/job-creation/"],
  ["/programmes/sustainable-development/", "/programmes/job-creation/"],
  ["/about.html", "/about/"],
  ["/work.html", "/work/"],
  ["/programmes.html", "/programmes/"],
  ["/impact.html", "/impact/"],
  ["/partnerships.html", "/partnerships/"],
  ["/news.html", "/news/"],
  ["/contact.html", "/contact/"],
  ["/programmes/youth-empowerment.html", "/programmes/youth-empowerment/"],
  [
    "/programmes/entrepreneurship-innovation.html",
    "/programmes/entrepreneurship-innovation/",
  ],
  ["/programmes/economic-development.html", "/programmes/economic-development/"],
  [
    "/programmes/leadership-development.html",
    "/programmes/leadership-development/",
  ],
  [
    "/programmes/strategic-partnership.html",
    "/programmes/strategic-partnership/",
  ],
  ["/programmes/job-creation.html", "/programmes/job-creation/"],
  ["/programmes/sustainable-development.html", "/programmes/job-creation/"],
]);

const repository = createRepository(CONFIG);
const handleApi = createApiHandler({
  config: CONFIG,
  repository,
  metrics,
  startedAt: STARTED_AT,
});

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

function text(res, status, body, contentType = "text/plain; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function safePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const normalized = path.normalize(decoded);
  const absolute = path.resolve(
    ROOT,
    `.${normalized.startsWith("/") ? normalized : `/${normalized}`}`,
  );
  if (absolute !== ROOT && !absolute.startsWith(ROOT + path.sep)) return null;
  return absolute;
}

function serveStatic(req, res, pathname) {
  if (
    /^\/(?:data(?:\/|$)|\.env(?:$|\.)|\.git(?:\/|$)|server\.mjs$|package(?:-lock)?\.json$|openapi\.yaml$|backend(?:\/|$)|supabase(?:\/|$)|scripts(?:\/|$)|test-backend\.mjs$|Dockerfile$|vercel\.json$)/i.test(
      pathname,
    )
  ) {
    return text(res, 404, "Not found.");
  }

  const target = safePath(pathname);
  if (!target) return text(res, 400, "Bad request.");

  let file = target;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, "index.html");
  }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    return text(res, 404, "Not found.");
  }

  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  const stat = fs.statSync(file);
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": stat.size,
    "Cache-Control": ext === ".html" ? "no-cache" : "public,max-age=3600",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  });
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const id = crypto.randomUUID();
  try {
    const url = new URL(
      req.url || "/",
      `http://${req.headers.host || "localhost"}`,
    );

    if (url.pathname.startsWith("/api/")) {
      return await handleApi(req, res, url, id);
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      return json(res, 405, { message: "Method not allowed." }, id);
    }

    const redirectTarget = LEGACY_REDIRECTS.get(url.pathname);
    if (redirectTarget) {
      res.writeHead(301, {
        Location: redirectTarget + (url.search || ""),
        "Cache-Control": "no-cache",
      });
      return res.end();
    }

    const targetDir = safePath(url.pathname);
    if (
      targetDir &&
      fs.existsSync(targetDir) &&
      fs.statSync(targetDir).isDirectory() &&
      !url.pathname.endsWith("/")
    ) {
      res.writeHead(301, {
        Location: url.pathname + "/" + (url.search || ""),
        "Cache-Control": "no-cache",
      });
      return res.end();
    }

    return serveStatic(req, res, url.pathname);
  } catch (e) {
    metrics.errors++;
    const status = e.status || 500;
    if (status >= 500) {
      logger.error("request_error", { requestId: id, error: e.message });
    }
    return json(
      res,
      status,
      {
        message: status >= 500 ? "Internal server error." : e.message,
        requestId: id,
      },
      id,
    );
  }
});

const shutdown = () => server.close(() => process.exit(0));
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

server.listen(PORT, () =>
  logger.info("server_started", {
    port: PORT,
    storage: repository.mode,
    nodeEnv: CONFIG.nodeEnv,
  }),
);
