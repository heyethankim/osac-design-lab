/**
 * Demo fleet health for published add-on operators across provisioned clusters.
 * Provider Admin sees platform-wide rollups; Tenant Admin sees per-cluster status.
 */

export type AddonOperatorInstallStatus =
  | 'pending'
  | 'installing'
  | 'installed'
  | 'failed'

export type AddonOperatorClusterInstall = {
  id: string
  operatorId: string
  clusterName: string
  tenantName: string
  catalogItemName: string
  status: AddonOperatorInstallStatus
  updatedLabel: string
  errorMessage?: string
}

export type AddonOperatorFleetSummary = {
  pending: number
  installing: number
  installed: number
  failed: number
  total: number
}

const FLEET_INSTALLS: readonly AddonOperatorClusterInstall[] = [
  // NVIDIA GPU Operator — mostly healthy, a couple failures (platform signal)
  {
    id: 'fleet-nvidia-01',
    operatorId: 'nvidia-gpu-operator',
    clusterName: 'ocp-cluster-04',
    tenantName: 'North Summit Bank',
    catalogItemName: 'cluster-addon-operators',
    status: 'installing',
    updatedLabel: '8 min ago',
  },
  {
    id: 'fleet-nvidia-02',
    operatorId: 'nvidia-gpu-operator',
    clusterName: 'payments-ocp',
    tenantName: 'North Summit Bank',
    catalogItemName: 'cluster-addon-operators',
    status: 'installed',
    updatedLabel: '5 hr ago',
  },
  {
    id: 'fleet-nvidia-03',
    operatorId: 'nvidia-gpu-operator',
    clusterName: 'ml-training-west',
    tenantName: 'Redwood Mutual',
    catalogItemName: 'cluster-addon-operators',
    status: 'failed',
    updatedLabel: '40 min ago',
    errorMessage:
      'GPU operator CSV failed: driver container CrashLoopBackOff on worker nodes lacking NVIDIA devices.',
  },
  {
    id: 'fleet-nvidia-04',
    operatorId: 'nvidia-gpu-operator',
    clusterName: 'research-gpu-01',
    tenantName: 'Atlas Research',
    catalogItemName: 'cluster-node-sets-object',
    status: 'installing',
    updatedLabel: '12 min ago',
  },
  {
    id: 'fleet-nvidia-05',
    operatorId: 'nvidia-gpu-operator',
    clusterName: 'edge-infer-03',
    tenantName: 'Coastline Health',
    catalogItemName: 'cluster-addon-operators',
    status: 'failed',
    updatedLabel: '1 hr ago',
    errorMessage:
      'InstallPlan blocked: Node Feature Discovery dependency not Ready in openshift-nfd.',
  },
  {
    id: 'fleet-nvidia-06',
    operatorId: 'nvidia-gpu-operator',
    clusterName: 'batch-render-02',
    tenantName: 'North Summit Bank',
    catalogItemName: 'cluster-node-sets-object',
    status: 'installed',
    updatedLabel: '1 day ago',
  },
  // NFD — often auto-bundled with GPU
  {
    id: 'fleet-nfd-01',
    operatorId: 'node-feature-discovery',
    clusterName: 'ocp-cluster-04',
    tenantName: 'North Summit Bank',
    catalogItemName: 'cluster-addon-operators',
    status: 'failed',
    updatedLabel: '8 min ago',
    errorMessage:
      'Operand pods Pending: insufficient CPU on infra nodes for nfd-worker DaemonSet.',
  },
  {
    id: 'fleet-nfd-02',
    operatorId: 'node-feature-discovery',
    clusterName: 'payments-ocp',
    tenantName: 'North Summit Bank',
    catalogItemName: 'cluster-addon-operators',
    status: 'installed',
    updatedLabel: '5 hr ago',
  },
  {
    id: 'fleet-nfd-03',
    operatorId: 'node-feature-discovery',
    clusterName: 'ml-training-west',
    tenantName: 'Redwood Mutual',
    catalogItemName: 'cluster-addon-operators',
    status: 'failed',
    updatedLabel: '40 min ago',
    errorMessage: 'Operand pods Pending: insufficient CPU on infra nodes for nfd-worker DaemonSet.',
  },
  {
    id: 'fleet-nfd-04',
    operatorId: 'node-feature-discovery',
    clusterName: 'research-gpu-01',
    tenantName: 'Atlas Research',
    catalogItemName: 'cluster-node-sets-object',
    status: 'installing',
    updatedLabel: '12 min ago',
  },
  {
    id: 'fleet-nfd-05',
    operatorId: 'node-feature-discovery',
    clusterName: 'edge-infer-03',
    tenantName: 'Coastline Health',
    catalogItemName: 'cluster-addon-operators',
    status: 'pending',
    updatedLabel: '1 hr ago',
  },
  // OpenShift AI — narrower installed base
  {
    id: 'fleet-rhoai-01',
    operatorId: 'openshift-ai',
    clusterName: 'datascience-hub',
    tenantName: 'Atlas Research',
    catalogItemName: 'OpenShift AI Cluster',
    status: 'installed',
    updatedLabel: '8 hr ago',
  },
  {
    id: 'fleet-rhoai-02',
    operatorId: 'openshift-ai',
    clusterName: 'lab-ocp-ai',
    tenantName: 'North Summit Bank',
    catalogItemName: 'OpenShift AI Cluster',
    status: 'installing',
    updatedLabel: '25 min ago',
  },
  // Service Mesh
  {
    id: 'fleet-ossm-01',
    operatorId: 'openshift-service-mesh',
    clusterName: 'payments-ocp',
    tenantName: 'North Summit Bank',
    catalogItemName: 'Service Mesh Cluster',
    status: 'installed',
    updatedLabel: '3 day ago',
  },
  {
    id: 'fleet-ossm-02',
    operatorId: 'openshift-service-mesh',
    clusterName: 'api-gateway-prod',
    tenantName: 'Coastline Health',
    catalogItemName: 'Service Mesh Cluster',
    status: 'pending',
    updatedLabel: '6 min ago',
  },
]

