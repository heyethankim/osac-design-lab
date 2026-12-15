import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Button,
  Card,
  CardBody,
  Content,
  Alert,
  Dropdown,
  DropdownItem,
  DropdownList,
  EmptyState,
  EmptyStateBody,
  Flex,
  FlexItem,
  FormSelect,
  FormSelectOption,
  Label,
  MenuToggle,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalVariant,
  SearchInput,
  Spinner,
  Tab,
  Tabs,
  TabTitleText,
  Title,
  Tooltip,
} from '@patternfly/react-core'
import { RhUiCatalogAltIcon } from '@patternfly/react-icons/dist/esm/icons/rh-ui-catalog-alt-icon'
import { PlusIcon } from '@patternfly/react-icons/dist/esm/icons/plus-icon'
import { RocketIcon } from '@patternfly/react-icons/dist/esm/icons/rocket-icon'
import { ActionsColumn, Table, Tbody, Td, Th, Thead, Tr, type IAction } from '@patternfly/react-table'
import {
  CatalogServiceFilterToggle,
  countCatalogServices,
  toggleCatalogServiceFilter,
} from '../../components/catalog/CatalogServiceFilterToggle'
import { CatalogFilterEmptyState } from '../../components/catalog/CatalogFilterEmptyState'
import { CatalogFilterResultsSummary } from '../../components/catalog/CatalogFilterResultsSummary'
import { CatalogViewToggle } from '../../components/catalog/CatalogViewToggle'
import { TenantCatalogItemDetailsPage } from '../../components/tenant-admin/TenantCatalogItemDetailsPage'
import { ProviderSetupPublishCatalogWizard } from '../provider-setup/ProviderSetupPublishCatalogWizard'
import { TenantUserLaunchInstanceWizard } from '../../components/tenant-user/TenantUserLaunchInstanceWizard'
import { CatalogRateCell } from '../../components/catalog/CatalogRateCell'
import { CatalogSpecRowsList } from '../../components/catalog/CatalogSpecRowsList'
import { LaunchBillingBlockedModal } from '../../components/billing/LaunchBillingBlockedModal'
import { getCatalogServiceIcon } from '../../catalog/serviceIcons'
import {
  createCatalogServiceFilterSet,
  describeCatalogServiceFilter,
} from '../../catalog/catalogFilterSummary'
import { getCatalogViewMode, setCatalogViewMode, type CatalogViewMode } from '../../catalog/viewMode'
import {
  TOPIC_ADDON_OPERATORS,
  TOPIC_MULTI_SERVICE_CATALOG,
  TOPIC_TENANT_CONTEXT_SWITCHER,
} from '../../designHub/topics'
import { PillFilterSelect } from '../../components/shared/PillFilterSelect'
import {
  findCatalogItemByWorkspaceParam,
  getWorkspaceCatalogItemParam,
  getWorkspaceServiceParam,
  getWorkspaceTopicParam,
  syncWorkspaceCatalogItemParam,
  WORKSPACE_DESIGN_PARAM,
} from '../../shared/workspaceNavUrl'
import type { RegisteredOrganization } from '../../providerAdmin/organizations'
import { isOrganizationM360AccountInactive } from '../../billing/m360'
import type { ProviderCatalogDraft } from '../../providerSetup/storage'
import { getProviderCatalogItems, getProviderSavedTemplate } from '../../providerSetup/storage'
import { sortByDemoCatalogOrder } from '../../providerSetup/prototypeEntry'
import {
  CATALOG_SERVICE_FILTER_LABELS,
  CATALOG_SERVICE_FILTERS,
  DEMO_EXISTING_MASTER_TEMPLATES,
  PUBLISH_CATALOG_SUGGESTED_DISPLAY_NAME,
  formatRateCardSummary,
  type CatalogServiceId,
} from '../../providerSetup/templateDemo'
import {
  getTenantCatalogGovernanceItems,
  TENANT_CATALOG_MANAGER_DEMO,
  type TenantCatalogGovernanceItemWithNetworking,
} from '../../tenantAdmin/catalogManager'
import {
  addTenantCatalogItem,
  ensureTenantDemoCatalogItems,
  ensureTenantDemoProjects,
  getTenantCatalogItems,
  removeTenantCatalogItem,
  updateTenantCatalogItem,
} from '../../tenantAdmin/storage'
import type { TenantProject } from '../../tenantAdmin/projects'
import { getTenantUserCatalogCardFromDraft } from '../../tenantUser/catalog'
import { LAUNCH_INSTANCE_WIZARD_DEMO } from '../../tenantUser/launchInstanceWizard'
import type { TenantInstance } from '../../tenantUser/instances'
import {
  applyPublishedPayloadToTenantCatalogItem,
  createTenantCatalogItem,
  createTenantCatalogItemFromPayload,
  isTenantScopedCatalogItemId,
  toProviderCatalogDraftFromTenantCatalogItem,
} from '../../tenantAdmin/catalogItems'
import type { PublishedTemplatePayload } from '../../providerSetup/templateDemo'
import {
  getTenantAdminCatalogAddedDate,
  getTenantAdminCatalogOriginDisplay,
  getTenantAdminCatalogSourceLabel,
  getTenantAdminCatalogSourceTooltip,
} from '../../tenantAdmin/catalogSource'

function isTenantScopedCatalogItem(item: TenantCatalogGovernanceItemWithNetworking): boolean {
  return isTenantScopedCatalogItemId(item.id)
}

const PROVIDER_ORIGIN_EDIT_DISABLED_REASON = 'Created by provider admin'
const PROVIDER_ORIGIN_DELETE_DISABLED_REASON = 'Created by provider admin'

function toCatalogDisplayOrderInput(item: TenantCatalogGovernanceItemWithNetworking) {
  return {
    id: item.id,
    catalogItemId: item.catalogItemId ?? item.id,
    createdAt: item.createdAt,
  }
}

const CATALOG_ITEM_CREATE_REVEAL_MS = 1600

type CatalogServiceTabId = CatalogServiceId

function isCatalogServiceTabId(value: string | null | undefined): value is CatalogServiceTabId {
  return (
    value === 'baremetal' ||
    value === 'cluster' ||
    value === 'models' ||
    value === 'virtual-machine'
  )
}

type TenantAdminCatalogPageProps = {
  organization: RegisteredOrganization
  catalogDraft: ProviderCatalogDraft | null
  projects: readonly TenantProject[]
  initialProjectId?: string | null
  onProjectScopeChange?: (projectId: string) => void
  onCreateProject?: (project: TenantProject) => void
  onNavigateToProjectsTeams: () => void
  onNavigateToBilling?: () => void
  existingInstanceNames?: readonly string[]
  /** When set, open this catalog item's detail page (id or display name). */
  openCatalogItemKey?: string | null
  onOpenCatalogItemConsumed?: () => void
  onProvisioningStarted?: (instance: TenantInstance) => void
  onDismissDuringProvisioning?: (instanceId: string, serviceId: CatalogServiceId) => void
  onWizardFinished?: (instanceId: string, serviceId: CatalogServiceId) => void
}

