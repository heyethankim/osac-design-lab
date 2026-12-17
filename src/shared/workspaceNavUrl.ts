import type { NavigateOptions, SetURLSearchParams } from 'react-router-dom'

/** Query key for an open catalog item detail page (display name or catalog item id). */
export const WORKSPACE_CATALOG_ITEM_PARAM = 'item'

/** Query key for an open service instance detail page (instance name or id). */
export const WORKSPACE_INSTANCE_PARAM = 'instance'

/** Query key for an open notification alert detail (`Notifications → Alerts`). */
export const WORKSPACE_NOTIFICATION_PARAM = 'notification'

/** Query key for Notifications tab deep-link (`alerts` | `rules` | `broadcasts`). */
export const WORKSPACE_NOTIFICATIONS_TAB_PARAM = 'notificationsTab'

/** Tab value: Rules (`Notifications → Rules`). */
export const WORKSPACE_NOTIFICATIONS_TAB_RULES = 'rules'

/** Query key for Quotas deep-link focus (e.g. platform GPU capacity from an alert). */
export const WORKSPACE_QUOTA_FOCUS_PARAM = 'quotaFocus'

/** Focus value: Platform GPU physical pool (H100 + A100). */
export const WORKSPACE_QUOTA_FOCUS_PLATFORM_GPU = 'platform-gpu'

/** Query key for Catalog deep-link focus (e.g. publish-blocked related checks). */
export const WORKSPACE_CATALOG_FOCUS_PARAM = 'catalogFocus'

/** Focus value: catalog item publish blocked with related validation checks. */
export const WORKSPACE_CATALOG_FOCUS_PUBLISH_BLOCKED = 'publish-blocked'

/** @deprecated Use WORKSPACE_CATALOG_FOCUS_PUBLISH_BLOCKED. */
export const WORKSPACE_CATALOG_FOCUS_PROVISION_FAILED = WORKSPACE_CATALOG_FOCUS_PUBLISH_BLOCKED

/** Query key for an open tenant detail page on Administration → Tenants. */
export const WORKSPACE_ORGANIZATION_PARAM = 'tenant'

/** Query key for a workspace create/register wizard flow. */
export const WORKSPACE_ACTION_PARAM = 'action'

/** Query key for wizard content width comparison (`max` vs `full`). */
export const WORKSPACE_WIDTH_PARAM = 'width'

/** Query key for deep-linking a create-catalog wizard step (step id, e.g. `hardware`). */
export const WORKSPACE_STEP_PARAM = 'step'

/** Query key for deep-linking a create-catalog service (`baremetal`, `cluster`, …). */
export const WORKSPACE_SERVICE_PARAM = 'service'

/**
 * Query key for catalog-item creation design variants.
 * `1` = multi-service wizard with Service; `2` = VM wizard without Service step.
 */
export const WORKSPACE_DESIGN_PARAM = 'design'
export const WORKSPACE_DESIGN_MULTI_SERVICE = '1'
export const WORKSPACE_DESIGN_VM_NO_SERVICE = '2'

/** Query key marking a page opened from the design-topics landing (`hub=1`). */
export const WORKSPACE_HUB_PARAM = 'hub'
export const WORKSPACE_HUB_VALUE = '1'

/** Query key for the landing topic id when opened from a design link. */
export const WORKSPACE_TOPIC_PARAM = 'topic'

/** Landing query key to soft-highlight a topic card after “Back to home”. */
export const LANDING_FOCUS_TOPIC_PARAM = 'focus'

/** Landing query key for shareable topic search (`/?q=addon`). */
export const LANDING_SEARCH_PARAM = 'q'

/** Landing query key for grid vs list browse mode (`/?view=list`). */
export const LANDING_VIEW_PARAM = 'view'
export const LANDING_VIEW_GRID = 'grid'
export const LANDING_VIEW_LIST = 'list'

export type LandingViewMode = typeof LANDING_VIEW_GRID | typeof LANDING_VIEW_LIST

export const WORKSPACE_ACTION_CREATE_CATALOG_ITEM = 'create-catalog-item'
export const WORKSPACE_ACTION_REGISTER_TENANT = 'register-tenant'
export const WORKSPACE_ACTION_CREATE_SERVICE_ACCOUNT = 'create-service-account'

export const WORKSPACE_WIDTH_MAX = 'max'
export const WORKSPACE_WIDTH_FULL = 'full'

