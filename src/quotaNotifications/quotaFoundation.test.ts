import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_FLAVOR_OPTIONS } from './demoData'
import {
  checkQuotaDeltaFits,
  explainQuotaFailures,
  flavorDelta,
  listQuotaAuditEvents,
  listQuotaRequests,
  maxAssignableProjectLimit,
  resetQuotaFoundationStore,
  resolveQuotaIncreaseRequest,
  submitQuotaIncreaseRequest,
  updateProjectQuotaLimit,
} from './quotaFoundation'

describe('quota foundation', () => {
  beforeEach(() => {
    resetQuotaFoundationStore()
  })

  it('blocks flavors that exceed project remaining quota', () => {
    const huge = checkQuotaDeltaFits('project_ml-project', flavorDelta(DEMO_FLAVOR_OPTIONS[3]))
    expect(huge.ok).toBe(false)
    if (!huge.ok) {
      expect(explainQuotaFailures(huge.failures)).toMatch(/vCPU|GPU|Memory/i)
    }
  })

  it('allows a small flavor within ml-project remaining quota', () => {
    const small = checkQuotaDeltaFits('project_ml-project', flavorDelta(DEMO_FLAVOR_OPTIONS[0]))
    expect(small.ok).toBe(true)
  })

  it('enforces parent limit when editing nested project limits', () => {
    const maxVcpu = maxAssignableProjectLimit('project_edge-inference', 'vcpu')
    expect(maxVcpu).toBe(24)
    const tooHigh = updateProjectQuotaLimit('project_edge-inference', 'vcpu', 100)
    expect(tooHigh.ok).toBe(false)
    const ok = updateProjectQuotaLimit('project_edge-inference', 'vcpu', 4)
    expect(ok.ok).toBe(true)
  })

  it('allows lowering a limit below current usage without deleting resources', () => {
    const result = updateProjectQuotaLimit('project_ml-project', 'vcpu', 10)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.project.limits.vcpu).toBe(10)
      expect(result.project.used.vcpu).toBe(14)
    }
    expect(listQuotaAuditEvents()[0]?.detail).toMatch(/below current usage/i)
  })

  it('submits and approves increase requests with audit trail', () => {
    const created = submitQuotaIncreaseRequest({
      tenantName: 'North Summit Bank',
      projectName: 'ml-project',
      requestedBy: 'Jordan Lee',
      summary: '+8 vCPU',
      deltas: { vcpu: 8 },
      baselines: { vcpu: 64 },
    })
    expect(listQuotaRequests('pending').some((item) => item.id === created.id)).toBe(true)

    const approved = resolveQuotaIncreaseRequest(created.id, 'approved')
    expect(approved?.status).toBe('approved')
    expect(listQuotaRequests('pending').some((item) => item.id === created.id)).toBe(false)
    expect(listQuotaAuditEvents().some((event) => event.action === 'Quota change approved')).toBe(
      true,
    )
  })

  it('includes decrease requests and applies negative deltas on approve', () => {
    const created = submitQuotaIncreaseRequest({
      tenantName: 'North Summit Bank',
      requestedBy: 'Jordan Lee',
      summary: '−40 GiB Memory',
      deltas: { memoryGiB: -40 },
      baselines: { memoryGiB: 100 },
    })
    expect(listQuotaRequests('pending').some((item) => item.id === created.id)).toBe(true)
    expect(created.deltas.memoryGiB).toBe(-40)

    const approved = resolveQuotaIncreaseRequest(created.id, 'approved')
    expect(approved?.status).toBe('approved')
  })
})
