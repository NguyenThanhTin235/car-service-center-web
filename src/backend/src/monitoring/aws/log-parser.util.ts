export type ParsedLogLevel = 'INFO' | 'WARN' | 'ERROR' | 'UNKNOWN';

export interface ParsedLogEvent {
  eventId: string;
  timestamp: string;
  logStreamName: string;
  level: ParsedLogLevel;
  service: string;
  requestId?: string;
  message: string;
  rawLine: string;
}

export function maskSensitiveLogText(text: string): string {
  if (!text) return '';
  return text
    .replace(/Bearer\s+[A-Za-z0-9\-_.]+/gi, 'Bearer [JWT_REDACTED]')
    .replace(/\beyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\b/g, '[JWT_REDACTED]')
    .replace(/("(?:password|password_hash|otp|token|secret|apiKey|authorization|cookie)"\s*:\s*)"[^"]*"/gi, '$1"[REDACTED]"')
    .replace(/(password|token|secret|apikey|x-secret-key)=([^&\s]+)/gi, '$1=[REDACTED]');
}

function normalizeLevel(raw: unknown): ParsedLogLevel {
  const s = String(raw || '').toUpperCase();
  if (s.includes('ERROR') || s.includes('ERR') || s.includes('FATAL') || s.includes('CRIT')) {
    return 'ERROR';
  }
  if (s.includes('WARN')) return 'WARN';
  if (s.includes('INFO') || s.includes('DEBUG') || s.includes('HTTP')) return 'INFO';
  return 'UNKNOWN';
}

export function parseCloudWatchLogLine(params: {
  eventId: string;
  timestampMs: number;
  logStreamName: string;
  rawMessage: string;
}): ParsedLogEvent {
  const trimmed = (params.rawMessage || '').trim();
  const maskedRaw = maskSensitiveLogText(trimmed);
  const isoTs = new Date(params.timestampMs).toISOString();

  // 1. Try Winston JSON format (production backend)
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const level = normalizeLevel(parsed.level);
      const msg = maskSensitiveLogText(String(parsed.message || maskedRaw));
      return {
        eventId: params.eventId,
        timestamp: typeof parsed.timestamp === 'string' ? parsed.timestamp : isoTs,
        logStreamName: params.logStreamName,
        level,
        service: String(parsed.service || parsed.channel || 'backend'),
        requestId: typeof parsed.requestId === 'string' ? parsed.requestId : undefined,
        message: msg,
        rawLine: maskedRaw,
      };
    } catch {
      // Fall through to plain-text parser
    }
  }

  // 2. Nginx Error format: YYYY/MM/DD HH:MM:SS [error] ...
  const nginxErrMatch = maskedRaw.match(/\[(emerg|alert|crit|error|warn|notice|info)\]/i);
  if (nginxErrMatch) {
    return {
      eventId: params.eventId,
      timestamp: isoTs,
      logStreamName: params.logStreamName,
      level: normalizeLevel(nginxErrMatch[1]),
      service: 'nginx',
      message: maskedRaw,
      rawLine: maskedRaw,
    };
  }

  // 3. Nginx Access CLF format: "... " 500 123 ...
  const httpStatusMatch = maskedRaw.match(/"\s+(\d{3})\s+\d+/);
  if (httpStatusMatch) {
    const code = Number(httpStatusMatch[1]);
    const level: ParsedLogLevel = code >= 500 ? 'ERROR' : code >= 400 ? 'WARN' : 'INFO';
    return {
      eventId: params.eventId,
      timestamp: isoTs,
      logStreamName: params.logStreamName,
      level,
      service: 'nginx',
      message: maskedRaw,
      rawLine: maskedRaw,
    };
  }

  // 4. Plain-text fallback (Next.js, Redis, stdout)
  const inferredLevel: ParsedLogLevel = /\b(error|exception|failed|fatal)\b/i.test(maskedRaw)
    ? 'ERROR'
    : /\b(warn|warning|degraded|retry)\b/i.test(maskedRaw)
      ? 'WARN'
      : 'INFO';

  const serviceFromStream = params.logStreamName.includes('customer')
    ? 'customer-web'
    : params.logStreamName.includes('internal')
      ? 'internal-web'
      : params.logStreamName.includes('redis')
        ? 'redis'
        : params.logStreamName.includes('nginx')
          ? 'nginx'
          : 'app';

  return {
    eventId: params.eventId,
    timestamp: isoTs,
    logStreamName: params.logStreamName,
    level: inferredLevel,
    service: serviceFromStream,
    message: maskedRaw,
    rawLine: maskedRaw,
  };
}
