/**
 * Hierarchical quota taxonomy (OSAC Phase 1).
 * Cloud Provider → Tenant → Project subtree → Tenant User order guardrails.
 */

import {
  DEMO_FRAUD_DETECTION_PROJECT_ID,
  DEMO_FRAUD_DETECTION_PROJECT_NAME,
  DEMO_NESTED_DEV_PROJECT_ID,
  DEMO_NESTED_DEV_PROJECT_NAME,
  DEMO_NESTED_PROJECT_ID,
  DEMO_NESTED_PROJECT_NAME,
  DEMO_TENANT_PROJECT_ID,
  DEMO_TENANT_PROJECT_ID_02,
  DEMO_TENANT_PROJECT_NAME,
  DEMO_TENANT_PROJECT_NAME_02,
} from '../tenantAdmin/projects'

export type QuotaDomainId =
  | 'vmaas'
  | 'blockStorage'
  | 'images'
  | 'networking'
  | 'bmaas'
  | 'caas'

export type QuotaDimensionId =
  | 'vcpu'
  | 'memoryGiB'
  | 'gpuH100'
  | 'gpuA100'
  | 'volumeCount'
  | 'storageStandardGiB'
  | 'storagePerformanceGiB'
  | 'imageCount'
  | 'publicIps'
  | 'natGateways'
  | 'virtualNetworks'
  | 'bmStandard'
  | 'bmGpu'
  | 'controlPlanes'

export type QuotaDimension = {
  id: QuotaDimensionId
  label: string
  /** API-style key shown under the label on Defaults. */
  apiKey: string
  unit: string
  domainId: QuotaDomainId
}

export type QuotaDomain = {
  id: QuotaDomainId
  label: string
  description: string
  dimensions: readonly QuotaDimensionId[]
}

/** Compute first (bare metal → clusters → VMs), then storage / images / networking. */
export const QUOTA_DOMAINS: readonly QuotaDomain[] = [
  {
    id: 'bmaas',
    label: 'Bare metal',
    description: 'Bare metal hosts by type.',
    dimensions: ['bmStandard', 'bmGpu'],
  },
  {
    id: 'caas',
    label: 'Clusters',
    description: 'Managed cluster control planes.',
    dimensions: ['controlPlanes'],
  },
  {
    id: 'vmaas',
    label: 'Virtual machines',
    description: 'vCPU, memory, and GPU by type.',
    dimensions: ['vcpu', 'memoryGiB', 'gpuH100', 'gpuA100'],
  },
  {
    id: 'blockStorage',
    label: 'Block storage',
    description: 'Volume count and capacity by storage tier.',
    dimensions: ['volumeCount', 'storageStandardGiB', 'storagePerformanceGiB'],
  },
  {
    id: 'images',
    label: 'Images',
    description: 'Uploaded image count only (capacity GB is out of scope).',
    dimensions: ['imageCount'],
  },
  {
    id: 'networking',
    label: 'Networking',
    description: 'Public IPs, NAT gateways, and virtual networks.',
    dimensions: ['publicIps', 'natGateways', 'virtualNetworks'],
  },
]

