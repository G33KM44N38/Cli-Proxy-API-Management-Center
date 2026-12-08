import { DEFAULT_API_PORT, MANAGEMENT_API_PREFIX } from './constants';

// Tailscale traffic is already encrypted by WireGuard, so plaintext HTTP stays private.
const isTailnet = (hostname: string): boolean => {
  if (/\.ts\.net\.?$/i.test(hostname)) return true;
  const second = Number(/^100\.(\d+)\.\d+\.\d+$/.exec(hostname)?.[1] ?? -1);
  return second >= 64 && second <= 127;
};

const allowsPlaintext = (base: string): boolean => {
  try {
    const { hostname } = new URL(base);
    return (
      hostname === 'localhost' ||
      hostname === 'localhost.' ||
      hostname === '[::1]' ||
      /^127\.\d+\.\d+\.\d+$/.test(hostname) ||
      isTailnet(hostname)
    );
  } catch {
    return false;
  }
};

export const normalizeApiBase = (input: string): string => {
  let base = (input || '').trim();
  if (!base) return '';
  base = base.replace(/\/+$/i, '');
  base = base.replace(/\/v8\/management$/i, '');
  if (!/^https?:\/\//i.test(base)) {
    base = `http://${base}`;
  }
  // Management keys must not travel over plaintext connections to remote hosts.
  if (!allowsPlaintext(base)) {
    base = base.replace(/^http:/i, 'https:');
  }
  return base;
};

export const computeApiUrl = (base: string): string => {
  const normalized = normalizeApiBase(base);
  if (!normalized) return '';
  return `${normalized}${MANAGEMENT_API_PREFIX}`;
};

export const detectApiBaseFromLocation = (): string => {
  try {
    const { protocol, hostname, port } = window.location;
    const normalizedPort = port ? `:${port}` : '';
    return normalizeApiBase(`${protocol}//${hostname}${normalizedPort}`);
  } catch (error) {
    console.warn('Failed to detect api base from location, fallback to default', error);
    return normalizeApiBase(`http://localhost:${DEFAULT_API_PORT}`);
  }
};
