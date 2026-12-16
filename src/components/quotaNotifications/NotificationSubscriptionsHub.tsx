import { useEffect, useMemo, useState } from 'react'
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
  Switch,
  Title,
  Tooltip,
} from '@patternfly/react-core'
import {
  ActionsColumn,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  type IAction,
} from '@patternfly/react-table'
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
import {
  buildNotificationFilterParts,
  channelLabel,
  filterSubscriptions,
  listSubscriptions,
  notificationEventFilterOptions,
  scopeLabel,
  unsubscribe,
  updateSubscription,
  type NotificationChannelFilter,
  type NotificationEventFilter,
  type NotificationStatusFilter,
  type NotificationSubscription,
  type SubscriptionOwner,
} from '../../quotaNotifications/notificationsPrototype'

type NotificationSubscriptionsHubProps = {
  owner: SubscriptionOwner
  onOpenDetails: (subscription: NotificationSubscription, options?: { edit?: boolean }) => void
  /** Bump to refresh the table after create from the page wizard. */
  refreshKey?: number
  /** Hide create/edit/delete/toggle controls (Tenant User v1 permissions). */
  readOnly?: boolean
}

function channelLabelColor(channel: NotificationSubscription['channel']) {
  if (channel === 'email') {
    return 'blue' as const
  }
  if (channel === 'slack') {
    return 'purple' as const
  }
  return 'grey' as const
}

function eventCountLabel(count: number): string {
  return count === 1 ? '1 event' : `${count} events`
}

const RULE_STATUS_TOOLTIP =
  'When inactive, this rule stops Email, Slack, and Webhook delivery. Console Alerts still appear for matching events.'

function RuleStatusSwitch({
  id,
  enabled,
  onToggle,
}: {
  id: string
  enabled: boolean
  onToggle: (enabled: boolean) => void
}) {
  return (
    <Tooltip content={RULE_STATUS_TOOLTIP}>
      <Switch
        id={id}
        aria-label={enabled ? 'Active' : 'Inactive'}
        label={enabled ? 'Active' : 'Inactive'}
        isChecked={enabled}
        onChange={(_event, checked) => onToggle(checked)}
      />
    </Tooltip>
  )
}

