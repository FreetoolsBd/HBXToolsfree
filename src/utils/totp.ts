export interface ParsedTwoFactorEntry {
  serial: number;
  rawLine: string;
  secret: string | null;
  label: string | null;
  digits: number;
  period: number;
  algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512';
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function normalizeBase32(input: string): string {
  return input.toUpperCase().replace(/[\s\-=]+/g, '');
}

export function isValidBase32Secret(input: string): boolean {
  const clean = normalizeBase32(input);
  if (clean.length < 8) return false;
  for (let i = 0; i < clean.length; i += 1) {
    if (BASE32_ALPHABET.indexOf(clean[i]) === -1) {
      return false;
    }
  }
  return true;
}

export function decodeBase32(input: string): Uint8Array {
  const clean = normalizeBase32(input);
  const bytes: number[] = [];
  let bits = 0;
  let value = 0;

  for (let i = 0; i < clean.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) {
      throw new Error('Invalid Base32 character');
    }
    value = (value << 5) | idx;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new Uint8Array(bytes);
}

export function parseTwoFactorLine(line: string, serial: number): ParsedTwoFactorEntry {
  const trimmed = line.trim();

  // 1. otpauth://totp/... URI support
  if (trimmed.toLowerCase().startsWith('otpauth://')) {
    try {
      const url = new URL(trimmed);
      const secretParam = url.searchParams.get('secret') ?? '';
      const digitsParam = Number.parseInt(url.searchParams.get('digits') ?? '6', 10);
      const periodParam = Number.parseInt(url.searchParams.get('period') ?? '30', 10);
      const algParam = (url.searchParams.get('algorithm') ?? 'SHA1').toUpperCase();

      let algorithm: 'SHA-1' | 'SHA-256' | 'SHA-512' = 'SHA-1';
      if (algParam === 'SHA256' || algParam === 'SHA-256') algorithm = 'SHA-256';
      if (algParam === 'SHA512' || algParam === 'SHA-512') algorithm = 'SHA-512';

      const pathLabel = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
      const issuer = url.searchParams.get('issuer');
      const label = pathLabel || issuer || null;

      if (isValidBase32Secret(secretParam)) {
        return {
          serial,
          rawLine: line,
          secret: normalizeBase32(secretParam),
          label,
          digits: Number.isFinite(digitsParam) && digitsParam >= 6 && digitsParam <= 8 ? digitsParam : 6,
          period: Number.isFinite(periodParam) && periodParam >= 10 && periodParam <= 120 ? periodParam : 30,
          algorithm,
        };
      }
    } catch {
      // Fall through to invalid
    }
    return {
      serial,
      rawLine: line,
      secret: null,
      label: null,
      digits: 6,
      period: 30,
      algorithm: 'SHA-1',
    };
  }

  // 2. Direct Base32 secret (including spaced keys like "JBSW Y3DP EHPK 3PXP")
  if (isValidBase32Secret(trimmed)) {
    return {
      serial,
      rawLine: line,
      secret: normalizeBase32(trimmed),
      label: null,
      digits: 6,
      period: 30,
      algorithm: 'SHA-1',
    };
  }

  // 3. Delimited account lines (e.g. username:password:SECRET or user|SECRET)
  const segments = trimmed.split(/[:|\t,;]+/).map((s) => s.trim()).filter(Boolean);
  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const candidate = segments[i];
    if (normalizeBase32(candidate).length >= 16 && isValidBase32Secret(candidate)) {
      const label = segments.length > 1 && i > 0 ? segments[0] : null;
      return {
        serial,
        rawLine: line,
        secret: normalizeBase32(candidate),
        label,
        digits: 6,
        period: 30,
        algorithm: 'SHA-1',
      };
    }
  }

  return {
    serial,
    rawLine: line,
    secret: null,
    label: null,
    digits: 6,
    period: 30,
    algorithm: 'SHA-1',
  };
}

export async function generateTotpCode(
  secret: string,
  timestampMs: number,
  options: { digits?: number; period?: number; algorithm?: 'SHA-1' | 'SHA-256' | 'SHA-512' } = {}
): Promise<string> {
  const digits = options.digits ?? 6;
  const period = options.period ?? 30;
  const algorithm = options.algorithm ?? 'SHA-1';

  const keyBytes = decodeBase32(secret);
  const counter = Math.floor(timestampMs / 1000 / period);

  const counterBuffer = new ArrayBuffer(8);
  const view = new DataView(counterBuffer);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  view.setUint32(0, high, false);
  view.setUint32(4, low, false);

  const keyData = new Uint8Array(keyBytes).buffer;
  const cryptoKey = await window.crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: { name: algorithm } },
    false,
    ['sign']
  );

  const signature = await window.crypto.subtle.sign('HMAC', cryptoKey, counterBuffer);
  const hmac = new Uint8Array(signature);

  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const mod = 10 ** digits;
  const code = (binary % mod).toString().padStart(digits, '0');
  return code;
}

export function formatTotpCode(code: string): string {
  if (code.length === 6) {
    return `${code.slice(0, 3)} ${code.slice(3)}`;
  }
  if (code.length === 8) {
    return `${code.slice(0, 4)} ${code.slice(4)}`;
  }
  return code;
}
