import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Card,
  CardBody,
  Content,
  FormSelect,
  FormSelectOption,
  Label,
  SearchInput,
  Switch,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
  ToolbarToggleGroup,
} from '@patternfly/react-core'
import { FilterIcon } from '@patternfly/react-icons/dist/esm/icons/filter-icon'
import { ActionsColumn, Table, Tbody, Td, Th, Thead, Tr, type IAction } from '@patternfly/react-table'
import { CatalogFilterEmptyState } from '../components/catalog/CatalogFilterEmptyState'
import { CatalogFilterResultsSummary } from '../components/catalog/CatalogFilterResultsSummary'
import { ViewModeToggle } from '../components/catalog/CatalogViewToggle'
import { AddonOperatorDetailsPage } from '../components/provider-admin/AddonOperatorDetailsPage'
import { AddonOperatorFleetHealthBadges } from '../components/provider-admin/AddonOperatorFleetHealthBadges'
import { ProviderAdminWorkspacePageHeader } from '../components/provider-admin/ProviderAdminWorkspacePageHeader'
import { getAdministrationViewMode, setAdministrationViewMode, type ViewMode } from '../catalog/viewMode'
import { getAddonOperatorFleetSummary } from '../providerAdmin/addonOperatorFleetHealth'
import {
  formatOpenShiftMinorRange,
  getCatalogAddonOperator,
  listCatalogAddonOperators,
  listCatalogItemsUsingAddonOperator,
  setCatalogAddonOperatorPublished,
  type AddonOperatorPublishStatus,
  type CatalogAddonOperatorRow,
} from '../providerAdmin/addonOperatorsCatalog'

type StatusFilter = 'all' | AddonOperatorPublishStatus

type ProviderAdminAddonOperatorsPageProps = {
  onOpenCatalogItem?: (catalogItemId: string) => void
}

