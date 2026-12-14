import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  Alert,
  AlertActionCloseButton,
  Badge,
  Button,
  Content,
  Dropdown,
  DropdownItem,
  DropdownList,
  Form,
  FormGroup,
  FormHelperText,
  FormSelect,
  FormSelectOption,
  HelperText,
  HelperTextItem,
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
import { FolderIcon } from '@patternfly/react-icons/dist/esm/icons/folder-icon'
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
import { CatalogFilterEmptyState } from '../../components/catalog/CatalogFilterEmptyState'
import { CatalogFilterResultsSummary } from '../../components/catalog/CatalogFilterResultsSummary'
import { RequestedByDisplay } from '../../components/quotaNotifications/RequestedByDisplay'
import { TenantAdminWorkspacePageHeader } from '../../components/tenant-admin/TenantAdminWorkspacePageHeader'
import {
  DEFAULTS_TABLE_DIMENSION_IDS,
  formatQuotaLimitValue,
  formatQuotaQuantity,
  formatSignedQuotaDelta,
  getQuotaDimension,
  getQuotaDomain,
  type QuotaDimension,
  type QuotaDimensionId,
  type QuotaDomainId,
  type QuotaLimits,
} from '../../quotaNotifications/demoData'
import {
  buildProjectQuotaTreeRows,
  getQuotaRequestChangeView,
  getQuotaRequestResource,
  getTenantQuotaLimits,
  getTenantQuotaUsed,
  listProjectQuotas,
  listQuotaRequests,
  maxAssignableProjectLimit,
  requestStatusLabel,
  submitQuotaIncreaseRequest,
  syncProjectQuotasWithTenantProjects,
  updateProjectQuotaLimit,
  type QuotaIncreaseRequest,
} from '../../quotaNotifications/quotaFoundation'
import { TENANT_PROJECTS_TEAMS_DEMO } from '../../tenantAdmin/projects'
import { getTenantProjects } from '../../tenantAdmin/storage'
import {
  dimensionStateToProgressVariant,
  getQuotaDimensionState,
  getQuotaPercent,
  type QuotaDimensionState,
} from '../../quotaNotifications/thresholds'

const TENANT_NAME = 'North Summit Bank'

const MODAL_SERVICE_IDS: readonly QuotaDomainId[] = (
  ['bmaas', 'blockStorage', 'caas', 'images', 'networking', 'vmaas'] as const
)
  .slice()
  .sort((left, right) => getQuotaDomain(left).label.localeCompare(getQuotaDomain(right).label))

type QuotasTabId = 'limits' | 'projects' | 'requests'
type ServiceFilter = 'all' | QuotaDomainId
type StatusFilter = 'all' | 'ok' | 'near-limit' | 'critical' | 'not-set'
type RequestsStatusFilter = 'all' | 'pending' | 'approved' | 'denied'
type ProjectLimitFilter = 'all' | 'inherit' | 'set'
type ProjectOverridesMap = Record<string, Partial<QuotaLimits>>

type LimitRow = {
  dimensionId: QuotaDimensionId
  dimension: QuotaDimension
  service: string
  limit: number
  used: number
  percent: number
  state: QuotaDimensionState
}

type ProjectRow = {
  dimensionId: QuotaDimensionId
  dimension: QuotaDimension
  service: string
  parentLimit: number
  projectLimit: number | null
  hasProjectLimit: boolean
  effectiveLimit: number
  used: number
  percent: number
  state: QuotaDimensionState
}

