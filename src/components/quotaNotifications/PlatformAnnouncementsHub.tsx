import { useMemo, useState } from 'react'
import {
  Button,
  Card,
  CardBody,
  Content,
  EmptyState,
  EmptyStateBody,
  FormSelect,
  FormSelectOption,
  Label,
  SearchInput,
  Title,
} from '@patternfly/react-core'
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table'
import { CatalogFilterEmptyState } from '../catalog/CatalogFilterEmptyState'
import { CatalogFilterResultsSummary } from '../catalog/CatalogFilterResultsSummary'
import { CatalogSpecRowsList } from '../catalog/CatalogSpecRowsList'
import {
  NOTIFICATION_CARD_ICON,
  renderInventoryCardIcon,
} from '../catalog/inventoryCardIcons'
import { ViewModeToggle } from '../catalog/CatalogViewToggle'
import {
  getAdministrationViewMode,
  setAdministrationViewMode,
  type ViewMode,
} from '../../catalog/viewMode'
import type {
  PlatformAnnouncement,
  PlatformAnnouncementSeverity,
} from '../../quotaNotifications/platformAnnouncements'

type SeverityFilter = 'all' | PlatformAnnouncementSeverity

type PlatformAnnouncementsHubProps = {
  announcements: readonly PlatformAnnouncement[]
  onBroadcast: () => void
}

function severityLabelColor(severity: PlatformAnnouncementSeverity) {
  if (severity === 'critical') {
    return 'red' as const
  }
  if (severity === 'warning') {
    return 'orange' as const
  }
  return 'blue' as const
}

function buildAnnouncementFilterParts(searchValue: string, severity: SeverityFilter): string[] {
  const parts: string[] = []
  if (severity !== 'all') {
    parts.push(severity)
  }
  const query = searchValue.trim()
  if (query) {
    parts.push(`“${query}”`)
  }
  return parts
}

function filterAnnouncements(
  items: readonly PlatformAnnouncement[],
  searchValue: string,
  severity: SeverityFilter,
): PlatformAnnouncement[] {
  const query = searchValue.trim().toLowerCase()
  return items.filter((item) => {
    if (severity !== 'all' && item.severity !== severity) {
      return false
    }
    if (!query) {
      return true
    }
    return (
      item.title.toLowerCase().includes(query) ||
      item.body.toLowerCase().includes(query) ||
      item.actor.toLowerCase().includes(query)
    )
  })
}