export function ProviderAdminAddonOperatorsPage({
  onOpenCatalogItem,
}: ProviderAdminAddonOperatorsPageProps) {
  const [tick, setTick] = useState(0)
  const [searchValue, setSearchValue] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [viewMode, setViewMode] = useState<ViewMode>(() => getAdministrationViewMode())
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filtersExpanded, setFiltersExpanded] = useState(false)

  useEffect(() => {
    const refresh = () => setTick((current) => current + 1)
    window.addEventListener('osac-addon-operators-changed', refresh)
    return () => window.removeEventListener('osac-addon-operators-changed', refresh)
  }, [])

  const operators = useMemo(() => {
    void tick
    return listCatalogAddonOperators()
  }, [tick])

  const filtered = useMemo(() => {
    const query = searchValue.trim().toLowerCase()
    return operators.filter((operator) => {
      if (statusFilter !== 'all' && operator.status !== statusFilter) {
        return false
      }
      if (!query) {
        return true
      }
      return (
        operator.name.toLowerCase().includes(query) ||
        operator.description.toLowerCase().includes(query) ||
        operator.category.toLowerCase().includes(query) ||
        operator.vendor.toLowerCase().includes(query)
      )
    })
  }, [operators, searchValue, statusFilter])

  const selectedOperator = selectedId ? getCatalogAddonOperator(selectedId) : null
  const usedBy = selectedOperator
    ? listCatalogItemsUsingAddonOperator(selectedOperator.id)
    : []

  const filterParts = useMemo(() => {
    const parts: string[] = []
    if (statusFilter !== 'all') {
      parts.push(statusFilter === 'published' ? 'Published' : 'Unpublished')
    }
    const query = searchValue.trim()
    if (query) {
      parts.push(`“${query}”`)
    }
    return parts
  }, [searchValue, statusFilter])

  const clearFilters = () => {
    setStatusFilter('all')
    setSearchValue('')
  }

  const handleViewModeChange = (next: ViewMode) => {
    setViewMode(next)
    setAdministrationViewMode(next)
  }

  const handlePublishToggle = (operatorId: string, published: boolean) => {
    setCatalogAddonOperatorPublished(operatorId, published)
    setTick((current) => current + 1)
  }

  const getRowActions = (operator: CatalogAddonOperatorRow): IAction[] => [
    {
      title: 'View details',
      onClick: () => setSelectedId(operator.id),
    },
    {
      title: operator.status === 'published' ? 'Unpublish' : 'Publish',
      onClick: () => handlePublishToggle(operator.id, operator.status !== 'published'),
    },
  ]

  if (selectedOperator) {
    return (
      <div className="provider-admin-workspace-page provider-admin-addon-operators">
        <AddonOperatorDetailsPage
          operator={selectedOperator}
          usedBy={usedBy}
          onBack={() => setSelectedId(null)}
          onPublishedChange={(published) =>
            handlePublishToggle(selectedOperator.id, published)
          }
          onOpenCatalogItem={
            onOpenCatalogItem
              ? (catalogItemId) => {
                  setSelectedId(null)
                  onOpenCatalogItem(catalogItemId)
                }
              : undefined
          }
        />
      </div>
    )
  }

  return (
    <div className="provider-admin-workspace-page provider-admin-addon-operators">
      <ProviderAdminWorkspacePageHeader
        title="Add-on operators"
        lede="Publish operators for cluster catalogs and monitor install health across the fleet."
      />

      <Toolbar
        id="provider-admin-addon-operators-toolbar"
        className="pf-m-toggle-group-container provider-admin-quotas__toolbar"
        isExpanded={filtersExpanded}
        toggleIsExpanded={() => setFiltersExpanded((open) => !open)}
      >
        <ToolbarContent>
          <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="lg">
            <ToolbarItem>
              <FormSelect
                className="catalog-status-filter"
                id="addon-operators-status-filter"
                value={statusFilter}
                onChange={(_event, value) => setStatusFilter(value as StatusFilter)}
                aria-label="Filter by publish status"
              >
                <FormSelectOption value="all" label="All statuses" />
                <FormSelectOption value="published" label="Published" />
                <FormSelectOption value="unpublished" label="Unpublished" />
              </FormSelect>
            </ToolbarItem>
            <ToolbarItem>
              <SearchInput
                className="catalog-search"
                placeholder="Search add-on operators"
                value={searchValue}
                onChange={(_event, value) => setSearchValue(value)}
                onClear={() => setSearchValue('')}
                aria-label="Search add-on operators"
              />
            </ToolbarItem>
          </ToolbarToggleGroup>
          <ToolbarItem
            align={{ default: 'alignEnd' }}
            className="provider-admin-quotas__toolbar-actions"
          >
            <ViewModeToggle
              viewMode={viewMode}
              onChange={handleViewModeChange}
              ariaLabel="Add-on operators view"
              idPrefix="addon-operators-view"
            />
          </ToolbarItem>
        </ToolbarContent>
      </Toolbar>

      {filtered.length === 0 ? (
        <CatalogFilterEmptyState
          title="No add-on operators match your filters"
          description="Try a different status or search term."
          onClearFilters={filterParts.length > 0 ? clearFilters : undefined}
        />
      ) : (
        <>
          <CatalogFilterResultsSummary
            filteredCount={filtered.length}
            totalCount={operators.length}
            singular="operator"
            plural="operators"
            filterParts={filterParts}
            onClearFilters={filterParts.length > 0 ? clearFilters : undefined}
          />

          {viewMode === 'grid' ? (
            <ul className="provider-admin-addon-operators__grid">
              {filtered.map((operator) => {
                const isPublished = operator.status === 'published'
                const fleetSummary = getAddonOperatorFleetSummary(operator.id)
                return (
                  <li key={operator.id}>
                    <Card className="provider-admin-addon-operators__card" isFullHeight>
                      <CardBody>
                        <div className="provider-admin-addon-operators__card-top">
                          <div className="provider-admin-addon-operators__card-identity">
                            <img
                              src={operator.logoSrc}
                              alt=""
                              width={40}
                              height={40}
                              className="provider-admin-addon-operators__card-logo"
                            />
                            <Button
                              variant="link"
                              isInline
                              className="provider-admin-addon-operators__card-name"
                              onClick={() => setSelectedId(operator.id)}
                            >
                              {operator.name}
                            </Button>
                          </div>
                          <div className="provider-admin-addon-operators__card-status">
                            <Label color={isPublished ? 'green' : 'grey'} isCompact>
                              {isPublished ? 'Published' : 'Unpublished'}
                            </Label>
                            <Switch
                              id={`addon-operator-publish-${operator.id}`}
                              aria-label={`${isPublished ? 'Unpublish' : 'Publish'} ${operator.name}`}
                              isChecked={isPublished}
                              onChange={(_event, checked) =>
                                handlePublishToggle(operator.id, checked)
                              }
                            />
                          </div>
                        </div>
                        <Content
                          component="p"
                          className="provider-admin-addon-operators__card-description"
                        >
                          {operator.description}
                        </Content>
                        <AddonOperatorFleetHealthBadges
                          summary={fleetSummary}
                          prefix="Fleet"
                          className="provider-admin-addon-operators__card-fleet"
                        />
                        <Content
                          component="p"
                          className="provider-admin-quotas__secondary-cell provider-admin-addon-operators__card-versions"
                        >
                          OpenShift{' '}
                          {formatOpenShiftMinorRange(
                            operator.minOpenShiftMinor,
                            operator.maxOpenShiftMinor,
                          )}
                        </Content>
                      </CardBody>
                    </Card>
                  </li>
                )
              })}
            </ul>
          ) : (
            <Table
              aria-label="Add-on operators"
              className="provider-admin-quotas__table provider-admin-addon-operators__table"
            >
              <Thead>
                <Tr>
                  <Th>Name</Th>
                  <Th>Status</Th>
                  <Th>Fleet health</Th>
                  <Th>OpenShift versions</Th>
                  <Th screenReaderText="Actions" />
                </Tr>
              </Thead>
              <Tbody>
                {filtered.map((operator) => {
                  const isPublished = operator.status === 'published'
                  const fleetSummary = getAddonOperatorFleetSummary(operator.id)
                  return (
                    <Tr key={operator.id}>
                      <Td dataLabel="Name">
                        <Button
                          variant="link"
                          isInline
                          onClick={() => setSelectedId(operator.id)}
                        >
                          {operator.name}
                        </Button>
                      </Td>
                      <Td dataLabel="Status">
                        <div className="provider-admin-addon-operators__list-status">
                          <Label color={isPublished ? 'green' : 'grey'} isCompact>
                            {isPublished ? 'Published' : 'Unpublished'}
                          </Label>
                          <Switch
                            id={`addon-operator-list-publish-${operator.id}`}
                            aria-label={`${isPublished ? 'Unpublish' : 'Publish'} ${operator.name}`}
                            isChecked={isPublished}
                            onChange={(_event, checked) =>
                              handlePublishToggle(operator.id, checked)
                            }
                          />
                        </div>
                      </Td>
                      <Td dataLabel="Fleet health">
                        <AddonOperatorFleetHealthBadges summary={fleetSummary} />
                      </Td>
                      <Td dataLabel="OpenShift versions">
                        {formatOpenShiftMinorRange(
                          operator.minOpenShiftMinor,
                          operator.maxOpenShiftMinor,
                        )}
                      </Td>
                      <Td isActionCell>
                        <ActionsColumn items={getRowActions(operator)} />
                      </Td>
                    </Tr>
                  )
                })}
              </Tbody>
            </Table>
          )}
        </>
      )}
    </div>
  )
}
