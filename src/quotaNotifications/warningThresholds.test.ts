import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_WARNING_THRESHOLD_PERCENT,
  getWarningThresholds,
  isAboveWarningThreshold,
  resetWarningThresholds,
  setAllWarningThresholds,
  setWarningThreshold,
} from './warningThresholds'

describe('warning thresholds', () => {
  beforeEach(() => {
    resetWarningThresholds()
  })

  it('defaults every dimension to 80%', () => {
    const thresholds = getWarningThresholds()
    expect(thresholds.vcpu).toBe(DEFAULT_WARNING_THRESHOLD_PERCENT)
    expect(thresholds.memoryGiB).toBe(80)
    expect(thresholds.gpuH100).toBe(80)
  })

  it('persists per-dimension overrides', () => {
    setWarningThreshold('vcpu', 70)
    expect(getWarningThresholds().vcpu).toBe(70)
    expect(getWarningThresholds().memoryGiB).toBe(80)
  })

  it('applies a bulk percent and clamps invalid values', () => {
    setAllWarningThresholds(150)
    expect(getWarningThresholds().vcpu).toBe(99)
    setAllWarningThresholds(0)
    expect(getWarningThresholds().publicIps).toBe(1)
  })

  it('detects usage above the configured warning threshold', () => {
    expect(isAboveWarningThreshold(80, 100, 80)).toBe(true)
    expect(isAboveWarningThreshold(79, 100, 80)).toBe(false)
    expect(isAboveWarningThreshold(100, 100, 80)).toBe(false)
  })
})
