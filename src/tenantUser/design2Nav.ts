import { tenantUserNavDesign2 } from '../navCompare/navData'
import type { TenantNavItem } from '../tenantShell/constants'
import type { TenantUserNavId } from './storage'

/** Design 2 Navigation structure leaf → workspace nav id. */
const DESIGN2_LEAF_TO_WORKSPACE: Record<string, TenantUserNavId> = {
  overview: 'overview',
  catalog: 'catalog',
  'bare-metal': 'services-baremetal',
  clusters: 'services-clusters',
  'virtual-machines': 'services-virtual-machines',
  projects: 'projects-teams',
  volumes: 'storage-volumes',
  'virtual-networks': 'networking-virtual-networks',
  subnets: 'networking-subnets',
  'security-groups': 'networking-security-groups',
  'external-ips': 'networking-external-ip-pools',
  notifications: 'notifications',
  secrets: 'secrets',
  'activity-log': 'activity-log',
}

/** Sidebar items for Design 2, aligned with Navigation structure — Tenant User. */
export function getTenantUserDesign2NavItems(): TenantNavItem[] {
  return tenantUserNavDesign2.nav.map((row) => {
    if (row.kind === 'link') {
      return {
        id: DESIGN2_LEAF_TO_WORKSPACE[row.id] ?? 'catalog',
        label: row.label,
      }
    }

    return {
      id: row.groupId,
      label: row.label,
      children: row.children.map((child) => ({
        id: DESIGN2_LEAF_TO_WORKSPACE[child.id] ?? 'catalog',
        label: child.label,
      })),
    }
  })
}

export const TENANT_USER_DESIGN2_DEFAULT_EXPANDED = tenantUserNavDesign2.defaultExpanded

export function isTenantUserDesign2PlaceholderNavId(navId: TenantUserNavId): boolean {
  return (
    navId === 'storage-volumes' ||
    navId === 'networking-subnets' ||
    navId === 'networking-security-groups'
  )
}

export function getTenantUserDesign2PlaceholderCopy(
  navId: TenantUserNavId,
): { title: string; description: string } | null {
  switch (navId) {
    case 'storage-volumes':
      return {
        title: 'Volumes',
        description: 'Create and manage the disks attached to your workloads.',
      }
    case 'networking-subnets':
      return {
        title: 'Subnets',
        description: 'Subnets within your virtual networks for workload placement.',
      }
    case 'networking-security-groups':
      return {
        title: 'Security groups',
        description: 'Traffic rules that protect the instances you work with.',
      }
    default:
      return null
  }
}