export const QUOTA_DIMENSIONS: readonly QuotaDimension[] = [
  {
    id: 'controlPlanes',
    label: 'Control planes',
    apiKey: 'caas.control_planes',
    unit: 'clusters',
    domainId: 'caas',
  },
  { id: 'vcpu', label: 'vCPUs', apiKey: 'compute.vcpus', unit: 'cores', domainId: 'vmaas' },
  {
    id: 'memoryGiB',
    label: 'Memory',
    apiKey: 'compute.memory.gib',
    unit: 'GiB',
    domainId: 'vmaas',
  },
  {
    id: 'gpuH100',
    label: 'GPU (H100)',
    apiKey: 'compute.gpu.nvidia.com/h100',
    unit: 'GPUs',
    domainId: 'vmaas',
  },
  {
    id: 'gpuA100',
    label: 'GPU (A100)',
    apiKey: 'compute.gpu.nvidia.com/a100',
    unit: 'GPUs',
    domainId: 'vmaas',
  },
  {
    id: 'volumeCount',
    label: 'Volumes',
    apiKey: 'storage.volumes',
    unit: 'volumes',
    domainId: 'blockStorage',
  },
  {
    id: 'storageStandardGiB',
    label: 'Standard capacity',
    apiKey: 'storage.standard.gib',
    unit: 'GiB',
    domainId: 'blockStorage',
  },
  {
    id: 'storagePerformanceGiB',
    label: 'Performance capacity',
    apiKey: 'storage.performance.gib',
    unit: 'GiB',
    domainId: 'blockStorage',
  },
  {
    id: 'imageCount',
    label: 'Uploaded images',
    apiKey: 'images.count',
    unit: 'images',
    domainId: 'images',
  },
  {
    id: 'publicIps',
    label: 'Public IPs',
    apiKey: 'network.external_ips',
    unit: 'IPs',
    domainId: 'networking',
  },
  {
    id: 'natGateways',
    label: 'NAT gateways',
    apiKey: 'network.nat_gateways',
    unit: 'gateways',
    domainId: 'networking',
  },
  {
    id: 'virtualNetworks',
    label: 'Virtual networks',
    apiKey: 'network.virtual_networks',
    unit: 'networks',
    domainId: 'networking',
  },
  {
    id: 'bmStandard',
    label: 'Bare metal (standard)',
    apiKey: 'baremetal.standard',
    unit: 'hosts',
    domainId: 'bmaas',
  },
  {
    id: 'bmGpu',
    label: 'Bare metal (GPU)',
    apiKey: 'baremetal.gpu',
    unit: 'hosts',
    domainId: 'bmaas',
  },
]

/** Defaults table order: clusters → VMs → storage → images → networking → bare metal. */
export const DEFAULTS_TABLE_DIMENSION_IDS: readonly QuotaDimensionId[] = [
  'controlPlanes',
  'vcpu',
  'memoryGiB',
  'gpuH100',
  'gpuA100',
  'volumeCount',
  'storageStandardGiB',
  'storagePerformanceGiB',
  'imageCount',
  'publicIps',
  'natGateways',
  'virtualNetworks',
  'bmStandard',
  'bmGpu',
]

export const QUOTA_DIMENSION_IDS: readonly QuotaDimensionId[] = QUOTA_DIMENSIONS.map(
  (dimension) => dimension.id,
)

/** @deprecated Prefer QuotaDimensionId — kept for gradual call-site migration. */
export type QuotaResourceId = QuotaDimensionId

/** @deprecated Prefer QUOTA_DIMENSIONS. */
export const QUOTA_RESOURCES = QUOTA_DIMENSIONS

export type QuotaLimits = Record<QuotaDimensionId, number>

export function createEmptyQuotaLimits(fill = 0): QuotaLimits {
  return {
    vcpu: fill,
    memoryGiB: fill,
    gpuH100: fill,
    gpuA100: fill,
    volumeCount: fill,
    storageStandardGiB: fill,
    storagePerformanceGiB: fill,
    imageCount: fill,
    publicIps: fill,
    natGateways: fill,
    virtualNetworks: fill,
    bmStandard: fill,
    bmGpu: fill,
    controlPlanes: fill,
  }
}

/** Seed values for platform-wide defaults (tenants with no override). */
export const PLATFORM_DEFAULT_LIMITS: QuotaLimits = {
  ...createEmptyQuotaLimits(),
  controlPlanes: 5,
  vcpu: 50,
  memoryGiB: 100,
  gpuH100: 4,
  gpuA100: 0,
  volumeCount: 10,
  storageStandardGiB: 200,
  storagePerformanceGiB: 0,
  imageCount: 10,
  publicIps: 10,
  natGateways: 5,
  virtualNetworks: 10,
  bmStandard: 2,
  bmGpu: 0,
}

export function formatQuotaLimitValue(value: number, unit: string): string {
  if (value <= 0) {
    return 'Not set'
  }
  return `${value} ${unit}`
}

/** Always renders a numeric quantity (including 0) — for deltas and resulting limits. */
export function formatQuotaQuantity(value: number, unit: string): string {
  return `${value} ${unit}`
}

/** Signed delta for quota change requests (+20 cores / −40 GiB). */
export function formatSignedQuotaDelta(delta: number, unit: string): string {
  const quantity = formatQuotaQuantity(Math.abs(delta), unit)
  return delta < 0 ? `−${quantity}` : `+${quantity}`
}

