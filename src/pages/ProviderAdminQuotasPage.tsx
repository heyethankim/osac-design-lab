import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Alert,
  AlertActionCloseButton,
  AlertActionLink,
  Badge,
  Button,
  Content,
  Dropdown,
  DropdownItem,
  DropdownList,
  Flex,
  Form,
  FormGroup,
  FormSelect,
  FormSelectOption,
  Label,
  MenuToggle,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalVariant,
  NumberInput,
  Progress,
  ProgressMeasureLocation,
  SearchInput,
  Tab,
  Tabs,
  TabTitleText,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
  ToolbarToggleGroup,
} from '@patternfly/react-core'
import { FilterIcon } from '@patternfly/react-icons/dist/esm/icons/filter-icon'
import {
  ActionsColumn,
  SortByDirection,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  type IAction,
  type ThProps,
} from '@patternfly/react-table'
import { CatalogFilterEmptyState } from '../components/catalog/CatalogFilterEmptyState'
import { CatalogFilterResultsSummary } from '../components/catalog/CatalogFilterResultsSummary'
import { ProviderAdminWorkspacePageHeader } from '../components/provider-admin/ProviderAdminWorkspacePageHeader'
import { RequestedByDisplay } from '../components/quotaNotifications/RequestedByDisplay'
import { getOrganizationNameInitial } from '../providerAdmin/organizations'
import {
  DEFAULTS_TABLE_DIMENSION_IDS,
  PLATFORM_PHYSICAL_CAPACITY,
  TENANT_QUOTA_ALLOCATIONS,
  createEmptyQuotaLimits,
  formatQuotaLimitValue,
  getQuotaDimension,
  getQuotaDomain,
  totalGpuLimit,
  type QuotaDimensionId,
  type QuotaDomainId,
  type QuotaLimits,
} from '../quotaNotifications/demoData'
import {
  WORKSPACE_QUOTA_FOCUS_PLATFORM_GPU,
  getWorkspaceQuotaFocusParam,
  syncWorkspaceQuotaFocusParam,
} from '../shared/workspaceNavUrl'
import {
  clearPlatformDefaultLimit,
  getPlatformDefaultLimits,
  getQuotaRequestChangeView,
  getQuotaRequestResource,
  listQuotaRequests,
  requestStatusLabel,
  resolveQuotaIncreaseRequest,
  setPlatformDefaultLimit,
  type QuotaIncreaseRequest,
} from '../quotaNotifications/quotaFoundation'
import {
  dimensionStateToProgressVariant,
  getQuotaDimensionState,
  getQuotaPercent,
  type QuotaDimensionState,
} from '../quotaNotifications/thresholds'

type QuotasTabId = 'defaults' | 'tenants' | 'requests'
type LimitModalKind = 'default' | 'override'
type ServiceFilter = 'all' | QuotaDomainId
type DefaultsLimitFilter = 'all' | 'set' | 'not-set'
type TenantsOverrideFilter = 'all' | 'inherit' | 'overridden'
type TenantsStatusFilter = 'all' | 'ok' | 'near-limit' | 'critical' | 'not-set'
type RequestsStatusFilter = 'all' | 'pending' | 'approved' | 'denied'

type LimitModalState = {
  kind: LimitModalKind
  mode: 'set' | 'edit'
  dimensionId?: QuotaDimensionId
}

type TenantOverridesMap = Record<string, Partial<QuotaLimits>>

const ALL_ZERO_DEFAULTS_HELPER =
  'All default limits are Not set. Tenants with no override cannot provision until defaults are assigned.'

const DEFAULTS_HELPER = 'Defaults apply to every tenant that has no override.'

/** Tenant-tab demo usage tuned for OK / Near limit / Critical against platform defaults. */
const TENANT_TABLE_USAGE: Record<string, QuotaLimits> = {
  'north-summit-bank': {
    ...createEmptyQuotaLimits(),
    controlPlanes: 0,
    vcpu: 24,
    memoryGiB: 82,
    gpuH100: 4,
    gpuA100: 0,
    volumeCount: 1,
    storageStandardGiB: 20,
    storagePerformanceGiB: 0,
    imageCount: 1,
    publicIps: 0,
    natGateways: 0,
    virtualNetworks: 1,
    bmStandard: 1,
    bmGpu: 0,
  },
  'harborline-capital': {
    ...createEmptyQuotaLimits(),
    controlPlanes: 1,
    vcpu: 12,
    memoryGiB: 40,
    volumeCount: 8,
    storageStandardGiB: 120,
    imageCount: 4,
    publicIps: 2,
    natGateways: 1,
    virtualNetworks: 2,
    bmStandard: 1,
  },
  'redwood-mutual': createEmptyQuotaLimits(0),
}

const SEED_OVERRIDES: TenantOverridesMap = {
  'north-summit-bank': {
    vcpu: 30,
  },
}

/** Service options for filters and Set default / Set override modals (A–Z by label). */
const MODAL_SERVICE_IDS: readonly QuotaDomainId[] = (
  ['caas', 'vmaas', 'blockStorage', 'images', 'networking', 'bmaas'] as const
)
  .slice()
  .sort((left, right) =>
    getQuotaDomain(left).label.localeCompare(getQuotaDomain(right).label, undefined, {
      sensitivity: 'base',
    }),
  )

function resourcesForService(serviceId: QuotaDomainId): readonly QuotaDimensionId[] {
  return DEFAULTS_TABLE_DIMENSION_IDS.filter(
    (id) => getQuotaDimension(id).domainId === serviceId,
  )
}

function isAllZeroLimits(limits: QuotaLimits): boolean {
  return DEFAULTS_TABLE_DIMENSION_IDS.every((id) => limits[id] <= 0)
}

function statusLabel(state: QuotaDimensionState): {
  text: string
  color: 'green' | 'orange' | 'red' | 'grey'
} {
  if (state === 'warning') {
    return { text: 'Near limit', color: 'orange' }
  }
  if (state === 'danger' || state === 'over-limit') {
    return { text: 'Critical', color: 'red' }
  }
  if (state === 'zero-default') {
    return { text: 'Not set', color: 'grey' }
  }
  return { text: 'OK', color: 'green' }
}

function formatUsage(
  used: number,
  limit: number,
  unit: string,
  state: QuotaDimensionState,
): string {
  if (state === 'zero-default') {
    return '—'
  }
  return `${used}/${limit} ${unit}`
}

function TenantInitialMark({ name }: { name: string }) {
  return (
    <span
      className="provider-admin-organizations__card-logo provider-admin-organizations__card-logo--initial provider-admin-quotas__tenant-initial"
      aria-hidden
    >
      <span className="provider-admin-organizations__card-initial">
        {getOrganizationNameInitial(name)}
      </span>
    </span>
  )
}

function statusSortRank(state: QuotaDimensionState): number {
  if (state === 'zero-default') {
    return 0
  }
  if (state === 'healthy') {
    return 1
  }
  if (state === 'warning') {
    return 2
  }
  return 3
}

function compareSortValues(
  aValue: string | number,
  bValue: string | number,
  direction: 'asc' | 'desc',
): number {
  const result =
    typeof aValue === 'number' && typeof bValue === 'number'
      ? aValue - bValue
      : String(aValue).localeCompare(String(bValue), undefined, { sensitivity: 'base' })
  return direction === SortByDirection.asc ? result : -result
}

type TableSortState = {
  index: number | null
  direction: 'asc' | 'desc' | null
}