function toLaunchCatalogDraft(
  item: TenantCatalogGovernanceItemWithNetworking,
): ProviderCatalogDraft {
  return {
    catalogItemId: item.catalogItemId ?? item.id,
    templateRefId: item.templateRefId,
    templateName: item.templateName,
    displayName: item.displayName,
    description: item.description,
    scope: item.scope,
    createdAt: item.createdAt,
    rateCard: item.rateCard,
    serviceId: item.serviceId,
    networkPolicy: item.networkPolicy,
    instanceTypeId: item.instanceTypeId,
    instanceTypeLabel: item.instanceTypeLabel,
    diskImageId: item.diskImageId,
    diskImageLabel: item.diskImageLabel,
    clusterVersionMode: item.clusterVersionMode,
    hardwareOsMode: item.hardwareOsMode,
    osImageMode: item.osImageMode,
    nodeSetId: item.nodeSetId,
    nodeSetLabel: item.nodeSetLabel,
    hostTypeId: item.hostTypeId,
    hostTypeLabel: item.hostTypeLabel,
    clusterNodeTopologyMode: item.clusterNodeTopologyMode,
    clusterTopology: item.clusterTopology,
    addonOperators: item.addonOperators,
    addonOperatorsMode: item.addonOperatorsMode,
    fieldPolicies: item.fieldPolicies,
    status: item.status === 'Unpublished' ? 'unpublished' : 'live',
  }
}

function toLaunchCatalogCard(
  item: TenantCatalogGovernanceItemWithNetworking,
  tenantSlug: string,
): ReturnType<typeof getTenantUserCatalogCardFromDraft> {
  // Prefer the live tenant-scoped session record so launch keeps Editable hardware/OS.
  if (isTenantScopedCatalogItemId(item.id)) {
    ensureTenantDemoCatalogItems(tenantSlug)
    const stored = getTenantCatalogItems(tenantSlug).find((entry) => entry.id === item.id)
    const fromStored = stored ? toProviderCatalogDraftFromTenantCatalogItem(stored) : null
    if (fromStored) {
      return getTenantUserCatalogCardFromDraft(fromStored)
    }
    return getTenantUserCatalogCardFromDraft(toLaunchCatalogDraft(item))
  }

  const draft = getProviderCatalogItems().find(
    (catalogItem) => catalogItem.catalogItemId === item.catalogItemId,
  )
  return getTenantUserCatalogCardFromDraft(draft ?? toLaunchCatalogDraft(item))
}

function toLaunchCatalogDraftForItem(
  item: TenantCatalogGovernanceItemWithNetworking,
  tenantSlug: string,
): ProviderCatalogDraft {
  if (isTenantScopedCatalogItemId(item.id)) {
    ensureTenantDemoCatalogItems(tenantSlug)
    const stored = getTenantCatalogItems(tenantSlug).find((entry) => entry.id === item.id)
    const fromStored = stored ? toProviderCatalogDraftFromTenantCatalogItem(stored) : null
    if (fromStored) {
      return fromStored
    }
  }

  return (
    getProviderCatalogItems().find(
      (catalogItem) => catalogItem.catalogItemId === item.catalogItemId,
    ) ?? toLaunchCatalogDraft(item)
  )
}

/** Grid: blue label chip. List: subtle subtext under the item name. */
function TenantAdminCatalogServiceType({
  service,
  variant,
}: {
  service: string
  variant: 'grid' | 'list'
}) {
  if (variant === 'grid') {
    return (
      <Label color="blue" className="tenant-admin-catalog-manager__card-label">
        {service}
      </Label>
    )
  }

  return (
    <Content component="p" className="tenant-admin-catalog-manager__service-type">
      {service}
    </Content>
  )
}

function TenantAdminCatalogOriginLine({
  item,
  className,
  includeDate = true,
}: {
  item: TenantCatalogGovernanceItemWithNetworking
  className?: string
  includeDate?: boolean
}) {
  const text = includeDate
    ? getTenantAdminCatalogOriginDisplay(item)
    : getTenantAdminCatalogSourceLabel(item)

  return (
    <Tooltip content={getTenantAdminCatalogSourceTooltip(item)} position="top" enableFlip={false}>
      <span className={className}>{text}</span>
    </Tooltip>
  )
}

function getCatalogLaunchActionLabel(topicId: string | null): string {
  return topicId === TOPIC_MULTI_SERVICE_CATALOG ||
    topicId === TOPIC_TENANT_CONTEXT_SWITCHER ||
    topicId === TOPIC_ADDON_OPERATORS
    ? 'Provision instance'
    : LAUNCH_INSTANCE_WIZARD_DEMO.launchInstanceLabel
}

function getCatalogItemActions(
  item: TenantCatalogGovernanceItemWithNetworking,
  onViewDetails: () => void,
  onLaunch: () => void,
  onEdit: () => void,
  onDuplicate: () => void,
  onTogglePublish: () => void,
  onDelete: () => void,
  launchActionLabel: string = LAUNCH_INSTANCE_WIZARD_DEMO.launchInstanceLabel,
): IAction[] {
  const isUnpublished = item.status === 'Unpublished'
  const canMutateOrigin = isTenantScopedCatalogItem(item)

  const actions: IAction[] = [
    {
      title: 'View details',
      onClick: onViewDetails,
    },
  ]

  if (!isUnpublished) {
    actions.push({
      title: launchActionLabel,
      onClick: onLaunch,
    })
  }

  actions.push(
    {
      title: 'Edit',
      onClick: onEdit,
      isDisabled: !canMutateOrigin,
      description: !canMutateOrigin ? PROVIDER_ORIGIN_EDIT_DISABLED_REASON : undefined,
      tooltipProps:
        !canMutateOrigin
          ? { content: PROVIDER_ORIGIN_EDIT_DISABLED_REASON }
          : undefined,
    },
    {
      title: 'Duplicate',
      onClick: onDuplicate,
    },
    {
      isSeparator: true,
    },
    {
      title: isUnpublished ? 'Publish' : 'Unpublish',
      onClick: onTogglePublish,
    },
    {
      title: 'Delete',
      isDanger: canMutateOrigin,
      onClick: onDelete,
      isDisabled: !canMutateOrigin,
      description: !canMutateOrigin ? PROVIDER_ORIGIN_DELETE_DISABLED_REASON : undefined,
      tooltipProps:
        !canMutateOrigin
          ? { content: PROVIDER_ORIGIN_DELETE_DISABLED_REASON }
          : undefined,
    },
  )

  return actions
}