export function getQuotaDimension(id: QuotaDimensionId): QuotaDimension {
  const match = QUOTA_DIMENSIONS.find((dimension) => dimension.id === id)
  if (!match) {
    throw new Error(`Unknown quota dimension: ${id}`)
  }
  return match
}

export function getQuotaDomain(id: QuotaDomainId): QuotaDomain {
  const match = QUOTA_DOMAINS.find((domain) => domain.id === id)
  if (!match) {
    throw new Error(`Unknown quota domain: ${id}`)
  }
  return match
}

export function getDomainDimensions(domainId: QuotaDomainId): readonly QuotaDimension[] {
  return QUOTA_DIMENSIONS.filter((dimension) => dimension.domainId === domainId)
}

export type QuotaProfileId = 'small' | 'medium' | 'large' | 'unlimited' | 'custom'

export type QuotaProfile = {
  id: QuotaProfileId
  label: string
  description: string
  limits: QuotaLimits
}

export const QUOTA_PROFILES: readonly QuotaProfile[] = [
  {
    id: 'small',
    label: 'Small',
    description: 'Starter tenancy for pilots and light workloads.',
    limits: {
      ...createEmptyQuotaLimits(),
      vcpu: 16,
      memoryGiB: 64,
      gpuH100: 0,
      gpuA100: 0,
      volumeCount: 20,
      storageStandardGiB: 500,
      storagePerformanceGiB: 0,
      imageCount: 10,
      publicIps: 4,
      natGateways: 1,
      virtualNetworks: 4,
      bmStandard: 2,
      bmGpu: 0,
      controlPlanes: 1,
    },
  },
  {
    id: 'medium',
    label: 'Medium',
    description: 'Mixed compute for commercial tenancies.',
    limits: {
      ...createEmptyQuotaLimits(),
      vcpu: 64,
      memoryGiB: 256,
      gpuH100: 2,
      gpuA100: 2,
      volumeCount: 80,
      storageStandardGiB: 2000,
      storagePerformanceGiB: 500,
      imageCount: 40,
      publicIps: 16,
      natGateways: 4,
      virtualNetworks: 12,
      bmStandard: 6,
      bmGpu: 2,
      controlPlanes: 4,
    },
  },
  {
    id: 'large',
    label: 'Large',
    description: 'High-capacity tenancy for production AI and clusters.',
    limits: {
      ...createEmptyQuotaLimits(),
      vcpu: 256,
      memoryGiB: 1024,
      gpuH100: 8,
      gpuA100: 8,
      volumeCount: 400,
      storageStandardGiB: 10000,
      storagePerformanceGiB: 4000,
      imageCount: 120,
      publicIps: 64,
      natGateways: 16,
      virtualNetworks: 40,
      bmStandard: 24,
      bmGpu: 8,
      controlPlanes: 12,
    },
  },
  {
    id: 'unlimited',
    label: 'Unlimited',
    description: 'No soft limits — still tracked against physical capacity.',
    limits: createEmptyQuotaLimits(0),
  },
]

/** Platform physical capacity (Provider Admin over-commit gauge). */
export const PLATFORM_PHYSICAL_CAPACITY: QuotaLimits = {
  ...createEmptyQuotaLimits(),
  vcpu: 480,
  memoryGiB: 1920,
  gpuH100: 12,
  gpuA100: 12,
  volumeCount: 2000,
  storageStandardGiB: 48000,
  storagePerformanceGiB: 12000,
  imageCount: 800,
  publicIps: 128,
  natGateways: 48,
  virtualNetworks: 200,
  bmStandard: 48,
  bmGpu: 16,
  controlPlanes: 40,
}

export type TenantQuotaAllocation = {
  tenantId: string
  tenantName: string
  profileId: QuotaProfileId
  limits: QuotaLimits
  used: QuotaLimits
  /** Portion of tenant limit already sub-allocated to projects (Phase 3 preview). */
  allocatedToProjects?: QuotaLimits
}

