import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Button,
  EmptyState,
  EmptyStateBody,
  EmptyStateVariant,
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
import {
  DEMO_NOTIFICATIONS,
  type DemoNotification,
  type NotificationPersona,
} from '../../quotaNotifications/demoData'
import { listPlatformAnnouncements } from '../../quotaNotifications/platformAnnouncements'

type NotificationCenterProps = {
  persona: NotificationPersona
  onNavigate?: (navTarget: string) => void
  /** PatternFly masthead: keep ToolbarItem `selected` in sync with the drawer. */
  onExpandedChange?: (isExpanded: boolean) => void
}

/** Never deep-link the drawer to Overview — every persona has a concrete destination. */
function notificationsPageForPersona(persona: NotificationPersona): string {
  switch (persona) {
    case 'provider-admin':
    case 'tenant-admin':
      return 'administration-notifications'
    case 'tenant-user':
      return 'notifications'
  }
}

function sanitizeNotificationNavTarget(
  persona: NotificationPersona,
  navTarget: string,
): string {
  const trimmed = navTarget.trim()
  if (!trimmed || trimmed === 'overview') {
    return notificationsPageForPersona(persona)
  }

  // Map short aliases to each persona's real workspace nav ids.
  // Tenant Admin has no bare `notifications` route — that id falls through to Overview.
  if (persona === 'tenant-admin') {
    if (trimmed === 'notifications') {
      return 'administration-notifications'
    }
    if (trimmed === 'quotas') {
      return 'administration-quotas'
    }
  }
  if (persona === 'provider-admin') {
    if (trimmed === 'notifications') {
      return 'administration-notifications'
    }
    if (trimmed === 'quotas') {
      return 'administration-quotas'
    }
    if (trimmed.startsWith('services-')) {
      return 'catalog'
    }
  }
  if (persona === 'tenant-user' && trimmed === 'administration-notifications') {
    return 'notifications'
  }

  return trimmed
}

function announcementsAsInboxItems(
  persona: Exclude<NotificationPersona, 'provider-admin'>,
): DemoNotification[] {
  const navTarget = notificationsPageForPersona(persona)
  return listPlatformAnnouncements().map((announcement) => ({
    id: announcement.id,
    persona,
    severity:
      announcement.severity === 'critical'
        ? 'critical'
        : announcement.severity === 'warning'
          ? 'warning'
          : 'info',
    title: announcement.title,
    description: announcement.body,
    timestamp: announcement.timestampLabel,
    attentionNeeded: announcement.severity !== 'info',
    unread: true,
    actionLabel: 'Open Notifications',
    navTarget,
  }))
}

function inboxItemsForPersona(persona: NotificationPersona): DemoNotification[] {
  const personaItems = DEMO_NOTIFICATIONS.filter((item) => item.persona === persona).map(
    (item) => ({
      ...item,
      navTarget: sanitizeNotificationNavTarget(persona, item.navTarget),
    }),
  )

  // Provider Admin authors platform announcements on Notifications — keep the PA
  // drawer ops/capacity-only so it does not mirror tenant inboxes.
  if (persona === 'provider-admin') {
    return personaItems
  }

  // Tenants receive broadcasts; deep-link to that role's Notifications page.
  return [...personaItems, ...announcementsAsInboxItems(persona)]
}

function severityVariant(
  severity: DemoNotification['severity'],
): 'danger' | 'warning' | 'info' | 'success' | 'custom' {
  switch (severity) {
    case 'critical':
      return 'danger'
    case 'warning':
      return 'warning'
    case 'success':
      return 'success'
    default:
      return 'info'
  }
}

/** Bottom edge of masthead (+ design-hub banner when present), for OCP-style under-masthead drawer. */
function measureMastheadBottom(): number {
  const masthead = document.querySelector('.pf-v6-c-masthead')
  if (masthead instanceof HTMLElement) {
    return Math.ceil(masthead.getBoundingClientRect().bottom)
  }
  const banner = document.querySelector('.bmaas-design-hub-banner')
  if (banner instanceof HTMLElement) {
    return Math.ceil(banner.getBoundingClientRect().bottom + 69)
  }
  return 69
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
  const [items, setItems] = useState(() => inboxItemsForPersona(persona))

  useEffect(() => {
    setItems(inboxItemsForPersona(persona))
  }, [persona])

  useEffect(() => {
    const refresh = () => setItems(inboxItemsForPersona(persona))
    window.addEventListener('osac-announcements-changed', refresh)
    return () => window.removeEventListener('osac-announcements-changed', refresh)
  }, [persona])

  const criticalItems = useMemo(
    () => items.filter((item) => item.severity === 'critical' || item.attentionNeeded),
    [items],
  )
  const otherItems = useMemo(
    () => items.filter((item) => item.severity !== 'critical' && !item.attentionNeeded),
    [items],
  )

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
      // OCP-style: opening marks informational notices read; critical stays unresolved.
      setItems((current) =>
        current.map((item) =>
          item.severity === 'critical' || item.attentionNeeded
            ? item
            : { ...item, unread: false },
        ),
      )
    }
  }

  const handleAction = (item: DemoNotification) => {
    setItems((current) =>
      current.map((entry) =>
        entry.id === item.id ? { ...entry, unread: false } : entry,
      ),
    )
    setIsOpen(false)
    onNavigate?.(sanitizeNotificationNavTarget(persona, item.navTarget))
  }

  const renderList = (list: DemoNotification[], isHidden: boolean) => (
    <NotificationDrawerList isHidden={isHidden}>
      {list.map((item) => (
        <NotificationDrawerListItem
          key={item.id}
          variant={severityVariant(item.severity)}
          isRead={!item.unread}
          isHoverable
          onClick={() => handleAction(item)}
        >
          <NotificationDrawerListItemHeader
            variant={severityVariant(item.severity)}
            title={item.title}
            srTitle={`${item.severity} notification:`}
          />
          <NotificationDrawerListItemBody timestamp={item.timestamp}>
            {item.description}
            <div className="osac-notification-center__action">
              <Button
                variant="link"
                isInline
                onClick={(event) => {
                  event.stopPropagation()
                  handleAction(item)
                }}
              >
                {item.actionLabel}
              </Button>
            </div>
          </NotificationDrawerListItemBody>
        </NotificationDrawerListItem>
      ))}
    </NotificationDrawerList>
  )

  const panel =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <>
            <button
              type="button"
              className="osac-notification-center__backdrop"
              style={{ top: panelTop }}
              aria-label="Close notifications"
              onClick={() => handleOpenChange(false)}
            />
            <aside
              className="osac-notification-center__panel"
              style={{ top: panelTop }}
              role="dialog"
              aria-modal="true"
              aria-label="Notifications"
            >
              <NotificationDrawer className="osac-notification-center__drawer">
                <NotificationDrawerHeader
                  title="Notifications"
                  onClose={() => handleOpenChange(false)}
                >
                  {onNavigate ? (
                    <Button
                      variant="link"
                      isInline
                      onClick={() => {
                        handleOpenChange(false)
                        onNavigate(notificationsPageForPersona(persona))
                      }}
                    >
                      Configure notifications
                    </Button>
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
