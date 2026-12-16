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
  /** Short summary for the masthead drawer and Alerts table. */
  description: string
  /**
   * Full message for the Alerts detail page. When omitted, detail falls back
   * to `description`.
   */
  detail?: string
  timestamp: string
  /**
   * Masthead attention cue for unresolved items that need action.
   * Drawer grouping uses `severity` only (Critical / Warning / Info / Success).
   */
  attentionNeeded: boolean
  unread: boolean
  /** Deep-link label shown in the drawer. */
  actionLabel: string
  /** Workspace nav target for deep-link. */
  navTarget: string
  /** Optional Quotas focus when `navTarget` opens administration-quotas. */
  quotaFocus?: 'platform-gpu'
  /** Optional Catalog focus when `navTarget` opens catalog. */
  catalogFocus?: 'publish-blocked'
}

export const DEMO_NOTIFICATIONS: readonly DemoNotification[] = [
  // ── Provider Admin (dense drawer: multiple criticals; bury provision failure) ──
  {
    id: 'prov-capacity',
    persona: 'provider-admin',
    severity: 'critical',
    title: 'Platform GPUs fully allocated',
    description: '12/12 H100 and 12/12 A100 assigned. New GPU launches are blocked.',
    detail:
      'Physical GPU pool is at capacity: 12/12 NVIDIA H100 and 12/12 NVIDIA A100 are assigned across all tenants (us-east-1). New GPU instance profiles and catalog launches that require accelerators will be rejected until capacity is freed or inventory is expanded. Last successful GPU launch was 12 minutes ago (tenant: North Summit Bank). Review platform GPU allocation and pending increase requests.',
    timestamp: '4 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'View GPU capacity',
    navTarget: 'administration-quotas',
    quotaFocus: 'platform-gpu',
  },
  {
    id: 'prov-control-plane',
    persona: 'provider-admin',
    severity: 'critical',
    title: 'Control plane degraded — ocp-hub-east',
    description: 'API server latency > 2s; etcd leader election flapping.',
    timestamp: '9 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  {
    id: 'prov-storage-crit',
    persona: 'provider-admin',
    severity: 'critical',
    title: 'Storage pool ceph-ssd critically full',
    description: '97% used on ceph-ssd. New PVC binds will fail.',
    timestamp: '14 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  {
    id: 'prov-network-outage',
    persona: 'provider-admin',
    severity: 'critical',
    title: 'Provider network segment unreachable',
    description: 'us-east-1a fabric spine-02 lost BGP to all leafs.',
    timestamp: '21 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Networking',
    navTarget: 'networking',
  },
  {
    // Buried among newer criticals — triage density check.
    id: 'prov-provision-fail',
    persona: 'provider-admin',
    severity: 'critical',
    title: 'Cluster provision failed: acme-edge-03',
    description: 'Bootstrap timed out for tenant Acme Industrial (machine pool workers).',
    detail:
      'OpenShift cluster acme-edge-03 for organization Acme Industrial failed during bootstrap. Worker machine pool did not join within 45 minutes (last error: Ignition fetch timeout from internal mirror). Control-plane VMs are running; workers remain NotReady. Request id prov-9f31aa. Re-run bootstrap or tear down and recreate from the cluster detail page.',
    timestamp: '38 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open cluster',
    navTarget: 'services-clusters',
  },
  {
    id: 'prov-cert-expiring',
    persona: 'provider-admin',
    severity: 'critical',
    title: 'Ingress certificate expires in 24 hours',
    description: 'Wildcard *.apps.cloud.example expires tomorrow 09:00 UTC.',
    timestamp: '1 hr ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  {
    id: 'prov-onboard-fail',
    persona: 'provider-admin',
    severity: 'warning',
    title: 'Tenant onboarding failed',
    description: 'Redwood Mutual IdP invite expired before activation completed.',
    detail:
      'Organization “Redwood Mutual” did not complete activation. The IdP invite sent to ops-admin@redwoodmutual.example expired after 72 hours without acceptance (invite id inv-8f2c41). SSO federation was left in Pending and no default project was created. Resend the invite or revoke the incomplete organization from Tenants.',
    timestamp: '12 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Tenants',
    navTarget: 'administration-organizations',
  },
  {
    id: 'prov-bundle',
    persona: 'provider-admin',
    severity: 'warning',
    title: 'Catalog publish blocked (3 checks)',
    description: 'cluster-node-sets-object failed template validation.',
    detail:
      'Publish of catalog item cluster-node-sets-object was blocked. Template validation failed on three checks: master template revision mismatch (item pins rev 14; inventory master is rev 16), host type gpu.large has 0 free machines for the default node set, and the attached rate card has no hourly rate for gpu.large. Tenants cannot launch this offering until all checks pass. Open the catalog item to review diagnostics.',
    timestamp: '28 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'View catalog item',
    navTarget: 'catalog',
    catalogFocus: 'publish-blocked',
  },
  {
    id: 'prov-quota-request',
    persona: 'provider-admin',
    severity: 'warning',
    title: 'Quota increase requested — North Summit Bank',
    description: '+16 vCPU and +2 H100 requested by team@northsummitbank.com.',
    timestamp: '45 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Quotas',
    navTarget: 'administration-quotas',
  },
  {
    id: 'prov-capacity-warn',
    persona: 'provider-admin',
    severity: 'warning',
    title: 'Bare metal pool above 90%',
    description: 'gpu.large host type: 18/20 machines allocated.',
    timestamp: '1 hr ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Quotas',
    navTarget: 'administration-quotas',
  },
  {
    id: 'prov-addon-warn',
    persona: 'provider-admin',
    severity: 'warning',
    title: 'Add-on operator install delayed',
    description: 'pipelines-operator waiting on catalog source sync on 4 clusters.',
    timestamp: '2 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Add-on operators',
    navTarget: 'catalog-addon-operators',
  },
  {
    id: 'prov-backup-warn',
    persona: 'provider-admin',
    severity: 'warning',
    title: 'Nightly platform backup lagged',
    description: 'etcd snapshot finished 47 minutes late (SLA 30 min).',
    timestamp: '3 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  {
    id: 'prov-maint-info',
    persona: 'provider-admin',
    severity: 'info',
    title: 'Scheduled maintenance window opened',
    description: 'us-east-1 compute maintenance 02:00–04:00 UTC tonight.',
    timestamp: '55 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  {
    id: 'prov-audit-info',
    persona: 'provider-admin',
    severity: 'info',
    title: 'New service account created',
    description: 'ci-deployer created in tenant Contoso Retail.',
    timestamp: '2 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Tenants',
    navTarget: 'administration-organizations',
  },
  {
    id: 'prov-tenant-created',
    persona: 'provider-admin',
    severity: 'success',
    title: 'Tenant activated — Lakeside Credit Union',
    description: 'Onboarding completed; default project and SSO are ready.',
    timestamp: '3 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Tenants',
    navTarget: 'administration-organizations',
  },
  {
    id: 'prov-cluster-ready',
    persona: 'provider-admin',
    severity: 'success',
    title: 'Cluster ready — shared-hub-02',
    description: 'Platform shared hub finished provisioning in us-east-1.',
    timestamp: '5 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },

  // ── Tenant Admin ──
  {
    id: 'ta-gpu',
    persona: 'tenant-admin',
    severity: 'critical',
    title: 'Tenant H100 quota exhausted',
    description: '2 / 2 H100 GPUs in use. New H100 launches return HTTP 429.',
    detail:
      'North Summit Bank has exhausted its NVIDIA H100 quota (2 of 2 GPUs in use). The most recent consumers are training jobs in ml-project. New launches that request H100 (including flavor g2.2xlarge and similar GPU profiles) return HTTP 429 with reason quota_exceeded until an administrator requests an increase or an existing GPU instance is released. A100 quota is unaffected (1 of 1 still available).',
    timestamp: '6 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Quotas',
    navTarget: 'administration-quotas',
  },
  {
    id: 'ta-cluster-fail',
    persona: 'tenant-admin',
    severity: 'critical',
    title: 'Cluster provisioning failed — fraud-ocp',
    description: 'fraud-detection project: workers never joined the API.',
    detail:
      'OpenShift cluster fraud-ocp in project fraud-detection failed provisioning. Bootstrap completed for control plane, but worker nodes did not register within the timeout. Last error: Machine fraud-ocp-worker-2 Ignition config fetch failed (HTTP 503 from internal mirror). This critical failure is easy to miss when newer criticals arrive — open the cluster to retry or tear down.',
    timestamp: '41 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  {
    id: 'ta-vm-fail-batch',
    persona: 'tenant-admin',
    severity: 'critical',
    title: '3 VM launches failed in ml-project',
    description: 'Insufficient memory on host pool compute-a.',
    timestamp: '11 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Virtual machines',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'ta-net-crit',
    persona: 'tenant-admin',
    severity: 'critical',
    title: 'Project network isolation breach alert',
    description: 'Unexpected east-west traffic from payments to ml-project.',
    timestamp: '19 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Networking',
    navTarget: 'networking-virtual-networks',
  },
  {
    id: 'ta-disk-crit',
    persona: 'tenant-admin',
    severity: 'critical',
    title: 'Persistent volume nearly full — payments-db',
    description: 'PVC payments-db-data at 98% on 500 GiB volume.',
    timestamp: '27 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Virtual machines',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'ta-quota-85',
    persona: 'tenant-admin',
    severity: 'warning',
    title: 'Tenant limit at 81% vCPU',
    description: '52 / 64 vCPUs in use. Slack #platform-ops notified.',
    detail:
      'North Summit Bank crossed the team warning threshold (80%) for vCPU. Current usage is 52 of 64 vCPUs (81%), with the largest share in project ml-project (14 vCPU). Soft limit remains 64; hard deny is not in effect yet. Notification rule quota-warnings-team delivered this alert to Slack #platform-ops and team@northsummitbank.com at 14:02 UTC. Consider reclaiming idle workloads or requesting a quota increase before launches fail.',
    timestamp: '8 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Quotas',
    navTarget: 'administration-quotas',
  },
  {
    id: 'ta-mem-warn',
    persona: 'tenant-admin',
    severity: 'warning',
    title: 'Memory quota at 76%',
    description: '195 / 256 GiB across all projects.',
    timestamp: '16 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Quotas',
    navTarget: 'administration-quotas',
  },
  {
    id: 'ta-addon-warn',
    persona: 'tenant-admin',
    severity: 'warning',
    title: 'Add-on operator degraded — serverless',
    description: 'knative-serving Available=False on payments-ocp.',
    timestamp: '33 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  {
    id: 'ta-idle-warn',
    persona: 'tenant-admin',
    severity: 'warning',
    title: 'Idle GPU instance still running',
    description: 'training-gpu-02 idle 6h in ml-project (still billed).',
    timestamp: '1 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Virtual machines',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'ta-snapshot-warn',
    persona: 'tenant-admin',
    severity: 'warning',
    title: 'Snapshot policy skipped 2 volumes',
    description: 'payments-api-data and fraud-cache exceeded retention.',
    timestamp: '2 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Virtual machines',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'ta-member-info',
    persona: 'tenant-admin',
    severity: 'info',
    title: 'New project member invited',
    description: 'jlee@northsummitbank.com invited to fraud-detection.',
    timestamp: '40 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Projects',
    navTarget: 'projects-teams',
  },
  {
    id: 'ta-rule-info',
    persona: 'tenant-admin',
    severity: 'info',
    title: 'Notification rule updated',
    description: 'prod-cluster-alerts destination changed to Slack.',
    timestamp: '3 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Notifications',
    navTarget: 'administration-notifications',
  },
  {
    id: 'ta-ready',
    persona: 'tenant-admin',
    severity: 'success',
    title: 'Cluster payments-ocp ready',
    description: 'payments-ocp finished provisioning in ml-project.',
    detail:
      'OpenShift cluster payments-ocp finished provisioning in project ml-project (region us-east-1, 3 control-plane nodes). Cluster API is reachable and the console URL is available on the cluster detail page. Delivery rule prod-cluster-alerts posted a success event to the team Slack webhook (hooks.slack.com, response 200 in 184 ms). No further action required unless you need to attach add-on operators.',
    timestamp: '2 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Clusters',
    navTarget: 'services-clusters',
  },
  {
    id: 'ta-vm-ready',
    persona: 'tenant-admin',
    severity: 'success',
    title: 'VM batch completed — 4 instances',
    description: 'payments-web-0..3 running in payments project.',
    timestamp: '4 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Virtual machines',
    navTarget: 'services-virtual-machines',
  },

  // ── Tenant User ──
  {
    id: 'tu-blocked',
    persona: 'tenant-user',
    severity: 'critical',
    title: 'Your launch was blocked — no H100 left',
    description: 'g2.2xlarge needs 4 H100 GPUs; none remain in the tenant quota.',
    detail:
      'Launch of instance type g2.2xlarge in project ml-project was rejected. The flavor requires 4 NVIDIA H100 GPUs, but the tenant H100 quota has 0 remaining (2 of 2 already allocated). Request id req-7c91e2 returned HTTP 429 (quota_exceeded) at 13:49 UTC. Try a non-GPU flavor, wait for an existing H100 workload to stop, or ask a tenant administrator to request a quota increase from the provider.',
    timestamp: '5 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open Virtual machines',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'tu-vm-fail',
    persona: 'tenant-user',
    severity: 'critical',
    title: 'VM provision failed — notebook-gpu-07',
    description: 'Image pull failed for quay.io/nsb/jupyter-cuda:2.4.',
    detail:
      'Virtual machine notebook-gpu-07 in ml-project failed during provisioning. The boot disk image quay.io/nsb/jupyter-cuda:2.4 could not be pulled (registry 401). This critical item sits below newer criticals in a busy drawer — open the instance to retry with a public image or fix registry credentials.',
    timestamp: '36 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open instance',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'tu-ssh-crit',
    persona: 'tenant-user',
    severity: 'critical',
    title: 'SSH unreachable — payments-api-01',
    description: 'Instance running but port 22 timed out for 10 minutes.',
    timestamp: '12 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open instance',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'tu-disk-crit',
    persona: 'tenant-user',
    severity: 'critical',
    title: 'Boot disk full — experiment-box',
    description: 'Root filesystem at 100%; processes are being killed.',
    timestamp: '22 min ago',
    attentionNeeded: true,
    unread: true,
    actionLabel: 'Open instance',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'tu-quota',
    persona: 'tenant-user',
    severity: 'warning',
    title: 'Your project is near vCPU limit',
    description: 'ml-project is at 58% vCPU (14 / 24).',
    detail:
      'Project ml-project is using 14 of 24 vCPUs (58%). Medium and large flavors are still available; xlarge and GPU-heavy shapes may fail if remaining headroom is insufficient for the selected size. You still have 10 vCPUs free under the project limit. Parent tenant quota is not blocking this project yet. Free capacity by stopping unused instances, or ask a tenant administrator to raise the project limit.',
    timestamp: '7 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open project',
    navTarget: 'projects-teams',
  },
  {
    id: 'tu-mem-warn',
    persona: 'tenant-user',
    severity: 'warning',
    title: 'Project memory at 72%',
    description: 'ml-project using 58 / 80 GiB.',
    timestamp: '18 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open project',
    navTarget: 'projects-teams',
  },
  {
    id: 'tu-snapshot-warn',
    persona: 'tenant-user',
    severity: 'warning',
    title: 'Snapshot failed — notebook-gpu-03',
    description: 'Insufficient project storage quota for 120 GiB snapshot.',
    timestamp: '50 min ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Virtual machines',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'tu-key-warn',
    persona: 'tenant-user',
    severity: 'warning',
    title: 'SSH key about to expire',
    description: 'cmorgan-laptop key expires in 3 days.',
    timestamp: '2 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Projects',
    navTarget: 'projects-teams',
  },
  {
    id: 'tu-share-info',
    persona: 'tenant-user',
    severity: 'info',
    title: 'You were added to fraud-detection',
    description: 'Role: Project member. Invited by team lead.',
    timestamp: '1 hr ago',
    attentionNeeded: false,
    unread: true,
    actionLabel: 'Open Projects',
    navTarget: 'projects-teams',
  },
  {
    id: 'tu-maint-info',
    persona: 'tenant-user',
    severity: 'info',
    title: 'Project maintenance notice',
    description: 'ml-project compute hosts reboot Sunday 03:00 UTC.',
    timestamp: '3 hr ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open Projects',
    navTarget: 'projects-teams',
  },
  {
    id: 'tu-vm',
    persona: 'tenant-user',
    severity: 'success',
    title: 'VM payments-api-01 is running',
    description: 'payments-api-01 is running in ml-project.',
    detail:
      'Virtual machine payments-api-01 is running in project ml-project (flavor medium, 2 vCPU / 10 GiB, image RHEL 9.4). Private IP 10.24.8.41 was assigned on network payments-net; SSH is available with your registered key. Provisioning completed in 4m 12s. A confirmation email was sent to cmorgan@northsummitbank.com via rule my-vm-ready-failed.',
    timestamp: '45 min ago',
    attentionNeeded: false,
    unread: false,
    actionLabel: 'Open instance',
    navTarget: 'services-virtual-machines',
  },
  {
    id: 'tu-vm-ready-2',
    persona: 'tenant-user',
    severity: 'success',
    title: 'VM notebook-cpu-12 is running',
    description: 'notebook-cpu-12 ready in ml-project.',
    timestamp: '4 hr ago',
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
