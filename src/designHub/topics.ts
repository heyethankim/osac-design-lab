import {
  buildNavigationStructurePath,
  buildProviderCreateCatalogItemPath,
  buildProviderOrganizationsPath,
  buildProviderWorkspacePath,
  buildTenantAdminCatalogPath,
  buildTenantAdminServiceAccountsPath,
  buildTenantAdminWorkspacePath,
  buildTenantUserWorkspacePath,
  NAVIGATION_STRUCTURE_TOPIC_ID,
  WORKSPACE_ACTION_REGISTER_TENANT,
  WORKSPACE_DESIGN_MULTI_SERVICE,
  WORKSPACE_DESIGN_PARAM,
  WORKSPACE_DESIGN_VM_NO_SERVICE,
  WORKSPACE_WIDTH_FULL,
  WORKSPACE_WIDTH_MAX,
  WORKSPACE_WIDTH_PARAM,
} from '../shared/workspaceNavUrl'

export const TOPIC_CATALOG_ITEM_CREATION = 'catalog-item-creation'
export const TOPIC_ADDON_OPERATORS = 'addon-operators'
export const TOPIC_FULL_VS_MAX_WIDTH = 'full-vs-max-width'
export const TOPIC_NAVIGATION_STRUCTURE = NAVIGATION_STRUCTURE_TOPIC_ID
export const TOPIC_SERVICE_ACCOUNTS = 'service-accounts'
export const TOPIC_EXTERNAL_BILLING_ID = 'external-billing-id'
export const TOPIC_MULTI_SERVICE_CATALOG = 'multi-service-catalog'
export const TOPIC_TENANT_CONTEXT_SWITCHER = 'tenant-context-switcher'
export const TOPIC_QUOTA_MANAGEMENT = 'quota-management'
export const TOPIC_NOTIFICATIONS = 'notifications'

export type DesignHubOption = {
  key: string
  label: string
  to?: string
  href?: string
  /** Stakeholder-approved alternative for this topic. */
  approved?: boolean
  /** Per-design fix version when alternatives ship on different trains. */
  fixVersion?: string
  isCurrent: (pathname: string, searchParams: URLSearchParams) => boolean
}

function designParamIs(searchParams: URLSearchParams, value: string): boolean {
  return searchParams.get(WORKSPACE_DESIGN_PARAM)?.trim() === value
}

function widthParamIs(searchParams: URLSearchParams, value: string): boolean {
  return searchParams.get(WORKSPACE_WIDTH_PARAM)?.trim() === value
}