export function NotificationSubscriptionsHub({
  owner,
  onOpenDetails,
  refreshKey = 0,
  readOnly = false,
}: NotificationSubscriptionsHubProps) {
  const [subscriptions, setSubscriptions] = useState(() => listSubscriptions(owner))
  const [searchValue, setSearchValue] = useState('')
  const [selectedChannel, setSelectedChannel] = useState<NotificationChannelFilter>('all')
  const [selectedEvent, setSelectedEvent] = useState<NotificationEventFilter>('all')
  const [selectedStatus, setSelectedStatus] = useState<NotificationStatusFilter>('all')
  const [viewMode, setViewMode] = useState<ViewMode>(() => getAdministrationViewMode())
  const eventFilterOptions = useMemo(() => notificationEventFilterOptions(), [])

  useEffect(() => {
    setSubscriptions(listSubscriptions(owner))
  }, [owner, refreshKey])

  const refresh = () => setSubscriptions(listSubscriptions(owner))

  const handleToggle = (id: string, enabled: boolean) => {
    updateSubscription(id, { enabled })
    refresh()
  }

  const handleDelete = (id: string) => {
    unsubscribe(id)
    refresh()
  }

  const filteredSubscriptions = useMemo(
    () =>
      filterSubscriptions(
        subscriptions,
        searchValue,
        selectedChannel,
        selectedStatus,
        selectedEvent,
      ),
    [subscriptions, searchValue, selectedChannel, selectedStatus, selectedEvent],
  )

  const filterDescriptionParts = useMemo(
    () =>
      buildNotificationFilterParts(
        searchValue,
        selectedChannel,
        selectedStatus,
        selectedEvent,
      ),
    [searchValue, selectedChannel, selectedStatus, selectedEvent],
  )

  const clearAllFilters = () => {
    setSearchValue('')
    setSelectedChannel('all')
    setSelectedEvent('all')
    setSelectedStatus('all')
  }

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode)
    setAdministrationViewMode(mode)
  }

  const getRowActions = (sub: NotificationSubscription): IAction[] => {
    const actions: IAction[] = [
      {
        title: 'View details',
        onClick: () => onOpenDetails(sub),
      },
    ]
    if (!readOnly) {
      actions.push(
        {
          title: 'Edit',
          onClick: () => onOpenDetails(sub, { edit: true }),
        },
        {
          title: 'Delete',
          isDanger: true,
          onClick: () => handleDelete(sub.id),
        },
      )
    }
    return actions
  }

  if (subscriptions.length === 0) {
    return (
      <EmptyState>
        <Title headingLevel="h2" size="lg">
          No notification rules yet
        </Title>
        <EmptyStateBody>
          {readOnly
            ? 'Tenant notification rules will appear here once a tenant administrator creates them.'
            : 'Create a rule to route events to email, webhook, or Slack.'}
        </EmptyStateBody>
      </EmptyState>
    )
  }

  return (
    <div className="tenant-admin-notifications__hub">
      <div className="catalog-view-toolbar">
        <div className="catalog-view-toolbar__start">
          <FormSelect
            className="catalog-status-filter"
            id="notifications-channel-filter"
            value={selectedChannel}
            onChange={(_event, value) => setSelectedChannel(value as NotificationChannelFilter)}
            aria-label="Filter by channel"
          >
            <FormSelectOption value="all" label="All channels" />
            <FormSelectOption value="email" label="Email" />
            <FormSelectOption value="webhook" label="Webhook" />
            <FormSelectOption value="slack" label="Slack" />
          </FormSelect>
          <FormSelect
            className="catalog-status-filter"
            id="notifications-event-filter"
            value={selectedEvent}
            onChange={(_event, value) => setSelectedEvent(value as NotificationEventFilter)}
            aria-label="Filter by event"
          >
            {eventFilterOptions.map((option) => (
              <FormSelectOption key={option.value} value={option.value} label={option.label} />
            ))}
          </FormSelect>
          <FormSelect
            className="catalog-status-filter"
            id="notifications-status-filter"
            value={selectedStatus}
            onChange={(_event, value) => setSelectedStatus(value as NotificationStatusFilter)}
            aria-label="Filter by status"
          >
            <FormSelectOption value="all" label="All statuses" />
            <FormSelectOption value="active" label="Active" />
            <FormSelectOption value="inactive" label="Inactive" />
          </FormSelect>
          <SearchInput
            className="catalog-search"
            placeholder="Search by name or target"
            value={searchValue}
            onChange={(_event, value) => setSearchValue(value)}
            onClear={() => setSearchValue('')}
            aria-label="Search notification rules"
          />
        </div>
        <ViewModeToggle
          viewMode={viewMode}
          onChange={handleViewModeChange}
          idPrefix="notifications-view"
          ariaLabel="Notification rules view"
        />
      </div>

      {filteredSubscriptions.length === 0 ? (
        <CatalogFilterEmptyState
          title="No notification rules match your filters"
          description="Try a different channel, event, status, or search term."
          onClearFilters={clearAllFilters}
        />
      ) : viewMode === 'grid' ? (
        <>
          <CatalogFilterResultsSummary
            filteredCount={filteredSubscriptions.length}
            totalCount={subscriptions.length}
            singular="notification rule"
            filterParts={filterDescriptionParts}
            onClearFilters={clearAllFilters}
          />
          <div className="catalog-card-grid catalog-card-grid--stable tenant-admin-administration__grid">
            {filteredSubscriptions.map((sub) => (
              <Card
                key={sub.id}
                isCompact={false}
                className="tenant-admin-administration__card"
              >
                <CardBody>
                  <div className="tenant-admin-administration__card-header">
                    <span className="tenant-admin-administration__card-icon" aria-hidden>
                      {renderInventoryCardIcon(NOTIFICATION_CARD_ICON)}
                    </span>
                    <div className="tenant-admin-administration__card-header-actions">
                      <Label
                        color={channelLabelColor(sub.channel)}
                        isCompact
                        className="tenant-admin-administration__card-label"
                      >
                        {channelLabel(sub.channel)}
                      </Label>
                      <ActionsColumn items={getRowActions(sub)} />
                    </div>
                  </div>
                  <Button
                    variant="link"
                    isInline
                    className="catalog-item-name-link"
                    onClick={() => onOpenDetails(sub)}
                  >
                    {sub.name}
                  </Button>
                  <Content
                    component="p"
                    className="tenant-admin-administration__meta-cell tenant-admin-administration__card-email"
                  >
                    {sub.target}
                  </Content>
                  <CatalogSpecRowsList
                    rows={[
                      {
                        label: 'Events',
                        value: eventCountLabel(sub.events.length),
                      },
                      {
                        label: 'Scope',
                        value: scopeLabel(sub.scope, sub.projectNames),
                      },
                    ]}
                    className="tenant-admin-administration__specs-list"
                    rowClassName="tenant-admin-administration__spec-row"
                    labelClassName="tenant-admin-administration__spec-label"
                    valueClassName="tenant-admin-administration__spec-value"
                  />
                  <div className="notification-subscriptions-hub__card-status">
                    {readOnly ? (
                      <Label color={sub.enabled ? 'green' : 'grey'} isCompact>
                        {sub.enabled ? 'Active' : 'Inactive'}
                      </Label>
                    ) : (
                      <RuleStatusSwitch
                        id={`sub-enabled-card-${sub.id}`}
                        enabled={sub.enabled}
                        onToggle={(enabled) => handleToggle(sub.id, enabled)}
                      />
                    )}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <div className="catalog-table-panel">
          <CatalogFilterResultsSummary
            filteredCount={filteredSubscriptions.length}
            totalCount={subscriptions.length}
            singular="notification rule"
            filterParts={filterDescriptionParts}
            onClearFilters={clearAllFilters}
          />
          <Table aria-label="Notification rules" className="catalog-data-table">
            <Thead>
              <Tr>
                <Th>Name</Th>
                <Th>Channel & target</Th>
                <Th>Events</Th>
                <Th>Scope</Th>
                <Th info={{ tooltip: RULE_STATUS_TOOLTIP }}>Status</Th>
                <Th screenReaderText="Actions" />
              </Tr>
            </Thead>
            <Tbody>
              {filteredSubscriptions.map((sub) => (
                <Tr key={sub.id}>
                  <Td dataLabel="Name">
                    <Button
                      variant="link"
                      isInline
                      className="catalog-table-name-link"
                      onClick={() => onOpenDetails(sub)}
                    >
                      {sub.name}
                    </Button>
                  </Td>
                  <Td dataLabel="Channel & target">
                    <div className="notification-subscriptions-hub__target">
                      <Label color={channelLabelColor(sub.channel)}>
                        {channelLabel(sub.channel)}
                      </Label>
                      <code>{sub.target}</code>
                    </div>
                  </Td>
                  <Td dataLabel="Events">{eventCountLabel(sub.events.length)}</Td>
                  <Td dataLabel="Scope">{scopeLabel(sub.scope, sub.projectNames)}</Td>
                  <Td dataLabel="Status">
                    {readOnly ? (
                      <Label color={sub.enabled ? 'green' : 'grey'} isCompact>
                        {sub.enabled ? 'Active' : 'Inactive'}
                      </Label>
                    ) : (
                      <RuleStatusSwitch
                        id={`sub-enabled-${sub.id}`}
                        enabled={sub.enabled}
                        onToggle={(enabled) => handleToggle(sub.id, enabled)}
                      />
                    )}
                  </Td>
                  <Td isActionCell>
                    <ActionsColumn items={getRowActions(sub)} />
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        </div>
      )}
    </div>
  )
}
