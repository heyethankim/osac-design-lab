/**
 * Quota Foundation prototype — requests, audit, mutable project limits,
 * and hierarchical fit checks (project → parents → tenant).
 * Local only — not a real backend.
 */

import {
  DEMO_NESTED_PROJECT_NAME,
  DEMO_TENANT_PROJECT_NAME,
  getTenantProjectById,
  isTenantRootProject,
  type TenantProject,
} from '../tenantAdmin/projects'
import { storageClearKey, storageGet, storageSet } from './demoStorage'
import {
  PLATFORM_DEFAULT_LIMITS,
  PROJECT_QUOTA_ROWS,
  QUOTA_DIMENSION_IDS,
  QUOTA_PROFILES,
  TENANT_QUOTA_ALLOCATIONS,
  TENANT_VIEW_LIMITS,
  TENANT_VIEW_USED,
  createEmptyQuotaLimits,
  formatQuotaQuantity,
  formatSignedQuotaDelta,
  getQuotaDimension,
  remainingQuota,
  type FlavorOption,
  type ProjectQuotaRow,
  type QuotaDimensionId,
  type QuotaLimits,
  type QuotaProfile,
  type QuotaProfileId,
} from './demoData'

export type QuotaRequestStatus = 'pending' | 'approved' | 'denied'

/** Quota change request (increase or decrease). Name kept for storage compatibility. */
export type QuotaIncreaseRequest = {
  id: string
  tenantName: string
  projectName?: string
  requestedBy: string
  /** Human-readable summary for tables. */
  summary: string
  /** Signed deltas — positive = increase, negative = decrease. */
  deltas: Partial<QuotaLimits>
  /** Snapshot of the tenant limit(s) at request time for before/after review. */
  baselines?: Partial<QuotaLimits>
  status: QuotaRequestStatus
  createdAt: string
  resolvedAt?: string
  resolvedBy?: string
}

export type QuotaAuditEvent = {
  id: string
  at: string
  actor: string
  action: string
  detail: string
}

export type QuotaFitFailure = {
  scope: 'project' | 'parent' | 'tenant'
  scopeName: string
  dimension: QuotaDimensionId
  needed: number
  remaining: number
}

const PROJECTS_KEY = 'osac.quota.projects.v2'
const REQUESTS_KEY = 'osac.quota.requests.v5'
const AUDIT_KEY = 'osac.quota.audit.v1'
const TENANT_LIMITS_KEY = 'osac.quota.tenantLimits.v2'
const PROFILES_KEY = 'osac.quota.profiles.v1'
const PLATFORM_DEFAULTS_KEY = 'osac.quota.platformDefaults.v1'

/** Same hierarchy as Tenant Admin Projects & teams (minus the Root container). */
const DEMO_PROJECTS: ProjectQuotaRow[] = PROJECT_QUOTA_ROWS.map((row) => ({ ...row }))

const DEMO_REQUESTS: QuotaIncreaseRequest[] = [
  {
    id: 'req-vcpu',
    tenantName: 'North Summit Bank',
    requestedBy: 'Jordan Lee (Tenant Admin)',
    summary: '+20 cores vCPUs',
    deltas: { vcpu: 20 },
    baselines: { vcpu: 50 },
    status: 'pending',
    createdAt: '2026-12-02T14:10:00Z',
  },
  {
    id: 'req-memory-decrease',
    tenantName: 'North Summit Bank',
    requestedBy: 'Jordan Lee (Tenant Admin)',
    summary: '−40 GiB Memory',
    deltas: { memoryGiB: -40 },
    baselines: { memoryGiB: 100 },
    status: 'pending',
    createdAt: '2026-12-02T14:00:00Z',
  },
  {
    id: 'req-gpu-h100',
    tenantName: 'North Summit Bank',
    requestedBy: 'Jordan Lee (Tenant Admin)',
    summary: '+2 GPUs GPU (H100)',
    deltas: { gpuH100: 2 },
    baselines: { gpuH100: 2 },
    status: 'pending',
    createdAt: '2026-12-02T13:40:00Z',
  },
  {
    id: 'req-harbor-mem',
    tenantName: 'Harborline Capital',
    requestedBy: 'Sam Ortiz (Tenant Admin)',
    summary: '+64 GiB Memory',
    deltas: { memoryGiB: 64 },
    baselines: { memoryGiB: 64 },
    status: 'pending',
    createdAt: '2026-12-01T19:40:00Z',
  },
  {
    id: 'req-public-ips',
    tenantName: 'North Summit Bank',
    requestedBy: 'Jordan Lee (Tenant Admin)',
    summary: '+5 IPs Public IPs',
    deltas: { publicIps: 5 },
    baselines: { publicIps: 16 },
    status: 'approved',
    createdAt: '2026-11-28T11:00:00Z',
    resolvedAt: '2026-11-28T15:20:00Z',
    resolvedBy: 'Alex Johnson',
  },
]

