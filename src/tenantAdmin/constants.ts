export type TenantAdminNavId =
  | 'overview'
  | 'catalog'
  | 'services-baremetal'
  | 'services-clusters'
  | 'services-models'
  | 'services-virtual-machines'
  | 'projects-teams'
  | 'storage-volumes'
  | 'administration-roles'
  | 'administration-service-accounts'
  | 'administration-quotas'
  | 'administration-notifications'
  | 'administration-billing'
  | 'administration-identity-providers'
  | 'administration-activity-log'
  | 'networking-virtual-networks'
  | 'networking-subnets'
  | 'networking-security-groups'
  | 'networking-external-ip-pools'
  | 'secrets'

export type TenantAdminNavItem = {
  id: string
  label: string
  children?: ReadonlyArray<{ id: TenantAdminNavId; label: string }>
}

export type TenantAdminNavGroup = {
  id: string
  label: string
  items: TenantAdminNavItem[]
}

export const TENANT_ADMIN_SERVICES_NAV_ITEMS: ReadonlyArray<{
  id: TenantAdminNavId
  label: string
}> = [
  { id: 'services-baremetal', label: 'Bare metal' },
  { id: 'services-clusters', label: 'Clusters' },
  { id: 'services-models', label: 'Models' },
  { id: 'services-virtual-machines', label: 'Virtual machines' },
]

export const TENANT_EXTERNAL_IPS_PAGE_LABEL = 'External IPs'

/** Shown on tenant external IP pool surfaces — pools are provisioned by the provider, not tenants. */
export const TENANT_EXTERNAL_IP_POOL_MANAGED_BY_LABEL = 'Provider administrator'

export const TENANT_ADMIN_STORAGE_NAV_ITEMS: ReadonlyArray<{
  id: TenantAdminNavId
  label: string
}> = [{ id: 'storage-volumes', label: 'Volumes' }]

export const TENANT_ADMIN_NETWORKING_NAV_ITEMS: ReadonlyArray<{
  id: TenantAdminNavId
  label: string
}> = [
  { id: 'networking-virtual-networks', label: 'Virtual networks' },
  { id: 'networking-external-ip-pools', label: TENANT_EXTERNAL_IPS_PAGE_LABEL },
]

export const TENANT_ADMIN_ADMINISTRATION_NAV_ITEMS: ReadonlyArray<{
  id: TenantAdminNavId
  label: string
}> = [
  { id: 'administration-roles', label: 'Users' },
  { id: 'administration-service-accounts', label: 'Service accounts' },
  { id: 'administration-identity-providers', label: 'Identity provider' },
  { id: 'administration-quotas', label: 'Quotas' },
  { id: 'administration-notifications', label: 'Notifications' },
  { id: 'administration-billing', label: 'Billing' },
]

export const TENANT_ADMIN_NAV_ITEMS: TenantAdminNavItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'catalog', label: 'Catalog' },
  {
    id: 'services',
    label: 'Services',
    children: TENANT_ADMIN_SERVICES_NAV_ITEMS,
  },
  { id: 'projects-teams', label: 'Projects' },
  {
    id: 'storage',
    label: 'Storage',
    children: TENANT_ADMIN_STORAGE_NAV_ITEMS,
  },
  {
    id: 'networking',
    label: 'Networking',
    children: TENANT_ADMIN_NETWORKING_NAV_ITEMS,
  },
  {
    id: 'administration',
    label: 'Administration',
    children: TENANT_ADMIN_ADMINISTRATION_NAV_ITEMS,
  },
  { id: 'secrets', label: 'Secrets' },
]

export function getTenantAdminLeafNavItems(
  items: readonly TenantAdminNavItem[] = TENANT_ADMIN_NAV_ITEMS,
): Array<{ id: TenantAdminNavId; label: string }> {
  return items.flatMap((item) =>
    item.children?.length
      ? [...item.children]
      : [{ id: item.id as TenantAdminNavId, label: item.label }],
  )
}

export function isNetworkingNavId(navId: string): boolean {
  return navId.startsWith('networking-')
}

export function isServicesNavId(navId: string): boolean {
  return navId.startsWith('services-')
}

export function isStorageNavId(navId: string): boolean {
  return navId.startsWith('storage-')
}

export function isAdministrationNavId(navId: string): boolean {
  return navId.startsWith('administration-')
}

/** @deprecated Use TENANT_ADMIN_NAV_ITEMS for navigation. */
export const TENANT_ADMIN_NAV_GROUPS: TenantAdminNavGroup[] = [
  {
    id: 'main',
    label: '',
    items: TENANT_ADMIN_NAV_ITEMS,
  },
]