export function PlatformAnnouncementsHub({
  announcements,
  onBroadcast,
}: PlatformAnnouncementsHubProps) {
  const [searchValue, setSearchValue] = useState('')
  const [selectedSeverity, setSelectedSeverity] = useState<SeverityFilter>('all')
  const [viewMode, setViewMode] = useState<ViewMode>(() => getAdministrationViewMode())

  const filtered = useMemo(
    () => filterAnnouncements(announcements, searchValue, selectedSeverity),
    [announcements, searchValue, selectedSeverity],
  )

  const filterDescriptionParts = useMemo(
    () => buildAnnouncementFilterParts(searchValue, selectedSeverity),
    [searchValue, selectedSeverity],
  )

  const clearAllFilters = () => {
    setSearchValue('')
    setSelectedSeverity('all')
  }

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode)
    setAdministrationViewMode(mode)
  }

  if (announcements.length === 0) {
    return (
      <EmptyState>
        <Title headingLevel="h2" size="lg">
          No broadcasts yet
        </Title>
        <EmptyStateBody>
          Broadcast a maintenance or system alert to every tenant inbox.
        </EmptyStateBody>
        <Button variant="primary" onClick={onBroadcast}>
          Send broadcast
        </Button>
      </EmptyState>
    )
  }

  return (
    <div className="tenant-admin-notifications__hub">
      <div className="catalog-view-toolbar">
        <div className="catalog-view-toolbar__start">
          <FormSelect
            className="catalog-status-filter"
            id="announcements-severity-filter"
            value={selectedSeverity}
            onChange={(_event, value) => setSelectedSeverity(value as SeverityFilter)}
            aria-label="Filter by severity"
          >
            <FormSelectOption value="all" label="All severities" />
            <FormSelectOption value="info" label="Info" />
            <FormSelectOption value="warning" label="Warning" />
            <FormSelectOption value="critical" label="Critical" />
          </FormSelect>
          <SearchInput
            className="catalog-search"
            placeholder="Search by title or message"
            value={searchValue}
            onChange={(_event, value) => setSearchValue(value)}
            onClear={() => setSearchValue('')}
            aria-label="Search announcements"
          />
        </div>
        <ViewModeToggle
          viewMode={viewMode}
          onChange={handleViewModeChange}
          idPrefix="announcements-view"
          ariaLabel="Announcements view"
        />
      </div>

      {filtered.length === 0 ? (
        <CatalogFilterEmptyState
          title="No announcements match your filters"
          description="Try a different severity or search term."
          onClearFilters={clearAllFilters}
        />
      ) : viewMode === 'grid' ? (
        <>
          <CatalogFilterResultsSummary
            filteredCount={filtered.length}
            totalCount={announcements.length}
            singular="announcement"
            filterParts={filterDescriptionParts}
            onClearFilters={clearAllFilters}
          />
          <div className="catalog-card-grid catalog-card-grid--stable tenant-admin-administration__grid">
            {filtered.map((item) => (
              <Card key={item.id} isCompact={false} className="tenant-admin-administration__card">
                <CardBody>
                  <div className="tenant-admin-administration__card-header">
                    <span className="tenant-admin-administration__card-icon" aria-hidden>
                      {renderInventoryCardIcon(NOTIFICATION_CARD_ICON)}
                    </span>
                    <div className="tenant-admin-administration__card-header-actions">
                      <Label
                        color={severityLabelColor(item.severity)}
                        isCompact
                        className="tenant-admin-administration__card-label"
                      >
                        {item.severity}
                      </Label>
                    </div>
                  </div>
                  <Title headingLevel="h3" size="md">
                    {item.title}
                  </Title>
                  <Content
                    component="p"
                    className="tenant-admin-administration__meta-cell tenant-admin-administration__card-email"
                  >
                    {item.body}
                  </Content>
                  <CatalogSpecRowsList
                    rows={[
                      { label: 'When', value: item.timestampLabel },
                      { label: 'Actor', value: item.actor },
                    ]}
                    className="tenant-admin-administration__specs-list"
                    rowClassName="tenant-admin-administration__spec-row"
                    labelClassName="tenant-admin-administration__spec-label"
                    valueClassName="tenant-admin-administration__spec-value"
                  />
                </CardBody>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <div className="catalog-table-panel">
          <CatalogFilterResultsSummary
            filteredCount={filtered.length}
            totalCount={announcements.length}
            singular="announcement"
            filterParts={filterDescriptionParts}
            onClearFilters={clearAllFilters}
          />
          <Table aria-label="Platform announcements" className="catalog-data-table">
            <Thead>
              <Tr>
                <Th>Title</Th>
                <Th>Severity</Th>
                <Th>When</Th>
                <Th>Actor</Th>
              </Tr>
            </Thead>
            <Tbody>
              {filtered.map((item) => (
                <Tr key={item.id}>
                  <Td dataLabel="Title">
                    <Content component="p" className="provider-admin-quotas__primary-cell">
                      {item.title}
                    </Content>
                    <Content component="p" className="provider-admin-quotas__secondary-cell">
                      {item.body}
                    </Content>
                  </Td>
                  <Td dataLabel="Severity">
                    <Label color={severityLabelColor(item.severity)} isCompact>
                      {item.severity}
                    </Label>
                  </Td>
                  <Td dataLabel="When">{item.timestampLabel}</Td>
                  <Td dataLabel="Actor">{item.actor}</Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </div>
      )}
    </div>
  )
}