const DEMO_AUDIT: QuotaAuditEvent[] = [
  {
    id: 'audit-lower-perf',
    at: '2026-11-28T16:00:00Z',
    actor: 'Alex Johnson',
    action: 'Tenant limit reduced',
    detail:
      'North Summit Bank performance storage 16 → 8 GiB. Existing volumes kept; new performance volumes blocked.',
  },
  {
    id: 'audit-apply-medium',
    at: '2026-11-20T11:30:00Z',
    actor: 'Alex Johnson',
    action: 'Profile applied',
    detail: 'Medium profile applied to Harborline Capital.',
  },
  {
    id: 'audit-project-split',
    at: '2026-11-18T09:15:00Z',
    actor: 'Jordan Lee',
    action: 'Project quota updated',
    detail: `${DEMO_NESTED_PROJECT_NAME} nested under ${DEMO_TENANT_PROJECT_NAME} (8 vCPU limit).`,
  },
]

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = storageGet(key)
    if (!raw) {
      storageSet(key, JSON.stringify(fallback))
      return cloneJson(fallback)
    }
    return JSON.parse(raw) as T
  } catch {
    return cloneJson(fallback)
  }
}

function writeJson<T>(key: string, value: T): void {
  storageSet(key, JSON.stringify(value))
}

function emitChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('osac-quota-foundation-changed'))
  }
}

export function resetQuotaFoundationStore(): void {
  storageClearKey(PROJECTS_KEY)
  storageClearKey(REQUESTS_KEY)
  storageClearKey(AUDIT_KEY)
  storageClearKey(TENANT_LIMITS_KEY)
  storageClearKey(PROFILES_KEY)
  storageClearKey(PLATFORM_DEFAULTS_KEY)
}

function seedQuotaProfiles(): QuotaProfile[] {
  return QUOTA_PROFILES.map((profile) => ({
    ...profile,
    limits: { ...profile.limits },
  }))
}

/** Platform-wide default limits for tenants with no override. */
export function getPlatformDefaultLimits(): QuotaLimits {
  return readJson(PLATFORM_DEFAULTS_KEY, { ...PLATFORM_DEFAULT_LIMITS })
}

export function setPlatformDefaultLimit(
  dimensionId: QuotaDimensionId,
  value: number,
  actor = 'Alex Johnson',
): QuotaLimits {
  const dimension = getQuotaDimension(dimensionId)
  const next = {
    ...getPlatformDefaultLimits(),
    [dimensionId]: Math.max(0, value),
  }
  writeJson(PLATFORM_DEFAULTS_KEY, next)
  appendAudit(
    'Default limit updated',
    `${dimension.label} default set to ${Math.max(0, value)} ${dimension.unit}.`,
    actor,
  )
  emitChanged()
  return next
}

export function clearPlatformDefaultLimit(
  dimensionId: QuotaDimensionId,
  actor = 'Alex Johnson',
): QuotaLimits {
  const dimension = getQuotaDimension(dimensionId)
  const next = {
    ...getPlatformDefaultLimits(),
    [dimensionId]: 0,
  }
  writeJson(PLATFORM_DEFAULTS_KEY, next)
  appendAudit(
    'Default limit cleared',
    `${dimension.label} default cleared (Not set).`,
    actor,
  )
  emitChanged()
  return next
}

/** Mutable default profiles used by tenant onboarding. */
export function listQuotaProfiles(): QuotaProfile[] {
  return readJson(PROFILES_KEY, seedQuotaProfiles())
}

export function getQuotaProfile(profileId: QuotaProfileId): QuotaProfile {
  return (
    listQuotaProfiles().find((profile) => profile.id === profileId) ??
    listQuotaProfiles()[1] ??
    seedQuotaProfiles()[1]
  )
}