export type WorkspaceAction =
  | typeof WORKSPACE_ACTION_CREATE_CATALOG_ITEM
  | typeof WORKSPACE_ACTION_REGISTER_TENANT
  | typeof WORKSPACE_ACTION_CREATE_SERVICE_ACCOUNT

export type WorkspaceWidthMode = typeof WORKSPACE_WIDTH_MAX | typeof WORKSPACE_WIDTH_FULL

export type CatalogCreateDesignId =
  | typeof WORKSPACE_DESIGN_VM_NO_SERVICE
  | typeof WORKSPACE_DESIGN_MULTI_SERVICE

export function getWorkspaceDesignParam(
  searchParams: URLSearchParams,
): CatalogCreateDesignId | null {
  const value = searchParams.get(WORKSPACE_DESIGN_PARAM)?.trim()
  if (value === WORKSPACE_DESIGN_VM_NO_SERVICE || value === WORKSPACE_DESIGN_MULTI_SERVICE) {
    return value
  }
  return null
}

export type WorkspaceQuotaFocus = typeof WORKSPACE_QUOTA_FOCUS_PLATFORM_GPU

export type WorkspaceCatalogFocus = typeof WORKSPACE_CATALOG_FOCUS_PUBLISH_BLOCKED

export type WorkspaceNotificationsTab = typeof WORKSPACE_NOTIFICATIONS_TAB_RULES

export type SyncWorkspaceNavOptions = NavigateOptions & {
  /**
   * Left-nav landing navigation: always clear `?item=` so re-selecting Catalog
   * (or any section) returns to the list view instead of keeping a detail open.
   */
  showLanding?: boolean
  /** Open a notification inbox detail, or `null` to clear `?notification=`. */
  notificationId?: string | null
  /** Open Notifications on a specific tab, or `null` to clear `?notificationsTab=`. */
  notificationsTab?: WorkspaceNotificationsTab | null
  /** Open Quotas with a focus context, or `null` to clear `?quotaFocus=`. */
  quotaFocus?: WorkspaceQuotaFocus | null
  /** Open Catalog with a focus context, or `null` to clear `?catalogFocus=`. */
  catalogFocus?: WorkspaceCatalogFocus | null
}

function isWorkspaceAction(value: string | null | undefined): value is WorkspaceAction {
  return (
    value === WORKSPACE_ACTION_CREATE_CATALOG_ITEM ||
    value === WORKSPACE_ACTION_REGISTER_TENANT ||
    value === WORKSPACE_ACTION_CREATE_SERVICE_ACCOUNT
  )
}

export function getWorkspaceCatalogItemParam(searchParams: URLSearchParams): string | null {
  const value = searchParams.get(WORKSPACE_CATALOG_ITEM_PARAM)?.trim()
  return value || null
}

export function getWorkspaceOrganizationParam(searchParams: URLSearchParams): string | null {
  const value = searchParams.get(WORKSPACE_ORGANIZATION_PARAM)?.trim()
  return value || null
}

export function getWorkspaceInstanceParam(searchParams: URLSearchParams): string | null {
  const value = searchParams.get(WORKSPACE_INSTANCE_PARAM)?.trim()
  return value || null
}

export function getWorkspaceNotificationParam(searchParams: URLSearchParams): string | null {
  const value = searchParams.get(WORKSPACE_NOTIFICATION_PARAM)?.trim()
  return value || null
}

export function getWorkspaceNotificationsTabParam(
  searchParams: URLSearchParams,
): WorkspaceNotificationsTab | null {
  const value = searchParams.get(WORKSPACE_NOTIFICATIONS_TAB_PARAM)?.trim()
  if (value === WORKSPACE_NOTIFICATIONS_TAB_RULES) {
    return value
  }
  return null
}

export function getWorkspaceQuotaFocusParam(
  searchParams: URLSearchParams,
): WorkspaceQuotaFocus | null {
  const value = searchParams.get(WORKSPACE_QUOTA_FOCUS_PARAM)?.trim()
  if (value === WORKSPACE_QUOTA_FOCUS_PLATFORM_GPU) {
    return value
  }
  return null
}

export function isNotificationsWorkspaceNav(navId: string): boolean {
  return navId === 'administration-notifications' || navId === 'notifications'
}

export function isQuotasWorkspaceNav(navId: string): boolean {
  return navId === 'administration-quotas' || navId === 'quotas'
}

export function isCatalogWorkspaceNav(navId: string): boolean {
  return navId === 'catalog'
}