const PLATFORM_GPU_FOCUS_DIMENSIONS: readonly QuotaDimensionId[] = ['gpuH100', 'gpuA100']

export function ProviderAdminQuotasPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const quotaFocus = getWorkspaceQuotaFocusParam(searchParams)
  const isPlatformGpuFocus = quotaFocus === WORKSPACE_QUOTA_FOCUS_PLATFORM_GPU
  const [activeTab, setActiveTab] = useState<QuotasTabId>('defaults')
  const [defaultLimits, setDefaultLimits] = useState<QuotaLimits>(() => getPlatformDefaultLimits())
  const [selectedTenantId, setSelectedTenantId] = useState(TENANT_QUOTA_ALLOCATIONS[0].tenantId)
  const [tenantOverrides, setTenantOverrides] = useState<TenantOverridesMap>(() => ({
    ...SEED_OVERRIDES,
  }))
  const [requests, setRequests] = useState<QuotaIncreaseRequest[]>(() => listQuotaRequests())
  const [reviewRequestId, setReviewRequestId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [highlightedDefaultDimensionId, setHighlightedDefaultDimensionId] =
    useState<QuotaDimensionId | null>(null)
  const [highlightedOverrideDimensionId, setHighlightedOverrideDimensionId] =
    useState<QuotaDimensionId | null>(null)
  const [focusedDefaultDimensionIds, setFocusedDefaultDimensionIds] = useState<
    ReadonlySet<QuotaDimensionId>
  >(() => new Set())
  const highlightClearTimeoutRef = useRef<number | null>(null)
  const appliedQuotaFocusRef = useRef<string | null>(null)
  const [limitModal, setLimitModal] = useState<LimitModalState | null>(null)
  const [modalServiceId, setModalServiceId] = useState<QuotaDomainId>('vmaas')
  const [modalDimensionId, setModalDimensionId] = useState<QuotaDimensionId>('vcpu')
  const [modalValue, setModalValue] = useState(1)
  const [clearDefaultDimensionId, setClearDefaultDimensionId] =
    useState<QuotaDimensionId | null>(null)
  const [defaultsSort, setDefaultsSort] = useState<TableSortState>({
    index: null,
    direction: null,
  })
  const [tenantsSort, setTenantsSort] = useState<TableSortState>({
    index: null,
    direction: null,
  })
  const [defaultsSearch, setDefaultsSearch] = useState('')
  const [defaultsServiceFilter, setDefaultsServiceFilter] = useState<ServiceFilter>('all')
  const [defaultsLimitFilter, setDefaultsLimitFilter] = useState<DefaultsLimitFilter>('all')
  const [tenantsSearch, setTenantsSearch] = useState('')
  const [tenantsServiceFilter, setTenantsServiceFilter] = useState<ServiceFilter>('all')
  const [tenantsOverrideFilter, setTenantsOverrideFilter] =
    useState<TenantsOverrideFilter>('all')
  const [tenantsStatusFilter, setTenantsStatusFilter] = useState<TenantsStatusFilter>('all')
  const [isTenantDropdownOpen, setIsTenantDropdownOpen] = useState(false)
  const [defaultsFiltersExpanded, setDefaultsFiltersExpanded] = useState(false)
  const [tenantsFiltersExpanded, setTenantsFiltersExpanded] = useState(false)
  const [requestsSearch, setRequestsSearch] = useState('')
  const [requestsServiceFilter, setRequestsServiceFilter] = useState<ServiceFilter>('all')
  const [requestsStatusFilter, setRequestsStatusFilter] = useState<RequestsStatusFilter>('all')
  const [requestsFiltersExpanded, setRequestsFiltersExpanded] = useState(false)

  useEffect(() => {
    const refresh = () => {
      setRequests(listQuotaRequests())
      setDefaultLimits(getPlatformDefaultLimits())
    }
    window.addEventListener('osac-quota-foundation-changed', refresh)
    return () => window.removeEventListener('osac-quota-foundation-changed', refresh)
  }, [])

  useEffect(() => {
    return () => {
      if (highlightClearTimeoutRef.current != null) {
        window.clearTimeout(highlightClearTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!isPlatformGpuFocus) {
      if (appliedQuotaFocusRef.current != null) {
        appliedQuotaFocusRef.current = null
        setFocusedDefaultDimensionIds(new Set())
      }
      return
    }

    if (appliedQuotaFocusRef.current === quotaFocus) {
      return
    }
    appliedQuotaFocusRef.current = quotaFocus
    setActiveTab('defaults')
    setDefaultsServiceFilter('vmaas')
    setDefaultsLimitFilter('all')
    setDefaultsSearch('GPU')
    setFocusedDefaultDimensionIds(new Set(PLATFORM_GPU_FOCUS_DIMENSIONS))
    setHighlightedDefaultDimensionId(null)
    setHighlightedOverrideDimensionId(null)
    setStatusMessage(null)
  }, [isPlatformGpuFocus, quotaFocus])

  const clearQuotaFocus = () => {
    appliedQuotaFocusRef.current = null
    setFocusedDefaultDimensionIds(new Set())
    setDefaultsSearch('')
    setDefaultsServiceFilter('all')
    syncWorkspaceQuotaFocusParam(setSearchParams, null, { replace: true })
  }

  const openTenantGpuReview = () => {
    setActiveTab('tenants')
    setTenantsServiceFilter('vmaas')
    setTenantsSearch('GPU')
    setTenantsStatusFilter('all')
    setTenantsOverrideFilter('all')
    setFocusedDefaultDimensionIds(new Set(PLATFORM_GPU_FOCUS_DIMENSIONS))
  }

  const clearRowHighlights = () => {
    if (highlightClearTimeoutRef.current != null) {
      window.clearTimeout(highlightClearTimeoutRef.current)
      highlightClearTimeoutRef.current = null
    }
    setHighlightedDefaultDimensionId(null)
    setHighlightedOverrideDimensionId(null)
  }

  const platformGpuCapacity = totalGpuLimit(PLATFORM_PHYSICAL_CAPACITY)
  const platformGpuAssigned = platformGpuCapacity
  const defaultGpuH100 = defaultLimits.gpuH100

  const scheduleRowHighlight = (
    dimensionId: QuotaDimensionId,
    target: 'default' | 'override',
  ) => {
    if (highlightClearTimeoutRef.current != null) {
      window.clearTimeout(highlightClearTimeoutRef.current)
    }
    if (target === 'default') {
      setHighlightedOverrideDimensionId(null)
      setHighlightedDefaultDimensionId(dimensionId)
    } else {
      setHighlightedDefaultDimensionId(null)
      setHighlightedOverrideDimensionId(dimensionId)
    }
    highlightClearTimeoutRef.current = window.setTimeout(() => {
      setHighlightedDefaultDimensionId(null)
      setHighlightedOverrideDimensionId(null)
      highlightClearTimeoutRef.current = null
    }, 4000)
  }

  const selectedTenant =
    TENANT_QUOTA_ALLOCATIONS.find((tenant) => tenant.tenantId === selectedTenantId) ??
    TENANT_QUOTA_ALLOCATIONS[0]
  const selectedOverrides = tenantOverrides[selectedTenantId] ?? {}
  const selectedUsage =
    TENANT_TABLE_USAGE[selectedTenantId] ?? selectedTenant.used ?? createEmptyQuotaLimits()

  const showAllZeroHelper = isAllZeroLimits(defaultLimits)
  const pendingCount = requests.filter((item) => item.status === 'pending').length
  const requestRows = useMemo(() => {
    return requests.flatMap((request) => {
      const resource = getQuotaRequestResource(request)
      const change = getQuotaRequestChangeView(request)
      if (!resource || !change) {
        return []
      }
      const dimension = getQuotaDimension(resource.dimensionId)
      return [
        {
          request,
          dimensionId: resource.dimensionId,
          amount: resource.amount,
          change,
          dimension,
          service: getQuotaDomain(dimension.domainId).label,
        },
      ]
    })
  }, [requests])
  const reviewRequestRow = useMemo(
    () => requestRows.find((row) => row.request.id === reviewRequestId) ?? null,
    [requestRows, reviewRequestId],
  )
  const filteredRequestRows = useMemo(() => {
    const query = requestsSearch.trim().toLowerCase()
    return requestRows.filter((row) => {
      if (
        requestsServiceFilter !== 'all' &&
        row.dimension.domainId !== requestsServiceFilter
      ) {
        return false
      }
      if (requestsStatusFilter !== 'all' && row.request.status !== requestsStatusFilter) {
        return false
      }
      if (!query) {
        return true
      }
      return (
        row.request.tenantName.toLowerCase().includes(query) ||
        row.request.requestedBy.toLowerCase().includes(query) ||
        row.dimension.label.toLowerCase().includes(query) ||
        row.dimension.apiKey.toLowerCase().includes(query) ||
        row.service.toLowerCase().includes(query)
      )
    })
  }, [requestRows, requestsSearch, requestsServiceFilter, requestsStatusFilter])
  const requestsFilterParts = useMemo(() => {
    const parts: string[] = []
    if (requestsServiceFilter !== 'all') {
      parts.push(getQuotaDomain(requestsServiceFilter).label)
    }
    if (requestsStatusFilter === 'pending') {
      parts.push('Pending')
    } else if (requestsStatusFilter === 'approved') {
      parts.push('Approved')
    } else if (requestsStatusFilter === 'denied') {
      parts.push('Denied')
    }
    const query = requestsSearch.trim()
    if (query) {
      parts.push(`“${query}”`)
    }
    return parts
  }, [requestsSearch, requestsServiceFilter, requestsStatusFilter])
  const clearRequestsFilters = () => {
    setRequestsSearch('')
    setRequestsServiceFilter('all')
    setRequestsStatusFilter('all')
  }
  const modalDimension = getQuotaDimension(modalDimensionId)
  const isEditModal = limitModal?.mode === 'edit'
  const isOverrideModal = limitModal?.kind === 'override'

  const defaultRows = useMemo(
    () =>
      DEFAULTS_TABLE_DIMENSION_IDS.map((dimensionId) => {
        const dimension = getQuotaDimension(dimensionId)
        return {
          dimensionId,
          dimension,
          service: getQuotaDomain(dimension.domainId).label,
          defaultValue: defaultLimits[dimensionId],
        }
      }),
    [defaultLimits],
  )

  const tenantRows = useMemo(
    () =>
      DEFAULTS_TABLE_DIMENSION_IDS.map((dimensionId) => {
        const dimension = getQuotaDimension(dimensionId)
        const service = getQuotaDomain(dimension.domainId).label
        const defaultValue = defaultLimits[dimensionId]
        const overrideValue = selectedOverrides[dimensionId]
        const hasOverride = overrideValue !== undefined && overrideValue !== defaultValue
        const effectiveLimit = hasOverride ? overrideValue : defaultValue
        const used = selectedUsage[dimensionId] ?? 0
        const state = getQuotaDimensionState(used, effectiveLimit)
        const percent =
          state === 'zero-default'
            ? 0
            : state === 'over-limit'
              ? 100
              : getQuotaPercent(used, effectiveLimit)
        return {
          dimensionId,
          dimension,
          service,
          defaultValue,
          hasOverride,
          overrideValue: hasOverride ? overrideValue : undefined,
          effectiveLimit,
          used,
          state,
          percent,
        }
      }),
    [defaultLimits, selectedOverrides, selectedUsage],
  )

  const filteredDefaultRows = useMemo(() => {
    const query = defaultsSearch.trim().toLowerCase()
    return defaultRows.filter((row) => {
      if (
        defaultsServiceFilter !== 'all' &&
        row.dimension.domainId !== defaultsServiceFilter
      ) {
        return false
      }
      if (defaultsLimitFilter === 'set' && row.defaultValue <= 0) {
        return false
      }
      if (defaultsLimitFilter === 'not-set' && row.defaultValue > 0) {
        return false
      }
      if (!query) {
        return true
      }
      return (
        row.dimension.label.toLowerCase().includes(query) ||
        row.dimension.apiKey.toLowerCase().includes(query) ||
        row.service.toLowerCase().includes(query)
      )
    })
  }, [defaultRows, defaultsSearch, defaultsServiceFilter, defaultsLimitFilter])

  const defaultsFilterParts = useMemo(() => {
    const parts: string[] = []
    if (defaultsServiceFilter !== 'all') {
      parts.push(getQuotaDomain(defaultsServiceFilter).label)
    }
    if (defaultsLimitFilter === 'set') {
      parts.push('Set')
    } else if (defaultsLimitFilter === 'not-set') {
      parts.push('Not set')
    }
    const query = defaultsSearch.trim()
    if (query) {
      parts.push(`“${query}”`)
    }
    return parts
  }, [defaultsSearch, defaultsServiceFilter, defaultsLimitFilter])

  const clearDefaultsFilters = () => {
    setDefaultsSearch('')
    setDefaultsServiceFilter('all')
    setDefaultsLimitFilter('all')
  }

  const sortedDefaultRows = useMemo(() => {
    if (defaultsSort.index === null || defaultsSort.direction === null) {
      return filteredDefaultRows
    }
    const index = defaultsSort.index
    const direction = defaultsSort.direction
    return filteredDefaultRows.slice().sort((left, right) => {
      const values: (string | number)[][] = [
        [left.dimension.label, right.dimension.label],
        [left.service, right.service],
        [left.defaultValue, right.defaultValue],
      ]
      const [aValue, bValue] = values[index] ?? [left.dimension.label, right.dimension.label]
      return compareSortValues(aValue, bValue, direction)
    })
  }, [filteredDefaultRows, defaultsSort])

  const tenantsUsageSummary = useMemo(() => {
    let critical = 0
    let nearLimit = 0
    for (const row of tenantRows) {
      if (row.state === 'danger' || row.state === 'over-limit') {
        critical += 1
      } else if (row.state === 'warning') {
        nearLimit += 1
      }
    }
    return { critical, nearLimit }
  }, [tenantRows])

  const applyTenantsStatusFilter = (next: TenantsStatusFilter) => {
    setTenantsStatusFilter((current) => (current === next ? 'all' : next))
  }

  const filteredTenantRows = useMemo(() => {
    const query = tenantsSearch.trim().toLowerCase()
    return tenantRows.filter((row) => {
      if (
        tenantsServiceFilter !== 'all' &&
        row.dimension.domainId !== tenantsServiceFilter
      ) {
        return false
      }
      if (tenantsOverrideFilter === 'inherit' && row.hasOverride) {
        return false
      }
      if (tenantsOverrideFilter === 'overridden' && !row.hasOverride) {
        return false
      }
      if (tenantsStatusFilter === 'ok' && row.state !== 'healthy') {
        return false
      }
      if (tenantsStatusFilter === 'near-limit' && row.state !== 'warning') {
        return false
      }
      if (
        tenantsStatusFilter === 'critical' &&
        row.state !== 'danger' &&
        row.state !== 'over-limit'
      ) {
        return false
      }
      if (tenantsStatusFilter === 'not-set' && row.state !== 'zero-default') {
        return false
      }
      if (!query) {
        return true
      }
      return (
        row.dimension.label.toLowerCase().includes(query) ||
        row.dimension.apiKey.toLowerCase().includes(query) ||
        row.service.toLowerCase().includes(query)
      )
    })
  }, [
    tenantRows,
    tenantsSearch,
    tenantsServiceFilter,
    tenantsOverrideFilter,
    tenantsStatusFilter,
  ])

  const tenantsFilterParts = useMemo(() => {
    const parts: string[] = []
    if (tenantsServiceFilter !== 'all') {
      parts.push(getQuotaDomain(tenantsServiceFilter).label)
    }
    if (tenantsOverrideFilter === 'inherit') {
      parts.push('Inherit')
    } else if (tenantsOverrideFilter === 'overridden') {
      parts.push('Overridden')
    }
    if (tenantsStatusFilter === 'ok') {
      parts.push('OK')
    } else if (tenantsStatusFilter === 'near-limit') {
      parts.push('Near limit')
    } else if (tenantsStatusFilter === 'critical') {
      parts.push('Critical')
    } else if (tenantsStatusFilter === 'not-set') {
      parts.push('Not set')
    }
    const query = tenantsSearch.trim()
    if (query) {
      parts.push(`“${query}”`)
    }
    return parts
  }, [tenantsSearch, tenantsServiceFilter, tenantsOverrideFilter, tenantsStatusFilter])

  const clearTenantsFilters = () => {
    setTenantsSearch('')
    setTenantsServiceFilter('all')
    setTenantsOverrideFilter('all')
    setTenantsStatusFilter('all')
  }

  const sortedTenantRows = useMemo(() => {
    if (tenantsSort.index === null || tenantsSort.direction === null) {
      return filteredTenantRows
    }
    const index = tenantsSort.index
    const direction = tenantsSort.direction
    return filteredTenantRows.slice().sort((left, right) => {
      const values: (string | number)[][] = [
        [left.dimension.label, right.dimension.label],
        [left.service, right.service],
        [left.defaultValue, right.defaultValue],
        [
          left.hasOverride ? (left.overrideValue ?? 0) : -1,
          right.hasOverride ? (right.overrideValue ?? 0) : -1,
        ],
        [left.percent, right.percent],
        [statusSortRank(left.state), statusSortRank(right.state)],
      ]
      const [aValue, bValue] = values[index] ?? [left.dimension.label, right.dimension.label]
      return compareSortValues(aValue, bValue, direction)
    })
  }, [filteredTenantRows, tenantsSort])

  const getDefaultsSortParams = (columnIndex: number): ThProps['sort'] => ({
    sortBy: {
      index: defaultsSort.index ?? undefined,
      direction: defaultsSort.direction ?? undefined,
      defaultDirection: SortByDirection.asc,
    },
    onSort: (_event, nextIndex, direction) => {
      setDefaultsSort({ index: nextIndex, direction })
    },
    columnIndex,
  })

  const getTenantsSortParams = (columnIndex: number): ThProps['sort'] => ({
    sortBy: {
      index: tenantsSort.index ?? undefined,
      direction: tenantsSort.direction ?? undefined,
      defaultDirection: SortByDirection.asc,
    },
    onSort: (_event, nextIndex, direction) => {
      setTenantsSort({ index: nextIndex, direction })
    },
    columnIndex,
  })

  const openDefaultModal = (mode: 'set' | 'edit', dimensionId?: QuotaDimensionId) => {
    const target =
      dimensionId ??
      DEFAULTS_TABLE_DIMENSION_IDS.find((id) => defaultLimits[id] <= 0) ??
      DEFAULTS_TABLE_DIMENSION_IDS[0]
    const serviceId = getQuotaDimension(target).domainId
    setModalServiceId(serviceId)
    setModalDimensionId(target)
    setModalValue(Math.max(1, defaultLimits[target]))
    setLimitModal({ kind: 'default', mode, dimensionId: mode === 'edit' ? target : undefined })
    setStatusMessage(null)
    clearRowHighlights()
  }

  const openOverrideModal = (mode: 'set' | 'edit', dimensionId?: QuotaDimensionId) => {
    const target =
      dimensionId ??
      DEFAULTS_TABLE_DIMENSION_IDS.find((id) => selectedOverrides[id] === undefined) ??
      DEFAULTS_TABLE_DIMENSION_IDS[0]
    const current = selectedOverrides[target]
    const serviceId = getQuotaDimension(target).domainId
    setModalServiceId(serviceId)
    setModalDimensionId(target)
    setModalValue(Math.max(1, current ?? defaultLimits[target] ?? 1))
    setLimitModal({ kind: 'override', mode, dimensionId: mode === 'edit' ? target : undefined })
    setStatusMessage(null)
    clearRowHighlights()
  }

  const handleModalServiceChange = (serviceId: QuotaDomainId) => {
    setModalServiceId(serviceId)
    const resources = resourcesForService(serviceId)
    const nextId = resources[0]
    if (!nextId) {
      return
    }
    setModalDimensionId(nextId)
    const baseline = isOverrideModal
      ? (selectedOverrides[nextId] ?? defaultLimits[nextId])
      : defaultLimits[nextId]
    setModalValue(Math.max(1, baseline))
  }

  const modalResources = resourcesForService(modalServiceId)

  const closeLimitModal = () => {
    setLimitModal(null)
  }

  const handleSaveLimit = () => {
    const dimension = getQuotaDimension(modalDimensionId)
    if (isOverrideModal) {
      const wasInherit = selectedOverrides[modalDimensionId] === undefined
      setTenantOverrides((current) => ({
        ...current,
        [selectedTenantId]: {
          ...current[selectedTenantId],
          [modalDimensionId]: Math.max(1, modalValue),
        },
      }))
      setStatusMessage(
        `${dimension.label} override for ${selectedTenant.tenantName} set to ${formatQuotaLimitValue(
          modalValue,
          dimension.unit,
        )}`,
      )
      if (wasInherit) {
        scheduleRowHighlight(modalDimensionId, 'override')
      } else {
        clearRowHighlights()
      }
      closeLimitModal()
      return
    }

    const wasNotSet = defaultLimits[modalDimensionId] <= 0
    const next = setPlatformDefaultLimit(modalDimensionId, modalValue)
    setDefaultLimits(next)
    setStatusMessage(
      `${dimension.label} default set to ${formatQuotaLimitValue(modalValue, dimension.unit)}`,
    )
    if (wasNotSet) {
      scheduleRowHighlight(modalDimensionId, 'default')
    } else {
      clearRowHighlights()
    }
    closeLimitModal()
  }

  const requestClearDefault = (dimensionId: QuotaDimensionId) => {
    setClearDefaultDimensionId(dimensionId)
    setStatusMessage(null)
    clearRowHighlights()
  }

  const closeClearDefaultModal = () => {
    setClearDefaultDimensionId(null)
  }

  const confirmClearDefault = () => {
    if (!clearDefaultDimensionId) {
      return
    }
    const dimensionId = clearDefaultDimensionId
    const next = clearPlatformDefaultLimit(dimensionId)
    setDefaultLimits(next)
    const dimension = getQuotaDimension(dimensionId)
    setStatusMessage(`${dimension.label} default unset`)
    closeClearDefaultModal()
  }

  const handleClearOverride = (dimensionId: QuotaDimensionId) => {
    setTenantOverrides((current) => {
      const nextForTenant = { ...current[selectedTenantId] }
      delete nextForTenant[dimensionId]
      return {
        ...current,
        [selectedTenantId]: nextForTenant,
      }
    })
    const dimension = getQuotaDimension(dimensionId)
    setStatusMessage(`${dimension.label} override cleared (Inherit)`)
    clearRowHighlights()
  }

  const getDefaultRowActions = (dimensionId: QuotaDimensionId): IAction[] => [
    {
      title: 'Edit',
      onClick: () => openDefaultModal('edit', dimensionId),
    },
    {
      title: 'Unset',
      isDisabled: defaultLimits[dimensionId] <= 0,
      onClick: () => requestClearDefault(dimensionId),
    },
  ]

  const clearDefaultDimension = clearDefaultDimensionId
    ? getQuotaDimension(clearDefaultDimensionId)
    : null

  const getTenantRowActions = (
    dimensionId: QuotaDimensionId,
    hasOverride: boolean,
  ): IAction[] => [
    {
      title: hasOverride ? 'Edit override' : 'Set override',
      onClick: () => openOverrideModal(hasOverride ? 'edit' : 'set', dimensionId),
    },
    {
      title: 'Clear override',
      isDisabled: !hasOverride,
      onClick: () => handleClearOverride(dimensionId),
    },
  ]

  const handleResolve = (id: string, decision: 'approved' | 'denied') => {
    resolveQuotaIncreaseRequest(id, decision)
    setRequests(listQuotaRequests())
    setReviewRequestId(null)
  }

  const openReviewModal = (id: string) => {
    setReviewRequestId(id)
  }

  const closeReviewModal = () => {
    setReviewRequestId(null)
  }

  const handleTabSelect = (_event: unknown, eventKey: string | number) => {
    setActiveTab(String(eventKey) as QuotasTabId)
    setStatusMessage(null)
    clearRowHighlights()
    setDefaultsFiltersExpanded(false)
    setTenantsFiltersExpanded(false)
    setRequestsFiltersExpanded(false)
    setIsTenantDropdownOpen(false)
  }

  return (
    <div className="provider-admin-workspace-page provider-admin-quotas">
      <ProviderAdminWorkspacePageHeader
        title="Quotas"
        lede="Default limits, tenant overrides, and quota change requests across the platform."
      />

      {isPlatformGpuFocus ? (
        <Alert
          variant="warning"
          isInline
          title={`Platform GPUs full · ${platformGpuAssigned}/${platformGpuCapacity}`}
          className="provider-admin-quotas__focus-alert"
          actionClose={<AlertActionCloseButton onClose={clearQuotaFocus} title="Dismiss" />}
          actionLinks={
            <AlertActionLink onClick={openTenantGpuReview}>Review tenant usage</AlertActionLink>
          }
        >
          <Content component="p">
            {PLATFORM_PHYSICAL_CAPACITY.gpuH100} H100 + {PLATFORM_PHYSICAL_CAPACITY.gpuA100} A100
            assigned. New GPU profiles blocked. Defaults ({defaultGpuH100} H100) don&apos;t change
            pool size.
          </Content>
        </Alert>
      ) : null}

      <Tabs
        activeKey={activeTab}
        onSelect={handleTabSelect}
        aria-label="Quota management"
        className="provider-admin-quotas__tabs"
      >
        <Tab eventKey="defaults" title={<TabTitleText>Defaults</TabTitleText>} />
        <Tab eventKey="tenants" title={<TabTitleText>Tenants</TabTitleText>} />
        <Tab
          eventKey="requests"
          title={
            <TabTitleText>
              Requests
              {pendingCount > 0 ? (
                <Badge isRead className="provider-admin-quotas__tab-count">
                  {pendingCount}
                </Badge>
              ) : null}
            </TabTitleText>
          }
        />
      </Tabs>

      {activeTab === 'defaults' ? (
        <div className="provider-admin-quotas__defaults">
          <Toolbar
            id="provider-admin-quotas-defaults-toolbar"
            className="pf-m-toggle-group-container provider-admin-quotas__toolbar"
            isExpanded={defaultsFiltersExpanded}
            toggleIsExpanded={() => setDefaultsFiltersExpanded((open) => !open)}
          >
            <ToolbarContent>
              <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="lg">
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="defaults-service-filter"
                    value={defaultsServiceFilter}
                    onChange={(_event, value) =>
                      setDefaultsServiceFilter(value as ServiceFilter)
                    }
                    aria-label="Filter by service"
                  >
                    <FormSelectOption value="all" label="All services" />
                    {MODAL_SERVICE_IDS.map((serviceId) => (
                      <FormSelectOption
                        key={serviceId}
                        value={serviceId}
                        label={getQuotaDomain(serviceId).label}
                      />
                    ))}
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="defaults-limit-filter"
                    value={defaultsLimitFilter}
                    onChange={(_event, value) =>
                      setDefaultsLimitFilter(value as DefaultsLimitFilter)
                    }
                    aria-label="Filter by default limit"
                  >
                    <FormSelectOption value="all" label="All default limits" />
                    <FormSelectOption value="set" label="Set" />
                    <FormSelectOption value="not-set" label="Not set" />
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <SearchInput
                    className="catalog-search"
                    placeholder="Filter by resource"
                    value={defaultsSearch}
                    onChange={(_event, value) => setDefaultsSearch(value)}
                    onClear={() => setDefaultsSearch('')}
                    aria-label="Filter defaults by resource"
                  />
                </ToolbarItem>
              </ToolbarToggleGroup>
              <ToolbarItem
                align={{ default: 'alignEnd' }}
                className="provider-admin-quotas__toolbar-actions"
              >
                <Button variant="primary" onClick={() => openDefaultModal('set')}>
                  Set default limit
                </Button>
              </ToolbarItem>
            </ToolbarContent>
          </Toolbar>

          {statusMessage ? (
            <Content
              component="p"
              className="provider-admin-quotas__defaults-status-text provider-admin-quotas__defaults-status-text--success"
              aria-live="polite"
            >
              {statusMessage}
            </Content>
          ) : null}

          {showAllZeroHelper ? (
            <Alert
              variant="warning"
              isInline
              title={ALL_ZERO_DEFAULTS_HELPER}
              className="provider-admin-quotas__all-zero-helper"
            />
          ) : null}

          {sortedDefaultRows.length === 0 ? (
            <CatalogFilterEmptyState
              title="No defaults match your filters"
              description="Try a different service, limit status, or resource name."
              onClearFilters={clearDefaultsFilters}
            />
          ) : (
            <>
              <CatalogFilterResultsSummary
                filteredCount={sortedDefaultRows.length}
                totalCount={defaultRows.length}
                singular="resource"
                plural="resources"
                filterParts={defaultsFilterParts}
                onClearFilters={
                  defaultsFilterParts.length > 0 ? clearDefaultsFilters : undefined
                }
              />
              <Table aria-label="Platform default limits" className="provider-admin-quotas__table">
                <Thead>
                  <Tr>
                    <Th sort={getDefaultsSortParams(0)}>Resource</Th>
                    <Th sort={getDefaultsSortParams(1)}>Service</Th>
                    <Th
                      sort={getDefaultsSortParams(2)}
                      info={{ tooltip: DEFAULTS_HELPER }}
                    >
                      Default limit
                    </Th>
                    <Th screenReaderText="Actions" />
                  </Tr>
                </Thead>
                <Tbody>
                  {sortedDefaultRows.map((row) => (
                    <Tr
                      key={row.dimensionId}
                      isRowSelected={
                        row.dimensionId === highlightedDefaultDimensionId ||
                        focusedDefaultDimensionIds.has(row.dimensionId)
                      }
                    >
                      <Td dataLabel="Resource">
                        <Content component="p" className="provider-admin-quotas__primary-cell">
                          {row.dimension.label}
                        </Content>
                        <Content component="p" className="provider-admin-quotas__secondary-cell">
                          {row.dimension.apiKey}
                        </Content>
                      </Td>
                      <Td dataLabel="Service" className="provider-admin-quotas__cell--middle">
                        {row.service}
                      </Td>
                      <Td
                        dataLabel="Default limit"
                        className="provider-admin-quotas__cell--middle"
                      >
                        {formatQuotaLimitValue(row.defaultValue, row.dimension.unit)}
                      </Td>
                      <Td
                        dataLabel="Actions"
                        isActionCell
                        className="provider-admin-quotas__cell--middle"
                      >
                        <ActionsColumn items={getDefaultRowActions(row.dimensionId)} />
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </>
          )}
        </div>
      ) : null}

      {activeTab === 'tenants' ? (
        <div className="provider-admin-quotas__tenants">
          {tenantsUsageSummary.critical > 0 || tenantsUsageSummary.nearLimit > 0 ? (
            <Alert
              variant={tenantsUsageSummary.critical > 0 ? 'danger' : 'warning'}
              isInline
              title="Usage alerts"
              className="provider-admin-quotas__usage-summary"
            >
              <div className="provider-admin-quotas__usage-summary-actions">
                {tenantsUsageSummary.critical > 0 ? (
                  <Button
                    variant="link"
                    isInline
                    onClick={() => applyTenantsStatusFilter('critical')}
                    aria-pressed={tenantsStatusFilter === 'critical'}
                  >
                    {tenantsStatusFilter === 'critical'
                      ? 'Clear filter'
                      : `${tenantsUsageSummary.critical} Critical`}
                  </Button>
                ) : null}
                {tenantsUsageSummary.nearLimit > 0 ? (
                  <Button
                    variant="link"
                    isInline
                    onClick={() => applyTenantsStatusFilter('near-limit')}
                    aria-pressed={tenantsStatusFilter === 'near-limit'}
                  >
                    {tenantsStatusFilter === 'near-limit'
                      ? 'Clear filter'
                      : `${tenantsUsageSummary.nearLimit} Near limit`}
                  </Button>
                ) : null}
              </div>
            </Alert>
          ) : null}

          <Toolbar
            id="provider-admin-quotas-tenants-toolbar"
            className="pf-m-toggle-group-container provider-admin-quotas__toolbar"
            isExpanded={tenantsFiltersExpanded}
            toggleIsExpanded={() => setTenantsFiltersExpanded((open) => !open)}
          >
            <ToolbarContent>
              <ToolbarItem>
                <div className="provider-admin-quotas__tenant-select">
                  <Dropdown
                    isOpen={isTenantDropdownOpen}
                    onOpenChange={setIsTenantDropdownOpen}
                    onSelect={(_event, value) => {
                      if (value == null) {
                        return
                      }
                      setSelectedTenantId(String(value))
                      setStatusMessage(null)
                      clearRowHighlights()
                      clearTenantsFilters()
                      setIsTenantDropdownOpen(false)
                    }}
                    toggle={(toggleRef) => (
                      <MenuToggle
                        ref={toggleRef}
                        id="quota-tenant-select"
                        isExpanded={isTenantDropdownOpen}
                        onClick={() => setIsTenantDropdownOpen((open) => !open)}
                        aria-label={`Select tenant: ${selectedTenant.tenantName}`}
                        className="provider-admin-quotas__tenant-toggle"
                        icon={<TenantInitialMark name={selectedTenant.tenantName} />}
                      >
                        <span className="provider-admin-quotas__tenant-toggle-text">
                          <span className="provider-admin-quotas__tenant-toggle-kicker">
                            Tenant
                          </span>
                          <span className="provider-admin-quotas__tenant-toggle-name">
                            {selectedTenant.tenantName}
                          </span>
                        </span>
                      </MenuToggle>
                    )}
                  >
                    <DropdownList>
                      {TENANT_QUOTA_ALLOCATIONS.map((tenant) => (
                        <DropdownItem
                          key={tenant.tenantId}
                          value={tenant.tenantId}
                          isSelected={tenant.tenantId === selectedTenantId}
                          icon={<TenantInitialMark name={tenant.tenantName} />}
                        >
                          {tenant.tenantName}
                        </DropdownItem>
                      ))}
                    </DropdownList>
                  </Dropdown>
                </div>
              </ToolbarItem>
              <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="lg">
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="tenants-service-filter"
                    value={tenantsServiceFilter}
                    onChange={(_event, value) => setTenantsServiceFilter(value as ServiceFilter)}
                    aria-label="Filter by service"
                  >
                    <FormSelectOption value="all" label="All services" />
                    {MODAL_SERVICE_IDS.map((serviceId) => (
                      <FormSelectOption
                        key={serviceId}
                        value={serviceId}
                        label={getQuotaDomain(serviceId).label}
                      />
                    ))}
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="tenants-override-filter"
                    value={tenantsOverrideFilter}
                    onChange={(_event, value) =>
                      setTenantsOverrideFilter(value as TenantsOverrideFilter)
                    }
                    aria-label="Filter by override"
                  >
                    <FormSelectOption value="all" label="All overrides" />
                    <FormSelectOption value="inherit" label="Inherit" />
                    <FormSelectOption value="overridden" label="Overridden" />
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="tenants-status-filter"
                    value={tenantsStatusFilter}
                    onChange={(_event, value) =>
                      setTenantsStatusFilter(value as TenantsStatusFilter)
                    }
                    aria-label="Filter by status"
                  >
                    <FormSelectOption value="all" label="All statuses" />
                    <FormSelectOption value="ok" label="OK" />
                    <FormSelectOption value="near-limit" label="Near limit" />
                    <FormSelectOption value="critical" label="Critical" />
                    <FormSelectOption value="not-set" label="Not set" />
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <SearchInput
                    className="catalog-search"
                    placeholder="Filter by resource"
                    value={tenantsSearch}
                    onChange={(_event, value) => setTenantsSearch(value)}
                    onClear={() => setTenantsSearch('')}
                    aria-label="Filter tenant quotas by resource"
                  />
                </ToolbarItem>
              </ToolbarToggleGroup>
              <ToolbarItem
                align={{ default: 'alignEnd' }}
                className="provider-admin-quotas__toolbar-actions"
              >
                <Button variant="primary" onClick={() => openOverrideModal('set')}>
                  Set override
                </Button>
              </ToolbarItem>
            </ToolbarContent>
          </Toolbar>

          {statusMessage ? (
            <Content
              component="p"
              className="provider-admin-quotas__defaults-status-text provider-admin-quotas__defaults-status-text--success"
              aria-live="polite"
            >
              {statusMessage}
            </Content>
          ) : null}

          {sortedTenantRows.length === 0 ? (
            <CatalogFilterEmptyState
              title="No quotas match your filters"
              description="Try a different service, override, status, or resource name."
              onClearFilters={clearTenantsFilters}
            />
          ) : (
            <>
              <CatalogFilterResultsSummary
                filteredCount={sortedTenantRows.length}
                totalCount={tenantRows.length}
                singular="resource"
                plural="resources"
                filterParts={tenantsFilterParts}
                onClearFilters={
                  tenantsFilterParts.length > 0 ? clearTenantsFilters : undefined
                }
              />
              <Table
                aria-label={`Quota overrides for ${selectedTenant.tenantName}`}
                className="provider-admin-quotas__table"
              >
                <Thead>
                  <Tr>
                    <Th sort={getTenantsSortParams(0)}>Resource</Th>
                    <Th sort={getTenantsSortParams(1)}>Service</Th>
                    <Th
                      sort={getTenantsSortParams(2)}
                      info={{ tooltip: DEFAULTS_HELPER }}
                    >
                      Default
                    </Th>
                    <Th sort={getTenantsSortParams(3)}>Override</Th>
                    <Th sort={getTenantsSortParams(4)}>Usage</Th>
                    <Th sort={getTenantsSortParams(5)}>Status</Th>
                    <Th screenReaderText="Actions" />
                  </Tr>
                </Thead>
                <Tbody>
                  {sortedTenantRows.map((row) => {
                    const status = statusLabel(row.state)
                    return (
                      <Tr
                        key={row.dimensionId}
                        isRowSelected={
                          row.dimensionId === highlightedOverrideDimensionId ||
                          focusedDefaultDimensionIds.has(row.dimensionId)
                        }
                      >
                        <Td dataLabel="Resource">
                          <Content component="p" className="provider-admin-quotas__primary-cell">
                            {row.dimension.label}
                          </Content>
                          <Content
                            component="p"
                            className="provider-admin-quotas__secondary-cell"
                          >
                            {row.dimension.apiKey}
                          </Content>
                        </Td>
                        <Td dataLabel="Service" className="provider-admin-quotas__cell--middle">
                          {row.service}
                        </Td>
                        <Td dataLabel="Default" className="provider-admin-quotas__cell--middle">
                          {formatQuotaLimitValue(row.defaultValue, row.dimension.unit)}
                        </Td>
                        <Td
                          dataLabel="Override"
                          className="provider-admin-quotas__cell--middle"
                        >
                          {row.hasOverride ? (
                            formatQuotaLimitValue(row.overrideValue ?? 0, row.dimension.unit)
                          ) : (
                            <span className="provider-admin-quotas__inherit">Inherit</span>
                          )}
                        </Td>
                        <Td dataLabel="Usage" className="provider-admin-quotas__cell--middle">
                          <div className="provider-admin-quotas__usage">
                            <div className="provider-admin-quotas__usage-text">
                              <span>
                                {formatUsage(
                                  row.used,
                                  row.effectiveLimit,
                                  row.dimension.unit,
                                  row.state,
                                )}
                              </span>
                              {row.state !== 'zero-default' ? (
                                <span className="provider-admin-quotas__usage-percent">
                                  {row.percent}%
                                </span>
                              ) : null}
                            </div>
                            {row.state !== 'zero-default' ? (
                              <Progress
                                value={row.percent}
                                measureLocation={ProgressMeasureLocation.none}
                                size="sm"
                                variant={dimensionStateToProgressVariant(row.state)}
                                aria-label={`${row.dimension.label} usage ${row.percent}%`}
                                className="provider-admin-quotas__usage-bar"
                              />
                            ) : null}
                          </div>
                        </Td>
                        <Td dataLabel="Status" className="provider-admin-quotas__cell--middle">
                          <Label color={status.color}>{status.text}</Label>
                        </Td>
                        <Td
                          dataLabel="Actions"
                          isActionCell
                          className="provider-admin-quotas__cell--middle"
                        >
                          <ActionsColumn
                            items={getTenantRowActions(row.dimensionId, row.hasOverride)}
                          />
                        </Td>
                      </Tr>
                    )
                  })}
                </Tbody>
              </Table>
            </>
          )}
        </div>
      ) : null}

      {activeTab === 'requests' ? (
        <div className="provider-admin-quotas__requests">
          <Toolbar
            id="provider-admin-quotas-requests-toolbar"
            className="pf-m-toggle-group-container provider-admin-quotas__toolbar"
            isExpanded={requestsFiltersExpanded}
            toggleIsExpanded={() => setRequestsFiltersExpanded((open) => !open)}
          >
            <ToolbarContent>
              <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="lg">
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="requests-service-filter"
                    value={requestsServiceFilter}
                    onChange={(_event, value) =>
                      setRequestsServiceFilter(value as ServiceFilter)
                    }
                    aria-label="Filter by service"
                  >
                    <FormSelectOption value="all" label="All services" />
                    {MODAL_SERVICE_IDS.map((serviceId) => (
                      <FormSelectOption
                        key={serviceId}
                        value={serviceId}
                        label={getQuotaDomain(serviceId).label}
                      />
                    ))}
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="requests-status-filter"
                    value={requestsStatusFilter}
                    onChange={(_event, value) =>
                      setRequestsStatusFilter(value as RequestsStatusFilter)
                    }
                    aria-label="Filter by status"
                  >
                    <FormSelectOption value="all" label="All statuses" />
                    <FormSelectOption value="pending" label="Pending" />
                    <FormSelectOption value="approved" label="Approved" />
                    <FormSelectOption value="denied" label="Denied" />
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <SearchInput
                    className="catalog-search"
                    placeholder="Filter by tenant or resource"
                    value={requestsSearch}
                    onChange={(_event, value) => setRequestsSearch(value)}
                    onClear={() => setRequestsSearch('')}
                    aria-label="Filter requests by tenant or resource"
                  />
                </ToolbarItem>
              </ToolbarToggleGroup>
            </ToolbarContent>
          </Toolbar>

          {filteredRequestRows.length === 0 ? (
            <CatalogFilterEmptyState
              title="No requests match your filters"
              description="Try a different service, status, tenant, or resource name."
              onClearFilters={clearRequestsFilters}
            />
          ) : (
            <>
              <CatalogFilterResultsSummary
                filteredCount={filteredRequestRows.length}
                totalCount={requestRows.length}
                singular="request"
                plural="requests"
                filterParts={requestsFilterParts}
                onClearFilters={
                  requestsFilterParts.length > 0 ? clearRequestsFilters : undefined
                }
              />
              <Table aria-label="Quota change requests" className="provider-admin-quotas__table">
                <Thead>
                  <Tr>
                    <Th>Tenant</Th>
                    <Th>Resource</Th>
                    <Th>Service</Th>
                    <Th>Change</Th>
                    <Th>Requested by</Th>
                    <Th>Status</Th>
                    <Th screenReaderText="Actions" />
                  </Tr>
                </Thead>
                <Tbody>
                  {filteredRequestRows.map((row) => {
                    const { request, dimension, change, service } = row
                    return (
                      <Tr key={request.id}>
                        <Td dataLabel="Tenant">
                          <div className="provider-admin-quotas__tenant-cell">
                            <TenantInitialMark name={request.tenantName} />
                            <div className="provider-admin-quotas__tenant-cell-copy">
                              <Content
                                component="p"
                                className="provider-admin-quotas__primary-cell"
                              >
                                {request.tenantName}
                              </Content>
                            </div>
                          </div>
                        </Td>
                        <Td dataLabel="Resource">
                          <Content component="p" className="provider-admin-quotas__primary-cell">
                            {dimension.label}
                          </Content>
                          <Content component="p" className="provider-admin-quotas__secondary-cell">
                            {dimension.apiKey}
                          </Content>
                        </Td>
                        <Td dataLabel="Service" className="provider-admin-quotas__cell--middle">
                          {service}
                        </Td>
                        <Td dataLabel="Change" className="provider-admin-quotas__cell--middle">
                          <Content component="p" className="provider-admin-quotas__primary-cell">
                            {change.currentLabel} → {change.resultingLabel}
                          </Content>
                          <Content component="p" className="provider-admin-quotas__secondary-cell">
                            Request: {change.deltaLabel}
                          </Content>
                        </Td>
                        <Td
                          dataLabel="Requested by"
                          className="provider-admin-quotas__cell--middle"
                        >
                          <RequestedByDisplay value={request.requestedBy} />
                        </Td>
                        <Td dataLabel="Status" className="provider-admin-quotas__cell--middle">
                          <Label
                            color={
                              request.status === 'approved'
                                ? 'green'
                                : request.status === 'denied'
                                  ? 'red'
                                  : 'orange'
                            }
                          >
                            {requestStatusLabel(request.status)}
                          </Label>
                        </Td>
                        <Td dataLabel="Actions" className="provider-admin-quotas__cell--middle">
                          {request.status === 'pending' ? (
                            <Flex gap={{ default: 'gapSm' }}>
                              <Button
                                variant="secondary"
                                onClick={() => openReviewModal(request.id)}
                              >
                                Review
                              </Button>
                              <Button
                                variant="link"
                                onClick={() => handleResolve(request.id, 'denied')}
                              >
                                Deny
                              </Button>
                            </Flex>
                          ) : null}
                        </Td>
                      </Tr>
                    )
                  })}
                </Tbody>
              </Table>
            </>
          )}
        </div>
      ) : null}

      <Modal
        variant={ModalVariant.small}
        isOpen={reviewRequestRow !== null}
        onClose={closeReviewModal}
        aria-labelledby="provider-admin-review-quota-title"
      >
        <ModalHeader
          title="Review quota change"
          labelId="provider-admin-review-quota-title"
        />
        <ModalBody>
          {reviewRequestRow ? (
            <>
              <Content component="p" className="provider-admin-quotas__section-lede">
                {reviewRequestRow.request.tenantName}
                {reviewRequestRow.request.projectName
                  ? ` · ${reviewRequestRow.request.projectName}`
                  : null}{' '}
                · {reviewRequestRow.dimension.label}
              </Content>
              <Content component="p" className="provider-admin-quotas__primary-cell">
                {reviewRequestRow.change.beforeAfterLabel}
              </Content>
              <Content component="p" className="provider-admin-quotas__secondary-cell">
                Current limit: {reviewRequestRow.change.currentLabel}
                <br />
                Requested change: {reviewRequestRow.change.deltaLabel}
                <br />
                Resulting limit: {reviewRequestRow.change.resultingLabel}
              </Content>
            </>
          ) : null}
        </ModalBody>
        <ModalFooter>
          <Button
            variant="primary"
            onClick={() => {
              if (reviewRequestRow) {
                handleResolve(reviewRequestRow.request.id, 'approved')
              }
            }}
          >
            Approve
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              if (reviewRequestRow) {
                handleResolve(reviewRequestRow.request.id, 'denied')
              }
            }}
          >
            Deny
          </Button>
          <Button variant="link" onClick={closeReviewModal}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        variant={ModalVariant.small}
        isOpen={clearDefaultDimension !== null}
        onClose={closeClearDefaultModal}
        aria-labelledby="provider-admin-unset-default-title"
      >
        <ModalHeader
          title={`Unset ${clearDefaultDimension?.label ?? 'resource'}?`}
          titleIconVariant="warning"
          labelId="provider-admin-unset-default-title"
        />
        <ModalBody>
          <Content component="p">
            Unsetting the default makes the resource have limit 0 in every tenant without an
            override.
          </Content>
        </ModalBody>
        <ModalFooter>
          <Button variant="danger" onClick={confirmClearDefault}>
            Unset
          </Button>
          <Button variant="link" onClick={closeClearDefaultModal}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        variant={ModalVariant.small}
        isOpen={limitModal !== null}
        onClose={closeLimitModal}
        aria-labelledby="provider-admin-limit-modal-title"
      >
        <ModalHeader
          title={
            isOverrideModal
              ? isEditModal
                ? 'Edit override'
                : 'Set override'
              : isEditModal
                ? 'Edit default limit'
                : 'Set default limit'
          }
          labelId="provider-admin-limit-modal-title"
        />
        <ModalBody>
          {isOverrideModal ? (
            <Content component="p" className="provider-admin-quotas__section-lede">
              Applies to {selectedTenant.tenantName}. Clear later to inherit the platform default.
            </Content>
          ) : null}
          <Form className="provider-admin-quotas__default-limit-form">
            <FormGroup label="Service" isRequired fieldId="pa-limit-service">
              <FormSelect
                id="pa-limit-service"
                value={modalServiceId}
                isDisabled={isEditModal}
                onChange={(_event, value) => handleModalServiceChange(value as QuotaDomainId)}
                aria-label="Quota service"
              >
                {MODAL_SERVICE_IDS.map((serviceId) => (
                  <FormSelectOption
                    key={serviceId}
                    value={serviceId}
                    label={getQuotaDomain(serviceId).label}
                  />
                ))}
              </FormSelect>
            </FormGroup>
            <FormGroup label="Resource" isRequired fieldId="pa-limit-dimension">
              <FormSelect
                id="pa-limit-dimension"
                value={modalDimensionId}
                isDisabled={isEditModal}
                onChange={(_event, value) => {
                  const nextId = value as QuotaDimensionId
                  setModalDimensionId(nextId)
                  const baseline = isOverrideModal
                    ? (selectedOverrides[nextId] ?? defaultLimits[nextId])
                    : defaultLimits[nextId]
                  setModalValue(Math.max(1, baseline))
                }}
                aria-label="Quota resource"
              >
                {modalResources.map((id) => {
                  const dimension = getQuotaDimension(id)
                  return (
                    <FormSelectOption
                      key={id}
                      value={id}
                      label={`${dimension.label} (${dimension.apiKey})`}
                    />
                  )
                })}
              </FormSelect>
            </FormGroup>
            <FormGroup
              label={`${isOverrideModal ? 'Override' : 'Default limit'} (${modalDimension.unit})`}
              isRequired
              fieldId="pa-limit-value"
            >
              <NumberInput
                id="pa-limit-value"
                value={modalValue}
                min={1}
                onMinus={() => setModalValue((current) => Math.max(1, current - 1))}
                onPlus={() => setModalValue((current) => current + 1)}
                onChange={(event) => {
                  const next = Number((event.target as HTMLInputElement).value)
                  if (Number.isFinite(next)) {
                    setModalValue(Math.max(1, next))
                  }
                }}
              />
            </FormGroup>
          </Form>
        </ModalBody>
        <ModalFooter>
          <Button variant="primary" onClick={handleSaveLimit}>
            {isOverrideModal
              ? isEditModal
                ? 'Save override'
                : 'Set override'
              : isEditModal
                ? 'Save'
                : 'Set limit'}
          </Button>
          <Button variant="link" onClick={closeLimitModal}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}
