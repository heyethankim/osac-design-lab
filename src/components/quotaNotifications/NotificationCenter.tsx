import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Button,
  Dropdown,
  DropdownItem,
  DropdownList,
  EmptyState,
  EmptyStateBody,
  EmptyStateVariant,
  MenuToggle,
  NotificationBadge,
  NotificationBadgeVariant,
  NotificationDrawer,
  NotificationDrawerBody,
  NotificationDrawerGroup,
  NotificationDrawerGroupList,
  NotificationDrawerHeader,
  NotificationDrawerList,
  NotificationDrawerListItem,
  NotificationDrawerListItemBody,
  NotificationDrawerListItemHeader,
  Title,
} from '@patternfly/react-core'
import { EllipsisVIcon } from '@patternfly/react-icons/dist/esm/icons/ellipsis-v-icon'
import {
  type DemoNotification,
  type NotificationPersona,
  type NotificationSeverity,
} from '../../quotaNotifications/demoData'
import {
  notificationsNavForPersona,
  sanitizeNotificationNavTarget,
} from '../../quotaNotifications/notificationsInbox'
import { usePersonaInbox } from './usePersonaInbox'

export type NotificationNavigateOptions = {
  /** Open Notifications → Alerts detail for this id. */
  notificationId?: string
  /** Open Notifications on a specific tab (e.g. Rules). */
  notificationsTab?: 'rules' | null
  /** Open Quotas with a focus context (e.g. platform GPU capacity). */
  quotaFocus?: 'platform-gpu' | null
  /** Open Catalog with a focus context (e.g. publish-blocked related checks). */
  catalogFocus?: 'publish-blocked' | null
}

type NotificationCenterProps = {
  persona: NotificationPersona
  onNavigate?: (navTarget: string, options?: NotificationNavigateOptions) => void
  /** PatternFly masthead: keep ToolbarItem `selected` in sync with the drawer. */
  onExpandedChange?: (isExpanded: boolean) => void
}

type DrawerSeverityGroup = {
  id: 'critical' | 'warning' | 'info' | 'success'
  title: string
  severities: readonly NotificationSeverity[]
}

/** OCP-aligned drawer sections — grouped by severity only. */
const DRAWER_SEVERITY_GROUPS: readonly DrawerSeverityGroup[] = [
  { id: 'critical', title: 'Critical', severities: ['critical'] },
  { id: 'warning', title: 'Warning', severities: ['warning'] },
  { id: 'info', title: 'Info', severities: ['info'] },
  { id: 'success', title: 'Success', severities: ['success'] },
]

function severityVariant(
  severity: DemoNotification['severity'],
): 'danger' | 'warning' | 'success' | 'custom' {
  switch (severity) {
    case 'critical':
      return 'danger'
    case 'warning':
      return 'warning'
    case 'success':
      return 'success'
    default:
      return 'custom'
  }
}

function measureMastheadBottom(): number {
  const masthead = document.querySelector('.pf-v6-c-masthead')
  if (!masthead) {
    return 69
  }
  return Math.ceil(masthead.getBoundingClientRect().bottom)
}

function itemsForGroup(
  items: DemoNotification[],
  group: DrawerSeverityGroup,
): DemoNotification[] {
  return items.filter((item) => group.severities.includes(item.severity))
}