export function getWorkspaceCatalogFocusParam(
  searchParams: URLSearchParams,
): WorkspaceCatalogFocus | null {
  const value = searchParams.get(WORKSPACE_CATALOG_FOCUS_PARAM)?.trim()
  if (
    value === WORKSPACE_CATALOG_FOCUS_PUBLISH_BLOCKED ||
    value === 'provision-failed'
  ) {
    return WORKSPACE_CATALOG_FOCUS_PUBLISH_BLOCKED
  }
  return null
}

/** Open or clear Catalog focus via `?catalogFocus=`. */
export function syncWorkspaceCatalogFocusParam(
  setSearchParams: SetURLSearchParams,
  catalogFocus: WorkspaceCatalogFocus | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentFocus = current.get(WORKSPACE_CATALOG_FOCUS_PARAM)
    if (!catalogFocus) {
      if (!currentFocus) {
        return current
      }
      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_CATALOG_FOCUS_PARAM)
      return next
    }

    if (currentFocus === catalogFocus) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set(WORKSPACE_CATALOG_FOCUS_PARAM, catalogFocus)
    return next
  }, options)
}

/** Open or clear Quotas focus via `?quotaFocus=`. */
export function syncWorkspaceQuotaFocusParam(
  setSearchParams: SetURLSearchParams,
  quotaFocus: WorkspaceQuotaFocus | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentFocus = current.get(WORKSPACE_QUOTA_FOCUS_PARAM)
    if (!quotaFocus) {
      if (!currentFocus) {
        return current
      }
      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_QUOTA_FOCUS_PARAM)
      return next
    }

    if (currentFocus === quotaFocus) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set(WORKSPACE_QUOTA_FOCUS_PARAM, quotaFocus)
    return next
  }, options)
}

/** Open or close a notification alert detail via `?notification=`. */
export function syncWorkspaceNotificationParam(
  setSearchParams: SetURLSearchParams,
  notificationId: string | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentId = current.get(WORKSPACE_NOTIFICATION_PARAM)
    if (!notificationId) {
      if (!currentId) {
        return current
      }
      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_NOTIFICATION_PARAM)
      return next
    }

    if (currentId === notificationId) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set(WORKSPACE_NOTIFICATION_PARAM, notificationId)
    next.delete(WORKSPACE_NOTIFICATIONS_TAB_PARAM)
    return next
  }, options)
}

/** Open Notifications on a tab via `?notificationsTab=`, or clear the param. */
export function syncWorkspaceNotificationsTabParam(
  setSearchParams: SetURLSearchParams,
  tab: WorkspaceNotificationsTab | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentTab = current.get(WORKSPACE_NOTIFICATIONS_TAB_PARAM)
    if (!tab) {
      if (!currentTab) {
        return current
      }
      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_NOTIFICATIONS_TAB_PARAM)
      return next
    }

    if (currentTab === tab) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set(WORKSPACE_NOTIFICATIONS_TAB_PARAM, tab)
    next.delete(WORKSPACE_NOTIFICATION_PARAM)
    return next
  }, options)
}

export function getWorkspaceActionParam(searchParams: URLSearchParams): WorkspaceAction | null {
  const value = searchParams.get(WORKSPACE_ACTION_PARAM)?.trim()
  return isWorkspaceAction(value) ? value : null
}

export function getWorkspaceWidthParam(searchParams: URLSearchParams): WorkspaceWidthMode | null {
  const value = searchParams.get(WORKSPACE_WIDTH_PARAM)?.trim()
  if (value === WORKSPACE_WIDTH_MAX || value === WORKSPACE_WIDTH_FULL) {
    return value
  }
  return null
}

export function getWorkspaceStepParam(searchParams: URLSearchParams): string | null {
  const value = searchParams.get(WORKSPACE_STEP_PARAM)?.trim()
  return value || null
}

/**
 * Resolve 1-based PatternFly Wizard `startIndex` from `?step=`.
 * Falls back to `fallbackIndex` (default 1) when missing or unknown.
 */
export function resolveWorkspaceWizardStartIndex(
  steps: readonly { id: string }[],
  stepParam: string | null | undefined,
  fallbackIndex = 1,
): number {
  if (!stepParam || steps.length === 0) {
    return fallbackIndex
  }

  const index = steps.findIndex((step) => step.id === stepParam)
  return index >= 0 ? index + 1 : fallbackIndex
}

export function getWorkspaceServiceParam(searchParams: URLSearchParams): string | null {
  const value = searchParams.get(WORKSPACE_SERVICE_PARAM)?.trim()
  return value || null
}