export function saveQuotaProfileLimits(
  profileId: Exclude<QuotaProfileId, 'custom'>,
  limits: QuotaLimits,
  actor = 'Alex Johnson',
): QuotaProfile {
  const profiles = listQuotaProfiles()
  const index = profiles.findIndex((profile) => profile.id === profileId)
  const nextLimits = { ...limits }
  const nextProfile: QuotaProfile =
    index >= 0
      ? { ...profiles[index], limits: nextLimits }
      : {
          id: profileId,
          label: profileId,
          description: '',
          limits: nextLimits,
        }
  const copy = profiles.slice()
  if (index >= 0) {
    copy[index] = nextProfile
  } else {
    copy.push(nextProfile)
  }
  writeJson(PROFILES_KEY, copy)
  appendAudit(
    'Default profile updated',
    `${nextProfile.label} profile defaults saved (vCPU ${nextLimits.vcpu}).`,
    actor,
  )
  emitChanged()
  return nextProfile
}

export function listProjectQuotas(): ProjectQuotaRow[] {
  return readJson(PROJECTS_KEY, DEMO_PROJECTS)
}

function quotaParentIdForTenantProject(
  project: TenantProject,
  tenantProjects: readonly TenantProject[],
): string | undefined {
  if (!project.parentProjectId) {
    return undefined
  }
  const parent = getTenantProjectById(tenantProjects, project.parentProjectId)
  if (!parent || isTenantRootProject(parent)) {
    return undefined
  }
  return parent.id
}

function projectQuotaRowsEqual(
  left: readonly ProjectQuotaRow[],
  right: readonly ProjectQuotaRow[],
): boolean {
  if (left.length !== right.length) {
    return false
  }
  return left.every((row, index) => {
    const other = right[index]
    return (
      row.id === other.id &&
      row.name === other.name &&
      (row.parentId ?? undefined) === (other.parentId ?? undefined) &&
      QUOTA_DIMENSION_IDS.every(
        (dimensionId) =>
          row.limits[dimensionId] === other.limits[dimensionId] &&
          row.used[dimensionId] === other.used[dimensionId],
      )
    )
  })
}

/**
 * Keep quota project rows aligned with Tenant Admin Projects & teams
 * (Root container excluded; nesting preserved under real parents).
 */
export function syncProjectQuotasWithTenantProjects(
  tenantProjects: readonly TenantProject[],
): ProjectQuotaRow[] {
  const existing = listProjectQuotas()
  const existingById = new Map(existing.map((row) => [row.id, row]))
  const demoById = new Map(DEMO_PROJECTS.map((row) => [row.id, row]))

  const next = tenantProjects
    .filter((project) => !isTenantRootProject(project))
    .map((project) => {
      const prior = existingById.get(project.id) ?? demoById.get(project.id)
      const parentId = quotaParentIdForTenantProject(project, tenantProjects)
      return {
        id: project.id,
        name: project.name,
        ...(parentId ? { parentId } : {}),
        limits: prior ? { ...prior.limits } : createEmptyQuotaLimits(),
        used: prior ? { ...prior.used } : createEmptyQuotaLimits(),
      } satisfies ProjectQuotaRow
    })

  if (!projectQuotaRowsEqual(existing, next)) {
    writeJson(PROJECTS_KEY, next)
    emitChanged()
  }
  return next
}

export type ProjectQuotaTreeRow = {
  project: ProjectQuotaRow
  depth: number
}

/** Flat hierarchy for project pickers — same nesting order as Projects page. */
export function buildProjectQuotaTreeRows(
  projects: readonly ProjectQuotaRow[],
): ProjectQuotaTreeRow[] {
  const rows: ProjectQuotaTreeRow[] = []
  const appendRows = (parentId: string | undefined, depth: number) => {
    const siblings = projects
      .filter((project) => (project.parentId ?? undefined) === parentId)
      .sort((left, right) => left.name.localeCompare(right.name))
    for (const project of siblings) {
      rows.push({ project, depth })
      appendRows(project.id, depth + 1)
    }
  }
  appendRows(undefined, 0)
  return rows
}

export function getProjectQuota(projectId: string): ProjectQuotaRow | null {
  return listProjectQuotas().find((row) => row.id === projectId) ?? null
}

export function listQuotaRequests(status?: QuotaRequestStatus): QuotaIncreaseRequest[] {
  const all = readJson(REQUESTS_KEY, DEMO_REQUESTS)
  const sorted = all.slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  return status ? sorted.filter((item) => item.status === status) : sorted
}

