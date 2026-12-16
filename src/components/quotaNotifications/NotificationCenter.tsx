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
  Switch,
  Title,
} from '@patternfly/react-core'
import { EllipsisVIcon } from '@patternfly/react-icons/dist/esm/icons/ellipsis-v-icon'
import {
  type DemoNotification,
  type NotificationPersona,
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

export function NotificationCenter({
  persona,
  onNavigate,
  onExpandedChange,
}: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [panelTop, setPanelTop] = useState(69)
  const [criticalExpanded, setCriticalExpanded] = useState(true)
  const [otherExpanded, setOtherExpanded] = useState(true)
  const [criticalOnly, setCriticalOnly] = useState(false)
  const [openKebabId, setOpenKebabId] = useState<string | null>(null)
  const [isHeaderKebabOpen, setIsHeaderKebabOpen] = useState(false)
  const { items, markRead, markAllRead, dismiss } = usePersonaInbox(persona)

  useEffect(() => {
    setOpenKebabId(null)
    setIsHeaderKebabOpen(false)
  }, [persona])

  const criticalItems = useMemo(
    () => items.filter((item) => item.severity === 'critical' || item.attentionNeeded),
    [items],
  )
  const otherItems = useMemo(
    () => items.filter((item) => item.severity !== 'critical' && !item.attentionNeeded),
    [items],
  )

  const unreadCount = items.filter((item) => item.unread).length

  const badgeVariant =
    criticalItems.some((item) => item.attentionNeeded || item.unread)
      ? NotificationBadgeVariant.attention
      : items.some((item) => item.unread)
        ? NotificationBadgeVariant.unread
        : NotificationBadgeVariant.read

  const badgeCount = items.filter(
    (item) => item.unread || item.attentionNeeded || item.severity === 'critical',
  ).length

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
                {onNavigate && persona !== 'tenant-user' ? (
                  <div className="osac-notification-center__subheader">
                    <Button
                      variant="link"
                      isInline
                      onClick={() => {
                        handleOpenChange(false)
                        onNavigate(notificationsNavForPersona(persona), {
                          notificationsTab: 'rules',
                        })
                      }}
                    >
                      Manage notification rules
                    </Button>
                  </div>
                ) : null}
                <NotificationDrawerBody>
                  {items.length === 0 ? (
                    <EmptyState variant={EmptyStateVariant.full}>
                      <Title headingLevel="h2" size="lg">
                        No notifications
                      </Title>
                      <EmptyStateBody>You are caught up.</EmptyStateBody>
                    </EmptyState>
                  ) : (
                    <NotificationDrawerGroupList>
                      <NotificationDrawerGroup
                        className="osac-notification-center__group--critical"
                        title={
                          <span className="osac-notification-center__group-title">
                            <span>Critical alerts</span>
                            <span
                              className="osac-notification-center__critical-toggle"
                              onClick={(event) => event.stopPropagation()}
                              onKeyDown={(event) => event.stopPropagation()}
                            >
                              <Switch
                                id={`critical-alerts-only-${persona}`}
                                aria-label="Show critical alerts only"
                                isChecked={criticalOnly}
                                onChange={(_event, checked) => {
                                  setCriticalOnly(checked)
                                  if (checked) {
                                    setCriticalExpanded(true)
                                    setOtherExpanded(false)
                                  } else {
                                    setOtherExpanded(true)
                                  }
                                }}
                                label={String(criticalItems.length)}
                              />
                            </span>
                          </span>
                        }
                        isExpanded={criticalExpanded}
                        count={criticalItems.length}
                        isRead={criticalItems.every((item) => !item.unread)}
                        onExpand={(_event, value) => setCriticalExpanded(value)}
                        headingLevel="h2"
                      >
                        {criticalItems.length > 0 ? (
                          renderList(criticalItems, !criticalExpanded)
                        ) : criticalExpanded ? (
                          <EmptyState variant={EmptyStateVariant.full}>
                            <EmptyStateBody>No critical alerts.</EmptyStateBody>
                          </EmptyState>
                        ) : null}
                      </NotificationDrawerGroup>

                      {!criticalOnly ? (
                        <NotificationDrawerGroup
                          className="osac-notification-center__group--other"
                          title="Other alerts"
                          isExpanded={otherExpanded}
                          count={otherItems.length}
                          isRead={otherItems.every((item) => !item.unread)}
                          onExpand={(_event, value) => setOtherExpanded(value)}
                          headingLevel="h2"
                        >
                          {otherItems.length > 0 ? (
                            renderList(otherItems, !otherExpanded)
                          ) : otherExpanded ? (
                            <EmptyState variant={EmptyStateVariant.full}>
                              <EmptyStateBody>No other alerts.</EmptyStateBody>
                            </EmptyState>
                          ) : null}
                        </NotificationDrawerGroup>
                      ) : null}
                    </NotificationDrawerGroupList>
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
