type ExportRecord = Record<string, unknown>;

function normalizedKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function maskPhone(value: unknown): unknown {
  if (value === null || value === undefined || value === '') return value;
  const text = String(value);
  if (text.length <= 7) return '*'.repeat(text.length);
  return `${text.slice(0, 4)}***${text.slice(-3)}`;
}

function maskEmail(value: unknown): unknown {
  if (value === null || value === undefined || value === '') return value;
  const text = String(value);
  const atIndex = text.lastIndexOf('@');
  if (atIndex < 0) return `${text.slice(0, 1)}***`;
  const localPart = text.slice(0, atIndex);
  const domain = text.slice(atIndex + 1);
  return `${localPart.slice(0, 1)}***@${domain}`;
}

function maskLicensePlate(value: unknown): unknown {
  if (value === null || value === undefined || value === '') return value;
  const text = String(value);
  const separatorIndex = text.search(/[-\s]/);
  if (separatorIndex >= 0) return `${text.slice(0, separatorIndex + 1)}***${text.slice(-2)}`;
  if (text.length <= 5) return '*'.repeat(text.length);
  return `${text.slice(0, 3)}***${text.slice(-2)}`;
}

function maskValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(maskValue);
  if (!value || typeof value !== 'object' || value instanceof Date) return value;

  const masked: ExportRecord = {};
  for (const [key, entry] of Object.entries(value as ExportRecord)) {
    const normalized = normalizedKey(key);
    if (normalized.includes('email')) masked[key] = maskEmail(entry);
    else if (normalized.includes('phone') || normalized.includes('mobile')) masked[key] = maskPhone(entry);
    else if (normalized.includes('licenseplate') || normalized === 'platenumber' || normalized === 'plate') {
      masked[key] = maskLicensePlate(entry);
    } else masked[key] = maskValue(entry);
  }
  return masked;
}

/** Mask direct and nested PII fields in export rows unless the actor has the explicit export grant. */
export function maskExportRows<T extends ExportRecord>(rows: T[], actorPermissions: readonly string[] = []): T[] {
  if (actorPermissions.includes('pii.export')) return rows;
  return rows.map((row) => maskValue(row) as T);
}