export function getWorkspaceHubParam(searchParams: URLSearchParams): boolean {
  return searchParams.get(WORKSPACE_HUB_PARAM)?.trim() === WORKSPACE_HUB_VALUE
}

export function getWorkspaceTopicParam(searchParams: URLSearchParams): string | null {
  const value = searchParams.get(WORKSPACE_TOPIC_PARAM)?.trim()
  return value || null
}

export function getLandingFocusTopicParam(searchParams: URLSearchParams): string | null {
  const value = searchParams.get(LANDING_FOCUS_TOPIC_PARAM)?.trim()
  return value || null
}

export function getLandingSearchParam(searchParams: URLSearchParams): string {
  return searchParams.get(LANDING_SEARCH_PARAM) ?? ''
}

export function getLandingViewParam(
  searchParams: URLSearchParams,
): LandingViewMode | null {
  const value = searchParams.get(LANDING_VIEW_PARAM)?.trim()
  if (value === LANDING_VIEW_GRID || value === LANDING_VIEW_LIST) {
    return value
  }
  return null
}

/** Build a shareable landing URL for a topic search query. */
export function buildLandingSearchPath(query?: string | null): string {
  const trimmed = query?.trim()
  if (!trimmed) {
    return '/'
  }
  const params = new URLSearchParams({ [LANDING_SEARCH_PARAM]: trimmed })
  return `/?${params.toString()}`
}

/** Append design-hub flag (and optional topic) so prototype chrome + return focus work. */
export function withDesignHubParam(path: string, topicId?: string): string {
  const [pathname, search = ''] = path.split('?')
  const params = new URLSearchParams(search)
  params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  if (topicId) {
    params.set(WORKSPACE_TOPIC_PARAM, topicId)
  }
  const next = params.toString()
  return next ? `${pathname}?${next}` : pathname
}

export function buildDesignHubHomePath(topicId?: string | null): string {
  if (!topicId) {
    return '/'
  }
  const params = new URLSearchParams({ [LANDING_FOCUS_TOPIC_PARAM]: topicId })
  return `/?${params.toString()}`
}

/** Side-by-side navigation structure topic (Design Lab in-app migration of osac-nav). */
export const NAVIGATION_STRUCTURE_TOPIC_ID = 'navigation-structure'
export const NAVIGATION_STRUCTURE_PATH = '/design/navigation-structure'

export function buildNavigationStructurePath(
  topicId = NAVIGATION_STRUCTURE_TOPIC_ID,
  options?: { design?: string },
): string {
  const path = withDesignHubParam(NAVIGATION_STRUCTURE_PATH, topicId)
  if (!options?.design) {
    return path
  }
  const [pathname, search = ''] = path.split('?')
  const params = new URLSearchParams(search)
  params.set(WORKSPACE_DESIGN_PARAM, options.design)
  const next = params.toString()
  return next ? `${pathname}?${next}` : pathname
}

export function isServicesWorkspaceNav(navId: string): boolean {
  return navId.startsWith('services-')
}

export function buildProviderOrganizationWorkspacePath(organizationId: string): string {
  const params = new URLSearchParams({
    nav: 'administration-organizations',
    [WORKSPACE_ORGANIZATION_PARAM]: organizationId,
  })

  return `/provider/workspace?${params.toString()}`
}

export function buildProviderCatalogItemWorkspacePath(itemKey: string): string {
  const params = new URLSearchParams({
    nav: 'catalog',
    [WORKSPACE_CATALOG_ITEM_PARAM]: itemKey.trim(),
  })

  return `/provider/workspace?${params.toString()}`
}

export function buildProviderCreateCatalogItemPath(options?: {
  width?: WorkspaceWidthMode
  service?: string
  step?: string
  topic?: string
  design?: CatalogCreateDesignId
  fromDesignHub?: boolean
}): string {
  const params = new URLSearchParams({
    nav: 'catalog',
    [WORKSPACE_ACTION_PARAM]: WORKSPACE_ACTION_CREATE_CATALOG_ITEM,
  })
  if (options?.width) {
    params.set(WORKSPACE_WIDTH_PARAM, options.width)
  }
  if (options?.service) {
    params.set(WORKSPACE_SERVICE_PARAM, options.service)
  }
  if (options?.step) {
    params.set(WORKSPACE_STEP_PARAM, options.step)
  }
  if (options?.design) {
    params.set(WORKSPACE_DESIGN_PARAM, options.design)
  }
  if (options?.fromDesignHub !== false) {
    params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  }
  if (options?.topic) {
    params.set(WORKSPACE_TOPIC_PARAM, options.topic)
  }

  return `/provider/workspace?${params.toString()}`
}

