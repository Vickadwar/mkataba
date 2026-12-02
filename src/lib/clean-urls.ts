/**
 * ============================================================================
 * UNIVERSAL CLEAN URL BUILDERS & PARSERS (CLIENT + SERVER SAFE)
 * FILE: src/lib/clean-urls.ts
 * ============================================================================
 * Replaces raw 36-character UUIDs in browser URLs with clean, readable,
 * future-proof identifiers that never break when records are renamed:
 *
 * - Contracts:    /contracts/MKT-2026-014  (or /contracts/<slug>-<8hex>)
 * - Parties:      /parties/safaricom-plc-14a00864
 * - Departments:  /departments/legal-a53178bf
 * - Subsidiaries: /departments/subsidiaries/mkataba-kenya-ltd-3f81a90c
 * - Users:        /users/usr_0e8d860f      (opaque short ID — zero PII in URLs)
 * - Future routes: cleanResourceUrl("/module", { id, name, code, prefix })
 */

export const FULL_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const HEX8_REGEX = /^[0-9a-f]{8}$/i;

export function isFullUuid(value: string | null | undefined): boolean {
  return Boolean(value && FULL_UUID_REGEX.test(value.trim()));
}

export function slugifySegment(input: string, maxLen = 42): string {
  return String(input || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLen)
    .replace(/-+$/g, "");
}

export function shortUuidPrefix(id: string): string {
  const clean = String(id || "").trim().toLowerCase();
  if (FULL_UUID_REGEX.test(clean)) {
    return clean.slice(0, 8);
  }
  return clean;
}

/**
 * Extracts either a full UUID or an 8-char hex UUID prefix from any clean URL param:
 * - "14a00864-1fb8-470b-b1cc-e1f5b3ce0f0c" -> { fullUuid: "..." }
 * - "safaricom-plc-14a00864"               -> { hexPrefix: "14a00864" }
 * - "usr_0e8d860f"                         -> { hexPrefix: "0e8d860f" }
 * - "pty_14a00864"                         -> { hexPrefix: "14a00864" }
 * - "MKT-2026-014"                         -> { codeOrSlug: "MKT-2026-014" }
 */
export function parseCleanParam(rawParam: string): {
  raw: string;
  fullUuid: string | null;
  hexPrefix: string | null;
  codeOrSlug: string;
} {
  const raw = decodeURIComponent(String(rawParam || "")).trim();
  if (FULL_UUID_REGEX.test(raw)) {
    return { raw, fullUuid: raw.toLowerCase(), hexPrefix: null, codeOrSlug: raw };
  }

  // Prefixed short IDs like usr_0e8d860f, pty_14a00864, dept_a53178bf, ctr_efd34237
  const prefixed = /^[a-z]{2,6}_([0-9a-f]{8})$/i.exec(raw);
  if (prefixed && HEX8_REGEX.test(prefixed[1])) {
    return { raw, fullUuid: null, hexPrefix: prefixed[1].toLowerCase(), codeOrSlug: raw };
  }

  // Slug + 8-char hex suffix like safaricom-plc-14a00864 or legal-a53178bf
  const trailingHex = /-([0-9a-f]{8})$/i.exec(raw);
  if (trailingHex && HEX8_REGEX.test(trailingHex[1])) {
    return { raw, fullUuid: null, hexPrefix: trailingHex[1].toLowerCase(), codeOrSlug: raw };
  }

  // Bare 8-char hex
  if (HEX8_REGEX.test(raw)) {
    return { raw, fullUuid: null, hexPrefix: raw.toLowerCase(), codeOrSlug: raw };
  }

  return { raw, fullUuid: null, hexPrefix: null, codeOrSlug: raw };
}

/**
 * Generic future-proof clean URL builder for any Mkataba resource.
 */
export function cleanResourceUrl(
  basePath: string,
  opts: {
    id: string;
    name?: string | null;
    code?: string | null;
    opaquePrefix?: string;
  }
): string {
  const base = basePath.replace(/\/+$/, "");
  const id = String(opts.id || "").trim();
  if (!id) return base;

  if (opts.opaquePrefix) {
    const short = shortUuidPrefix(id);
    return `${base}/${encodeURIComponent(`${opts.opaquePrefix}_${short}`)}`;
  }

  if (opts.code && /^[A-Za-z0-9._-]{2,48}$/.test(opts.code.trim())) {
    return `${base}/${encodeURIComponent(opts.code.trim())}`;
  }

  const slug = opts.name ? slugifySegment(opts.name) : "";
  const short = shortUuidPrefix(id);
  if (!FULL_UUID_REGEX.test(id)) {
    return `${base}/${encodeURIComponent(id)}`;
  }
  return slug
    ? `${base}/${encodeURIComponent(`${slug}-${short}`)}`
    : `${base}/${encodeURIComponent(short)}`;
}

/** Contracts: /contracts/MKT-2026-014 (preferred) or /contracts/<slug>-<8hex> */
export function contractUrl(
  target: string | { id: string; contractNumber?: string | null; title?: string | null }
): string {
  if (typeof target === "string") {
    if (FULL_UUID_REGEX.test(target)) {
      return `/contracts/ctr_${shortUuidPrefix(target)}`;
    }
    return `/contracts/${encodeURIComponent(target)}`;
  }
  const ref = String(target.contractNumber || "").trim();
  if (ref && /^[A-Za-z0-9._-]{3,48}$/.test(ref)) {
    return `/contracts/${encodeURIComponent(ref)}`;
  }
  return cleanResourceUrl("/contracts", { id: target.id, name: target.title });
}

/** Counterparties: /parties/safaricom-plc-14a00864 */
export function partyUrl(
  target: string | { id: string; name?: string | null }
): string {
  if (typeof target === "string") {
    if (FULL_UUID_REGEX.test(target)) {
      return `/parties/pty_${shortUuidPrefix(target)}`;
    }
    return `/parties/${encodeURIComponent(target)}`;
  }
  return cleanResourceUrl("/parties", { id: target.id, name: target.name });
}

/** Departments: /departments/legal-a53178bf */
export function departmentUrl(
  target: string | { id: string; code?: string | null; name?: string | null }
): string {
  if (typeof target === "string") {
    if (FULL_UUID_REGEX.test(target)) {
      return `/departments/dept_${shortUuidPrefix(target)}`;
    }
    return `/departments/${encodeURIComponent(target)}`;
  }
  const label = target.name || target.code || "";
  return cleanResourceUrl("/departments", { id: target.id, name: label });
}

/** Subsidiaries: /departments/subsidiaries/mkataba-kenya-ltd-3f81a90c */
export function subsidiaryUrl(
  target: string | { id: string; name?: string | null }
): string {
  if (typeof target === "string") {
    if (FULL_UUID_REGEX.test(target)) {
      return `/departments/subsidiaries/ent_${shortUuidPrefix(target)}`;
    }
    return `/departments/subsidiaries/${encodeURIComponent(target)}`;
  }
  return cleanResourceUrl("/departments/subsidiaries", { id: target.id, name: target.name });
}

/** Users: /users/usr_0e8d860f (opaque short ID — zero PII in browser history/logs) */
export function userUrl(
  target: string | { id: string }
): string {
  const id = typeof target === "string" ? target : target.id;
  if (!id) return "/users";
  if (FULL_UUID_REGEX.test(id)) {
    return `/users/usr_${shortUuidPrefix(id)}`;
  }
  return `/users/${encodeURIComponent(id)}`;
}