export function NotificationCenter({
  persona,
  onNavigate,
  onExpandedChange,
}: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [panelTop, setPanelTop] = useState(69)
  const [criticalExpanded, setCriticalExpanded] = useState(true)
  const [warningExpanded, setWarningExpanded] = useState(true)
  const [infoExpanded, setInfoExpanded] = useState(true)
  const [successExpanded, setSuccessExpanded] = useState(true)
  /** Progressive disclosure: Critical first; expand to reveal other severities. */
  const [showOtherAlerts, setShowOtherAlerts] = useState(false)
  const [openKebabId, setOpenKebabId] = useState<string | null>(null)
  const [isHeaderKebabOpen, setIsHeaderKebabOpen] = useState(false)
  const { items, markRead, markAllRead, dismiss } = usePersonaInbox(persona)

  useEffect(() => {
    setOpenKebabId(null)
    setIsHeaderKebabOpen(false)
    setShowOtherAlerts(false)
  }, [persona])

  const groupedItems = useMemo(() => {
    const map = {
      critical: itemsForGroup(items, DRAWER_SEVERITY_GROUPS[0]),
      warning: itemsForGroup(items, DRAWER_SEVERITY_GROUPS[1]),
      info: itemsForGroup(items, DRAWER_SEVERITY_GROUPS[2]),
      success: itemsForGroup(items, DRAWER_SEVERITY_GROUPS[3]),
    }
    return map
  }, [items])

  const otherAlertsCount =
    groupedItems.warning.length + groupedItems.info.length + groupedItems.success.length

  const unreadCount = items.filter((item) => item.unread).length
  const hasUnreadCritical = groupedItems.critical.some((item) => item.unread)

  const badgeVariant = hasUnreadCritical
    ? NotificationBadgeVariant.attention
    : unreadCount > 0
      ? NotificationBadgeVariant.unread
      : NotificationBadgeVariant.read

  const badgeCount = unreadCount

  const groupExpanded = {
    critical: criticalExpanded,
    warning: warningExpanded,
    info: infoExpanded,
    success: successExpanded,
  } as const

  const setGroupExpanded = {
    critical: setCriticalExpanded,
    warning: setWarningExpanded,
    info: setInfoExpanded,
    success: setSuccessExpanded,
  } as const

  useEffect(() => {
    if (!isOpen) {
      return
    }

    const updateTop = () => setPanelTop(measureMastheadBottom())
    updateTop()
    window.addEventListener('resize', updateTop)
    window.addEventListener('scroll', updateTop, true)
    return () => {
      window.removeEventListener('resize', updateTop)
      window.removeEventListener('scroll', updateTop, true)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        handleOpenChange(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen])

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    onExpandedChange?.(open)
    if (open) {
      setPanelTop(measureMastheadBottom())
    }
  }

  const handleMarkAsRead = (item: DemoNotification) => {
    markRead(item.id)
  }

  const handleDismiss = (item: DemoNotification) => {
    dismiss(item.id)
  }

  const handleMarkAllAsRead = () => {
    markAllRead()
  }

  const handleClearAll = () => {
    dismiss(items.map((item) => item.id))
  }

  const handleOpenDetail = (item: DemoNotification) => {
    markRead(item.id)
    setIsOpen(false)
    onNavigate?.(notificationsNavForPersona(persona), { notificationId: item.id })
  }

  const handleOpenRelated = (item: DemoNotification) => {
    markRead(item.id)
    setIsOpen(false)
    onNavigate?.(sanitizeNotificationNavTarget(persona, item.navTarget), {
      quotaFocus: item.quotaFocus ?? null,
      catalogFocus: item.catalogFocus ?? null,
    })
  }

  const renderList = (list: DemoNotification[], isHidden: boolean) => (
    <NotificationDrawerList isHidden={isHidden}>
      {list.map((item) => {
        const isKebabOpen = openKebabId === item.id
        return (
          <NotificationDrawerListItem
            key={item.id}
            variant={severityVariant(item.severity)}
            isRead={!item.unread}
            isHoverable
            onClick={() => handleOpenDetail(item)}
          >
            <NotificationDrawerListItemHeader
              variant={severityVariant(item.severity)}
              title={item.title}
              srTitle={`${item.severity} notification:`}
            >
              <Dropdown
                isOpen={isKebabOpen}
                onOpenChange={(open) => setOpenKebabId(open ? item.id : null)}
                onSelect={() => setOpenKebabId(null)}
                popperProps={{ position: 'right' }}
                toggle={(toggleRef) => (
                  <MenuToggle
                    ref={toggleRef}
                    variant="plain"
                    isExpanded={isKebabOpen}
                    aria-label={`Actions for ${item.title}`}
                    className="osac-notification-center__kebab"
                    onClick={(event) => {
                      event.stopPropagation()
                      setOpenKebabId(isKebabOpen ? null : item.id)
                    }}
                    icon={<EllipsisVIcon />}
                  />
                )}
              >
                <DropdownList>
                  {item.unread ? (
                    <DropdownItem
                      value="mark-as-read"
                      onClick={(event) => {
                        event.stopPropagation()
                        handleMarkAsRead(item)
                      }}
                    >
                      Mark as read
                    </DropdownItem>
                  ) : null}
                  <DropdownItem
                    value="dismiss"
                    onClick={(event) => {
                      event.stopPropagation()
                      handleDismiss(item)
                    }}
                  >
                    Dismiss
                  </DropdownItem>
                </DropdownList>
              </Dropdown>
            </NotificationDrawerListItemHeader>
            <NotificationDrawerListItemBody timestamp={item.timestamp}>
              {item.description}
              <div className="osac-notification-center__action">
                <Button
                  variant="link"
                  isInline
                  onClick={(event) => {
                    event.stopPropagation()
                    handleOpenRelated(item)
                  }}
                >
                  {item.actionLabel}
                </Button>
              </div>
            </NotificationDrawerListItemBody>
          </NotificationDrawerListItem>
        )
      })}
    </NotificationDrawerList>
  )

  const renderSeverityGroup = (group: DrawerSeverityGroup) => {
    const list = groupedItems[group.id]
    if (list.length === 0) {
      return null
    }
    const isExpanded = groupExpanded[group.id]
    return (
      <NotificationDrawerGroup
        key={group.id}
        className={`osac-notification-center__group osac-notification-center__group--${group.id}`}
        title={group.title}
        isExpanded={isExpanded}
        count={list.length}
        isRead={list.every((item) => !item.unread)}
        onExpand={(_event, value) => setGroupExpanded[group.id](value)}
        headingLevel="h2"
      >
        {renderList(list, !isExpanded)}
      </NotificationDrawerGroup>
    )
  }

  const panel =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <>
            <div
              className="osac-notification-center__backdrop"
              onClick={() => handleOpenChange(false)}
              aria-hidden
            />
            <aside
              className="osac-notification-center__panel"
              style={{ top: panelTop }}
              aria-label="Notification drawer"
            >
              <NotificationDrawer className="osac-notification-center__drawer">
                <NotificationDrawerHeader
                  title="Notifications"
                  onClose={() => handleOpenChange(false)}
                  customText={unreadCount > 0 ? `${unreadCount} unread` : undefined}
                >
                  {items.length > 0 ? (
                    <Dropdown
                      isOpen={isHeaderKebabOpen}
                      onOpenChange={setIsHeaderKebabOpen}
                      onSelect={() => setIsHeaderKebabOpen(false)}
                      popperProps={{ position: 'right' }}
                      toggle={(toggleRef) => (
                        <MenuToggle
                          ref={toggleRef}
                          variant="plain"
                          isExpanded={isHeaderKebabOpen}
                          aria-label="Notification drawer actions"
                          onClick={() => setIsHeaderKebabOpen((open) => !open)}
                          icon={<EllipsisVIcon />}
                        />
                      )}
                    >
                      <DropdownList>
                        {unreadCount > 0 ? (
                          <DropdownItem value="mark-all-read" onClick={handleMarkAllAsRead}>
                            Mark all read
                          </DropdownItem>
                        ) : null}
                        <DropdownItem value="clear-all" onClick={handleClearAll}>
                          Clear all
                        </DropdownItem>
                      </DropdownList>
                    </Dropdown>
                  ) : null}
                </NotificationDrawerHeader>
                <NotificationDrawerBody>
                  {items.length === 0 ? (
                    <EmptyState variant={EmptyStateVariant.full}>
                      <Title headingLevel="h2" size="lg">
                        No notifications
                      </Title>
                      <EmptyStateBody>You are caught up.</EmptyStateBody>
                    </EmptyState>
                  ) : (
                    <>
                      <NotificationDrawerGroupList>
                        {renderSeverityGroup(DRAWER_SEVERITY_GROUPS[0])}
                        {showOtherAlerts ? (
                          <>
                            {renderSeverityGroup(DRAWER_SEVERITY_GROUPS[1])}
                            {renderSeverityGroup(DRAWER_SEVERITY_GROUPS[2])}
                            {renderSeverityGroup(DRAWER_SEVERITY_GROUPS[3])}
                          </>
                        ) : null}
                      </NotificationDrawerGroupList>
                      {otherAlertsCount > 0 ? (
                        <div className="osac-notification-center__disclosure">
                          <Button
                            variant="link"
                            isInline
                            onClick={() => setShowOtherAlerts((open) => !open)}
                          >
                            {showOtherAlerts
                              ? 'Hide other alerts'
                              : `Show all alerts (${otherAlertsCount} more)`}
                          </Button>
                        </div>
                      ) : null}
                    </>
                  )}
                </NotificationDrawerBody>
              </NotificationDrawer>
            </aside>
          </>,
          document.body,
        )
      : null

  return (
    <>
      <NotificationBadge
        variant={badgeVariant}
        count={badgeCount || undefined}
        onClick={() => handleOpenChange(!isOpen)}
        aria-label="Notifications"
        isExpanded={isOpen}
      />
      {panel}
    </>
  )
}