export const TENANT_QUOTA_ALLOCATIONS: readonly TenantQuotaAllocation[] = [
  {
    tenantId: 'north-summit-bank',
    tenantName: 'North Summit Bank',
    profileId: 'medium',
    limits: {
      ...QUOTA_PROFILES[1].limits,
      // Over-limit demo: PA lowered performance tier below current usage (12 / 8).
      storagePerformanceGiB: 8,
    },
    // Three attention demos: vCPU near-limit, H100 critical, performance over-limit.
    used: {
      ...createEmptyQuotaLimits(),
      vcpu: 52,
      memoryGiB: 160,
      gpuH100: 2,
      gpuA100: 1,
      volumeCount: 40,
      storageStandardGiB: 1420,
      storagePerformanceGiB: 12,
      imageCount: 18,
      publicIps: 8,
      natGateways: 2,
      virtualNetworks: 6,
      bmStandard: 3,
      bmGpu: 1,
      controlPlanes: 2,
    },
    allocatedToProjects: {
      ...createEmptyQuotaLimits(),
      vcpu: 56,
      memoryGiB: 180,
      gpuH100: 2,
      gpuA100: 1,
      volumeCount: 48,
      storageStandardGiB: 1500,
      storagePerformanceGiB: 8,
      imageCount: 22,
      publicIps: 10,
      natGateways: 2,
      virtualNetworks: 7,
      bmStandard: 3,
      bmGpu: 1,
      controlPlanes: 2,
    },
  },
  {
    tenantId: 'harborline-capital',
    tenantName: 'Harborline Capital',
    profileId: 'small',
    limits: { ...QUOTA_PROFILES[0].limits },
    used: {
      ...createEmptyQuotaLimits(),
      vcpu: 10,
      memoryGiB: 40,
      volumeCount: 8,
      storageStandardGiB: 220,
      imageCount: 4,
      publicIps: 2,
      natGateways: 1,
      virtualNetworks: 2,
      bmStandard: 1,
      controlPlanes: 1,
    },
  },
  {
    tenantId: 'redwood-mutual',
    tenantName: 'Redwood Mutual',
    profileId: 'custom',
    // Zero-default: unconfigured tenant — provisioning disabled until assigned.
    limits: createEmptyQuotaLimits(0),
    used: createEmptyQuotaLimits(0),
  },
]

/** North Summit Bank tenant view (nested project limits). */
export const TENANT_VIEW_LIMITS: QuotaLimits = { ...TENANT_QUOTA_ALLOCATIONS[0].limits }
export const TENANT_VIEW_USED: QuotaLimits = { ...TENANT_QUOTA_ALLOCATIONS[0].used }

export type ProjectQuotaRow = {
  id: string
  name: string
  parentId?: string
  limits: QuotaLimits
  used: QuotaLimits
}