export function buildProviderRegisterTenantPath(): string {
  const params = new URLSearchParams({
    nav: 'administration-organizations',
    [WORKSPACE_ACTION_PARAM]: WORKSPACE_ACTION_REGISTER_TENANT,
  })

  return `/provider/workspace?${params.toString()}`
}

/**
 * Keep `?nav=` in sync with the active workspace page so every view is URL-addressable.
 * Clears `?item=` when leaving Catalog, `?instance=` when leaving Services, or whenever
 * `showLanding` is set (left-nav clicks).
 */
export function syncWorkspaceNavParam(
  setSearchParams: SetURLSearchParams,
  navId: string,
  options?: SyncWorkspaceNavOptions,
): void {
  const showLanding = options?.showLanding === true
  const notificationId = options?.notificationId
  const notificationsTab = options?.notificationsTab
  const quotaFocus = options?.quotaFocus
  const catalogFocus = options?.catalogFocus
  const {
    showLanding: _showLanding,
    notificationId: _notificationId,
    notificationsTab: _notificationsTab,
    quotaFocus: _quotaFocus,
    catalogFocus: _catalogFocus,
    ...navigateOptions
  } = options ?? {}

  setSearchParams((current) => {
    const navMatches = current.get('nav') === navId
    const hasItem = current.has(WORKSPACE_CATALOG_ITEM_PARAM)
    const hasInstance = current.has(WORKSPACE_INSTANCE_PARAM)
    const hasTenant = current.has(WORKSPACE_ORGANIZATION_PARAM)
    const currentNotification = current.get(WORKSPACE_NOTIFICATION_PARAM)
    const currentNotificationsTab = current.get(WORKSPACE_NOTIFICATIONS_TAB_PARAM)
    const currentQuotaFocus = current.get(WORKSPACE_QUOTA_FOCUS_PARAM)
    const currentCatalogFocus = current.get(WORKSPACE_CATALOG_FOCUS_PARAM)
    const action = getWorkspaceActionParam(current)
    const shouldClearItem = showLanding || navId !== 'catalog'
    const shouldClearInstance = showLanding || !isServicesWorkspaceNav(navId)
    const shouldClearTenant = showLanding || navId !== 'administration-organizations'
    const shouldClearAction =
      showLanding ||
      (action === WORKSPACE_ACTION_CREATE_CATALOG_ITEM && navId !== 'catalog') ||
      (action === WORKSPACE_ACTION_REGISTER_TENANT && navId !== 'administration-organizations') ||
      (action === WORKSPACE_ACTION_CREATE_SERVICE_ACCOUNT &&
        navId !== 'administration-service-accounts')
    const shouldSetNotification = typeof notificationId === 'string' && notificationId.length > 0
    const shouldClearNotification =
      !shouldSetNotification &&
      (showLanding || !isNotificationsWorkspaceNav(navId) || notificationId === null)
    const shouldSetNotificationsTab =
      typeof notificationsTab === 'string' &&
      notificationsTab.length > 0 &&
      isNotificationsWorkspaceNav(navId) &&
      !shouldSetNotification
    const shouldClearNotificationsTab =
      !shouldSetNotificationsTab &&
      (showLanding ||
        !isNotificationsWorkspaceNav(navId) ||
        notificationsTab === null ||
        shouldSetNotification)
    const shouldSetQuotaFocus =
      typeof quotaFocus === 'string' && quotaFocus.length > 0 && isQuotasWorkspaceNav(navId)
    const shouldClearQuotaFocus =
      !shouldSetQuotaFocus &&
      (showLanding || !isQuotasWorkspaceNav(navId) || quotaFocus === null)
    const shouldSetCatalogFocus =
      typeof catalogFocus === 'string' && catalogFocus.length > 0 && isCatalogWorkspaceNav(navId)
    const shouldClearCatalogFocus =
      !shouldSetCatalogFocus &&
      (showLanding || !isCatalogWorkspaceNav(navId) || catalogFocus === null)
    const hasAction = Boolean(action)
    const notificationNeedsUpdate = shouldSetNotification
      ? currentNotification !== notificationId
      : shouldClearNotification && Boolean(currentNotification)
    const notificationsTabNeedsUpdate = shouldSetNotificationsTab
      ? currentNotificationsTab !== notificationsTab
      : shouldClearNotificationsTab && Boolean(currentNotificationsTab)
    const quotaFocusNeedsUpdate = shouldSetQuotaFocus
      ? currentQuotaFocus !== quotaFocus
      : shouldClearQuotaFocus && Boolean(currentQuotaFocus)
    const catalogFocusNeedsUpdate = shouldSetCatalogFocus
      ? currentCatalogFocus !== catalogFocus
      : shouldClearCatalogFocus && Boolean(currentCatalogFocus)

    if (
      navMatches &&
      !(shouldClearItem && hasItem) &&
      !(shouldClearInstance && hasInstance) &&
      !(shouldClearTenant && hasTenant) &&
      !(shouldClearAction && hasAction) &&
      !notificationNeedsUpdate &&
      !notificationsTabNeedsUpdate &&
      !quotaFocusNeedsUpdate &&
      !catalogFocusNeedsUpdate
    ) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set('nav', navId)
    if (shouldClearItem) {
      next.delete(WORKSPACE_CATALOG_ITEM_PARAM)
    }
    if (shouldClearInstance) {
      next.delete(WORKSPACE_INSTANCE_PARAM)
    }
    if (shouldClearTenant) {
      next.delete(WORKSPACE_ORGANIZATION_PARAM)
    }
    if (shouldClearAction) {
      next.delete(WORKSPACE_ACTION_PARAM)
    }
    if (shouldSetNotification) {
      next.set(WORKSPACE_NOTIFICATION_PARAM, notificationId)
    } else if (shouldClearNotification) {
      next.delete(WORKSPACE_NOTIFICATION_PARAM)
    }
    if (shouldSetNotificationsTab) {
      next.set(WORKSPACE_NOTIFICATIONS_TAB_PARAM, notificationsTab)
    } else if (shouldClearNotificationsTab) {
      next.delete(WORKSPACE_NOTIFICATIONS_TAB_PARAM)
    }
    if (shouldSetQuotaFocus) {
      next.set(WORKSPACE_QUOTA_FOCUS_PARAM, quotaFocus)
    } else if (shouldClearQuotaFocus) {
      next.delete(WORKSPACE_QUOTA_FOCUS_PARAM)
    }
    if (shouldSetCatalogFocus) {
      next.set(WORKSPACE_CATALOG_FOCUS_PARAM, catalogFocus)
    } else if (shouldClearCatalogFocus) {
      next.delete(WORKSPACE_CATALOG_FOCUS_PARAM)
    }
    return next
  }, navigateOptions)
}

