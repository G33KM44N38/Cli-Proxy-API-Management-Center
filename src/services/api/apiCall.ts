/**
 * Generic API call helper (proxied via management API).
 */

import type { AxiosRequestConfig } from 'axios';
import { apiClient } from './client';
import { isRecord } from '@/utils/helpers';

export interface ApiCallRequest {
  authIndex?: string;
  proxy_url?: string;
  method: string;
  url: string;
  header?: Record<string, string>;
  data?: string;
}

export interface ApiCallResult<T = unknown> {
  statusCode: number;
  header: Record<string, string[]>;
  bodyText: string;
  body: T | null;
}

const normalizeBody = (input: unknown): { bodyText: string; body: unknown | null } => {
  if (input === undefined || input === null) {
    return { bodyText: '', body: null };
  }

  if (typeof input === 'string') {
    const text = input;
    const trimmed = text.trim();
    if (!trimmed) {
      return { bodyText: text, body: null };
    }
    try {
      return { bodyText: text, body: JSON.parse(trimmed) };
    } catch {
      return { bodyText: text, body: text };
    }
  }

  try {
    return { bodyText: JSON.stringify(input), body: input };
  } catch {
    return { bodyText: String(input), body: input };
  }
};

export const getApiCallErrorMessage = (result: ApiCallResult): string => {
  const status = result.statusCode;
  const body = result.body;
  const bodyText = result.bodyText;
  let message = '';

  if (isRecord(body)) {
    const errorValue = body.error;
    if (isRecord(errorValue) && typeof errorValue.message === 'string') {
      message = errorValue.message;
    } else if (typeof errorValue === 'string') {
      message = errorValue;
    }
    if (!message && typeof body.message === 'string') {
      message = body.message;
    }
  } else if (typeof body === 'string') {
    message = body;
  }

  if (!message && bodyText) {
    message = bodyText;
  }

  if (status && message) return `${status} ${message}`.trim();
  if (status) return `HTTP ${status}`;
  return message || 'Request failed';
};

/**
 * Anthropic's OAuth account endpoints (usage, profile) rate limit after about three calls
 * in quick succession and then refuse every call for a few minutes. Several cards and pages
 * read them for the same account, so GET reads are shared: concurrent calls reuse one
 * request, a success is reused briefly, and a 429 blocks further calls until it expires.
 */
const SHARED_READ_HOST = 'https://api.anthropic.com/api/oauth/';
const SHARED_READ_TTL_MS = 60_000;
const RATE_LIMIT_FALLBACK_MS = 180_000;

type SharedRead = { promise: Promise<ApiCallResult>; expiresAt: number };
const sharedReads = new Map<string, SharedRead>();

const retryAfterMs = (result: ApiCallResult): number => {
  const value = Number(result.header?.['Retry-After']?.[0] ?? result.header?.['retry-after']?.[0]);
  return Number.isFinite(value) && value > 0 ? value * 1000 : RATE_LIMIT_FALLBACK_MS;
};

const sharedReadKey = (payload: ApiCallRequest): string | null =>
  payload.method.toUpperCase() === 'GET' && payload.url.startsWith(SHARED_READ_HOST)
    ? JSON.stringify([payload.authIndex ?? '', payload.url])
    : null;

/** Test hook: forget shared reads between cases. */
export const clearSharedApiReads = () => sharedReads.clear();

const sendApiCall = async (
  payload: ApiCallRequest,
  config?: AxiosRequestConfig
): Promise<ApiCallResult> => {
  const response = await apiClient.post<Record<string, unknown>>(
    '/requests/api-call',
    payload,
    config
  );
  const statusCode = Number(response?.status_code ?? 0);
  const header = (response?.header ?? {}) as Record<string, string[]>;
  const { bodyText, body } = normalizeBody(response?.body);

  return {
    statusCode,
    header,
    bodyText,
    body,
  };
};

export const apiCallApi = {
  request: (payload: ApiCallRequest, config?: AxiosRequestConfig): Promise<ApiCallResult> => {
    const key = sharedReadKey(payload);
    if (!key) return sendApiCall(payload, config);
    const now = Date.now();
    const cached = sharedReads.get(key);
    if (cached && cached.expiresAt > now) return cached.promise;

    const entry: SharedRead = { promise: sendApiCall(payload, config), expiresAt: Infinity };
    sharedReads.set(key, entry);
    entry.promise.then(
      (result) => {
        if (result.statusCode === 429) entry.expiresAt = Date.now() + retryAfterMs(result);
        else if (result.statusCode >= 200 && result.statusCode < 300)
          entry.expiresAt = Date.now() + SHARED_READ_TTL_MS;
        else sharedReads.delete(key);
      },
      () => sharedReads.delete(key)
    );
    return entry.promise;
  },
};