/** Primary (single) resource on a quota change request (increase or decrease). */
export function getQuotaRequestResource(
  request: QuotaIncreaseRequest,
): { dimensionId: QuotaDimensionId; amount: number } | null {
  for (const dimensionId of QUOTA_DIMENSION_IDS) {
    const amount = request.deltas[dimensionId]
    if (typeof amount === 'number' && amount !== 0) {
      return { dimensionId, amount }
    }
  }
  return null
}

/** Current limit for a request dimension (snapshot, then live tenant allocation). */
export function getQuotaRequestBaseline(
  request: QuotaIncreaseRequest,
  dimensionId: QuotaDimensionId,
): number {
  const fromRequest = request.baselines?.[dimensionId]
  if (typeof fromRequest === 'number') {
    return fromRequest
  }
  const allocation = TENANT_QUOTA_ALLOCATIONS.find(
    (tenant) => tenant.tenantName === request.tenantName,
  )
  if (allocation) {
    return allocation.limits[dimensionId]
  }
  return getTenantQuotaLimits()[dimensionId]
}

export type QuotaRequestChangeView = {
  dimensionId: QuotaDimensionId
  delta: number
  current: number
  resulting: number
  unit: string
  currentLabel: string
  deltaLabel: string
  resultingLabel: string
  /** e.g. "50 cores → 70 cores (+20 cores)" */
  beforeAfterLabel: string
  /** e.g. "Current: 50 cores · Request: +20 cores → 70 cores" */
  tableLabel: string
}

export function getQuotaRequestChangeView(
  request: QuotaIncreaseRequest,
): QuotaRequestChangeView | null {
  const resource = getQuotaRequestResource(request)
  if (!resource) {
    return null
  }
  const dimension = getQuotaDimension(resource.dimensionId)
  const current = getQuotaRequestBaseline(request, resource.dimensionId)
  const resulting = Math.max(0, current + resource.amount)
  const currentLabel = formatQuotaQuantity(current, dimension.unit)
  const deltaLabel = formatSignedQuotaDelta(resource.amount, dimension.unit)
  const resultingLabel = formatQuotaQuantity(resulting, dimension.unit)
  return {
    dimensionId: resource.dimensionId,
    delta: resource.amount,
    current,
    resulting,
    unit: dimension.unit,
    currentLabel,
    deltaLabel,
    resultingLabel,
    beforeAfterLabel: `${currentLabel} → ${resultingLabel} (${deltaLabel})`,
    tableLabel: `Current: ${currentLabel} · Request: ${deltaLabel} → ${resultingLabel}`,
  }
}

export function requestStatusLabel(status: QuotaRequestStatus): string {
  if (status === 'approved') {
    return 'Approved'
  }
  if (status === 'denied') {
    return 'Denied'
  }
  return 'Pending'
}

export function listQuotaAuditEvents(): QuotaAuditEvent[] {
  return readJson(AUDIT_KEY, DEMO_AUDIT)
    .slice()
    .sort((a, b) => (a.at < b.at ? 1 : -1))
}

export function getTenantQuotaLimits(): QuotaLimits {
  return readJson(TENANT_LIMITS_KEY, { ...TENANT_VIEW_LIMITS })
}

export function getTenantQuotaUsed(): QuotaLimits {
  return { ...TENANT_VIEW_USED }
}

function appendAudit(action: string, detail: string, actor = 'Alex Johnson'): void {
  const event: QuotaAuditEvent = {
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    at: new Date().toISOString(),
    actor,
    action,
    detail,
  }
  writeJson(AUDIT_KEY, [event, ...listQuotaAuditEvents()])
}

/** Ancestor chain from immediate parent up (excludes the project itself). */
export function getProjectAncestors(projectId: string): ProjectQuotaRow[] {
  const projects = listProjectQuotas()
  const byId = new Map(projects.map((row) => [row.id, row]))
  const chain: ProjectQuotaRow[] = []
  let current = byId.get(projectId)
  const seen = new Set<string>()
  while (current?.parentId) {
    if (seen.has(current.parentId)) {
      break
    }
    seen.add(current.parentId)
    const parent = byId.get(current.parentId)
    if (!parent) {
      break
    }
    chain.push(parent)
    current = parent
  }
  return chain
}

