import { describe, expect, it } from 'vitest'
import {
  getQuotaDimensionState,
  getQuotaPercent,
  getQuotaThresholdTone,
} from './thresholds'
import {
  QUOTA_DOMAINS,
  QUOTA_DIMENSION_IDS,
  createEmptyQuotaLimits,
  remainingQuota,
  totalGpuLimit,
  totalGpuUsed,
} from './demoData'

describe('quota dimension states', () => {
  it('marks zero-default when limit and used are 0', () => {
    expect(getQuotaDimensionState(0, 0)).toBe('zero-default')
  })

  it('marks over-limit when used exceeds a positive limit', () => {
    expect(getQuotaDimensionState(12, 8)).toBe('over-limit')
  })

  it('uses warning and danger tones for near-capacity usage', () => {
    expect(getQuotaThresholdTone(76, 100)).toBe('warning')
    expect(getQuotaThresholdTone(95, 100)).toBe('danger')
    expect(getQuotaPercent(52, 64)).toBe(81)
  })
})

describe('quota taxonomy', () => {
  it('defines six domains covering all dimensions', () => {
    expect(QUOTA_DOMAINS).toHaveLength(6)
    const covered = QUOTA_DOMAINS.flatMap((domain) => domain.dimensions)
    expect(new Set(covered).size).toBe(QUOTA_DIMENSION_IDS.length)
    expect(covered).toHaveLength(QUOTA_DIMENSION_IDS.length)
  })

  it('computes remaining quota without going negative', () => {
    const used = createEmptyQuotaLimits()
    used.vcpu = 60
    used.gpuH100 = 2
    const limits = createEmptyQuotaLimits()
    limits.vcpu = 64
    limits.gpuH100 = 2
    const remaining = remainingQuota(used, limits)
    expect(remaining.vcpu).toBe(4)
    expect(remaining.gpuH100).toBe(0)
  })

  it('sums GPU types for compact table columns', () => {
    expect(totalGpuUsed({ gpuH100: 2, gpuA100: 1 })).toBe(3)
    expect(totalGpuLimit({ gpuH100: 2, gpuA100: 2 })).toBe(4)
  })
})