/** Design options available in the hub banner for a topic (when opened with hub=1). */
export const DESIGN_HUB_TOPIC_OPTIONS: Record<string, readonly DesignHubOption[]> = {
  [TOPIC_MULTI_SERVICE_CATALOG]: [
    {
      key: '1',
      label: 'Service filters',
      to: buildTenantAdminCatalogPath({ topic: TOPIC_MULTI_SERVICE_CATALOG, design: '1' }),
      isCurrent: (_p, s) => designParamIs(s, '1') || !s.get(WORKSPACE_DESIGN_PARAM),
    },
    {
      key: '2',
      label: 'Service tabs',
      approved: true,
      to: buildTenantAdminCatalogPath({ topic: TOPIC_MULTI_SERVICE_CATALOG, design: '2' }),
      isCurrent: (_p, s) => designParamIs(s, '2'),
    },
  ],
  [TOPIC_EXTERNAL_BILLING_ID]: [
    {
      key: '2',
      label: '0.4',
      to: buildProviderOrganizationsPath({
        topic: TOPIC_EXTERNAL_BILLING_ID,
        design: '2',
        action: WORKSPACE_ACTION_REGISTER_TENANT,
      }),
      isCurrent: (_p, s) => designParamIs(s, '2'),
    },
    {
      key: '1',
      label: '0.6',
      to: buildProviderOrganizationsPath({
        topic: TOPIC_EXTERNAL_BILLING_ID,
        design: '1',
        action: WORKSPACE_ACTION_REGISTER_TENANT,
      }),
      isCurrent: (_p, s) => designParamIs(s, '1') || !s.get(WORKSPACE_DESIGN_PARAM),
    },
  ],
  [TOPIC_SERVICE_ACCOUNTS]: [
    {
      key: '1',
      label: 'Design 1',
      to: buildTenantAdminServiceAccountsPath({ topic: TOPIC_SERVICE_ACCOUNTS, design: '1' }),
      isCurrent: (_p, s) => designParamIs(s, '1') || !s.get(WORKSPACE_DESIGN_PARAM),
    },
    {
      key: '2',
      label: 'Design 2',
      approved: true,
      to: buildTenantAdminServiceAccountsPath({ topic: TOPIC_SERVICE_ACCOUNTS, design: '2' }),
      isCurrent: (_p, s) => designParamIs(s, '2'),
    },
  ],
  [TOPIC_NAVIGATION_STRUCTURE]: [
    {
      key: '1',
      label: 'Original',
      to: buildNavigationStructurePath(TOPIC_NAVIGATION_STRUCTURE, { design: '1' }),
      isCurrent: (_p, s) => designParamIs(s, '1') || !s.get(WORKSPACE_DESIGN_PARAM),
    },
    {
      key: '2',
      label: 'Reorganized',
      to: buildNavigationStructurePath(TOPIC_NAVIGATION_STRUCTURE, { design: '2' }),
      approved: true,
      isCurrent: (_p, s) => designParamIs(s, '2'),
    },
  ],
  [TOPIC_CATALOG_ITEM_CREATION]: [
    {
      key: '1',
      label: 'Design 1',
      to: buildProviderCreateCatalogItemPath({
        design: WORKSPACE_DESIGN_MULTI_SERVICE,
        topic: TOPIC_CATALOG_ITEM_CREATION,
      }),
      isCurrent: (_p, s) => designParamIs(s, WORKSPACE_DESIGN_MULTI_SERVICE),
    },
    {
      key: '2',
      label: 'Design 2',
      approved: true,
      to: buildProviderCreateCatalogItemPath({
        design: WORKSPACE_DESIGN_VM_NO_SERVICE,
        topic: TOPIC_CATALOG_ITEM_CREATION,
      }),
      isCurrent: (_p, s) =>
        designParamIs(s, WORKSPACE_DESIGN_VM_NO_SERVICE) || !s.get(WORKSPACE_DESIGN_PARAM),
    },
  ],
  /** Library → create → provision → provisioned detail for Add-on operators. */
  [TOPIC_ADDON_OPERATORS]: [
    {
      key: 'provider-admin',
      label: 'Provider Admin',
      to: buildProviderWorkspacePath({
        nav: 'catalog-addon-operators',
        topic: TOPIC_ADDON_OPERATORS,
        design: '2',
      }),
      isCurrent: (pathname, s) =>
        pathname.startsWith('/provider/') &&
        s.get('nav')?.trim() === 'catalog-addon-operators',
    },
    {
      key: 'create-cluster',
      label: 'Catalog item creation',
      to: buildProviderCreateCatalogItemPath({
        design: WORKSPACE_DESIGN_VM_NO_SERVICE,
        service: 'cluster',
        step: 'addon-operators',
        topic: TOPIC_ADDON_OPERATORS,
      }),
      isCurrent: (pathname, s) =>
        pathname.startsWith('/provider/') &&
        s.get('nav')?.trim() !== 'catalog-addon-operators' &&
        s.get('service')?.trim() === 'cluster' &&
        (s.get('step')?.trim() === 'addon-operators' || !s.get('step')),
    },
    {
      key: 'provision',
      label: 'Provision',
      to: buildTenantAdminCatalogPath({
        topic: TOPIC_ADDON_OPERATORS,
        design: '2',
        service: 'cluster',
      }),
      isCurrent: (pathname, s) =>
        pathname.includes('/tenant-admin/') &&
        s.get('nav')?.trim() === 'catalog' &&
        s.get('topic')?.trim() === TOPIC_ADDON_OPERATORS,
    },
    {
      key: 'provisioned',
      label: 'Detail page',
      to: buildTenantAdminWorkspacePath({
        nav: 'services-clusters',
        topic: TOPIC_ADDON_OPERATORS,
        design: '2',
        instance: 'ocp-cluster-04',
      }),
      isCurrent: (pathname, s) =>
        pathname.includes('/tenant-admin/') &&
        s.get('nav')?.trim() === 'services-clusters' &&
        s.get('topic')?.trim() === TOPIC_ADDON_OPERATORS &&
        (s.get('instance')?.trim() === 'ocp-cluster-04' ||
          s.get('instance')?.trim() === 'instance-demo-cluster-04'),
    },
  ],
  // Single design — no hub Design 1/2 tabs.
  [TOPIC_TENANT_CONTEXT_SWITCHER]: [],
  /** Design 2 shells — switch by persona. */
  [TOPIC_QUOTA_MANAGEMENT]: [
    {
      key: 'provider-admin',
      label: 'Provider Admin',
      to: buildProviderWorkspacePath({
        nav: 'administration-quotas',
        topic: TOPIC_QUOTA_MANAGEMENT,
        design: '2',
      }),
      isCurrent: (pathname) => pathname.startsWith('/provider/'),
    },
    {
      key: 'tenant-admin',
      label: 'Tenant Admin',
      to: buildTenantAdminWorkspacePath({
        nav: 'administration-quotas',
        topic: TOPIC_QUOTA_MANAGEMENT,
        design: '2',
      }),
      isCurrent: (pathname) => pathname.includes('/tenant-admin/'),
    },
  ],
  [TOPIC_NOTIFICATIONS]: [
    {
      key: 'provider-admin',
      label: 'Provider Admin',
      to: buildProviderWorkspacePath({
        nav: 'administration-notifications',
        topic: TOPIC_NOTIFICATIONS,
        design: '2',
      }),
      isCurrent: (pathname) => pathname.startsWith('/provider/'),
    },
    {
      key: 'tenant-admin',
      label: 'Tenant Admin',
      to: buildTenantAdminWorkspacePath({
        nav: 'administration-notifications',
        topic: TOPIC_NOTIFICATIONS,
        design: '2',
      }),
      isCurrent: (pathname) => pathname.includes('/tenant-admin/'),
    },
    {
      key: 'tenant-user',
      label: 'Tenant User',
      to: buildTenantUserWorkspacePath({
        nav: 'notifications',
        topic: TOPIC_NOTIFICATIONS,
        design: '2',
      }),
      isCurrent: (pathname) => pathname.includes('/tenant-user/'),
    },
  ],
  [TOPIC_FULL_VS_MAX_WIDTH]: [
    {
      key: '1',
      label: 'Full width',
      to: buildProviderCreateCatalogItemPath({
        width: WORKSPACE_WIDTH_FULL,
        service: 'baremetal',
        step: 'hardware',
        topic: TOPIC_FULL_VS_MAX_WIDTH,
      }),
      isCurrent: (_p, s) => widthParamIs(s, WORKSPACE_WIDTH_FULL),
    },
    {
      key: '2',
      label: 'Max width',
      approved: true,
      to: buildProviderCreateCatalogItemPath({
        width: WORKSPACE_WIDTH_MAX,
        service: 'baremetal',
        step: 'hardware',
        topic: TOPIC_FULL_VS_MAX_WIDTH,
      }),
      isCurrent: (_p, s) => widthParamIs(s, WORKSPACE_WIDTH_MAX),
    },
  ],
}

export function getDesignHubTopicOptions(topicId: string | null | undefined): readonly DesignHubOption[] {
  if (!topicId) {
    return []
  }
  return DESIGN_HUB_TOPIC_OPTIONS[topicId] ?? []
}