/**
 * Check whether a usage delta fits project remaining, each parent remaining, and tenant remaining.
 * Does not evict existing usage — only blocks the new request.
 */
export function checkQuotaDeltaFits(
  projectId: string,
  delta: Partial<QuotaLimits>,
): { ok: true } | { ok: false; failures: QuotaFitFailure[] } {
  const project = getProjectQuota(projectId)
  if (!project) {
    return {
      ok: false,
      failures: [
        {
          scope: 'project',
          scopeName: projectId,
          dimension: 'vcpu',
          needed: delta.vcpu ?? 0,
          remaining: 0,
        },
      ],
    }
  }

  const failures: QuotaFitFailure[] = []
  const scopes: Array<{ scope: QuotaFitFailure['scope']; scopeName: string; used: QuotaLimits; limits: QuotaLimits }> =
    [
      {
        scope: 'project',
        scopeName: project.name,
        used: project.used,
        limits: project.limits,
      },
      ...getProjectAncestors(projectId).map((parent) => ({
        scope: 'parent' as const,
        scopeName: parent.name,
        used: parent.used,
        limits: parent.limits,
      })),
      {
        scope: 'tenant',
        scopeName: 'North Summit Bank',
        used: getTenantQuotaUsed(),
        limits: getTenantQuotaLimits(),
      },
    ]

  for (const id of QUOTA_DIMENSION_IDS) {
    const needed = delta[id] ?? 0
    if (needed <= 0) {
      continue
    }
    for (const layer of scopes) {
      const remaining = remainingQuota(layer.used, layer.limits)[id]
      if (needed > remaining) {
        failures.push({
          scope: layer.scope,
          scopeName: layer.scopeName,
          dimension: id,
          needed,
          remaining,
        })
      }
    }
  }

  return failures.length === 0 ? { ok: true } : { ok: false, failures }
}

export function explainQuotaFailures(failures: QuotaFitFailure[]): string {
  return failures
    .map((failure) => {
      const dimension = getQuotaDimension(failure.dimension)
      const scopeLabel =
        failure.scope === 'tenant'
          ? 'tenant'
          : failure.scope === 'parent'
            ? `parent project (${failure.scopeName})`
            : `project (${failure.scopeName})`
      return `${dimension.label}: needs ${failure.needed} ${dimension.unit}, ${failure.remaining} left at ${scopeLabel}`
    })
    .join('; ')
}

export function flavorDelta(flavor: FlavorOption): Partial<QuotaLimits> {
  return {
    vcpu: flavor.vcpu,
    memoryGiB: flavor.memoryGiB,
    gpuH100: flavor.gpuH100,
  }
}

/** Child project limit cannot exceed parent limit for each dimension. */
export function maxAssignableProjectLimit(
  projectId: string,
  dimension: QuotaDimensionId,
): number {
  const project = getProjectQuota(projectId)
  if (!project) {
    return 0
  }
  const parent = project.parentId ? getProjectQuota(project.parentId) : null
  const tenantCap = getTenantQuotaLimits()[dimension]
  if (!parent) {
    return tenantCap > 0 ? tenantCap : Number.MAX_SAFE_INTEGER
  }
  return Math.min(
    parent.limits[dimension] > 0 ? parent.limits[dimension] : Number.MAX_SAFE_INTEGER,
    tenantCap > 0 ? tenantCap : Number.MAX_SAFE_INTEGER,
  )
}

export function updateProjectQuotaLimit(
  projectId: string,
  dimension: QuotaDimensionId,
  value: number,
  actor = 'Jordan Lee',
): { ok: true; project: ProjectQuotaRow } | { ok: false; reason: string } {
  const projects = listProjectQuotas()
  const index = projects.findIndex((row) => row.id === projectId)
  if (index < 0) {
    return { ok: false, reason: 'Project not found.' }
  }
  const project = projects[index]
  const nextValue = Math.max(0, Math.floor(value))
  const maxAllowed = maxAssignableProjectLimit(projectId, dimension)
  if (nextValue > maxAllowed) {
    const dimensionMeta = getQuotaDimension(dimension)
    return {
      ok: false,
      reason: `${dimensionMeta.label} cannot exceed parent/tenant limit (${maxAllowed} ${dimensionMeta.unit}).`,
    }
  }

  // Lowering below current usage is allowed — existing resources stay; new growth blocked.
  const next: ProjectQuotaRow = {
    ...project,
    limits: { ...project.limits, [dimension]: nextValue },
  }
  const copy = projects.slice()
  copy[index] = next
  writeJson(PROJECTS_KEY, copy)

  const dimensionMeta = getQuotaDimension(dimension)
  appendAudit(
    'Project quota updated',
    `${project.name} ${dimensionMeta.label}: ${project.limits[dimension]} → ${nextValue}${
      nextValue < project.used[dimension]
        ? ' (below current usage — existing resources kept; scale-ups blocked)'
        : ''
    }.`,
    actor,
  )
  emitChanged()
  return { ok: true, project: next }
}