/** Open or close a catalog item detail via `?item=`. */
export function syncWorkspaceCatalogItemParam(
  setSearchParams: SetURLSearchParams,
  item: string | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentItem = current.get(WORKSPACE_CATALOG_ITEM_PARAM)
    if (!item) {
      if (!currentItem) {
        return current
      }
      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_CATALOG_ITEM_PARAM)
      return next
    }

    if (currentItem === item) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set('nav', 'catalog')
    next.set(WORKSPACE_CATALOG_ITEM_PARAM, item)
    next.delete(WORKSPACE_ACTION_PARAM)
    return next
  }, options)
}

function getWorkspaceActionNav(action: WorkspaceAction): string {
  switch (action) {
    case WORKSPACE_ACTION_CREATE_CATALOG_ITEM:
      return 'catalog'
    case WORKSPACE_ACTION_CREATE_SERVICE_ACCOUNT:
      return 'administration-service-accounts'
    case WORKSPACE_ACTION_REGISTER_TENANT:
      return 'administration-organizations'
  }
}

/** Open or close a create/register wizard via `?action=`. */
export function syncWorkspaceActionParam(
  setSearchParams: SetURLSearchParams,
  action: WorkspaceAction | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentAction = getWorkspaceActionParam(current)
    if (!action) {
      if (!currentAction && !current.has(WORKSPACE_STEP_PARAM)) {
        return current
      }
      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_ACTION_PARAM)
      next.delete(WORKSPACE_STEP_PARAM)
      return next
    }

    const expectedNav = getWorkspaceActionNav(action)
    if (currentAction === action && current.get('nav') === expectedNav) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set('nav', expectedNav)
    if (action === WORKSPACE_ACTION_CREATE_CATALOG_ITEM) {
      next.delete(WORKSPACE_CATALOG_ITEM_PARAM)
    } else if (action === WORKSPACE_ACTION_REGISTER_TENANT) {
      next.delete(WORKSPACE_ORGANIZATION_PARAM)
    }
    next.set(WORKSPACE_ACTION_PARAM, action)
    // Wizard components set `?step=` after open; clear any stale step from a prior flow.
    next.delete(WORKSPACE_STEP_PARAM)
    return next
  }, options)
}

