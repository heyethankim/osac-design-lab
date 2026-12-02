/** Competitor-aligned usage thresholds for quota progress meters. */
export type QuotaThresholdTone = 'default' | 'warning' | 'danger'

/** Explicit UI states for the Quota Dimension component (Phase 1). */
export type QuotaDimensionState =
  | 'zero-default'
  | 'over-limit'
  | 'danger'
  | 'warning'
  | 'healthy'

export function getQuotaPercent(used: number, limit: number): number {
  if (limit <= 0) {
    return used > 0 ? 100 : 0
  }
  return Math.min(100, Math.round((used / limit) * 100))
}

/** 0–74 default · 75–89 warning · 90–100 danger */
export function getQuotaThresholdTone(used: number, limit: number): QuotaThresholdTone {
  if (limit <= 0) {
    return used > 0 ? 'danger' : 'default'
  }
  const percent = getQuotaPercent(used, limit)
  if (used > limit || percent >= 90) {
    return 'danger'
  }
  if (percent >= 75) {
    return 'warning'
  }
  return 'default'
}

export function getQuotaDimensionState(used: number, limit: number): QuotaDimensionState {
  if (limit <= 0 && used <= 0) {
    return 'zero-default'
  }
  if (limit > 0 && used > limit) {
    return 'over-limit'
  }
  if (limit <= 0 && used > 0) {
    return 'over-limit'
  }
  const tone = getQuotaThresholdTone(used, limit)
  if (tone === 'danger') {
    return 'danger'
  }
  if (tone === 'warning') {
    return 'warning'
  }
  return 'healthy'
}

export function toProgressVariant(
  tone: QuotaThresholdTone,
): 'warning' | 'danger' | undefined {
  if (tone === 'default') {
    return undefined
  }
  return tone
}

export function dimensionStateToProgressVariant(
  state: QuotaDimensionState,
): 'warning' | 'danger' | undefined {
  if (state === 'over-limit' || state === 'danger') {
    return 'danger'
  }
  if (state === 'warning') {
    return 'warning'
  }
  return undefined
}
