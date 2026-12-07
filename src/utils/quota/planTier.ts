import { normalizePlanType } from './parsers';

/**
 * Pure mapping from Codex plan tier to badge style.
 *
 * - elite   → accent chip (Pro 20x, plan=pro)
 * - premium → amber chip (Pro Lite; Antigravity ultra / xAI paid reuse this class)
 * - plain   → plain text (plus/team/free/unknown)
 */
export type CodexPlanTier = 'elite' | 'premium' | 'plain';

export const PREMIUM_CODEX_PLAN_TYPES = new Set([
  'pro',
  'prolite',
  'pro-lite',
  'pro_lite',
  'self_serve_business_prolite',
]);

// Pro 20x (plan=pro) sits one tier above premium; see .elitePlanValue in QuotaBody.module.scss.
export const ELITE_CODEX_PLAN_TYPE = 'pro';

/**
 * Order matters: 'pro' also matches PREMIUM_CODEX_PLAN_TYPES, so the elite check must come first,
 * otherwise Pro 20x silently falls back to premium. Guarded by tests/quotaPlanTier.test.ts.
 */
export function resolvePlanTier(planType: string | null | undefined): CodexPlanTier {
  const normalized = normalizePlanType(planType);
  if (!normalized) return 'plain';
  if (normalized === ELITE_CODEX_PLAN_TYPE) return 'elite';
  if (PREMIUM_CODEX_PLAN_TYPES.has(normalized)) return 'premium';
  return 'plain';
}