/** Keep `?step=` in sync with the active wizard step. */
export function syncWorkspaceStepParam(
  setSearchParams: SetURLSearchParams,
  stepId: string | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentStep = getWorkspaceStepParam(current)
    if (!stepId) {
      if (!currentStep) {
        return current
      }
      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_STEP_PARAM)
      return next
    }

    if (currentStep === stepId) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set(WORKSPACE_STEP_PARAM, stepId)
    return next
  }, options)
}

/** Tenant Admin → Catalog (Design Lab deep link). */
export function buildTenantAdminCatalogPath(options?: {
  tenant?: string
  topic?: string
  design?: string
  /** Design 2 service tab (`baremetal`, `cluster`, …). */
  service?: string
  item?: string
  fromDesignHub?: boolean
}): string {
  const tenant = options?.tenant?.trim() || 'northsummit'
  const params = new URLSearchParams({
    nav: 'catalog',
  })
  if (options?.fromDesignHub !== false) {
    params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  }
  if (options?.topic) {
    params.set(WORKSPACE_TOPIC_PARAM, options.topic)
  }
  if (options?.design) {
    params.set(WORKSPACE_DESIGN_PARAM, options.design)
  }
  if (options?.service?.trim()) {
    params.set(WORKSPACE_SERVICE_PARAM, options.service.trim())
  }
  if (options?.item?.trim()) {
    params.set(WORKSPACE_CATALOG_ITEM_PARAM, options.item.trim())
  }
  return `/tenant-admin/${tenant}/workspace?${params.toString()}`
}

/** Tenant Admin → Service accounts (Design Lab deep link). */
export function buildTenantAdminServiceAccountsPath(options?: {
  tenant?: string
  topic?: string
  design?: string
  fromDesignHub?: boolean
}): string {
  const tenant = options?.tenant?.trim() || 'northsummit'
  const params = new URLSearchParams({
    nav: 'administration-service-accounts',
  })
  if (options?.fromDesignHub !== false) {
    params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  }
  if (options?.topic) {
    params.set(WORKSPACE_TOPIC_PARAM, options.topic)
  }
  if (options?.design) {
    params.set(WORKSPACE_DESIGN_PARAM, options.design)
  }
  return `/tenant-admin/${tenant}/workspace?${params.toString()}`
}

/** Provider Admin → Tenants (External billing ID Design Lab deep link). */
export function buildProviderOrganizationsPath(options?: {
  topic?: string
  design?: string
  fromDesignHub?: boolean
  /** Open Register tenant (or another workspace action) immediately. */
  action?: WorkspaceAction
}): string {
  const params = new URLSearchParams({
    nav: 'administration-organizations',
  })
  if (options?.fromDesignHub !== false) {
    params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  }
  if (options?.topic) {
    params.set(WORKSPACE_TOPIC_PARAM, options.topic)
  }
  if (options?.design) {
    params.set(WORKSPACE_DESIGN_PARAM, options.design)
  }
  if (options?.action) {
    params.set(WORKSPACE_ACTION_PARAM, options.action)
  }
  return `/provider/workspace?${params.toString()}`
}

/** Provider Admin → Catalog with tenant context switcher (Design Lab). */
export function buildProviderTenantContextSwitcherPath(options?: {
  topic?: string
  design?: string
  fromDesignHub?: boolean
}): string {
  const params = new URLSearchParams({
    nav: 'catalog',
  })
  if (options?.fromDesignHub !== false) {
    params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  }
  if (options?.topic) {
    params.set(WORKSPACE_TOPIC_PARAM, options.topic)
  }
  if (options?.design) {
    params.set(WORKSPACE_DESIGN_PARAM, options.design)
  }
  return `/provider/workspace?${params.toString()}`
}

/** Provider Admin workspace deep link (Design Lab hub topics). */
export function buildProviderWorkspacePath(options?: {
  nav?: string
  topic?: string
  design?: string
  fromDesignHub?: boolean
}): string {
  const params = new URLSearchParams({
    nav: options?.nav?.trim() || 'overview',
  })
  if (options?.fromDesignHub !== false) {
    params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  }
  if (options?.topic) {
    params.set(WORKSPACE_TOPIC_PARAM, options.topic)
  }
  if (options?.design) {
    params.set(WORKSPACE_DESIGN_PARAM, options.design)
  }
  return `/provider/workspace?${params.toString()}`
}