/** Quota rows aligned with Tenant Admin demo projects (Projects & teams). */
export const PROJECT_QUOTA_ROWS: readonly ProjectQuotaRow[] = [
  {
    id: DEMO_TENANT_PROJECT_ID,
    name: DEMO_TENANT_PROJECT_NAME,
    limits: {
      ...createEmptyQuotaLimits(),
      vcpu: 24,
      memoryGiB: 96,
      gpuH100: 1,
      gpuA100: 1,
      volumeCount: 30,
      storageStandardGiB: 600,
      storagePerformanceGiB: 4,
      imageCount: 12,
      publicIps: 6,
      natGateways: 1,
      virtualNetworks: 4,
      controlPlanes: 1,
    },
    // Healthy project usage — tenant-level attention stays on Limits only.
    used: {
      ...createEmptyQuotaLimits(),
      vcpu: 14,
      memoryGiB: 48,
      gpuH100: 0,
      gpuA100: 0,
      volumeCount: 12,
      storageStandardGiB: 280,
      storagePerformanceGiB: 2,
      imageCount: 5,
      publicIps: 2,
      natGateways: 0,
      virtualNetworks: 2,
      controlPlanes: 0,
    },
  },
  {
    id: DEMO_NESTED_PROJECT_ID,
    name: DEMO_NESTED_PROJECT_NAME,
    parentId: DEMO_TENANT_PROJECT_ID,
    limits: {
      ...createEmptyQuotaLimits(),
      vcpu: 8,
      memoryGiB: 32,
      volumeCount: 8,
      storageStandardGiB: 160,
      imageCount: 4,
      publicIps: 2,
      virtualNetworks: 1,
    },
    used: {
      ...createEmptyQuotaLimits(),
      vcpu: 4,
      memoryGiB: 16,
      volumeCount: 3,
      storageStandardGiB: 80,
      imageCount: 1,
      publicIps: 1,
      virtualNetworks: 0,
    },
  },
  {
    id: DEMO_TENANT_PROJECT_ID_02,
    name: DEMO_TENANT_PROJECT_NAME_02,
    limits: {
      ...createEmptyQuotaLimits(),
      vcpu: 20,
      memoryGiB: 80,
      gpuH100: 1,
      gpuA100: 1,
      volumeCount: 24,
      storageStandardGiB: 500,
      storagePerformanceGiB: 4,
      imageCount: 10,
      publicIps: 4,
      natGateways: 1,
      virtualNetworks: 3,
      controlPlanes: 1,
    },
    used: {
      ...createEmptyQuotaLimits(),
      vcpu: 10,
      memoryGiB: 40,
      gpuH100: 0,
      gpuA100: 0,
      volumeCount: 10,
      storageStandardGiB: 220,
      storagePerformanceGiB: 1,
      imageCount: 4,
      publicIps: 2,
      natGateways: 0,
      virtualNetworks: 1,
      controlPlanes: 0,
    },
  },
  {
    id: DEMO_NESTED_DEV_PROJECT_ID,
    name: DEMO_NESTED_DEV_PROJECT_NAME,
    parentId: DEMO_TENANT_PROJECT_ID_02,
    limits: {
      ...createEmptyQuotaLimits(),
      vcpu: 6,
      memoryGiB: 24,
      volumeCount: 6,
      storageStandardGiB: 120,
      imageCount: 3,
      publicIps: 2,
      virtualNetworks: 1,
    },
    used: {
      ...createEmptyQuotaLimits(),
      vcpu: 2,
      memoryGiB: 8,
      volumeCount: 2,
      storageStandardGiB: 40,
      imageCount: 1,
      publicIps: 0,
      virtualNetworks: 0,
    },
  },
  {
    id: DEMO_FRAUD_DETECTION_PROJECT_ID,
    name: DEMO_FRAUD_DETECTION_PROJECT_NAME,
    limits: {
      ...createEmptyQuotaLimits(),
      vcpu: 20,
      memoryGiB: 80,
      volumeCount: 16,
      storageStandardGiB: 400,
      imageCount: 8,
      publicIps: 4,
      natGateways: 1,
      virtualNetworks: 3,
      controlPlanes: 1,
    },
    used: {
      ...createEmptyQuotaLimits(),
      vcpu: 8,
      memoryGiB: 32,
      volumeCount: 6,
      storageStandardGiB: 180,
      imageCount: 3,
      publicIps: 1,
      natGateways: 0,
      virtualNetworks: 1,
      controlPlanes: 0,
    },
  },
]

export type FlavorOption = {
  id: string
  label: string
  vcpu: number
  memoryGiB: number
  /** Consumes H100 quota in this prototype. */
  gpuH100: number
}

export const DEMO_FLAVOR_OPTIONS: readonly FlavorOption[] = [
  { id: 'm1.small', label: 'm1.small', vcpu: 2, memoryGiB: 8, gpuH100: 0 },
  { id: 'm1.large', label: 'm1.large', vcpu: 8, memoryGiB: 32, gpuH100: 0 },
  { id: 'g1.xlarge', label: 'g1.xlarge', vcpu: 16, memoryGiB: 64, gpuH100: 2 },
  { id: 'g2.2xlarge', label: 'g2.2xlarge', vcpu: 32, memoryGiB: 128, gpuH100: 4 },
]

export type NotificationPersona = 'provider-admin' | 'tenant-admin' | 'tenant-user'

export type NotificationSeverity = 'critical' | 'warning' | 'info' | 'success'

export type DemoNotification = {
  id: string
  persona: NotificationPersona
  severity: NotificationSeverity
  title: string
  description: string
  timestamp: string
  /** Unresolved criticals stay pinned under Attention Needed. */
  attentionNeeded: boolean
  unread: boolean
  /** Deep-link label shown in the drawer. */
  actionLabel: string
  /** Workspace nav target for deep-link. */
  navTarget: string
}

