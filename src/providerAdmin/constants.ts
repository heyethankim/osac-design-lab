export type ProviderAdminNavId =
  | 'overview'
  | 'catalog'
  | 'catalog-instance-types'
  | 'catalog-disk-images'
  | 'catalog-addon-operators'
  | 'services-baremetal'
  | 'services-clusters'
  | 'services-models'
  | 'services-virtual-machines'
  | 'projects-teams'
  | 'networking'
  | 'networking-virtual-networks'
  | 'networking-subnets'
  | 'networking-security-groups'
  | 'networking-external-ip-pools'
  | 'networking-network-class'
  | 'secrets'
  | 'storage-backends'
  | 'storage-tiers'
  | 'infrastructure-data-centers'
  | 'infrastructure-hardware-inventory'
  | 'infrastructure-bmaas-templates'
  | 'administration-organizations'
  | 'administration-quotas'
  | 'administration-notifications'
  | 'administration-billing'
  | 'administration-rate-cards'
  | 'system'

export type ProviderAdminNavItem = {
  id: ProviderAdminNavId
  label: string
}

export const PROVIDER_ADMIN_NAV_ITEMS: ProviderAdminNavItem[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'catalog', label: 'Catalog' },
]

export const PROVIDER_ADMIN_SERVICES_NAV_ITEMS: ProviderAdminNavItem[] = [
  { id: 'services-baremetal', label: 'Bare metal' },
  { id: 'services-clusters', label: 'Clusters' },
  { id: 'services-models', label: 'Models' },
  { id: 'services-virtual-machines', label: 'Virtual machines' },
]

export const PROVIDER_ADMIN_NETWORKING_NAV_ID: ProviderAdminNavId = 'networking'
export const PROVIDER_ADMIN_NETWORKING_NAV_LABEL = 'External IP pools'

export const PROVIDER_ADMIN_INFRASTRUCTURE_NAV_ITEMS: ProviderAdminNavItem[] = [
  { id: 'infrastructure-data-centers', label: 'Data centers' },
  { id: 'infrastructure-hardware-inventory', label: 'Hardware inventory' },
  { id: 'infrastructure-bmaas-templates', label: 'Profiles & templates' },
]

export const PROVIDER_ADMIN_ADMINISTRATION_NAV_ITEMS: ProviderAdminNavItem[] = [
  { id: 'administration-organizations', label: 'Tenants' },
  { id: 'administration-quotas', label: 'Quotas' },
  { id: 'administration-notifications', label: 'Notifications' },
  { id: 'administration-billing', label: 'Billing' },
]

export function isServicesNavId(navId: string): boolean {
  return navId.startsWith('services-')
}

export function isNetworkingNavId(navId: string): boolean {
  return navId === PROVIDER_ADMIN_NETWORKING_NAV_ID || navId.startsWith('networking-')
}

export function isInfrastructureNavId(navId: string): boolean {
  return navId.startsWith('infrastructure-')
}

export function isAdministrationNavId(navId: string): boolean {
  return navId.startsWith('administration-')
}

export function isOrganizationsNavId(navId: string): boolean {
  return navId === 'administration-organizations'
}

/** Provider admin no longer exposes tenant workspace sections in the shell. */
export function resolveProviderAdminNavId(navId: ProviderAdminNavId): ProviderAdminNavId {
  if (isServicesNavId(navId) || navId === 'projects-teams') {
    return 'catalog'
  }

  // Design 2 keeps Network class as its own page; collapse other legacy networking ids.
  if (navId === 'networking-network-class') {
    return navId
  }

  if (isNetworkingNavId(navId)) {
    return PROVIDER_ADMIN_NETWORKING_NAV_ID
  }

  return navId
}