export function TenantAdminCatalogPage({
  organization,
  catalogDraft,
  projects,
  initialProjectId = null,
  onProjectScopeChange,
  onCreateProject,
  onNavigateToProjectsTeams,
  onNavigateToBilling,
  existingInstanceNames = [],
  openCatalogItemKey = null,
  onOpenCatalogItemConsumed,
  onProvisioningStarted,
  onDismissDuringProvisioning,
  onWizardFinished,
}: TenantAdminCatalogPageProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const topicId = getWorkspaceTopicParam(searchParams)
  const designParam = searchParams.get(WORKSPACE_DESIGN_PARAM)?.trim()
  const serviceParam = getWorkspaceServiceParam(searchParams)
  const isCatalogDesign2 =
    designParam === '2' &&
    (topicId === TOPIC_MULTI_SERVICE_CATALOG ||
      topicId === TOPIC_TENANT_CONTEXT_SWITCHER ||
      topicId === TOPIC_ADDON_OPERATORS ||
      !topicId)
  const launchActionLabel = getCatalogLaunchActionLabel(topicId)
  const [catalogItems, setCatalogItems] = useState(() =>
    getTenantCatalogGovernanceItems(organization, catalogDraft),
  )
  const [viewMode, setViewMode] = useState<CatalogViewMode>(() => getCatalogViewMode('grid'))
  const initialServiceFilters = catalogItems.map((item) => item.serviceId)
  const [selectedFilters, setSelectedFilters] = useState<Set<CatalogServiceId>>(
    () => new Set(initialServiceFilters.length > 0 ? initialServiceFilters : ['baremetal']),
  )
  const knownServiceFiltersRef = useRef(new Set(initialServiceFilters))
  const [activeServiceTab, setActiveServiceTab] = useState<CatalogServiceTabId>(() =>
    isCatalogServiceTabId(serviceParam) ? serviceParam : 'baremetal',
  )
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'Live' | 'Unpublished'>('all')
  const [searchValue, setSearchValue] = useState('')
  const [selectedCatalogItem, setSelectedCatalogItem] =
    useState<TenantCatalogGovernanceItemWithNetworking | null>(null)
  const [isDetailsDrawerOpen, setIsDetailsDrawerOpen] = useState(false)
  const [isWizardOpen, setIsWizardOpen] = useState(false)
  const [isEditWizardOpen, setIsEditWizardOpen] = useState(false)
  const [editReturnToDetails, setEditReturnToDetails] = useState(false)
  const [isUnpublishModalOpen, setIsUnpublishModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isCreateWizardOpen, setIsCreateWizardOpen] = useState(false)
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false)
  const [createInitialServiceId, setCreateInitialServiceId] = useState<CatalogServiceId | null>(
    null,
  )
  const publishStatusFilterOptions = useMemo(
    () => [
      { value: 'all', label: 'All publish states' },
      { value: 'Live', label: 'Published' },
      { value: 'Unpublished', label: 'Unpublished' },
    ],
    [],
  )
  const [creatingCatalogItemId, setCreatingCatalogItemId] = useState<string | null>(null)
  const [creatingCardHeightPx, setCreatingCardHeightPx] = useState<number | null>(null)
  const [isLaunchBillingBlockedOpen, setIsLaunchBillingBlockedOpen] = useState(false)
  const [launchBlockedItemName, setLaunchBlockedItemName] = useState(
    PUBLISH_CATALOG_SUGGESTED_DISPLAY_NAME,
  )
  const createRevealTimeoutRef = useRef<number | null>(null)
  const catalogCardGridRef = useRef<HTMLDivElement | null>(null)
  const catalogDisplayOrderRef = useRef<string[] | null>(null)
  const itemParam = getWorkspaceCatalogItemParam(searchParams)
  const billingAccountInactive = isOrganizationM360AccountInactive(organization)
  const organizationDisplayName =
    organization.displayName?.trim() || organization.name
  const catalogTemplates = useMemo(
    () => [getProviderSavedTemplate() ?? DEMO_EXISTING_MASTER_TEMPLATES[0]!],
    [isCreateWizardOpen, isEditWizardOpen],
  )

  const refreshCatalogItems = () => {
    setCatalogItems(getTenantCatalogGovernanceItems(organization, catalogDraft))
  }

  const prependToCatalogDisplayOrder = (catalogItemId: string) => {
    const current = catalogDisplayOrderRef.current ?? []
    catalogDisplayOrderRef.current = [
      catalogItemId,
      ...current.filter((id) => id !== catalogItemId),
    ]
  }

  const orderedCatalogItems = useMemo(() => {
    const byId = new Map(catalogItems.map((item) => [item.id, item] as const))
    const currentIds = new Set(byId.keys())

    if (!catalogDisplayOrderRef.current) {
      catalogDisplayOrderRef.current = sortByDemoCatalogOrder(
        catalogItems.map(toCatalogDisplayOrderInput),
      ).map((item) => item.id)
    } else {
      const retained = catalogDisplayOrderRef.current.filter((id) => currentIds.has(id))
      const retainedSet = new Set(retained)
      const added = sortByDemoCatalogOrder(
        catalogItems.filter((item) => !retainedSet.has(item.id)).map(toCatalogDisplayOrderInput),
      ).map((item) => item.id)
      // New tenant-created items prepend; the three demo offerings keep their fixed order.
      catalogDisplayOrderRef.current = [...added, ...retained]
    }

    return catalogDisplayOrderRef.current
      .map((id) => byId.get(id))
      .filter((item): item is TenantCatalogGovernanceItemWithNetworking => Boolean(item))
  }, [catalogItems])

  useEffect(() => {
    return () => {
      if (createRevealTimeoutRef.current !== null) {
        window.clearTimeout(createRevealTimeoutRef.current)
      }
    }
  }, [])

  const beginCatalogItemCreateReveal = (catalogItemId: string) => {
    if (createRevealTimeoutRef.current !== null) {
      window.clearTimeout(createRevealTimeoutRef.current)
    }
    setCreatingCardHeightPx(null)
    setCreatingCatalogItemId(catalogItemId)
    createRevealTimeoutRef.current = window.setTimeout(() => {
      setCreatingCatalogItemId((current) => (current === catalogItemId ? null : current))
      setCreatingCardHeightPx(null)
      createRevealTimeoutRef.current = null
    }, CATALOG_ITEM_CREATE_REVEAL_MS)
  }

  useEffect(() => {
    catalogDisplayOrderRef.current = null
    refreshCatalogItems()
  }, [organization.slug])

  const openCreateWizard = (serviceId?: CatalogServiceId) => {
    if (serviceId) {
      setActiveServiceTab(serviceId)
    }
    setCreateInitialServiceId(serviceId ?? null)
    setIsCreateWizardOpen(true)
  }

  const closeCreateWizard = () => {
    setIsCreateWizardOpen(false)
    setCreateInitialServiceId(null)
  }

  const handleCreateCatalogItem = (payload: PublishedTemplatePayload) => {
    const item = createTenantCatalogItemFromPayload(payload)
    addTenantCatalogItem(organization.slug, item)
    prependToCatalogDisplayOrder(item.id)
    refreshCatalogItems()
    closeCreateWizard()
    setViewMode('grid')
    setCatalogViewMode('grid')
    setSelectedStatus('all')
    setSearchValue('')
    if (isCatalogDesign2) {
      setActiveServiceTab(payload.serviceId ?? item.catalogConfig?.serviceId ?? 'baremetal')
    }
    beginCatalogItemCreateReveal(item.id)
    return item
  }

  const effectiveServiceFilters = useMemo(() => {
    if (!isCatalogDesign2) {
      return selectedFilters
    }
    return new Set<CatalogServiceId>([activeServiceTab])
  }, [activeServiceTab, isCatalogDesign2, selectedFilters])

  useEffect(() => {
    setSelectedFilters((current) => {
      const next = new Set(current)
      let changed = false

      for (const item of orderedCatalogItems) {
        if (!knownServiceFiltersRef.current.has(item.serviceId)) {
          knownServiceFiltersRef.current.add(item.serviceId)
          next.add(item.serviceId)
          changed = true
        }
      }

      return changed ? next : current
    })
  }, [orderedCatalogItems])

  const serviceCounts = useMemo(
    () => countCatalogServices(orderedCatalogItems.map((item) => item.serviceId)),
    [orderedCatalogItems],
  )
  const filteredItems = useMemo(() => {
    const query = searchValue.trim().toLowerCase()

    return orderedCatalogItems.filter((item) => {
      if (!effectiveServiceFilters.has(item.serviceId)) {
        return false
      }

      if (selectedStatus !== 'all' && item.status !== selectedStatus) {
        return false
      }

      if (!query) {
        return true
      }

      return (
        item.displayName.toLowerCase().includes(query) ||
        item.service.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query) ||
        item.templateName.toLowerCase().includes(query) ||
        item.specRows.some(
          (row) =>
            row.label.toLowerCase().includes(query) || row.value.toLowerCase().includes(query),
        )
      )
    })
  }, [orderedCatalogItems, effectiveServiceFilters, selectedStatus, searchValue])

  useLayoutEffect(() => {
    if (!creatingCatalogItemId || viewMode !== 'grid') {
      setCreatingCardHeightPx(null)
      return
    }

    const grid = catalogCardGridRef.current
    if (!grid) {
      return
    }

    const referenceCard = Array.from(
      grid.querySelectorAll<HTMLElement>('.tenant-admin-catalog-manager__card'),
    ).find((card) => !card.classList.contains('tenant-admin-catalog-manager__card--creating'))

    if (!referenceCard) {
      setCreatingCardHeightPx(null)
      return
    }

    setCreatingCardHeightPx(Math.round(referenceCard.getBoundingClientRect().height))
  }, [creatingCatalogItemId, filteredItems, viewMode])

  const catalogServiceIds = useMemo(
    () => orderedCatalogItems.map((item) => item.serviceId),
    [orderedCatalogItems],
  )

  const filterDescriptionParts = useMemo(() => {
    const parts: string[] = []
    // Design 2 tabs are navigation, not filters — keep service out of the summary.
    if (!isCatalogDesign2) {
      const serviceDescription = describeCatalogServiceFilter(
        effectiveServiceFilters,
        catalogServiceIds,
      )
      if (serviceDescription) {
        parts.push(`service: ${serviceDescription}`)
      }
    }
    if (selectedStatus !== 'all') {
      parts.push(
        `publish status: ${selectedStatus === 'Live' ? 'Published' : 'Unpublished'}`,
      )
    }
    if (searchValue.trim()) {
      parts.push(`search: "${searchValue.trim()}"`)
    }
    return parts
  }, [
    catalogServiceIds,
    effectiveServiceFilters,
    isCatalogDesign2,
    searchValue,
    selectedStatus,
  ])

  const clearAllFilters = () => {
    setSearchValue('')
    setSelectedStatus('all')
    if (!isCatalogDesign2) {
      setSelectedFilters(createCatalogServiceFilterSet(catalogServiceIds))
    }
  }

  const resultsSummarySingular = isCatalogDesign2
    ? `${CATALOG_SERVICE_FILTER_LABELS[activeServiceTab]} catalog item`
    : 'catalog item'
  const resultsSummaryPlural = isCatalogDesign2
    ? `${CATALOG_SERVICE_FILTER_LABELS[activeServiceTab]} catalog items`
    : undefined
  const resultsSummaryTotalCount = isCatalogDesign2
    ? serviceCounts[activeServiceTab]
    : orderedCatalogItems.length
  const resultsSummaryClearFilters =
    filterDescriptionParts.length > 0 ? clearAllFilters : undefined

  const hasAnyItems = orderedCatalogItems.length > 0
  const singleSelectedServiceId = isCatalogDesign2
    ? activeServiceTab
    : effectiveServiceFilters.size === 1
      ? [...effectiveServiceFilters][0]!
      : null
  const isSingleServiceTrueEmpty =
    hasAnyItems &&
    filteredItems.length === 0 &&
    singleSelectedServiceId !== null &&
    selectedStatus === 'all' &&
    !searchValue.trim()

  const emptyStateTitle = (() => {
    if (!hasAnyItems) {
      return 'No catalog items yet'
    }
    if (effectiveServiceFilters.size === 0) {
      return 'Select a service to view catalog items'
    }
    if (searchValue.trim()) {
      return 'No catalog items match your search'
    }
    if (selectedStatus !== 'all') {
      return `No ${selectedStatus === 'Live' ? 'published' : 'unpublished'} catalog items`
    }
    if (singleSelectedServiceId) {
      return `No ${CATALOG_SERVICE_FILTER_LABELS[singleSelectedServiceId]} items yet`
    }
    return 'No catalog items for the selected services'
  })()

  const emptyStateBody = (() => {
    if (!hasAnyItems) {
      return 'Create a catalog item to publish offerings for this organization.'
    }
    if (effectiveServiceFilters.size === 0) {
      return isCatalogDesign2
        ? 'Choose a service tab above to filter the catalog.'
        : 'Choose one or more services above to filter the catalog.'
    }
    if (searchValue.trim()) {
      return 'Try a different search term or clear the search field.'
    }
    if (selectedStatus !== 'all') {
      return 'Try a different publish status or clear filters.'
    }
    return 'No approved catalog items match the selected services.'
  })()

  const emptyStateIcon = !hasAnyItems ? (
    <RhUiCatalogAltIcon />
  ) : singleSelectedServiceId ? (
    getCatalogServiceIcon(singleSelectedServiceId)
  ) : (
    <RhUiCatalogAltIcon />
  )

  const handleViewModeChange = (nextViewMode: CatalogViewMode) => {
    setViewMode(nextViewMode)
    setCatalogViewMode(nextViewMode)
  }

  const handleFilterToggle = (serviceId: CatalogServiceId, isSelected: boolean) => {
    setSelectedFilters((current) => toggleCatalogServiceFilter(current, serviceId, isSelected))
  }

  const openDetails = (item: TenantCatalogGovernanceItemWithNetworking) => {
    setSelectedCatalogItem(item)
    setIsWizardOpen(false)
    setIsDetailsDrawerOpen(true)
    syncWorkspaceCatalogItemParam(setSearchParams, item.displayName)
  }

  useEffect(() => {
    if (!openCatalogItemKey) {
      return
    }

    const match = findCatalogItemByWorkspaceParam(catalogItems, openCatalogItemKey)
    if (match) {
      openDetails(match)
      setIsWizardOpen(false)
    }

    onOpenCatalogItemConsumed?.()
  }, [openCatalogItemKey, catalogItems, onOpenCatalogItemConsumed])

  useEffect(() => {
    if (isCatalogServiceTabId(serviceParam)) {
      setActiveServiceTab(serviceParam)
    }
  }, [serviceParam])

  useEffect(() => {
    const match = findCatalogItemByWorkspaceParam(catalogItems, itemParam)
    if (match) {
      setSelectedCatalogItem(match)
      if (isCatalogDesign2) {
        setActiveServiceTab(match.serviceId)
      }
      if (!isWizardOpen) {
        setIsDetailsDrawerOpen(true)
      }
      return
    }

    if (!itemParam) {
      setIsDetailsDrawerOpen(false)
    }
  }, [itemParam, catalogItems, isWizardOpen, isCatalogDesign2])

  const openLaunchWizard = (item: TenantCatalogGovernanceItemWithNetworking) => {
    if (item.status === 'Unpublished') {
      return
    }

    if (billingAccountInactive) {
      setLaunchBlockedItemName(item.displayName)
      setIsLaunchBillingBlockedOpen(true)
      return
    }

    // Re-read governance so Editable hardware/OS from session storage is current.
    const freshItems = getTenantCatalogGovernanceItems(organization, catalogDraft)
    setCatalogItems(freshItems)
    const freshItem = freshItems.find((entry) => entry.id === item.id) ?? item

    setSelectedCatalogItem(freshItem)
    setIsDetailsDrawerOpen(false)
    setIsWizardOpen(true)
    syncWorkspaceCatalogItemParam(setSearchParams, null, { replace: true })
  }

  const launchCatalogCard = selectedCatalogItem
    ? toLaunchCatalogCard(selectedCatalogItem, organization.slug)
    : null
  const launchCatalogDraft = selectedCatalogItem
    ? toLaunchCatalogDraftForItem(selectedCatalogItem, organization.slug)
    : catalogDraft

  const closeDetails = () => {
    setIsDetailsDrawerOpen(false)
    syncWorkspaceCatalogItemParam(setSearchParams, null)
  }

  const closeLaunchWizard = () => {
    setIsWizardOpen(false)
  }

  const updateCatalogItem = (
    itemId: string,
    updater: (
      item: TenantCatalogGovernanceItemWithNetworking,
    ) => TenantCatalogGovernanceItemWithNetworking,
  ) => {
    if (isTenantScopedCatalogItemId(itemId)) {
      updateTenantCatalogItem(organization.slug, itemId, (stored) => {
        const current = getTenantCatalogGovernanceItems(organization, catalogDraft).find(
          (item) => item.id === itemId,
        )
        if (!current) {
          return stored
        }

        const next = updater(current)
        return {
          ...stored,
          displayName: next.displayName,
          status: next.status === 'Unpublished' ? 'Unpublished' : 'Live',
        }
      })
      const nextItems = getTenantCatalogGovernanceItems(organization, catalogDraft)
      setCatalogItems(nextItems)
      const updated = nextItems.find((item) => item.id === itemId)
      if (updated) {
        setSelectedCatalogItem((selected) => (selected?.id === itemId ? updated : selected))
      }
      return
    }

    setCatalogItems((current) => {
      const next = current.map((item) => (item.id === itemId ? updater(item) : item))
      const updated = next.find((item) => item.id === itemId)
      if (updated) {
        setSelectedCatalogItem((selected) => (selected?.id === itemId ? updated : selected))
      }
      return next
    })
  }

  const openEdit = (
    item: TenantCatalogGovernanceItemWithNetworking,
    options?: { returnToDetails?: boolean },
  ) => {
    if (!isTenantScopedCatalogItem(item)) {
      return
    }

    setSelectedCatalogItem(item)
    setEditReturnToDetails(options?.returnToDetails ?? isDetailsDrawerOpen)
    setIsDetailsDrawerOpen(false)
    setIsCreateWizardOpen(false)
    setIsWizardOpen(false)
    setIsEditWizardOpen(true)
  }

  const closeEditWizard = () => {
    const returnToDetails = editReturnToDetails
    setIsEditWizardOpen(false)
    setEditReturnToDetails(false)
    if (returnToDetails && selectedCatalogItem) {
      setIsDetailsDrawerOpen(true)
      syncWorkspaceCatalogItemParam(setSearchParams, selectedCatalogItem.id)
    }
  }

  const handleSaveCatalogItemFromWizard = (
    catalogItemId: string,
    payload: PublishedTemplatePayload,
  ) => {
    updateTenantCatalogItem(organization.slug, catalogItemId, (stored) =>
      applyPublishedPayloadToTenantCatalogItem(stored, payload),
    )
    refreshCatalogItems()
    const nextItems = getTenantCatalogGovernanceItems(organization, catalogDraft)
    const updated = nextItems.find((item) => item.id === catalogItemId)
    if (updated) {
      setSelectedCatalogItem(updated)
    }

    const returnToDetails = editReturnToDetails
    setIsEditWizardOpen(false)
    setEditReturnToDetails(false)

    if (returnToDetails && updated) {
      setIsDetailsDrawerOpen(true)
      syncWorkspaceCatalogItemParam(setSearchParams, updated.id)
    }
  }

  const handleDuplicate = (item: TenantCatalogGovernanceItemWithNetworking) => {
    if (isTenantScopedCatalogItem(item)) {
      const stored = getTenantCatalogItems(organization.slug).find((entry) => entry.id === item.id)
      if (!stored) {
        return
      }

      const duplicate = createTenantCatalogItem({
        displayName: `${item.displayName}-copy`,
        description: stored.description,
        sourceCatalogItemId: stored.sourceCatalogItemId,
        rateCard: stored.rateCard,
        status: 'Unpublished',
        catalogConfig: stored.catalogConfig,
      })
      addTenantCatalogItem(organization.slug, duplicate)
      prependToCatalogDisplayOrder(duplicate.id)
      refreshCatalogItems()
      setViewMode('grid')
      setCatalogViewMode('grid')
      setSelectedStatus('all')
      setSearchValue('')
      beginCatalogItemCreateReveal(duplicate.id)
      return
    }

    const suffix = Math.random().toString(36).slice(2, 6)
    const duplicate: TenantCatalogGovernanceItemWithNetworking = {
      ...item,
      id: `${item.id}-copy-${suffix}`,
      displayName: `${item.displayName}-copy`,
      status: 'Unpublished',
      approved: false,
    }

    setCatalogItems((current) => [...current, duplicate])
    setSelectedCatalogItem(duplicate)
  }

  const openTogglePublish = (item: TenantCatalogGovernanceItemWithNetworking) => {
    setSelectedCatalogItem(item)
    if (item.status === 'Unpublished') {
      updateCatalogItem(item.id, (current) => ({
        ...current,
        status: 'Live',
      }))
      return
    }

    setIsUnpublishModalOpen(true)
  }

  const handleConfirmUnpublish = () => {
    if (!selectedCatalogItem) {
      return
    }

    updateCatalogItem(selectedCatalogItem.id, (item) => ({
      ...item,
      status: 'Unpublished',
    }))
    setIsUnpublishModalOpen(false)
  }

  const openDelete = (item: TenantCatalogGovernanceItemWithNetworking) => {
    if (!isTenantScopedCatalogItem(item)) {
      return
    }

    setSelectedCatalogItem(item)
    setIsDeleteModalOpen(true)
  }

  const handleConfirmDelete = () => {
    if (!selectedCatalogItem || !isTenantScopedCatalogItem(selectedCatalogItem)) {
      return
    }

    const deletedId = selectedCatalogItem.id
    removeTenantCatalogItem(organization.slug, deletedId)
    setCatalogItems(getTenantCatalogGovernanceItems(organization, catalogDraft))
    setIsDetailsDrawerOpen(false)
    syncWorkspaceCatalogItemParam(setSearchParams, null, { replace: true })
    setIsEditWizardOpen(false)
    setSelectedCatalogItem(null)
    setIsDeleteModalOpen(false)
  }

  const buildCatalogItemActions = (item: TenantCatalogGovernanceItemWithNetworking) =>
    getCatalogItemActions(
      item,
      () => openDetails(item),
      () => openLaunchWizard(item),
      () => openEdit(item),
      () => handleDuplicate(item),
      () => openTogglePublish(item),
      () => openDelete(item),
      launchActionLabel,
    )

  const detailsItem = selectedCatalogItem
    ? (catalogItems.find((entry) => entry.id === selectedCatalogItem.id) ?? selectedCatalogItem)
    : null
  const projectCount = ensureTenantDemoProjects(organization.slug).length
  const editingCatalogDraft =
    isEditWizardOpen && detailsItem && isTenantScopedCatalogItem(detailsItem)
      ? (() => {
          ensureTenantDemoCatalogItems(organization.slug)
          const stored = getTenantCatalogItems(organization.slug).find(
            (entry) => entry.id === detailsItem.id,
          )
          return (
            (stored ? toProviderCatalogDraftFromTenantCatalogItem(stored) : null) ??
            toLaunchCatalogDraft(detailsItem)
          )
        })()
      : null

  return (
    <>
      {isCreateWizardOpen ? (
        <ProviderSetupPublishCatalogWizard
          presentation="page"
          isOpen={isCreateWizardOpen}
          hidePublishScope
          templates={catalogTemplates}
          organizations={[organization]}
          defaultTemplateRefId={catalogTemplates[0]?.templateRefId}
          initialServiceId={createInitialServiceId}
          onClose={closeCreateWizard}
          onCreateCatalogItem={handleCreateCatalogItem}
        />
      ) : isEditWizardOpen && editingCatalogDraft ? (
        <ProviderSetupPublishCatalogWizard
          mode="edit"
          presentation="page"
          isOpen={isEditWizardOpen}
          hidePublishScope
          editingCatalog={editingCatalogDraft}
          templates={catalogTemplates}
          organizations={[organization]}
          leaveConfirmActionLabel={
            editReturnToDetails ? 'Back to catalog item' : 'Go to Catalog'
          }
          onClose={closeEditWizard}
          onCreateCatalogItem={() => undefined}
          onSaveCatalogItem={handleSaveCatalogItemFromWizard}
        />
      ) : isWizardOpen && launchCatalogCard ? (
        <TenantUserLaunchInstanceWizard
          presentation="page"
          isOpen={isWizardOpen}
          catalogItem={launchCatalogCard}
          organization={organization}
          catalogDraft={launchCatalogDraft}
          preferCatalogDraft
          canManageNetworkObjects
          tenantSlug={organization.slug}
          projects={projects}
          initialProjectId={initialProjectId}
          onProjectScopeChange={onProjectScopeChange}
          onCreateProject={onCreateProject}
          existingInstanceNames={existingInstanceNames}
          onClose={closeLaunchWizard}
          onBackToCatalogItem={() => {
            if (selectedCatalogItem) {
              openDetails(selectedCatalogItem)
            }
          }}
          onProvisioningStarted={(instance) => {
            onProvisioningStarted?.(instance)
          }}
          onDismissDuringProvisioning={(instanceId, serviceId) => {
            onDismissDuringProvisioning?.(instanceId, serviceId)
            closeLaunchWizard()
          }}
          onWizardFinished={(instanceId, serviceId) => {
            onWizardFinished?.(instanceId, serviceId)
            closeLaunchWizard()
          }}
        />
      ) : isDetailsDrawerOpen && detailsItem ? (
        <TenantCatalogItemDetailsPage
          item={detailsItem}
          projectCount={projectCount}
          onBack={closeDetails}
          onNavigateToProjectsTeams={onNavigateToProjectsTeams}
          onLaunch={() => openLaunchWizard(detailsItem)}
          launchActionLabel={launchActionLabel}
          onEdit={() => openEdit(detailsItem, { returnToDetails: true })}
          onDuplicate={() => handleDuplicate(detailsItem)}
          onTogglePublish={() => openTogglePublish(detailsItem)}
          onDelete={() => openDelete(detailsItem)}
        />
      ) : (
      <div className="tenant-admin-workspace-page tenant-admin-catalog-manager">
        <Flex
          className="tenant-admin-catalog-manager__page-header"
          justifyContent={{ default: 'justifyContentSpaceBetween' }}
          alignItems={{ default: 'alignItemsFlexStart' }}
          gap={{ default: 'gapMd' }}
        >
          <FlexItem>
            <Title headingLevel="h1" size="3xl" className="tenant-admin-catalog-manager__title">
              {TENANT_CATALOG_MANAGER_DEMO.title}
            </Title>
            <Content component="p" className="tenant-admin-catalog-manager__lede">
              {TENANT_CATALOG_MANAGER_DEMO.lede}
            </Content>
          </FlexItem>
          <FlexItem alignSelf={{ default: 'alignSelfFlexStart' }}>
            {isCatalogDesign2 ? (
              <Dropdown
                isOpen={isCreateMenuOpen}
                onOpenChange={(isOpen) => setIsCreateMenuOpen(isOpen)}
                onSelect={(_event, value) => {
                  setIsCreateMenuOpen(false)
                  if (typeof value === 'string') {
                    openCreateWizard(value as CatalogServiceId)
                  }
                }}
                popperProps={{ position: 'right' }}
                toggle={(toggleRef) => (
                  <MenuToggle
                    ref={toggleRef}
                    variant="primary"
                    icon={<PlusIcon />}
                    isExpanded={isCreateMenuOpen}
                    onClick={() => setIsCreateMenuOpen((open) => !open)}
                    className="tenant-admin-catalog-manager__create"
                    aria-label="Create catalog item"
                  >
                    Create catalog item
                  </MenuToggle>
                )}
              >
                <DropdownList>
                  {CATALOG_SERVICE_FILTERS.map((service) => (
                    <DropdownItem key={service.id} value={service.id}>
                      {service.label}
                    </DropdownItem>
                  ))}
                </DropdownList>
              </Dropdown>
            ) : (
              <Button
                variant="primary"
                icon={<PlusIcon />}
                className="tenant-admin-catalog-manager__create"
                onClick={() => openCreateWizard()}
              >
                Create catalog item
              </Button>
            )}
          </FlexItem>
        </Flex>

        {billingAccountInactive ? (
          <Alert
            variant="danger"
            isInline
            title="Billing account inactive"
            className="tenant-admin-catalog-manager__billing-alert"
          >
            <Content component="p">
              {organizationDisplayName} cannot launch instances until its M360 billing account is
              active.
            </Content>
          </Alert>
        ) : null}

        {isCatalogDesign2 ? (
          <Tabs
            activeKey={activeServiceTab}
            onSelect={(_event, eventKey) => {
              setActiveServiceTab(String(eventKey) as CatalogServiceTabId)
            }}
            aria-label="Catalog services"
            className="tenant-admin-catalog-manager__service-tabs"
          >
            {CATALOG_SERVICE_FILTERS.map((service) => (
              <Tab
                key={service.id}
                eventKey={service.id}
                title={
                  <TabTitleText>
                    {service.label}
                    <span className="tenant-admin-catalog-manager__tab-count">
                      {serviceCounts[service.id]}
                    </span>
                  </TabTitleText>
                }
              />
            ))}
          </Tabs>
        ) : null}

        {hasAnyItems ? (
          <div className="catalog-view-toolbar tenant-admin-catalog-manager__toolbar">
            <div className="catalog-view-toolbar__start">
              {!isCatalogDesign2 ? (
                <CatalogServiceFilterToggle
                  selectedFilters={selectedFilters}
                  serviceCounts={serviceCounts}
                  onToggle={handleFilterToggle}
                />
              ) : null}
              {isCatalogDesign2 ? (
                <PillFilterSelect
                  id="tenant-admin-catalog-status-filter"
                  className="pill-filter-select--status"
                  value={selectedStatus}
                  options={publishStatusFilterOptions}
                  onChange={(value) =>
                    setSelectedStatus(value as 'all' | 'Live' | 'Unpublished')
                  }
                  ariaLabel="Filter catalog items by publish status"
                />
              ) : (
                <FormSelect
                  className="catalog-status-filter"
                  id="tenant-admin-catalog-status-filter"
                  value={selectedStatus}
                  onChange={(_event, value) =>
                    setSelectedStatus(value as 'all' | 'Live' | 'Unpublished')
                  }
                  aria-label="Filter catalog items by publish status"
                >
                  <FormSelectOption value="all" label="All publish states" />
                  <FormSelectOption value="Live" label="Published" />
                  <FormSelectOption value="Unpublished" label="Unpublished" />
                </FormSelect>
              )}
              <SearchInput
                className="catalog-search"
                placeholder="Search catalog items"
                value={searchValue}
                onChange={(_event, value) => setSearchValue(value)}
                onClear={() => setSearchValue('')}
                aria-label="Search catalog items"
              />
            </div>
            <CatalogViewToggle viewMode={viewMode} onChange={handleViewModeChange} />
          </div>
        ) : null}

        {filteredItems.length === 0 ? (
          hasAnyItems && filterDescriptionParts.length > 0 && !isSingleServiceTrueEmpty ? (
            <CatalogFilterEmptyState
              title="No catalog items match your filters"
              description="Try a different service, publish status, or search term."
              onClearFilters={clearAllFilters}
            />
          ) : (
          <EmptyState className="tenant-admin-catalog-manager__empty osac-standard-empty">
            <span className="osac-standard-empty__icon" aria-hidden>
              {emptyStateIcon}
            </span>
            <Title headingLevel="h2" size="lg">
              {emptyStateTitle}
            </Title>
            <EmptyStateBody>{emptyStateBody}</EmptyStateBody>
          </EmptyState>
          )
        ) : viewMode === 'grid' ? (
          <>
            <CatalogFilterResultsSummary
              filteredCount={filteredItems.length}
              totalCount={resultsSummaryTotalCount}
              singular={resultsSummarySingular}
              plural={resultsSummaryPlural}
              filterParts={filterDescriptionParts}
              onClearFilters={resultsSummaryClearFilters}
            />
          <div
            ref={catalogCardGridRef}
            className="catalog-card-grid catalog-card-grid--stable tenant-admin-catalog-manager__catalog-list"
          >
            {filteredItems.map((item) => {
              const catalogItemActions = buildCatalogItemActions(item)
              const isCreating = creatingCatalogItemId === item.id

              return (
                <Card
                  key={item.id}
                  isCompact={false}
                  className={[
                    'tenant-admin-catalog-manager__card',
                    item.status === 'Unpublished'
                      ? 'tenant-admin-catalog-manager__card--unpublished'
                      : '',
                    isCreating ? 'tenant-admin-catalog-manager__card--creating' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={
                    isCreating && creatingCardHeightPx
                      ? { height: creatingCardHeightPx, minBlockSize: creatingCardHeightPx }
                      : undefined
                  }
                >
                  {isCreating ? (
                    <CardBody className="tenant-admin-catalog-manager__card-body--creating">
                      <Spinner size="lg" aria-label={`Creating ${item.displayName}`} />
                      <Content
                        component="p"
                        className="tenant-admin-catalog-manager__creating-kicker"
                      >
                        Creating catalog item…
                      </Content>
                    </CardBody>
                  ) : (
                  <CardBody>
                    <div className="tenant-admin-catalog-manager__card-header">
                      <span className="tenant-admin-catalog-manager__icon" aria-hidden>
                        {getCatalogServiceIcon(item.serviceId)}
                      </span>
                      <div className="tenant-admin-catalog-manager__card-header-actions">
                        <TenantAdminCatalogServiceType service={item.service} variant="grid" />
                        <Label
                          color={item.status === 'Unpublished' ? 'grey' : 'green'}
                          className="tenant-admin-catalog-manager__card-label"
                        >
                          {item.status}
                        </Label>
                        <ActionsColumn items={catalogItemActions} />
                      </div>
                    </div>

                    <Content component="p" className="tenant-admin-catalog-manager__primary-cell">
                      <Button
                        variant="link"
                        isInline
                        className="tenant-admin-catalog-manager__name-link catalog-item-name-link"
                        onClick={() => openDetails(item)}
                      >
                        {item.displayName}
                      </Button>
                    </Content>

                    <CatalogSpecRowsList
                      rows={item.specRows}
                      className="tenant-admin-catalog-manager__specs-list"
                      rowClassName="tenant-admin-catalog-manager__spec-row"
                      labelClassName="tenant-admin-catalog-manager__spec-label"
                      valueClassName="tenant-admin-catalog-manager__spec-value"
                    />

                    <dl className="tenant-admin-catalog-manager__card-specs">
                      <div className="tenant-admin-catalog-manager__card-spec">
                        <dt>Rate</dt>
                        <dd>{formatRateCardSummary(item.rateCard)}</dd>
                      </div>
                    </dl>

                    <div className="tenant-admin-catalog-manager__card-footer">
                      <div
                        className="tenant-admin-catalog-manager__card-footer-visibility"
                        aria-label="Catalog source"
                      >
                        <TenantAdminCatalogOriginLine
                          item={item}
                          className="tenant-admin-catalog-manager__scope"
                        />
                      </div>
                    </div>
                    {item.status !== 'Unpublished' ? (
                      <Button
                        variant="secondary"
                        icon={<RocketIcon aria-hidden />}
                        isBlock
                        onClick={() => openLaunchWizard(item)}
                        className="tenant-admin-catalog-manager__launch-button"
                      >
                        {launchActionLabel}
                      </Button>
                    ) : null}
                  </CardBody>
                  )}
                </Card>
              )
            })}
          </div>
          </>
        ) : (
          <div className="catalog-table-panel">
            <CatalogFilterResultsSummary
              filteredCount={filteredItems.length}
              totalCount={resultsSummaryTotalCount}
              singular={resultsSummarySingular}
              plural={resultsSummaryPlural}
              filterParts={filterDescriptionParts}
              onClearFilters={resultsSummaryClearFilters}
            />
            <Table
              aria-label="Catalog items"
              className="catalog-data-table tenant-admin-catalog-manager__table"
            >
              <Thead>
                <Tr>
                  <Th className="tenant-admin-catalog-manager__col-name">Name</Th>
                  <Th className="tenant-admin-catalog-manager__col-status">Status</Th>
                  <Th className="tenant-admin-catalog-manager__col-configuration">Configuration</Th>
                  <Th className="tenant-admin-catalog-manager__col-rate">Rate</Th>
                  <Th className="tenant-admin-catalog-manager__col-source">Source</Th>
                  <Th className="tenant-admin-catalog-manager__col-added">Added</Th>
                  <Th screenReaderText="Actions" className="tenant-admin-catalog-manager__col-action" />
                </Tr>
              </Thead>
              <Tbody>
                {filteredItems.map((item) => {
                  const catalogItemActions = buildCatalogItemActions(item)

                  return (
                    <Tr key={item.id}>
                      <Td dataLabel="Name" className="tenant-admin-catalog-manager__col-name">
                        <Content component="p" className="tenant-admin-catalog-manager__primary-cell">
                          <Button
                            variant="link"
                            isInline
                            className="tenant-admin-catalog-manager__name-link catalog-item-name-link"
                            onClick={() => openDetails(item)}
                          >
                            {item.displayName}
                          </Button>
                        </Content>
                        <TenantAdminCatalogServiceType service={item.service} variant="list" />
                      </Td>
                      <Td dataLabel="Status" className="tenant-admin-catalog-manager__col-status">
                        <Label color={item.status === 'Unpublished' ? 'grey' : 'green'} isCompact>
                          {item.status}
                        </Label>
                      </Td>
                      <Td dataLabel="Configuration" className="tenant-admin-catalog-manager__col-configuration">
                        <CatalogSpecRowsList
                          rows={item.specRows}
                          className="catalog-table-specs-list"
                          rowClassName="catalog-table-spec-row"
                          labelClassName="catalog-table-spec-label"
                          valueClassName="catalog-table-spec-value"
                        />
                      </Td>
                      <Td dataLabel="Rate" className="tenant-admin-catalog-manager__col-rate">
                        <CatalogRateCell rateCard={item.rateCard} />
                      </Td>
                      <Td dataLabel="Source" className="tenant-admin-catalog-manager__col-source">
                        <TenantAdminCatalogOriginLine
                          item={item}
                          includeDate={false}
                          className="tenant-admin-catalog-manager__list-origin"
                        />
                      </Td>
                      <Td dataLabel="Added" className="tenant-admin-catalog-manager__col-added">
                        {getTenantAdminCatalogAddedDate(item) ?? '—'}
                      </Td>
                      <Td isActionCell className="tenant-admin-catalog-manager__col-action">
                        <ActionsColumn items={catalogItemActions} />
                      </Td>
                    </Tr>
                  )
                })}
              </Tbody>
            </Table>
          </div>
        )}
      </div>
      )}

      <Modal
        variant={ModalVariant.small}
        isOpen={isUnpublishModalOpen}
        onClose={() => setIsUnpublishModalOpen(false)}
        aria-labelledby="tenant-unpublish-catalog-item-title"
      >
        <ModalHeader
          title="Unpublish catalog item?"
          labelId="tenant-unpublish-catalog-item-title"
        />
        <ModalBody>
          <Content component="p">
            {selectedCatalogItem ? (
              <>
                <strong>{selectedCatalogItem.displayName}</strong> will leave the tenant storefront.
                You can publish it again later.
              </>
            ) : (
              'This catalog item will leave the tenant storefront. You can publish it again later.'
            )}
          </Content>
        </ModalBody>
        <ModalFooter>
          <Button variant="primary" onClick={handleConfirmUnpublish}>
            Unpublish
          </Button>
          <Button variant="link" onClick={() => setIsUnpublishModalOpen(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>

      <Modal
        variant={ModalVariant.small}
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        aria-labelledby="tenant-delete-catalog-item-title"
        aria-describedby="tenant-delete-catalog-item-description"
      >
        <ModalHeader
          title="Delete catalog item?"
          titleIconVariant="warning"
          labelId="tenant-delete-catalog-item-title"
        />
        <ModalBody>
          <Content component="p" id="tenant-delete-catalog-item-description">
            {selectedCatalogItem ? (
              <>
                <strong>{selectedCatalogItem.displayName}</strong> will be permanently removed from
                the catalog. This cannot be undone.
              </>
            ) : (
              'This catalog item will be permanently removed from the catalog. This cannot be undone.'
            )}
          </Content>
        </ModalBody>
        <ModalFooter>
          <Button variant="danger" onClick={handleConfirmDelete}>
            Delete
          </Button>
          <Button variant="link" onClick={() => setIsDeleteModalOpen(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>

      <LaunchBillingBlockedModal
        isOpen={isLaunchBillingBlockedOpen}
        catalogItemName={launchBlockedItemName}
        organizationName={organizationDisplayName}
        onClose={() => setIsLaunchBillingBlockedOpen(false)}
        onOpenBilling={
          onNavigateToBilling
            ? () => {
                setIsLaunchBillingBlockedOpen(false)
                onNavigateToBilling()
              }
            : undefined
        }
      />
    </>
  )
}
