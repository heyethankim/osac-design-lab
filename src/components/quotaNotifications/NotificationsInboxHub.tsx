import { useMemo, useState } from 'react'
import {
  Alert,
  AlertActionCloseButton,
  AlertActionLink,
  Button,
  Content,
  FormSelect,
  FormSelectOption,
  Label,
  SearchInput,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
  ToolbarToggleGroup,
} from '@patternfly/react-core'
import { FilterIcon } from '@patternfly/react-icons/dist/esm/icons/filter-icon'
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table'
import { CatalogFilterEmptyState } from '../catalog/CatalogFilterEmptyState'
import { CatalogFilterResultsSummary } from '../catalog/CatalogFilterResultsSummary'
import type { DemoNotification } from '../../quotaNotifications/demoData'
import {
  filterInboxNotifications,
  inboxSeverityLabel,
  inboxSeverityLabelColor,
  type InboxReadStatusFilter,
  type InboxSeverityFilter,
} from '../../quotaNotifications/notificationsInbox'

type NotificationsInboxHubProps = {
  items: readonly DemoNotification[]
  dismissedItems: readonly DemoNotification[]
  onOpenDetails: (notification: DemoNotification) => void
  onMarkAsRead: (notificationId: string) => void
  onMarkAllAsRead: () => void
  onDismiss: (notificationId: string) => void
  onRestore: (notificationId: string) => void
}

