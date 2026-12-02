/**
 * ============================================================================
 * ISO/IEC 27001:2022 (A.8.15) & SOC-2 (CC7.2) ENTERPRISE AUDIT LOGGER
 * FILE: src/lib/iso-audit.ts
 * ============================================================================
 * Captures tamper-evident, structured audit events directly into `audit_logs`
 * with SHA-256 event hashing, PII/secret redaction, clean device parsing,
 * category & severity classification, and automatic Hono mutation tracking.
 */

import crypto from "crypto";
import type { MiddlewareHandler } from "hono";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

export type IsoAuditCategory =
  | "AUTHENTICATION"
  | "IAM_RBAC"
  | "CONTRACTS"
  | "SIGNATURES"
  | "WORKFLOWS"
  | "OBLIGATIONS"
  | "COUNTERPARTIES"
  | "ENTITIES"
  | "FINANCIAL_CONFIG"
  | "GOVERNANCE"
  | "RETENTION";

export type IsoAuditSeverity = "INFO" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type IsoAuditOutcome = "SUCCESS" | "FAILURE" | "DENIED";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SENSITIVE_KEYS = new Set([
  "password",
  "currentpassword",
  "newpassword",
  "confirmpassword",
  "temporarypassword",
  "secret",
  "totpsecret",
  "token",
  "accesstoken",
  "refreshtoken",
  "backupcodes",
  "code",
  "pin",
]);

export function sanitizeAuditPayload(input: unknown, depth = 0): unknown {
  if (depth > 4) return "[nested]";
  if (input === null || input === undefined) return input;
  if (typeof input === "string") {
    return input.length > 400 ? `${input.slice(0, 400)}…` : input;
  }
  if (typeof input === "number" || typeof input === "boolean") return input;
  if (Array.isArray(input)) {
    return input.slice(0, 20).map((item) => sanitizeAuditPayload(item, depth + 1));
  }
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      const normalized = k.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (SENSITIVE_KEYS.has(normalized)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = sanitizeAuditPayload(v, depth + 1);
      }
    }
    return out;
  }
  return String(input);
}