export const DEMO_NOTIFICATIONS: readonly DemoNotification[] = [
  // Provider Admin — platform capacity and tenant lifecycle (no tenant-quota cards).
  {
    id: 'prov-capacity',
    persona: 'provider-admin',
    severity: 'critical',
    title: 'Platform GPU pool fully allocated',
    description:
      '24 / 24 physical GPUs assigned across all tenants (1.0×). New GPU profiles are blocked until capacity is freed or expanded.',
    timestamp: '12 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Quotas',
    navTarget: 'administration-quotas',
  },
  {
    id: 'prov-onboard-fail',
    persona: 'provider-admin',
    severity: 'warning',
    title: 'Tenant onboarding failed',
    description: 'Redwood Mutual IdP invite expired before activation completed.',
    timestamp: '1 hr ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Tenants',
    navTarget: 'administration-organizations',
  },
  {
    id: 'prov-bundle',
    persona: 'provider-admin',
    severity: 'warning',
    title: 'Provider catalog provision failed (12 related)',
    description:
      'cluster-prod multi-node provision stopped after control-plane timeout. Review provider events.',
    timestamp: '3 hr ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Catalog',
    navTarget: 'catalog',
  },
  // Tenant Admin — tenant limit + team delivery channels.
  {
    id: 'ta-quota-85',
    persona: 'tenant-admin',
    severity: 'warning',
    title: 'Tenant limit at 81% vCPU',
    description:
      'North Summit Bank is using 52 / 64 vCPUs. Team threshold (80%) crossed — Slack #platform-ops notified.',
    timestamp: '8 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Quotas',
    navTarget: 'administration-quotas',
  },
  {
    id: 'ta-gpu',
    persona: 'tenant-admin',
    severity: 'critical',
    title: 'Tenant H100 quota exhausted',
    description:
      '2 / 2 H100 GPUs in use for North Summit Bank. New H100 launches return HTTP 429 until you request an increase.',
    timestamp: '22 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Quotas',
    navTarget: 'administration-quotas',
  },
  {
    id: 'ta-ready',
    persona: 'tenant-admin',
    severity: 'success',
    title: 'Team webhook: cluster payments-ocp ready',
    description:
      'OpenShift cluster finished provisioning in ml-project. POST accepted by the team hooks endpoint.',
    timestamp: '2 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  // Tenant User — project usage + personal channels.
  {
    id: 'tu-quota',
    persona: 'tenant-user',
    severity: 'warning',
    title: 'Your project is near vCPU limit',
    description: 'ml-project is at 58% vCPU (14 / 24). Large flavors are still available.',
    timestamp: '5 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open project',
    navTarget: 'projects-teams',
  },
  {
    id: 'tu-blocked',
    persona: 'tenant-user',
    severity: 'critical',
    title: 'Your launch was blocked — no H100 left',
    description:
      'g2.2xlarge needs 4 H100 GPUs; none remain in the tenant quota. Ask a Tenant Admin to request more.',
    timestamp: '18 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Virtual machines',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'tu-vm',
    persona: 'tenant-user',
    severity: 'success',
    title: 'Email: VM payments-api-01 is running',
    description:
      'Deployment finished in ml-project. Confirmation sent to cmorgan@northsummitbank.com.',
    timestamp: '45 min ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open instance',
    navTarget: 'services-virtual-machines',
  },
]

export function sumAllocated(dimension: QuotaDimensionId): number {
  return TENANT_QUOTA_ALLOCATIONS.reduce((sum, tenant) => {
    const limit = tenant.limits[dimension]
    // Unlimited / unconfigured (0) does not count toward soft allocation.
    return sum + (limit > 0 ? limit : 0)
  }, 0)
}

export function remainingQuota(used: QuotaLimits, limits: QuotaLimits): QuotaLimits {
  const next = createEmptyQuotaLimits()
  for (const id of QUOTA_DIMENSION_IDS) {
    const limit = limits[id]
    if (limit <= 0) {
      next[id] = 0
      continue
    }
    next[id] = Math.max(0, limit - used[id])
  }
  return next
}

export function totalGpuUsed(used: Pick<QuotaLimits, 'gpuH100' | 'gpuA100'>): number {
  return used.gpuH100 + used.gpuA100
}

export function totalGpuLimit(limits: Pick<QuotaLimits, 'gpuH100' | 'gpuA100'>): number {
  return limits.gpuH100 + limits.gpuA100
}