export function listAddonOperatorClusterInstalls(
  operatorId: string,
): AddonOperatorClusterInstall[] {
  return FLEET_INSTALLS.filter((entry) => entry.operatorId === operatorId)
}

/**
 * Extra installed counts so list cards read like a real fleet rollup
 * (e.g. 24 Installed · 2 Failed) while Cluster health keeps a focused sample.
 */
const FLEET_INSTALLED_ROLLUP_EXTRA: Readonly<Record<string, number>> = {
  // Sample rows + extras → NVIDIA reads ~24 Installed · 2 Failed on the list card
  'nvidia-gpu-operator': 22,
  'node-feature-discovery': 19,
  'openshift-ai': 6,
  'openshift-service-mesh': 9,
}

export function getAddonOperatorFleetSummary(
  operatorId: string,
): AddonOperatorFleetSummary {
  const installs = listAddonOperatorClusterInstalls(operatorId)
  const summary: AddonOperatorFleetSummary = {
    pending: 0,
    installing: 0,
    installed: 0,
    failed: 0,
    total: installs.length,
  }
  for (const entry of installs) {
    summary[entry.status] += 1
  }
  const extraInstalled = FLEET_INSTALLED_ROLLUP_EXTRA[operatorId] ?? 0
  if (extraInstalled > 0) {
    summary.installed += extraInstalled
    summary.total += extraInstalled
  }
  return summary
}

/** True when fleet totals include rollup beyond the sample Cluster health rows. */
export function addonOperatorFleetHasRollupExtra(operatorId: string): boolean {
  return (FLEET_INSTALLED_ROLLUP_EXTRA[operatorId] ?? 0) > 0
}

export function formatAddonOperatorFleetSummary(
  summary: AddonOperatorFleetSummary,
): string {
  if (summary.total === 0) {
    return 'No clusters yet'
  }
  const parts: string[] = []
  if (summary.installed > 0) {
    parts.push(`${summary.installed} Installed`)
  }
  if (summary.failed > 0) {
    parts.push(`${summary.failed} Failed`)
  }
  if (summary.installing > 0) {
    parts.push(`${summary.installing} Installing`)
  }
  if (summary.pending > 0) {
    parts.push(`${summary.pending} Pending`)
  }
  return parts.join(' · ')
}

export function addonOperatorInstallStatusLabel(
  status: AddonOperatorInstallStatus,
): string {
  switch (status) {
    case 'pending':
      return 'Pending'
    case 'installing':
      return 'Installing'
    case 'installed':
      return 'Installed'
    case 'failed':
      return 'Failed'
  }
}

export function addonOperatorInstallStatusColor(
  status: AddonOperatorInstallStatus,
): 'green' | 'red' | 'orange' | 'blue' | 'grey' {
  switch (status) {
    case 'installed':
      return 'green'
    case 'failed':
      return 'red'
    case 'installing':
      return 'blue'
    case 'pending':
      return 'orange'
  }
}

/** Per-cluster install row for Tenant Admin / Tenant User cluster details. */
export function getClusterAddonOperatorInstallStatus(
  clusterName: string,
  operatorId: string,
): AddonOperatorClusterInstall | null {
  return (
    FLEET_INSTALLS.find(
      (entry) => entry.clusterName === clusterName && entry.operatorId === operatorId,
    ) ?? null
  )
}

/** Fleet rows tied to a catalog offering name (Tenant Admin catalog item detail). */
export function listCatalogItemAddonOperatorInstalls(
  catalogItemName: string,
): AddonOperatorClusterInstall[] {
  const needle = catalogItemName.trim().toLowerCase()
  if (!needle) {
    return []
  }
  return FLEET_INSTALLS.filter(
    (entry) => entry.catalogItemName.trim().toLowerCase() === needle,
  )
}

export function summarizeAddonOperatorInstalls(
  installs: readonly AddonOperatorClusterInstall[],
): AddonOperatorFleetSummary {
  const summary: AddonOperatorFleetSummary = {
    pending: 0,
    installing: 0,
    installed: 0,
    failed: 0,
    total: installs.length,
  }
  for (const entry of installs) {
    summary[entry.status] += 1
  }
  return summary
}