export function parseDeviceLabel(ua: string | null | undefined): string {
  if (!ua) return "System / Internal";
  let browser = "Browser";
  if (/Edg\//i.test(ua)) browser = "Microsoft Edge";
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = "Google Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Mozilla Firefox";
  else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = "Safari";
  else if (/curl|postman|insomnia|node/i.test(ua)) browser = "API Client";

  let os = "Desktop";
  if (/Windows NT/i.test(ua)) os = "Windows";
  else if (/Mac OS X/i.test(ua)) os = "macOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iOS/i.test(ua)) os = "iOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  return `${browser} · ${os}`;
}

export function computeAuditHash(payload: Record<string, unknown>): string {
  const canonical = JSON.stringify(payload);
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

export function classifyAuditEvent(action: string, resourceType: string): {
  category: IsoAuditCategory;
  severity: IsoAuditSeverity;
  controlRef: string;
} {
  const a = action.toUpperCase();
  const r = resourceType.toLowerCase();

  if (a.includes("LOGIN") || a.includes("LOGOUT") || a.includes("2FA") || a.includes("PASSWORD") || r === "auth" || r === "session") {
    return {
      category: "AUTHENTICATION",
      severity: a.includes("FAIL") || a.includes("DENIED") || a.includes("DISABLE") || a.includes("RESET") ? "HIGH" : "INFO",
      controlRef: "ISO 27001 A.8.5 / A.8.15",
    };
  }
  if (r.includes("role") || r.includes("user") || a.includes("ROLE") || a.includes("USER") || a.includes("PERMISSION")) {
    return {
      category: "IAM_RBAC",
      severity: a.includes("DELETE") || a.includes("SUSPEND") || a.includes("ROLE") ? "HIGH" : "MEDIUM",
      controlRef: "ISO 27001 A.5.15 / A.5.18",
    };
  }
  if (r.includes("currenc") || a.includes("CURRENCY") || r.includes("exchange")) {
    return {
      category: "FINANCIAL_CONFIG",
      severity: "MEDIUM",
      controlRef: "SOC-2 CC8.1 / ISO 27001 A.8.32",
    };
  }
  if (r.includes("entity") || r.includes("subsidiar") || r.includes("organization") || r.includes("department")) {
    return {
      category: "ENTITIES",
      severity: a.includes("DELETE") ? "HIGH" : "MEDIUM",
      controlRef: "ISO 27001 A.5.15 / Multi-Entity",
    };
  }
  if (r.includes("signature") || a.includes("SIGN")) {
    return {
      category: "SIGNATURES",
      severity: "MEDIUM",
      controlRef: "ESIGN / eIDAS / ISO 27001 A.8.24",
    };
  }
  if (r.includes("workflow") || a.includes("APPROV")) {
    return {
      category: "WORKFLOWS",
      severity: a.includes("DELETE") ? "MEDIUM" : "LOW",
      controlRef: "ISO 27001 A.5.3 / DoA",
    };
  }
  if (r.includes("calendar") || r.includes("obligation") || r.includes("milestone")) {
    return {
      category: "OBLIGATIONS",
      severity: "LOW",
      controlRef: "ISO 27001 A.5.31",
    };
  }
  if (r.includes("part") || r.includes("compan") || r.includes("counterpart")) {
    return {
      category: "COUNTERPARTIES",
      severity: "LOW",
      controlRef: "ISO 27001 A.5.19 Supplier Relations",
    };
  }
  if (r.includes("retention") || a.includes("RETENTION") || a.includes("HOLD")) {
    return {
      category: "RETENTION",
      severity: "HIGH",
      controlRef: "ISO 27001 A.5.33 Records Protection",
    };
  }
  if (r.includes("contract") || r.includes("agreement") || r.includes("document") || r.includes("template")) {
    return {
      category: "CONTRACTS",
      severity: a.includes("DELETE") || a.includes("DOWNLOAD") ? "MEDIUM" : "LOW",
      controlRef: "ISO 27001 A.8.12 / A.5.33",
    };
  }
  return {
    category: "GOVERNANCE",
    severity: "MEDIUM",
    controlRef: "ISO 27001 A.8.15",
  };
}

export interface RecordIsoAuditParams {
  organizationId: string;
  userId?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  resourceType?: string;
  resourceId?: string | null;
  resourceLabel?: string | null;
  outcome?: IsoAuditOutcome;
  severity?: IsoAuditSeverity;
  category?: IsoAuditCategory;
  summary?: string;
  details?: Record<string, unknown>;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  httpMethod?: string | null;
  httpPath?: string | null;
  httpStatus?: number | null;
}

export async function recordIsoAuditEvent(params: RecordIsoAuditParams): Promise<void> {
  try {
    const resourceType = params.resourceType || "system";
    const classified = classifyAuditEvent(params.action, resourceType);
    const category = params.category || classified.category;
    const severity = params.severity || classified.severity;
    const outcome: IsoAuditOutcome = params.outcome || "SUCCESS";
    const occurredAt = new Date().toISOString();

    const safeEntityId =
      params.resourceId && UUID_REGEX.test(params.resourceId)
        ? params.resourceId
        : params.organizationId;

    const deviceLabel = parseDeviceLabel(params.userAgent);
    const sanitizedDetails = sanitizeAuditPayload(params.details || {}) as Record<string, unknown>;

    const hashSeed = {
      occurredAt,
      organizationId: params.organizationId,
      userId: params.userId || null,
      action: params.action,
      resourceType,
      resourceId: params.resourceId || safeEntityId,
      outcome,
      severity,
      ipAddress: params.ipAddress || "127.0.0.1",
      details: sanitizedDetails,
    };

    const integrityHash = computeAuditHash(hashSeed);

    const changesEnvelope = {
      iso: {
        standard: "ISO/IEC 27001:2022 A.8.15",
        controlRef: classified.controlRef,
        category,
        severity,
        outcome,
        occurredAt,
        actorName: params.actorName || null,
        actorEmail: params.actorEmail || null,
        actorRole: params.actorRole || null,
        resourceId: params.resourceId || safeEntityId,
        resourceLabel: params.resourceLabel || null,
        deviceLabel,
        httpMethod: params.httpMethod || null,
        httpPath: params.httpPath || null,
        httpStatus: params.httpStatus || null,
        summary:
          params.summary ||
          `${params.action.replace(/_/g, " ").toLowerCase()} on ${resourceType}`,
        integrityHash,
      },
      before: params.before ? sanitizeAuditPayload(params.before) : null,
      after: params.after ? sanitizeAuditPayload(params.after) : null,
      details: sanitizedDetails,
    };

    await db.insert(schema.auditLogs).values({
      organizationId: params.organizationId,
      userId: params.userId && UUID_REGEX.test(params.userId) ? params.userId : null,
      action: params.action.slice(0, 100),
      entityType: resourceType.slice(0, 100),
      entityId: safeEntityId,
      changes: changesEnvelope,
      ipAddress: (params.ipAddress || "127.0.0.1").slice(0, 64),
      userAgent: params.userAgent || null,
    });
  } catch (err) {
    console.error("[ISO-AUDIT] Failed to record audit log:", err);
  }
}

/**
 * Automatic ISO-27001 Mutation Audit Middleware for Hono
 * Captures every POST / PATCH / PUT / DELETE request on /api/v1/* and /api/poc/*
 * that isn't already explicitly audited by an auth/settings handler.
 */
const EXPLICITLY_AUDITED_PREFIXES = [
  "/api/v1/auth/login",
  "/api/v1/auth/logout",
  "/api/v1/auth/change-password",
  "/api/v1/auth/2fa",
  "/api/v1/settings/security",
  "/api/v1/settings/currencies",
  "/api/v1/settings/entities",
];

function deriveResourceFromPath(path: string): { resourceType: string; resourceId: string | null } {
  const clean = path.replace(/^\/api\/(v1|poc)\//, "");
  const parts = clean.split("/").filter(Boolean);
  const resourceType = parts[0] || "system";
  const maybeId = parts[1] && UUID_REGEX.test(parts[1]) ? parts[1] : null;
  return { resourceType, resourceId: maybeId };
}

export const isoAuditMiddleware: MiddlewareHandler = async (c, next) => {
  const method = c.req.method.toUpperCase();
  if (!["POST", "PATCH", "PUT", "DELETE"].includes(method)) {
    return next();
  }

  const path = c.req.path;
  if (EXPLICITLY_AUDITED_PREFIXES.some((p) => path.startsWith(p))) {
    return next();
  }

  let bodySnapshot: Record<string, unknown> = {};
  const contentType = c.req.header("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      const cloned = c.req.raw.clone();
      const parsed = await cloned.json();
      if (parsed && typeof parsed === "object") {
        bodySnapshot = sanitizeAuditPayload(parsed) as Record<string, unknown>;
      }
    } catch {
      // Ignore non-JSON or empty bodies
    }
  }

  await next();

  try {
    const status = c.res.status;
    let orgId = (c.get("organizationId") as string | undefined) || "";
    if (!orgId || !UUID_REGEX.test(orgId)) {
      const [rootOrg] = await db
        .select({ id: schema.organizations.id })
        .from(schema.organizations)
        .limit(1);
      orgId = rootOrg?.id || "";
    }
    if (!orgId) return;

    const user = c.get("user") as
      | { id?: string; name?: string; email?: string; role?: string }
      | undefined;

    const { resourceType, resourceId } = deriveResourceFromPath(path);
    const verbMap: Record<string, string> = {
      POST: "CREATED",
      PATCH: "UPDATED",
      PUT: "UPDATED",
      DELETE: "DELETED",
    };
    const action = `${resourceType.toUpperCase().replace(/[^A-Z0-9]/g, "_")}_${verbMap[method] || method}`;
    const outcome: IsoAuditOutcome =
      status === 401 || status === 403 ? "DENIED" : status >= 400 ? "FAILURE" : "SUCCESS";

    const ipHeader =
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
      c.req.header("x-real-ip") ||
      "127.0.0.1";
    const ua = c.req.header("user-agent") || "";

    const resourceLabel =
      (typeof bodySnapshot.title === "string" && bodySnapshot.title) ||
      (typeof bodySnapshot.name === "string" && bodySnapshot.name) ||
      (typeof bodySnapshot.email === "string" && bodySnapshot.email) ||
      (typeof bodySnapshot.code === "string" && bodySnapshot.code) ||
      path;

    let actorName = user?.name || null;
    let actorEmail = user?.email || null;
    if (!actorName && user?.id && UUID_REGEX.test(user.id)) {
      const [uRow] = await db
        .select({ name: schema.users.name, email: schema.users.email })
        .from(schema.users)
        .where(eq(schema.users.id, user.id))
        .limit(1);
      if (uRow) {
        actorName = uRow.name;
        actorEmail = uRow.email;
      }
    }

    await recordIsoAuditEvent({
      organizationId: orgId,
      userId: user?.id || null,
      actorName,
      actorEmail,
      actorRole: user?.role || null,
      action,
      resourceType,
      resourceId,
      resourceLabel,
      outcome,
      summary: `${method} ${path} (${outcome})`,
      details: bodySnapshot,
      ipAddress: ipHeader,
      userAgent: ua,
      httpMethod: method,
      httpPath: path,
      httpStatus: status,
    });
  } catch {
    // Never break API response due to audit telemetry
  }
};
