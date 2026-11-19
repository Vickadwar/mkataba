/**
 * ============================================================================
 * DOMAIN: Cryptographic Auth, TOTP 2FA, Signed Challenges & RBAC Catalog
 * FILE: src/lib/auth-crypto.ts
 * ============================================================================
 */

import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'mkataba_session';
export const RESET_CHALLENGE_COOKIE = 'mkataba_reset_challenge';
export const TFA_CHALLENGE_COOKIE = 'mkataba_2fa_challenge';
export const TRUSTED_DEVICE_COOKIE = 'mkataba_trusted_device';
export const ACTIVE_ENTITY_COOKIE = 'mkataba_active_entity';

const SCRYPT_KEYLEN = 64;
const SCRYPT_PREFIX = 'scrypt$';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    process.env.DATABASE_URL ||
    'mkataba-enterprise-fallback-signing-key-2026'
  );
}

// ============================================================================
// 1. Password Hashing (scrypt + constant-time verification)
// ============================================================================

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

export function verifyPassword(
  password: string,
  stored: string | null | undefined
): { valid: boolean; needsRehash: boolean } {
  if (!stored || !password) {
    return { valid: false, needsRehash: false };
  }

  if (stored.startsWith(SCRYPT_PREFIX)) {
    const parts = stored.split('$');
    if (parts.length !== 3) return { valid: false, needsRehash: false };
    const [, salt, expectedHex] = parts;
    try {
      const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
      const expected = Buffer.from(expectedHex, 'hex');
      if (derived.length !== expected.length) {
        return { valid: false, needsRehash: false };
      }
      const valid = crypto.timingSafeEqual(derived, expected);
      return { valid, needsRehash: false };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  // Seamless legacy plaintext compatibility (auto-rehashed immediately on login)
  const a = Buffer.from(password, 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) {
    return { valid: false, needsRehash: false };
  }
  const valid = crypto.timingSafeEqual(a, b);
  return { valid, needsRehash: valid };
}

export function validatePasswordStrength(
  password: string,
  minLength = 10
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (password.length < minLength) {
    errors.push(`Must be at least ${minLength} characters long.`);
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Must include at least one uppercase letter (A-Z).');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Must include at least one lowercase letter (a-z).');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Must include at least one digit (0-9).');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push('Must include at least one special character (e.g. !@#$%^&*).');
  }
  return { valid: errors.length === 0, errors };
}

export function generateTemporaryPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*?';
  const all = upper + lower + digits + symbols;

  const chars = [
    upper[crypto.randomInt(upper.length)],
    lower[crypto.randomInt(lower.length)],
    digits[crypto.randomInt(digits.length)],
    symbols[crypto.randomInt(symbols.length)],
  ];

  while (chars.length < length) {
    chars.push(all[crypto.randomInt(all.length)]);
  }

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

// ============================================================================
// 2. HMAC-SHA256 Signed Short-Lived Challenge Tokens
// ============================================================================

export function createSignedToken(
  payload: Record<string, unknown>,
  expiresInSeconds: number
): string {
  const body = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
    iat: Math.floor(Date.now() / 1000),
  };
  const encoded = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedToken<T extends Record<string, unknown>>(
  token: string | undefined | null
): T | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T & {
      exp?: number;
    };
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

// ============================================================================
// 3. RFC 6238 TOTP 2FA & Hashed Single-Use Backup Codes
// ============================================================================

export function generateTotpSecret(byteLength = 20): string {
  const bytes = crypto.randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = '';

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32ToBuffer(base32: string): Buffer {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function computeTotpForCounter(secret: string, counter: number): string {
  const key = base32ToBuffer(secret);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter), 0);
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    1_000_000;
  return code.toString().padStart(6, '0');
}

export function verifyTotpCode(secret: string, inputCode: string, window = 1): boolean {
  const clean = inputCode.replace(/\D/g, '');
  if (clean.length !== 6 || !secret) return false;
  const currentCounter = Math.floor(Date.now() / 1000 / 30);

  for (let delta = -window; delta <= window; delta++) {
    const candidate = computeTotpForCounter(secret, currentCounter + delta);
    const a = Buffer.from(clean, 'utf8');
    const b = Buffer.from(candidate, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }
  return false;
}

export function buildOtpAuthUri(
  email: string,
  secret: string,
  issuer = 'Mkataba CLM'
): string {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(email)}`;
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

export function hashBackupCode(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(`backup:${normalized}`)
    .digest('hex');
}

export function generateBackupCodes(count = 8): { plain: string[]; hashed: string[] } {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const plain: string[] = [];
  const hashed: string[] = [];

  for (let i = 0; i < count; i++) {
    let part1 = '';
    let part2 = '';
    for (let j = 0; j < 4; j++) {
      part1 += alphabet[crypto.randomInt(alphabet.length)];
      part2 += alphabet[crypto.randomInt(alphabet.length)];
    }
    const formatted = `${part1}-${part2}`;
    plain.push(formatted);
    hashed.push(hashBackupCode(formatted));
  }

  return { plain, hashed };
}

// ============================================================================
// 4. Cookie Helpers
// ============================================================================

export function parseCookies(cookieHeader: string | undefined | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const value = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(value);
      } catch {
        result[key] = value;
      }
    }
  }
  return result;
}

export function buildCookieHeader(
  name: string,
  value: string,
  options: {
    maxAge?: number;
    httpOnly?: boolean;
    sameSite?: 'Lax' | 'Strict' | 'None';
    path?: string;
    secure?: boolean;
  } = {}
): string {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${options.path ?? '/'}`,
    `SameSite=${options.sameSite ?? 'Lax'}`,
  ];
  if (options.httpOnly !== false) parts.push('HttpOnly');
  if (options.secure ?? isProd) parts.push('Secure');
  if (typeof options.maxAge === 'number') {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`);
  }
  return parts.join('; ');
}

export function clearCookieHeader(name: string): string {
  return buildCookieHeader(name, '', { maxAge: 0 });
}

// ============================================================================
// 5. Canonical Enterprise RBAC Permission Catalog
// ============================================================================

export interface PermissionDefinition {
  key: string;
  label: string;
  description: string;
  category: 'Contracts & Lifecycle' | 'Workflows & Templates' | 'Organization & Entities' | 'Administration';
  isAdminPrivilege?: boolean;
}

export const PERMISSION_CATALOG: PermissionDefinition[] = [
  // Contracts & Lifecycle
  { key: 'contracts.read', label: 'View Contracts', description: 'Read contracts within assigned entity scope', category: 'Contracts & Lifecycle' },
  { key: 'contracts.create', label: 'Create & Upload Contracts', description: 'Initiate new agreements and upload documents', category: 'Contracts & Lifecycle' },
  { key: 'contracts.edit', label: 'Edit & Redline Contracts', description: 'Amend clauses, metadata, and draft versions', category: 'Contracts & Lifecycle' },
  { key: 'contracts.delete', label: 'Delete Contracts', description: 'Archive or remove draft/non-locked contracts', category: 'Contracts & Lifecycle' },
  { key: 'contracts.approve', label: 'Approve Workflow Stages', description: 'Approve or reject contract approval stages', category: 'Contracts & Lifecycle' },
  { key: 'contracts.execute', label: 'Execute & E-Sign', description: 'Finalize, execute, and trigger e-signatures', category: 'Contracts & Lifecycle' },
  { key: 'contracts.download', label: 'Download Contract Files', description: 'Download Word/PDF contract copies when enabled', category: 'Contracts & Lifecycle' },

  // Workflows & Templates
  { key: 'templates.manage', label: 'Manage Clause & Template Library', description: 'Create, edit, and archive reusable contract templates', category: 'Workflows & Templates' },
  { key: 'workflows.manage', label: 'Manage Approval Workflows', description: 'Build and edit multi-stage approval pipelines', category: 'Workflows & Templates' },
  { key: 'counterparties.manage', label: 'Manage Counterparties', description: 'Add, update, and govern external vendors/clients', category: 'Workflows & Templates' },

  // Organization & Entities
  { key: 'departments.manage', label: 'Manage Departments & Naming Series', description: 'Create/edit departments and contract numbering', category: 'Organization & Entities' },
  { key: 'entities.manage', label: 'Manage Operating Entities', description: 'Register and configure operating subsidiaries', category: 'Organization & Entities', isAdminPrivilege: true },

  // Administration
  { key: 'users.view', label: 'View User Directory', description: 'Browse organization members and roles', category: 'Administration' },
  { key: 'users.manage', label: 'Provision & Edit Users', description: 'Create accounts, update scopes, suspend users, revoke sessions', category: 'Administration', isAdminPrivilege: true },
  { key: 'users.reset_password', label: 'Reset User Passwords', description: 'Issue temporary passwords and force password resets', category: 'Administration', isAdminPrivilege: true },
  { key: 'roles.manage', label: 'Manage Role Profiles (CRUD)', description: 'Create, modify, and delete system role profiles', category: 'Administration', isAdminPrivilege: true },
  { key: 'settings.manage', label: 'Manage Company Security Settings', description: 'Configure 2FA policy, email invites, retention, holding profile', category: 'Administration', isAdminPrivilege: true },
  { key: 'audit.view', label: 'View Audit Trail & Compliance Logs', description: 'Inspect immutable security and contract logs', category: 'Administration' },
  { key: '*', label: 'Super Administrator (Full Access)', description: 'Unrestricted access to every module and administrative control', category: 'Administration', isAdminPrivilege: true },
];

export const ADMIN_PERMISSION_KEYS = new Set([
  '*',
  'users.manage',
  'users.reset_password',
  'roles.manage',
  'settings.manage',
  'entities.manage',
]);

export function hasPermission(permissions: string[] | undefined | null, required: string): boolean {
  if (!permissions || permissions.length === 0) return false;
  if (permissions.includes('*')) return true;
  if (permissions.includes(required)) return true;
  const prefix = required.split('.')[0];
  if (permissions.includes(`${prefix}.*`)) return true;
  return false;
}

export function isAdminPermissions(permissions: string[] | undefined | null, role?: string | null): boolean {
  if (role === 'super_admin' || role === 'admin' || role === 'group_general_counsel') {
    return true;
  }
  if (!permissions) return false;
  return permissions.some((p) => ADMIN_PERMISSION_KEYS.has(p));
}