export function NotificationsInboxHub({
  items,
  dismissedItems,
  onOpenDetails,
  onMarkAsRead,
  onMarkAllAsRead,
  onDismiss,
  onRestore,
}: NotificationsInboxHubProps) {
  const [statusFilter, setStatusFilter] = useState<InboxReadStatusFilter>('all')
  const [severityFilter, setSeverityFilter] = useState<InboxSeverityFilter>('all')
  const [searchValue, setSearchValue] = useState('')
  const [filtersExpanded, setFiltersExpanded] = useState(false)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set())
  const [undoIds, setUndoIds] = useState<readonly string[] | null>(null)

  const viewingDismissed = statusFilter === 'dismissed'
  const sourceItems = viewingDismissed ? dismissedItems : items

  const filtered = useMemo(
    () =>
      filterInboxNotifications(sourceItems, {
        status: viewingDismissed ? 'all' : statusFilter,
        severity: severityFilter,
        search: searchValue,
      }),
    [searchValue, severityFilter, sourceItems, statusFilter, viewingDismissed],
  )

  const unreadCount = items.filter((item) => item.unread).length
  const selectedItems = filtered.filter((item) => selectedIds.has(item.id))
  const selectedUnread = selectedItems.filter((item) => item.unread)
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((item) => selectedIds.has(item.id))

  const filterParts = useMemo(() => {
    const parts: string[] = []
    if (statusFilter !== 'all') {
      parts.push(
        statusFilter === 'unread'
          ? 'Unread'
          : statusFilter === 'read'
            ? 'Read'
            : 'Dismissed',
      )
    }
    if (severityFilter !== 'all') {
      parts.push(inboxSeverityLabel(severityFilter))
    }
    const query = searchValue.trim()
    if (query) {
      parts.push(`“${query}”`)
    }
    return parts
  }, [searchValue, severityFilter, statusFilter])

  const clearFilters = () => {
    setStatusFilter('all')
    setSeverityFilter('all')
    setSearchValue('')
  }

  const toggleSelectAllFiltered = (checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      for (const item of filtered) {
        if (checked) {
          next.add(item.id)
        } else {
          next.delete(item.id)
        }
      }
      return next
    })
  }

  const toggleSelectOne = (id: string, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (checked) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  const handleMarkSelectedAsRead = () => {
    for (const item of selectedUnread) {
      onMarkAsRead(item.id)
    }
    clearSelection()
  }

  const handleDismissSelected = () => {
    const ids = selectedItems.map((item) => item.id)
    for (const id of ids) {
      onDismiss(id)
    }
    setUndoIds(ids)
    clearSelection()
  }

  const handleRestoreSelected = () => {
    for (const item of selectedItems) {
      onRestore(item.id)
    }
    clearSelection()
    setUndoIds(null)
  }

  const handleUndoDismiss = () => {
    if (!undoIds) {
      return
    }
    for (const id of undoIds) {
      onRestore(id)
    }
    setUndoIds(null)
  }

  return (
    <div className="notifications-inbox-hub">
      {undoIds && undoIds.length > 0 && !viewingDismissed ? (
        <Alert
          variant="success"
          title={
            undoIds.length === 1
              ? 'Alert dismissed'
              : `${undoIds.length} alerts dismissed`
          }
          isInline
          className="notifications-inbox-hub__undo"
          actionClose={
            <AlertActionCloseButton onClose={() => setUndoIds(null)} title="Close" />
          }
          actionLinks={
            <AlertActionLink onClick={handleUndoDismiss}>Undo</AlertActionLink>
          }
        >
          Find dismissed alerts anytime with the Status filter.
        </Alert>
      ) : null}

      <Toolbar
        id="notifications-inbox-toolbar"
        className="pf-m-toggle-group-container provider-admin-quotas__toolbar"
        isExpanded={filtersExpanded}
        toggleIsExpanded={() => setFiltersExpanded((open) => !open)}
      >
        <ToolbarContent>
          <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="lg">
            <ToolbarItem>
              <FormSelect
                className="catalog-status-filter"
                id="inbox-status-filter"
                value={statusFilter}
                onChange={(_event, value) => {
                  setStatusFilter(value as InboxReadStatusFilter)
                  clearSelection()
                  if (value === 'dismissed') {
                    setUndoIds(null)
                  }
                }}
                aria-label="Filter by read status"
              >
                <FormSelectOption value="all" label="All statuses" />
                <FormSelectOption value="unread" label="Unread" />
                <FormSelectOption value="read" label="Read" />
                <FormSelectOption
                  value="dismissed"
                  label={`Dismissed${dismissedItems.length > 0 ? ` (${dismissedItems.length})` : ''}`}
                />
              </FormSelect>
            </ToolbarItem>
            <ToolbarItem>
              <FormSelect
                className="catalog-status-filter"
                id="inbox-severity-filter"
                value={severityFilter}
                onChange={(_event, value) => setSeverityFilter(value as InboxSeverityFilter)}
                aria-label="Filter by severity"
              >
                <FormSelectOption value="all" label="All severities" />
                <FormSelectOption value="critical" label="Critical" />
                <FormSelectOption value="warning" label="Warning" />
                <FormSelectOption value="info" label="Info" />
              </FormSelect>
            </ToolbarItem>
            <ToolbarItem>
              <SearchInput
                className="catalog-search"
                placeholder="Filter by title or message"
                value={searchValue}
                onChange={(_event, value) => setSearchValue(value)}
                onClear={() => setSearchValue('')}
                aria-label="Filter alerts"
              />
            </ToolbarItem>
          </ToolbarToggleGroup>
          <ToolbarItem
            align={{ default: 'alignEnd' }}
            className="provider-admin-quotas__toolbar-actions"
          >
            {viewingDismissed ? (
              selectedItems.length > 0 ? (
                <Button variant="secondary" onClick={handleRestoreSelected}>
                  Restore selected
                </Button>
              ) : null
            ) : (
              <>
                {selectedUnread.length > 0 ? (
                  <Button variant="secondary" onClick={handleMarkSelectedAsRead}>
                    Mark selected as read
                  </Button>
                ) : null}
                {selectedItems.length > 0 ? (
                  <Button variant="secondary" onClick={handleDismissSelected}>
                    Dismiss selected
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  onClick={onMarkAllAsRead}
                  isDisabled={unreadCount === 0}
                >
                  Mark all as read
                </Button>
              </>
            )}
          </ToolbarItem>
        </ToolbarContent>
      </Toolbar>

      {filtered.length === 0 ? (
        <CatalogFilterEmptyState
          title={
            viewingDismissed ? 'No dismissed alerts' : 'No alerts match your filters'
          }
          description={
            viewingDismissed
              ? 'Dismissed alerts appear here so you can restore them to your inbox.'
              : 'Try a different status, severity, or search term.'
          }
          onClearFilters={filterParts.length > 0 ? clearFilters : undefined}
        />
      ) : (
        <>
          <CatalogFilterResultsSummary
            filteredCount={filtered.length}
            totalCount={sourceItems.length}
            singular="alert"
            plural="alerts"
            filterParts={filterParts}
            onClearFilters={filterParts.length > 0 ? clearFilters : undefined}
          />
          <Table aria-label="Alerts" className="provider-admin-quotas__table">
            <Thead>
              <Tr>
                <Th
                  select={{
                    onSelect: (_event, isSelecting) => toggleSelectAllFiltered(isSelecting),
                    isSelected: allFilteredSelected,
                    isDisabled: filtered.length === 0,
                  }}
                  aria-label="Select all alerts"
                />
                <Th>Alert</Th>
                <Th>Severity</Th>
                <Th>Status</Th>
                <Th>Received</Th>
              </Tr>
            </Thead>
            <Tbody>
              {filtered.map((item, rowIndex) => (
                <Tr
                  key={item.id}
                  isClickable
                  onRowClick={() => onOpenDetails(item)}
                >
                  <Td
                    select={{
                      rowIndex,
                      onSelect: (_event, isSelecting) => toggleSelectOne(item.id, isSelecting),
                      isSelected: selectedIds.has(item.id),
                    }}
                    onClick={(event) => event.stopPropagation()}
                  />
                  <Td dataLabel="Alert">
                    <Content component="p" className="provider-admin-quotas__primary-cell">
                      <Button
                        variant="link"
                        isInline
                        onClick={(event) => {
                          event.stopPropagation()
                          onOpenDetails(item)
                        }}
                      >
                        {item.title}
                      </Button>
                    </Content>
                    <Content component="p" className="provider-admin-quotas__secondary-cell">
                      {item.description}
                    </Content>
                  </Td>
                  <Td dataLabel="Severity" className="provider-admin-quotas__cell--middle">
                    <Label color={inboxSeverityLabelColor(item.severity)} isCompact>
                      {inboxSeverityLabel(item.severity)}
                    </Label>
                  </Td>
                  <Td dataLabel="Status" className="provider-admin-quotas__cell--middle">
                    {viewingDismissed ? 'Dismissed' : item.unread ? 'Unread' : 'Read'}
                  </Td>
                  <Td dataLabel="Received" className="provider-admin-quotas__cell--middle">
                    {item.timestamp}
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </>
      )}
    </div>
  )
}