export function applyTenantLimits(
  limits: QuotaLimits,
  tenantName = 'North Summit Bank',
  actor = 'Alex Johnson',
): void {
  const previous = getTenantQuotaLimits()
  writeJson(TENANT_LIMITS_KEY, { ...limits })
  appendAudit(
    'Tenant limits applied',
    `${tenantName} limits updated (e.g. vCPU ${previous.vcpu} → ${limits.vcpu}). Existing usage retained when lowered.`,
    actor,
  )
  emitChanged()
}

/** Assign a named profile during tenant onboarding or later admin edit. */
export function assignTenantQuotaProfile(input: {
  tenantName: string
  profileId: 'small' | 'medium' | 'large' | 'unlimited' | 'custom'
  limits: QuotaLimits
  actor?: string
}): void {
  const actor = input.actor ?? 'Alex Johnson'
  writeJson(TENANT_LIMITS_KEY, { ...input.limits })
  appendAudit(
    'Quota profile assigned',
    `${input.tenantName}: ${input.profileId} profile (vCPU ${input.limits.vcpu}).`,
    actor,
  )
  emitChanged()
}

export function submitQuotaIncreaseRequest(input: {
  tenantName: string
  projectName?: string
  requestedBy: string
  summary: string
  deltas: Partial<QuotaLimits>
  baselines?: Partial<QuotaLimits>
}): QuotaIncreaseRequest {
  const next: QuotaIncreaseRequest = {
    id: `req-${crypto.randomUUID().slice(0, 8)}`,
    tenantName: input.tenantName,
    projectName: input.projectName,
    requestedBy: input.requestedBy,
    summary: input.summary,
    deltas: input.deltas,
    baselines: input.baselines,
    status: 'pending',
    createdAt: new Date().toISOString(),
  }
  writeJson(REQUESTS_KEY, [next, ...listQuotaRequests()])
  appendAudit(
    'Quota change requested',
    `${input.tenantName}${input.projectName ? ` / ${input.projectName}` : ''}: ${input.summary}`,
    input.requestedBy,
  )
  emitChanged()
  return next
}

export function resolveQuotaIncreaseRequest(
  id: string,
  decision: 'approved' | 'denied',
  actor = 'Alex Johnson',
): QuotaIncreaseRequest | null {
  const all = listQuotaRequests()
  const index = all.findIndex((item) => item.id === id)
  if (index < 0) {
    return null
  }
  const current = all[index]
  if (current.status !== 'pending') {
    return current
  }
  const next: QuotaIncreaseRequest = {
    ...current,
    status: decision,
    resolvedAt: new Date().toISOString(),
    resolvedBy: actor,
  }
  const copy = all.slice()
  copy[index] = next
  writeJson(REQUESTS_KEY, copy)

  if (decision === 'approved') {
    const limits = { ...getTenantQuotaLimits() }
    for (const dimension of QUOTA_DIMENSION_IDS) {
      const bump = current.deltas[dimension] ?? 0
      if (bump !== 0) {
        limits[dimension] = Math.max(0, limits[dimension] + bump)
      }
    }
    writeJson(TENANT_LIMITS_KEY, limits)
  }

  appendAudit(
    decision === 'approved' ? 'Quota change approved' : 'Quota change denied',
    `${current.tenantName}: ${current.summary}`,
    actor,
  )
  emitChanged()
  return next
}

export function parseVmInstanceTypeQuota(option: string): Partial<QuotaLimits> {
  const vcpuMatch = option.match(/(\d+)\s*vCPU/i)
  const memMatch = option.match(/(\d+)\s*GiB/i)
  return {
    vcpu: vcpuMatch ? Number(vcpuMatch[1]) : 0,
    memoryGiB: memMatch ? Number(memMatch[1]) : 0,
    gpuH100: 0,
  }
}
