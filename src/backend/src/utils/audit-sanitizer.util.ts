const SENSITIVE_KEY_PATTERNS = [
  'password',
  'password_hash',
  'newpassword',
  'oldpassword',
  'confirmpassword',
  'otp',
  'otp_hash',
  'token',
  'accesstoken',
  'refreshtoken',
  'jwt',
  'secret',
  'apikey',
  'authorization',
  'cookie',
  'creditcard',
  'cvv',
  'signature',
  'payment_payload',
];

const MAX_DEPTH = 5;
const DEFAULT_MAX_BYTES = 16384;

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[^a-z0-9_]/g, '');
  return SENSITIVE_KEY_PATTERNS.some((pattern) => {
    const cleanPattern = pattern.toLowerCase();
    return normalized === cleanPattern || normalized.includes(cleanPattern);
  });
}

function sanitizeValue(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
    return value;
  }
  if (typeof value === 'bigint') {
    return value.toString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  // Handle Prisma Decimal-like objects safely
  if (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { toNumber?: unknown }).toNumber === 'function' &&
    typeof (value as { toFixed?: unknown }).toFixed === 'function'
  ) {
    return Number((value as { toNumber: () => number }).toNumber());
  }

  if (depth >= MAX_DEPTH) {
    return '[MAX_DEPTH]';
  }

  if (typeof value === 'object') {
    if (seen.has(value as object)) {
      return '[CIRCULAR]';
    }
    seen.add(value as object);

    if (Array.isArray(value)) {
      const sliced = value.slice(0, 50).map((item) => sanitizeValue(item, depth + 1, seen));
      if (value.length > 50) {
        sliced.push(`[+${value.length - 50} more items]`);
      }
      return sliced;
    }

    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (isSensitiveKey(k)) {
        result[k] = '[REDACTED]';
      } else {
        result[k] = sanitizeValue(v, depth + 1, seen);
      }
    }
    return result;
  }

  return String(value);
}

export function stripControlChars(input: string): string {
  return Array.from(input, (ch) => {
    const code = ch.charCodeAt(0);
    return code <= 0x1f || code === 0x7f ? ' ' : ch;
  }).join('');
}

export function sanitizeHeaderText(input: string | null | undefined, maxLen = 500): string {
  if (!input || typeof input !== 'string') return '';
  return stripControlChars(input)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeAuditPayload(
  data: unknown,
  maxBytes: number = DEFAULT_MAX_BYTES
): unknown {
  if (data === null || data === undefined) return null;
  const sanitized = sanitizeValue(data, 0, new WeakSet<object>());
  try {
    const serialized = JSON.stringify(sanitized);
    if (serialized && Buffer.byteLength(serialized, 'utf8') > maxBytes) {
      return {
        _truncated: true,
        _originalBytes: Buffer.byteLength(serialized, 'utf8'),
        preview: serialized.slice(0, Math.min(1000, maxBytes - 128)),
      };
    }
    return sanitized;
  } catch {
    return { _unserializable: true };
  }
}

export function computeAuditDiff(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
  allowlist?: string[]
): { before: Record<string, unknown> | null; after: Record<string, unknown> | null } {
  const cleanBefore = (before ? sanitizeValue(before, 0, new WeakSet()) : null) as Record<
    string,
    unknown
  > | null;
  const cleanAfter = (after ? sanitizeValue(after, 0, new WeakSet()) : null) as Record<
    string,
    unknown
  > | null;

  if (!cleanBefore && !cleanAfter) return { before: null, after: null };
  if (!cleanBefore) {
    const picked = allowlist ? pickKeys(cleanAfter!, allowlist) : cleanAfter;
    return { before: null, after: picked };
  }
  if (!cleanAfter) {
    const picked = allowlist ? pickKeys(cleanBefore, allowlist) : cleanBefore;
    return { before: picked, after: null };
  }

  const keys = allowlist
    ? allowlist
    : Array.from(new Set([...Object.keys(cleanBefore), ...Object.keys(cleanAfter)]));

  const diffBefore: Record<string, unknown> = {};
  const diffAfter: Record<string, unknown> = {};
  const identityKeys = new Set(['id', 'code', 'status']);

  for (const key of keys) {
    const prevVal = cleanBefore[key];
    const nextVal = cleanAfter[key];
    const changed = JSON.stringify(prevVal) !== JSON.stringify(nextVal);
    if (changed || (identityKeys.has(key) && (prevVal !== undefined || nextVal !== undefined))) {
      if (prevVal !== undefined) diffBefore[key] = prevVal;
      if (nextVal !== undefined) diffAfter[key] = nextVal;
    }
  }

  return {
    before: Object.keys(diffBefore).length > 0 ? diffBefore : null,
    after: Object.keys(diffAfter).length > 0 ? diffAfter : null,
  };
}

function pickKeys(
  obj: Record<string, unknown>,
  allowlist: string[]
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of allowlist) {
    if (obj[key] !== undefined) out[key] = obj[key];
  }
  return out;
}

export function neutralizeFormulaString(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = value instanceof Date ? value.toISOString() : String(value);
  str = str.replace(/\0/g, '').replace(/[\r\n]+/g, ' ');
  // Neutralize spreadsheet formula and LibreOffice DDE prefixes (=CMD(...), +..., -..., @..., |..., etc.)
  if (/^[=+\-@|\t\r]/.test(str.trimStart())) {
    str = `'${str}`;
  }
  return str;
}

export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '""';
  const str = neutralizeFormulaString(value);
  return `"${str.replace(/"/g, '""')}"`;
}