function resourcesForService(serviceId: QuotaDomainId): readonly QuotaDimensionId[] {
  return getQuotaDomain(serviceId).dimensions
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

function requestStatusColor(status: QuotaIncreaseRequest['status']): 'orange' | 'green' | 'red' {
  if (status === 'pending') {
    return 'orange'
  }
  if (status === 'approved') {
    return 'green'
  }
  return 'red'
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

function requestStatusSortRank(status: QuotaIncreaseRequest['status']): number {
  if (status === 'pending') {
    return 0
  }
  if (status === 'approved') {
    return 1
  }
  return 2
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

type TenantAdminQuotasPageProps = {
  tenantSlug: string
  /** Open the Projects tab on this project (from Projects & teams). */
  initialProjectId?: string | null
  onInitialProjectConsumed?: () => void
}

export function TenantAdminQuotasPage({
  tenantSlug,
  initialProjectId = null,
  onInitialProjectConsumed,
}: TenantAdminQuotasPageProps) {
  const [activeTab, setActiveTab] = useState<QuotasTabId>(() =>
    initialProjectId ? 'projects' : 'limits',
  )
  const [projects, setProjects] = useState(() =>
    syncProjectQuotasWithTenantProjects(getTenantProjects(tenantSlug)),
  )
  const [tenantLimits, setTenantLimits] = useState(() => getTenantQuotaLimits())
  const [tenantUsed] = useState(() => getTenantQuotaUsed())
  const [requests, setRequests] = useState(() => listQuotaRequests())
  const [requestStatus, setRequestStatus] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [highlightedProjectDimensionId, setHighlightedProjectDimensionId] =
    useState<QuotaDimensionId | null>(null)
  const highlightClearTimeoutRef = useRef<number | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState(() => {
    const synced = syncProjectQuotasWithTenantProjects(getTenantProjects(tenantSlug))
    if (initialProjectId && synced.some((project) => project.id === initialProjectId)) {
      return initialProjectId
    }
    return synced[0]?.id ?? ''
  })
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false)
  const [projectOverrides, setProjectOverrides] = useState<ProjectOverridesMap>(() => {
    const first = listProjectQuotas()[0]
    return first ? { [first.id]: { vcpu: Math.min(6, first.limits.vcpu || 6) } } : {}
  })

  const [limitsSearch, setLimitsSearch] = useState('')
  const [limitsServiceFilter, setLimitsServiceFilter] = useState<ServiceFilter>('all')
  const [limitsStatusFilter, setLimitsStatusFilter] = useState<StatusFilter>('all')
  const [limitsFiltersExpanded, setLimitsFiltersExpanded] = useState(false)
  const [limitsSort, setLimitsSort] = useState<TableSortState>({ index: null, direction: null })

  const [projectsSearch, setProjectsSearch] = useState('')
  const [projectsServiceFilter, setProjectsServiceFilter] = useState<ServiceFilter>('all')
  const [projectsLimitFilter, setProjectsLimitFilter] = useState<ProjectLimitFilter>('all')
  const [projectsStatusFilter, setProjectsStatusFilter] = useState<StatusFilter>('all')
  const [projectsFiltersExpanded, setProjectsFiltersExpanded] = useState(false)
  const [projectsSort, setProjectsSort] = useState<TableSortState>({ index: null, direction: null })

  const [requestsSearch, setRequestsSearch] = useState('')
  const [requestsServiceFilter, setRequestsServiceFilter] = useState<ServiceFilter>('all')
  const [requestsStatusFilter, setRequestsStatusFilter] = useState<RequestsStatusFilter>('all')
  const [requestsFiltersExpanded, setRequestsFiltersExpanded] = useState(false)
  const [requestsSort, setRequestsSort] = useState<TableSortState>({ index: null, direction: null })

  const [isRequestOpen, setIsRequestOpen] = useState(false)
  const [isProjectLimitOpen, setIsProjectLimitOpen] = useState(false)
  const [projectLimitMode, setProjectLimitMode] = useState<'set' | 'edit'>('set')
  const [modalServiceId, setModalServiceId] = useState<QuotaDomainId>('vmaas')
  const [modalDimensionId, setModalDimensionId] = useState<QuotaDimensionId>('vcpu')
  const [modalValue, setModalValue] = useState(0)

  const refresh = () => {
    setProjects(syncProjectQuotasWithTenantProjects(getTenantProjects(tenantSlug)))
    setTenantLimits(getTenantQuotaLimits())
    setRequests(listQuotaRequests())
  }

  useEffect(() => {
    refresh()
  }, [tenantSlug])

  useEffect(() => {
    const onChange = () => refresh()
    window.addEventListener('osac-quota-foundation-changed', onChange)
    return () => window.removeEventListener('osac-quota-foundation-changed', onChange)
  }, [tenantSlug])

  const clearProjectRowHighlight = () => {
    if (highlightClearTimeoutRef.current != null) {
      window.clearTimeout(highlightClearTimeoutRef.current)
      highlightClearTimeoutRef.current = null
    }
    setHighlightedProjectDimensionId(null)
  }

  const highlightProjectRow = (dimensionId: QuotaDimensionId) => {
    if (highlightClearTimeoutRef.current != null) {
      window.clearTimeout(highlightClearTimeoutRef.current)
    }
    setHighlightedProjectDimensionId(dimensionId)
    highlightClearTimeoutRef.current = window.setTimeout(() => {
      setHighlightedProjectDimensionId(null)
      highlightClearTimeoutRef.current = null
    }, 4000)
  }

  useEffect(() => {
    return () => {
      if (highlightClearTimeoutRef.current != null) {
        window.clearTimeout(highlightClearTimeoutRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!initialProjectId) {
      return
    }
    const synced = syncProjectQuotasWithTenantProjects(getTenantProjects(tenantSlug))
    if (synced.some((project) => project.id === initialProjectId)) {
      setSelectedProjectId(initialProjectId)
      setActiveTab('projects')
      setStatusMessage(null)
      clearProjectRowHighlight()
    }
    onInitialProjectConsumed?.()
  }, [initialProjectId, onInitialProjectConsumed, tenantSlug])

  const selectedProject =
    projects.find((project) => project.id === selectedProjectId) ?? projects[0]
  const selectedOverrides = selectedProject
    ? (projectOverrides[selectedProject.id] ?? {})
    : {}
  const projectTreeRows = useMemo(() => buildProjectQuotaTreeRows(projects), [projects])

  const tenantRequests = useMemo(
    () => requests.filter((request) => request.tenantName === TENANT_NAME),
    [requests],
  )
  const pendingCount = tenantRequests.filter((request) => request.status === 'pending').length
  const requestRows = useMemo(() => {
    return tenantRequests.flatMap((request) => {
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
  }, [tenantRequests])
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

  const limitRows = useMemo<LimitRow[]>(() => {
    return DEFAULTS_TABLE_DIMENSION_IDS.map((dimensionId) => {
      const dimension = getQuotaDimension(dimensionId)
      const limit = tenantLimits[dimensionId]
      const used = tenantUsed[dimensionId]
      const state = getQuotaDimensionState(used, limit)
      return {
        dimensionId,
        dimension,
        service: getQuotaDomain(dimension.domainId).label,
        limit,
        used,
        percent: getQuotaPercent(used, limit),
        state,
      }
    })
  }, [tenantLimits, tenantUsed])

  const limitsUsageSummary = useMemo(() => {
    let critical = 0
    let nearLimit = 0
    for (const row of limitRows) {
      if (row.state === 'danger' || row.state === 'over-limit') {
        critical += 1
      } else if (row.state === 'warning') {
        nearLimit += 1
      }
    }
    return { critical, nearLimit }
  }, [limitRows])

  const applyLimitsStatusFilter = (next: StatusFilter) => {
    setLimitsStatusFilter((current) => (current === next ? 'all' : next))
  }

  const filteredLimitRows = useMemo(() => {
    const query = limitsSearch.trim().toLowerCase()
    return limitRows.filter((row) => {
      if (limitsServiceFilter !== 'all' && row.dimension.domainId !== limitsServiceFilter) {
        return false
      }
      if (limitsStatusFilter === 'ok' && row.state !== 'healthy') {
        return false
      }
      if (limitsStatusFilter === 'near-limit' && row.state !== 'warning') {
        return false
      }
      if (
        limitsStatusFilter === 'critical' &&
        row.state !== 'danger' &&
        row.state !== 'over-limit'
      ) {
        return false
      }
      if (limitsStatusFilter === 'not-set' && row.state !== 'zero-default') {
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
  }, [limitRows, limitsSearch, limitsServiceFilter, limitsStatusFilter])

  const limitsFilterParts = useMemo(() => {
    const parts: string[] = []
    if (limitsServiceFilter !== 'all') {
      parts.push(getQuotaDomain(limitsServiceFilter).label)
    }
    if (limitsStatusFilter === 'ok') {
      parts.push('OK')
    } else if (limitsStatusFilter === 'near-limit') {
      parts.push('Near limit')
    } else if (limitsStatusFilter === 'critical') {
      parts.push('Critical')
    } else if (limitsStatusFilter === 'not-set') {
      parts.push('Not set')
    }
    const query = limitsSearch.trim()
    if (query) {
      parts.push(`“${query}”`)
    }
    return parts
  }, [limitsSearch, limitsServiceFilter, limitsStatusFilter])

  const clearLimitsFilters = () => {
    setLimitsSearch('')
    setLimitsServiceFilter('all')
    setLimitsStatusFilter('all')
  }

  const sortedLimitRows = useMemo(() => {
    if (limitsSort.index === null || limitsSort.direction === null) {
      return filteredLimitRows
    }
    const index = limitsSort.index
    const direction = limitsSort.direction
    return filteredLimitRows.slice().sort((left, right) => {
      const values: (string | number)[][] = [
        [left.dimension.label, right.dimension.label],
        [left.service, right.service],
        [left.limit, right.limit],
        [left.percent, right.percent],
        [statusSortRank(left.state), statusSortRank(right.state)],
      ]
      const [aValue, bValue] = values[index] ?? [left.dimension.label, right.dimension.label]
      return compareSortValues(aValue, bValue, direction)
    })
  }, [filteredLimitRows, limitsSort])

  const getLimitsSortParams = (columnIndex: number): ThProps['sort'] => ({
    sortBy: {
      index: limitsSort.index ?? undefined,
      direction: limitsSort.direction ?? undefined,
      defaultDirection: SortByDirection.asc,
    },
    onSort: (_event, nextIndex, direction) => {
      setLimitsSort({ index: nextIndex, direction })
    },
    columnIndex,
  })

  const projectRows = useMemo<ProjectRow[]>(() => {
    if (!selectedProject) {
      return []
    }
    return DEFAULTS_TABLE_DIMENSION_IDS.map((dimensionId) => {
      const dimension = getQuotaDimension(dimensionId)
      const parentLimit = maxAssignableProjectLimit(selectedProject.id, dimensionId)
      const overrideValue = selectedOverrides[dimensionId]
      const hasProjectLimit = typeof overrideValue === 'number' && overrideValue > 0
      const effectiveLimit = hasProjectLimit ? overrideValue : parentLimit
      const used = selectedProject.used[dimensionId]
      const state = getQuotaDimensionState(used, effectiveLimit)
      return {
        dimensionId,
        dimension,
        service: getQuotaDomain(dimension.domainId).label,
        parentLimit,
        projectLimit: hasProjectLimit ? overrideValue : null,
        hasProjectLimit,
        effectiveLimit,
        used,
        percent: getQuotaPercent(used, effectiveLimit),
        state,
      }
    })
  }, [selectedProject, selectedOverrides])

  const filteredProjectRows = useMemo(() => {
    const query = projectsSearch.trim().toLowerCase()
    return projectRows.filter((row) => {
      if (projectsServiceFilter !== 'all' && row.dimension.domainId !== projectsServiceFilter) {
        return false
      }
      if (projectsLimitFilter === 'inherit' && row.hasProjectLimit) {
        return false
      }
      if (projectsLimitFilter === 'set' && !row.hasProjectLimit) {
        return false
      }
      if (projectsStatusFilter === 'ok' && row.state !== 'healthy') {
        return false
      }
      if (projectsStatusFilter === 'near-limit' && row.state !== 'warning') {
        return false
      }
      if (
        projectsStatusFilter === 'critical' &&
        row.state !== 'danger' &&
        row.state !== 'over-limit'
      ) {
        return false
      }
      if (projectsStatusFilter === 'not-set' && row.state !== 'zero-default') {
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
    projectRows,
    projectsSearch,
    projectsServiceFilter,
    projectsLimitFilter,
    projectsStatusFilter,
  ])

  const projectsFilterParts = useMemo(() => {
    const parts: string[] = []
    if (projectsServiceFilter !== 'all') {
      parts.push(getQuotaDomain(projectsServiceFilter).label)
    }
    if (projectsLimitFilter === 'inherit') {
      parts.push('Inherit')
    } else if (projectsLimitFilter === 'set') {
      parts.push('Set')
    }
    if (projectsStatusFilter === 'ok') {
      parts.push('OK')
    } else if (projectsStatusFilter === 'near-limit') {
      parts.push('Near limit')
    } else if (projectsStatusFilter === 'critical') {
      parts.push('Critical')
    } else if (projectsStatusFilter === 'not-set') {
      parts.push('Not set')
    }
    const query = projectsSearch.trim()
    if (query) {
      parts.push(`“${query}”`)
    }
    return parts
  }, [projectsSearch, projectsServiceFilter, projectsLimitFilter, projectsStatusFilter])

  const clearProjectsFilters = () => {
    setProjectsSearch('')
    setProjectsServiceFilter('all')
    setProjectsLimitFilter('all')
    setProjectsStatusFilter('all')
  }

  const sortedProjectRows = useMemo(() => {
    if (projectsSort.index === null || projectsSort.direction === null) {
      return filteredProjectRows
    }
    const index = projectsSort.index
    const direction = projectsSort.direction
    return filteredProjectRows.slice().sort((left, right) => {
      const values: (string | number)[][] = [
        [left.dimension.label, right.dimension.label],
        [left.service, right.service],
        [left.parentLimit, right.parentLimit],
        [
          left.hasProjectLimit ? (left.projectLimit ?? 0) : -1,
          right.hasProjectLimit ? (right.projectLimit ?? 0) : -1,
        ],
        [left.percent, right.percent],
        [statusSortRank(left.state), statusSortRank(right.state)],
      ]
      const [aValue, bValue] = values[index] ?? [left.dimension.label, right.dimension.label]
      return compareSortValues(aValue, bValue, direction)
    })
  }, [filteredProjectRows, projectsSort])

  const getProjectsSortParams = (columnIndex: number): ThProps['sort'] => ({
    sortBy: {
      index: projectsSort.index ?? undefined,
      direction: projectsSort.direction ?? undefined,
      defaultDirection: SortByDirection.asc,
    },
    onSort: (_event, nextIndex, direction) => {
      setProjectsSort({ index: nextIndex, direction })
    },
    columnIndex,
  })

  const sortedRequestRows = useMemo(() => {
    if (requestsSort.index === null || requestsSort.direction === null) {
      return filteredRequestRows
    }
    const index = requestsSort.index
    const direction = requestsSort.direction
    return filteredRequestRows.slice().sort((left, right) => {
      const values: (string | number)[][] = [
        [left.dimension.label, right.dimension.label],
        [left.service, right.service],
        [left.amount, right.amount],
        [left.request.requestedBy, right.request.requestedBy],
        [
          requestStatusSortRank(left.request.status),
          requestStatusSortRank(right.request.status),
        ],
      ]
      const [aValue, bValue] = values[index] ?? [left.dimension.label, right.dimension.label]
      return compareSortValues(aValue, bValue, direction)
    })
  }, [filteredRequestRows, requestsSort])

  const getRequestsSortParams = (columnIndex: number): ThProps['sort'] => ({
    sortBy: {
      index: requestsSort.index ?? undefined,
      direction: requestsSort.direction ?? undefined,
      defaultDirection: SortByDirection.asc,
    },
    onSort: (_event, nextIndex, direction) => {
      setRequestsSort({ index: nextIndex, direction })
    },
    columnIndex,
  })

  const modalResources = resourcesForService(modalServiceId)
  const modalDimension = getQuotaDimension(modalDimensionId)
  const modalCurrentTenantLimit = tenantLimits[modalDimensionId]
  const modalRequestedNewLimit =
    modalValue !== 0
      ? Math.max(0, modalCurrentTenantLimit + modalValue)
      : null
  const modalAdjustmentMin = -modalCurrentTenantLimit
  const modalParentLimit = selectedProject
    ? maxAssignableProjectLimit(selectedProject.id, modalDimensionId)
    : 0

  const openRequestModal = (dimensionId?: QuotaDimensionId) => {
    if (dimensionId) {
      const dimension = getQuotaDimension(dimensionId)
      setModalServiceId(dimension.domainId)
      setModalDimensionId(dimensionId)
    } else {
      setModalServiceId('vmaas')
      setModalDimensionId('vcpu')
    }
    setModalValue(0)
    setIsRequestOpen(true)
  }

  const openProjectLimitModal = (mode: 'set' | 'edit', dimensionId?: QuotaDimensionId) => {
    setProjectLimitMode(mode)
    if (dimensionId) {
      const dimension = getQuotaDimension(dimensionId)
      setModalServiceId(dimension.domainId)
      setModalDimensionId(dimensionId)
      const existing = selectedProject
        ? projectOverrides[selectedProject.id]?.[dimensionId]
        : undefined
      setModalValue(
        typeof existing === 'number' && existing > 0
          ? existing
          : Math.max(1, maxAssignableProjectLimit(selectedProject?.id ?? '', dimensionId)),
      )
    } else {
      setModalServiceId('vmaas')
      setModalDimensionId('vcpu')
      setModalValue(0)
    }
    setStatusMessage(null)
    clearProjectRowHighlight()
    setIsProjectLimitOpen(true)
  }

  const handleRequestServiceChange = (serviceId: QuotaDomainId) => {
    setModalServiceId(serviceId)
    const resources = resourcesForService(serviceId)
    setModalDimensionId(resources[0] ?? 'vcpu')
    setModalValue(0)
  }

  const handleProjectLimitServiceChange = (serviceId: QuotaDomainId) => {
    setModalServiceId(serviceId)
    const resources = resourcesForService(serviceId)
    const nextId = resources[0] ?? 'vcpu'
    setModalDimensionId(nextId)
    setModalValue(0)
  }

  const handleSubmitRequest = () => {
    if (modalValue === 0) {
      return
    }
    const nextLimit = Math.max(0, modalCurrentTenantLimit + modalValue)
    const delta = nextLimit - modalCurrentTenantLimit
    if (delta === 0) {
      return
    }
    const dimension = getQuotaDimension(modalDimensionId)
    submitQuotaIncreaseRequest({
      tenantName: TENANT_NAME,
      requestedBy: 'Jordan Lee (Tenant Admin)',
      summary: `${formatSignedQuotaDelta(delta, dimension.unit)} ${dimension.label}`,
      deltas: { [modalDimensionId]: delta },
      baselines: { [modalDimensionId]: modalCurrentTenantLimit },
    })
    setIsRequestOpen(false)
    setRequestStatus('Request sent to Provider Admin for approval.')
    setActiveTab('requests')
    refresh()
  }

  const handleSaveProjectLimit = () => {
    if (!selectedProject || modalValue <= 0) {
      return
    }
    const existing = projectOverrides[selectedProject.id]?.[modalDimensionId]
    const wasInherit = !(typeof existing === 'number' && existing > 0)
    const result = updateProjectQuotaLimit(selectedProject.id, modalDimensionId, modalValue)
    if (!result.ok) {
      setStatusMessage(result.reason)
      return
    }
    setProjectOverrides((current) => ({
      ...current,
      [selectedProject.id]: {
        ...current[selectedProject.id],
        [modalDimensionId]: modalValue,
      },
    }))
    const dimension = getQuotaDimension(modalDimensionId)
    setStatusMessage(
      `${dimension.label} project limit set to ${formatQuotaLimitValue(modalValue, dimension.unit)}`,
    )
    if (wasInherit) {
      highlightProjectRow(modalDimensionId)
    } else {
      clearProjectRowHighlight()
    }
    setIsProjectLimitOpen(false)
    refresh()
  }

  const handleClearProjectLimit = (dimensionId: QuotaDimensionId) => {
    if (!selectedProject) {
      return
    }
    const parentLimit = maxAssignableProjectLimit(selectedProject.id, dimensionId)
    updateProjectQuotaLimit(selectedProject.id, dimensionId, parentLimit)
    setProjectOverrides((current) => {
      const nextForProject = { ...current[selectedProject.id] }
      delete nextForProject[dimensionId]
      return { ...current, [selectedProject.id]: nextForProject }
    })
    const dimension = getQuotaDimension(dimensionId)
    setStatusMessage(`${dimension.label} project limit cleared (Inherit)`)
    clearProjectRowHighlight()
    refresh()
  }

  const getLimitRowActions = (dimensionId: QuotaDimensionId): IAction[] => [
    {
      title: 'Request quota change',
      onClick: () => openRequestModal(dimensionId),
    },
  ]

  const getProjectRowActions = (
    dimensionId: QuotaDimensionId,
    hasProjectLimit: boolean,
  ): IAction[] => [
    {
      title: hasProjectLimit ? 'Edit project limit' : 'Set project limit',
      onClick: () => openProjectLimitModal(hasProjectLimit ? 'edit' : 'set', dimensionId),
    },
    {
      title: 'Clear project limit',
      isDisabled: !hasProjectLimit,
      onClick: () => handleClearProjectLimit(dimensionId),
    },
  ]

  return (
    <div className="provider-admin-workspace-page tenant-admin-quotas">
      <TenantAdminWorkspacePageHeader
        title="Quotas"
        lede="Tenant limits, project distribution, and quota change requests."
      />

      {requestStatus ? (
        <Alert
          variant="success"
          title={requestStatus}
          isInline
          className="tenant-admin-quotas__status"
          actionClose={
            <AlertActionCloseButton
              onClose={() => setRequestStatus(null)}
              aria-label="Dismiss request status"
            />
          }
        />
      ) : null}

      <Tabs
        activeKey={activeTab}
        onSelect={(_event, eventKey) => {
          setActiveTab(String(eventKey) as QuotasTabId)
          setStatusMessage(null)
          clearProjectRowHighlight()
          setLimitsFiltersExpanded(false)
          setProjectsFiltersExpanded(false)
          setRequestsFiltersExpanded(false)
        }}
        aria-label="Tenant quota management"
        className="provider-admin-quotas__tabs"
      >
        <Tab eventKey="limits" title={<TabTitleText>Limits</TabTitleText>} />
        <Tab eventKey="projects" title={<TabTitleText>Projects</TabTitleText>} />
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

      {activeTab === 'limits' ? (
        <div className="tenant-admin-quotas__limits">
          {limitsUsageSummary.critical > 0 || limitsUsageSummary.nearLimit > 0 ? (
            <Alert
              variant={limitsUsageSummary.critical > 0 ? 'danger' : 'warning'}
              isInline
              title="Usage alerts"
              className="tenant-admin-quotas__usage-summary"
            >
              <div className="tenant-admin-quotas__usage-summary-actions">
                {limitsUsageSummary.critical > 0 ? (
                  <Button
                    variant="link"
                    isInline
                    onClick={() => applyLimitsStatusFilter('critical')}
                    aria-pressed={limitsStatusFilter === 'critical'}
                  >
                    {limitsStatusFilter === 'critical'
                      ? 'Clear filter'
                      : `${limitsUsageSummary.critical} Critical`}
                  </Button>
                ) : null}
                {limitsUsageSummary.nearLimit > 0 ? (
                  <Button
                    variant="link"
                    isInline
                    onClick={() => applyLimitsStatusFilter('near-limit')}
                    aria-pressed={limitsStatusFilter === 'near-limit'}
                  >
                    {limitsStatusFilter === 'near-limit'
                      ? 'Clear filter'
                      : `${limitsUsageSummary.nearLimit} Near limit`}
                  </Button>
                ) : null}
              </div>
            </Alert>
          ) : null}

          <Toolbar
            id="tenant-admin-quotas-limits-toolbar"
            className="pf-m-toggle-group-container provider-admin-quotas__toolbar"
            isExpanded={limitsFiltersExpanded}
            toggleIsExpanded={() => setLimitsFiltersExpanded((open) => !open)}
          >
            <ToolbarContent>
              <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="lg">
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="limits-service-filter"
                    value={limitsServiceFilter}
                    onChange={(_event, value) => setLimitsServiceFilter(value as ServiceFilter)}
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
                    id="limits-status-filter"
                    value={limitsStatusFilter}
                    onChange={(_event, value) => setLimitsStatusFilter(value as StatusFilter)}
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
                    value={limitsSearch}
                    onChange={(_event, value) => setLimitsSearch(value)}
                    onClear={() => setLimitsSearch('')}
                    aria-label="Filter limits by resource"
                  />
                </ToolbarItem>
              </ToolbarToggleGroup>
              <ToolbarItem
                align={{ default: 'alignEnd' }}
                className="provider-admin-quotas__toolbar-actions"
              >
                <Button variant="primary" onClick={() => openRequestModal()}>
                  Request quota change
                </Button>
              </ToolbarItem>
            </ToolbarContent>
          </Toolbar>

          {filteredLimitRows.length === 0 ? (
            <CatalogFilterEmptyState
              title="No limits match your filters"
              description="Try a different service, status, or resource name."
              onClearFilters={clearLimitsFilters}
            />
          ) : (
            <>
              <CatalogFilterResultsSummary
                filteredCount={sortedLimitRows.length}
                totalCount={limitRows.length}
                singular="resource"
                plural="resources"
                filterParts={limitsFilterParts}
                onClearFilters={
                  limitsFilterParts.length > 0 ? clearLimitsFilters : undefined
                }
              />
              <Table aria-label="Tenant quota limits" className="provider-admin-quotas__table">
                <Thead>
                  <Tr>
                    <Th sort={getLimitsSortParams(0)}>Resource</Th>
                    <Th sort={getLimitsSortParams(1)}>Service</Th>
                    <Th sort={getLimitsSortParams(2)}>Limit</Th>
                    <Th sort={getLimitsSortParams(3)}>Usage</Th>
                    <Th sort={getLimitsSortParams(4)}>Status</Th>
                    <Th screenReaderText="Actions" />
                  </Tr>
                </Thead>
                <Tbody>
                  {sortedLimitRows.map((row) => {
                    const status = statusLabel(row.state)
                    return (
                      <Tr key={row.dimensionId}>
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
                        <Td dataLabel="Limit" className="provider-admin-quotas__cell--middle">
                          {formatQuotaLimitValue(row.limit, row.dimension.unit)}
                        </Td>
                        <Td dataLabel="Usage" className="provider-admin-quotas__cell--middle">
                          <div className="provider-admin-quotas__usage">
                            <div className="provider-admin-quotas__usage-text">
                              <span>
                                {formatUsage(
                                  row.used,
                                  row.limit,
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
                          <ActionsColumn items={getLimitRowActions(row.dimensionId)} />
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

      {activeTab === 'projects' ? (
        <div className="tenant-admin-quotas__projects">
          <Toolbar
            id="tenant-admin-quotas-projects-toolbar"
            className="pf-m-toggle-group-container provider-admin-quotas__toolbar"
            isExpanded={projectsFiltersExpanded}
            toggleIsExpanded={() => setProjectsFiltersExpanded((open) => !open)}
          >
            <ToolbarContent>
              <ToolbarItem>
                <div className="provider-admin-quotas__tenant-select">
                  <Dropdown
                    isOpen={isProjectDropdownOpen}
                    onOpenChange={setIsProjectDropdownOpen}
                    onSelect={(_event, value) => {
                      if (value == null) {
                        return
                      }
                      setSelectedProjectId(String(value))
                      setStatusMessage(null)
                      clearProjectRowHighlight()
                      clearProjectsFilters()
                      setIsProjectDropdownOpen(false)
                    }}
                    toggle={(toggleRef) => (
                      <MenuToggle
                        ref={toggleRef}
                        id="quota-project-select"
                        isExpanded={isProjectDropdownOpen}
                        onClick={() => setIsProjectDropdownOpen((open) => !open)}
                        aria-label={`Select project: ${selectedProject?.name ?? 'Project'}`}
                        className="provider-admin-quotas__tenant-toggle"
                        icon={<FolderIcon aria-hidden />}
                      >
                        <span className="provider-admin-quotas__tenant-toggle-text">
                          <span className="provider-admin-quotas__tenant-toggle-kicker">
                            Project
                          </span>
                          <span className="provider-admin-quotas__tenant-toggle-name">
                            {selectedProject?.name ?? 'Select project'}
                          </span>
                        </span>
                      </MenuToggle>
                    )}
                  >
                    <DropdownList>
                      {projectTreeRows.map(({ project, depth }) => (
                        <DropdownItem
                          key={project.id}
                          value={project.id}
                          isSelected={project.id === selectedProject?.id}
                          className="project-tree-dropdown__item"
                        >
                          <span
                            className="project-tree-dropdown__row"
                            style={{ '--tenant-project-tree-depth': depth } as CSSProperties}
                          >
                            <span className="project-tree-dropdown__name">{project.name}</span>
                            {depth > 0 ? (
                              <Label
                                color="grey"
                                isCompact
                                className="project-tree-dropdown__nested-badge"
                              >
                                {TENANT_PROJECTS_TEAMS_DEMO.nestedBadgeLabel}
                              </Label>
                            ) : null}
                          </span>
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
                    id="projects-service-filter"
                    value={projectsServiceFilter}
                    onChange={(_event, value) =>
                      setProjectsServiceFilter(value as ServiceFilter)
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
                    id="projects-limit-filter"
                    value={projectsLimitFilter}
                    onChange={(_event, value) =>
                      setProjectsLimitFilter(value as ProjectLimitFilter)
                    }
                    aria-label="Filter by project limit"
                  >
                    <FormSelectOption value="all" label="All project limits" />
                    <FormSelectOption value="inherit" label="Inherit" />
                    <FormSelectOption value="set" label="Set" />
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="projects-status-filter"
                    value={projectsStatusFilter}
                    onChange={(_event, value) =>
                      setProjectsStatusFilter(value as StatusFilter)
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
                    value={projectsSearch}
                    onChange={(_event, value) => setProjectsSearch(value)}
                    onClear={() => setProjectsSearch('')}
                    aria-label="Filter project quotas by resource"
                  />
                </ToolbarItem>
              </ToolbarToggleGroup>
              <ToolbarItem
                align={{ default: 'alignEnd' }}
                className="provider-admin-quotas__toolbar-actions"
              >
                <Button variant="primary" onClick={() => openProjectLimitModal('set')}>
                  Set project limit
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

          {!selectedProject ? (
            <Content component="p" className="provider-admin-quotas__secondary-cell">
              No projects available.
            </Content>
          ) : filteredProjectRows.length === 0 ? (
            <CatalogFilterEmptyState
              title="No quotas match your filters"
              description="Try a different service, project limit, status, or resource name."
              onClearFilters={clearProjectsFilters}
            />
          ) : (
            <>
              <CatalogFilterResultsSummary
                filteredCount={sortedProjectRows.length}
                totalCount={projectRows.length}
                singular="resource"
                plural="resources"
                filterParts={projectsFilterParts}
                onClearFilters={
                  projectsFilterParts.length > 0 ? clearProjectsFilters : undefined
                }
              />
              <Table
                aria-label={`Project quotas for ${selectedProject.name}`}
                className="provider-admin-quotas__table"
              >
                <Thead>
                  <Tr>
                    <Th sort={getProjectsSortParams(0)}>Resource</Th>
                    <Th sort={getProjectsSortParams(1)}>Service</Th>
                    <Th sort={getProjectsSortParams(2)}>Limit</Th>
                    <Th sort={getProjectsSortParams(3)}>Project limit</Th>
                    <Th sort={getProjectsSortParams(4)}>Usage</Th>
                    <Th sort={getProjectsSortParams(5)}>Status</Th>
                    <Th screenReaderText="Actions" />
                  </Tr>
                </Thead>
                <Tbody>
                  {sortedProjectRows.map((row) => {
                    const status = statusLabel(row.state)
                    return (
                      <Tr
                        key={row.dimensionId}
                        isRowSelected={row.dimensionId === highlightedProjectDimensionId}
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
                        <Td dataLabel="Limit" className="provider-admin-quotas__cell--middle">
                          {formatQuotaLimitValue(row.parentLimit, row.dimension.unit)}
                        </Td>
                        <Td
                          dataLabel="Project limit"
                          className="provider-admin-quotas__cell--middle"
                        >
                          {row.hasProjectLimit ? (
                            formatQuotaLimitValue(row.projectLimit ?? 0, row.dimension.unit)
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
                            items={getProjectRowActions(row.dimensionId, row.hasProjectLimit)}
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
        <div className="tenant-admin-quotas__requests">
          <Toolbar
            id="tenant-admin-quotas-requests-toolbar"
            className="pf-m-toggle-group-container provider-admin-quotas__toolbar"
            isExpanded={requestsFiltersExpanded}
            toggleIsExpanded={() => setRequestsFiltersExpanded((open) => !open)}
          >
            <ToolbarContent>
              <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="lg">
                <ToolbarItem>
                  <FormSelect
                    className="catalog-status-filter"
                    id="ta-requests-service-filter"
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
                    id="ta-requests-status-filter"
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
                    placeholder="Filter by resource"
                    value={requestsSearch}
                    onChange={(_event, value) => setRequestsSearch(value)}
                    onClear={() => setRequestsSearch('')}
                    aria-label="Filter requests by resource"
                  />
                </ToolbarItem>
              </ToolbarToggleGroup>
              <ToolbarItem
                align={{ default: 'alignEnd' }}
                className="provider-admin-quotas__toolbar-actions"
              >
                <Button variant="primary" onClick={() => openRequestModal()}>
                  Request quota change
                </Button>
              </ToolbarItem>
            </ToolbarContent>
          </Toolbar>

          {requestRows.length === 0 ? (
            <Content component="p" className="provider-admin-quotas__secondary-cell">
              No quota change requests yet.
            </Content>
          ) : filteredRequestRows.length === 0 ? (
            <CatalogFilterEmptyState
              title="No requests match your filters"
              description="Try a different service, status, or resource name."
              onClearFilters={clearRequestsFilters}
            />
          ) : (
            <>
              <CatalogFilterResultsSummary
                filteredCount={sortedRequestRows.length}
                totalCount={requestRows.length}
                singular="request"
                plural="requests"
                filterParts={requestsFilterParts}
                onClearFilters={
                  requestsFilterParts.length > 0 ? clearRequestsFilters : undefined
                }
              />
              <Table
                aria-label="Tenant quota change requests"
                className="provider-admin-quotas__table"
              >
                <Thead>
                  <Tr>
                    <Th sort={getRequestsSortParams(0)}>Resource</Th>
                    <Th sort={getRequestsSortParams(1)}>Service</Th>
                    <Th sort={getRequestsSortParams(2)}>Change</Th>
                    <Th sort={getRequestsSortParams(3)}>Requested by</Th>
                    <Th sort={getRequestsSortParams(4)}>Status</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {sortedRequestRows.map((row) => {
                    const { request, dimension, change, service } = row
                    return (
                      <Tr key={request.id}>
                        <Td dataLabel="Resource">
                          <Content component="p" className="provider-admin-quotas__primary-cell">
                            {dimension.label}
                          </Content>
                          <Content
                            component="p"
                            className="provider-admin-quotas__secondary-cell"
                          >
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
                          <Content
                            component="p"
                            className="provider-admin-quotas__secondary-cell"
                          >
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
                          <Label color={requestStatusColor(request.status)} isCompact>
                            {requestStatusLabel(request.status)}
                          </Label>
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
        isOpen={isRequestOpen}
        onClose={() => setIsRequestOpen(false)}
        aria-labelledby="tenant-admin-request-quota-title"
      >
        <ModalHeader title="Request quota change" labelId="tenant-admin-request-quota-title" />
        <ModalBody>
          <Form className="provider-admin-quotas__default-limit-form">
            <FormGroup label="Service" isRequired fieldId="ta-request-service">
              <FormSelect
                id="ta-request-service"
                value={modalServiceId}
                onChange={(_event, value) => handleRequestServiceChange(value as QuotaDomainId)}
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
            <FormGroup label="Resource" isRequired fieldId="ta-request-resource">
              <FormSelect
                id="ta-request-resource"
                value={modalDimensionId}
                onChange={(_event, value) => {
                  setModalDimensionId(value as QuotaDimensionId)
                  setModalValue(0)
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
              label={`Adjustment (${modalDimension.unit})`}
              isRequired
              fieldId="ta-request-limit"
            >
              <NumberInput
                id="ta-request-limit"
                value={modalValue}
                min={modalAdjustmentMin}
                onMinus={() =>
                  setModalValue((current) => Math.max(modalAdjustmentMin, current - 1))
                }
                onPlus={() => setModalValue((current) => current + 1)}
                onChange={(event) => {
                  const next = Number((event.target as HTMLInputElement).value)
                  if (Number.isFinite(next)) {
                    setModalValue(Math.max(modalAdjustmentMin, next))
                  }
                }}
              />
              <FormHelperText>
                <HelperText>
                  <HelperTextItem>
                    Current:{' '}
                    {formatQuotaQuantity(modalCurrentTenantLimit, modalDimension.unit)}
                    {modalRequestedNewLimit !== null
                      ? ` → New limit: ${formatQuotaQuantity(
                          modalRequestedNewLimit,
                          modalDimension.unit,
                        )} (${formatSignedQuotaDelta(
                          modalRequestedNewLimit - modalCurrentTenantLimit,
                          modalDimension.unit,
                        )})`
                      : ' · Enter a positive or negative adjustment'}
                  </HelperTextItem>
                </HelperText>
              </FormHelperText>
            </FormGroup>
          </Form>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="primary"
            onClick={handleSubmitRequest}
            isDisabled={modalValue === 0}
          >
            Submit request
          </Button>
          <Button variant="link" onClick={() => setIsRequestOpen(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        variant={ModalVariant.small}
        isOpen={isProjectLimitOpen}
        onClose={() => setIsProjectLimitOpen(false)}
        aria-labelledby="tenant-admin-project-limit-title"
      >
        <ModalHeader
          title={projectLimitMode === 'edit' ? 'Edit project limit' : 'Set project limit'}
          labelId="tenant-admin-project-limit-title"
        />
        <ModalBody>
          <Content component="p" className="provider-admin-quotas__section-lede">
            Applies to {selectedProject?.name ?? 'this project'}. Limit{' '}
            {formatQuotaLimitValue(modalParentLimit, modalDimension.unit)}. Clear later to inherit.
          </Content>
          <Form className="provider-admin-quotas__default-limit-form">
            <FormGroup label="Service" isRequired fieldId="ta-project-service">
              <FormSelect
                id="ta-project-service"
                value={modalServiceId}
                isDisabled={projectLimitMode === 'edit'}
                onChange={(_event, value) =>
                  handleProjectLimitServiceChange(value as QuotaDomainId)
                }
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
            <FormGroup label="Resource" isRequired fieldId="ta-project-resource">
              <FormSelect
                id="ta-project-resource"
                value={modalDimensionId}
                isDisabled={projectLimitMode === 'edit'}
                onChange={(_event, value) => {
                  const nextId = value as QuotaDimensionId
                  setModalDimensionId(nextId)
                  setModalValue(0)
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
              label={`Project limit (${modalDimension.unit})`}
              isRequired
              fieldId="ta-project-limit"
            >
              <NumberInput
                id="ta-project-limit"
                value={modalValue}
                min={0}
                max={modalParentLimit > 0 ? modalParentLimit : undefined}
                onMinus={() => setModalValue((current) => Math.max(0, current - 1))}
                onPlus={() =>
                  setModalValue((current) =>
                    modalParentLimit > 0 ? Math.min(modalParentLimit, current + 1) : current + 1,
                  )
                }
                onChange={(event) => {
                  const next = Number((event.target as HTMLInputElement).value)
                  if (Number.isFinite(next)) {
                    const capped =
                      modalParentLimit > 0 ? Math.min(modalParentLimit, Math.max(0, next)) : Math.max(0, next)
                    setModalValue(capped)
                  }
                }}
              />
            </FormGroup>
          </Form>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="primary"
            onClick={handleSaveProjectLimit}
            isDisabled={modalValue <= 0}
          >
            {projectLimitMode === 'edit' ? 'Save' : 'Set limit'}
          </Button>
          <Button variant="link" onClick={() => setIsProjectLimitOpen(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}
