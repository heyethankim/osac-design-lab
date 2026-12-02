/**
 * Tenant Admin warning thresholds (% of limit) that trigger quota.threshold_warning.
 * Default is 80% across dimensions; per-dimension overrides persist locally.
 */

import {
  QUOTA_DIMENSION_IDS,
  type QuotaDimensionId,
} from './demoData'
import { storageClearKey, storageGet, storageSet } from './demoStorage'

const STORAGE_KEY = 'osac.quota.warningThresholds.v1'
export const DEFAULT_WARNING_THRESHOLD_PERCENT = 80

export type WarningThresholdMap = Record<QuotaDimensionId, number>

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_WARNING_THRESHOLD_PERCENT
  }
  return Math.min(99, Math.max(1, Math.round(value)))
}

export function createDefaultWarningThresholds(
  fill = DEFAULT_WARNING_THRESHOLD_PERCENT,
): WarningThresholdMap {
  return Object.fromEntries(
    QUOTA_DIMENSION_IDS.map((id) => [id, fill]),
  ) as WarningThresholdMap
}

function readStore(): WarningThresholdMap | null {
  try {
    const raw = storageGet(STORAGE_KEY)
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw) as Partial<WarningThresholdMap>
    const next = createDefaultWarningThresholds()
    for (const id of QUOTA_DIMENSION_IDS) {
      if (typeof parsed[id] === 'number') {
        next[id] = clampPercent(parsed[id]!)
      }
    }
    return next
  } catch {
    return null
  }
}

export function getWarningThresholds(): WarningThresholdMap {
  return readStore() ?? createDefaultWarningThresholds()
}

export function setWarningThreshold(
  dimensionId: QuotaDimensionId,
  percent: number,
): WarningThresholdMap {
  const next = { ...getWarningThresholds(), [dimensionId]: clampPercent(percent) }
  storageSet(STORAGE_KEY, JSON.stringify(next))
  return next
}

export function setAllWarningThresholds(percent: number): WarningThresholdMap {
  const next = createDefaultWarningThresholds(clampPercent(percent))
  storageSet(STORAGE_KEY, JSON.stringify(next))
  return next
}

export function resetWarningThresholds(): WarningThresholdMap {
  storageClearKey(STORAGE_KEY)
  return createDefaultWarningThresholds()
}

/** True when used/limit crosses the configured warning threshold (but is not exhausted). */
export function isAboveWarningThreshold(
  used: number,
  limit: number,
  thresholdPercent: number,
): boolean {
  if (limit <= 0) {
    return false
  }
  const percent = Math.round((used / limit) * 100)
  return percent >= thresholdPercent && used < limit
}