/** Tenant Admin workspace deep link (Design Lab hub topics). */
export function buildTenantAdminWorkspacePath(options?: {
  tenant?: string
  nav?: string
  topic?: string
  design?: string
  instance?: string
  fromDesignHub?: boolean
}): string {
  const tenant = options?.tenant?.trim() || 'northsummit'
  const params = new URLSearchParams({
    nav: options?.nav?.trim() || 'overview',
  })
  if (options?.fromDesignHub !== false) {
    params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  }
  if (options?.topic) {
    params.set(WORKSPACE_TOPIC_PARAM, options.topic)
  }
  if (options?.design) {
    params.set(WORKSPACE_DESIGN_PARAM, options.design)
  }
  if (options?.instance?.trim()) {
    params.set(WORKSPACE_INSTANCE_PARAM, options.instance.trim())
  }
  return `/tenant-admin/${tenant}/workspace?${params.toString()}`
}

/** Tenant User workspace deep link (Design Lab hub topics). */
export function buildTenantUserWorkspacePath(options?: {
  tenant?: string
  nav?: string
  topic?: string
  design?: string
  fromDesignHub?: boolean
}): string {
  const tenant = options?.tenant?.trim() || 'northsummit'
  const params = new URLSearchParams({
    nav: options?.nav?.trim() || 'catalog',
  })
  if (options?.fromDesignHub !== false) {
    params.set(WORKSPACE_HUB_PARAM, WORKSPACE_HUB_VALUE)
  }
  if (options?.topic) {
    params.set(WORKSPACE_TOPIC_PARAM, options.topic)
  }
  if (options?.design) {
    params.set(WORKSPACE_DESIGN_PARAM, options.design)
  }
  return `/tenant-user/${tenant}/workspace?${params.toString()}`
}

/** Open or close a service instance detail via `?instance=`. */
export function syncWorkspaceInstanceParam(
  setSearchParams: SetURLSearchParams,
  instance: string | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentInstance = current.get(WORKSPACE_INSTANCE_PARAM)
    if (!instance) {
      if (!currentInstance) {
        return current
      }
      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_INSTANCE_PARAM)
      return next
    }

    if (currentInstance === instance) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set(WORKSPACE_INSTANCE_PARAM, instance)
    return next
  }, options)
}

/** Open or close a tenant detail page via `?tenant=` on Administration → Tenants. */
export function syncWorkspaceOrganizationParam(
  setSearchParams: SetURLSearchParams,
  organizationId: string | null,
  options?: NavigateOptions,
): void {
  setSearchParams((current) => {
    const currentOrganizationId = current.get(WORKSPACE_ORGANIZATION_PARAM)
    if (!organizationId) {
      if (!currentOrganizationId) {
        return current
      }

      const next = new URLSearchParams(current)
      next.delete(WORKSPACE_ORGANIZATION_PARAM)
      return next
    }

    if (
      current.get('nav') === 'administration-organizations' &&
      currentOrganizationId === organizationId
    ) {
      return current
    }

    const next = new URLSearchParams(current)
    next.set('nav', 'administration-organizations')
    next.set(WORKSPACE_ORGANIZATION_PARAM, organizationId)
    next.delete(WORKSPACE_ACTION_PARAM)
    return next
  }, options)
}

export function findInstanceByWorkspaceParam<
  T extends { id: string; name: string },
>(instances: readonly T[], instanceParam: string | null | undefined): T | null {
  if (!instanceParam) {
    return null
  }

  const key = instanceParam.trim().toLowerCase()
  if (!key) {
    return null
  }

  return (
    instances.find((instance) => instance.id.toLowerCase() === key) ??
    instances.find((instance) => instance.name.toLowerCase() === key) ??
    instances.find((instance) => instance.name.toLowerCase().includes(key)) ??
    null
  )
}

export function findCatalogItemByWorkspaceParam<
  T extends { catalogItemId?: string; displayName: string },
>(items: readonly T[], itemParam: string | null | undefined): T | null {
  if (!itemParam) {
    return null
  }

  const key = itemParam.trim().toLowerCase()
  if (!key) {
    return null
  }

  return (
    items.find((item) => item.catalogItemId?.toLowerCase() === key) ??
    items.find((item) => item.displayName.toLowerCase() === key) ??
    items.find((item) => item.displayName.toLowerCase().includes(key)) ??
    null
  )
}
