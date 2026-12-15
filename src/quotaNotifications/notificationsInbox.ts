/**
 * In-console notification inbox — shared list for the masthead drawer and
 * Notifications → Inbox tab. Local prototype only.
 */

import {
  DEMO_NOTIFICATIONS,
  type DemoNotification,
  type NotificationPersona,
  type NotificationSeverity,
} from './demoData'
import { listPlatformAnnouncements } from './platformAnnouncements'

export type InboxReadStatusFilter = 'all' | 'unread' | 'read'
/** Toolbar severity filter — Info includes success events in the prototype. */
export type InboxSeverityFilter = 'all' | 'critical' | 'warning' | 'info'

export function notificationsNavForPersona(persona: NotificationPersona): string {
  switch (persona) {
    case 'provider-admin':
    case 'tenant-admin':
      return 'administration-notifications'
    case 'tenant-user':
      return 'notifications'
  }
}

export function isNotificationsWorkspaceNav(navId: string): boolean {
  return navId === 'administration-notifications' || navId === 'notifications'
}

function announcementsAsInboxItems(
  persona: Exclude<NotificationPersona, 'provider-admin'>,
): DemoNotification[] {
  const navTarget = notificationsNavForPersona(persona)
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

/** Sanitize drawer / related-resource deep links per persona. */
export function sanitizeNotificationNavTarget(
  persona: NotificationPersona,
  navTarget: string,
): string {
  const trimmed = navTarget.trim()
  if (!trimmed || trimmed === 'overview') {
    return notificationsNavForPersona(persona)
  }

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

export function listInboxNotifications(persona: NotificationPersona): DemoNotification[] {
  const personaItems = DEMO_NOTIFICATIONS.filter((item) => item.persona === persona).map(
    (item) => ({
      ...item,
      navTarget: sanitizeNotificationNavTarget(persona, item.navTarget),
    }),
  )

  if (persona === 'provider-admin') {
    return personaItems
  }

  return [...personaItems, ...announcementsAsInboxItems(persona)]
}

export function getInboxNotification(
  persona: NotificationPersona,
  notificationId: string,
): DemoNotification | null {
  return listInboxNotifications(persona).find((item) => item.id === notificationId) ?? null
}

export function inboxSeverityLabel(severity: NotificationSeverity): string {
  switch (severity) {
    case 'critical':
      return 'Critical'
    case 'warning':
      return 'Warning'
    case 'success':
      return 'Success'
    default:
      return 'Info'
  }
}

export function inboxSeverityLabelColor(
  severity: NotificationSeverity,
): 'red' | 'orange' | 'green' | 'blue' {
  switch (severity) {
    case 'critical':
      return 'red'
    case 'warning':
      return 'orange'
    case 'success':
      return 'green'
    default:
      return 'blue'
  }
}

export function filterInboxNotifications(
  items: readonly DemoNotification[],
  options: {
    status: InboxReadStatusFilter
    severity: InboxSeverityFilter
    search: string
  },
): DemoNotification[] {
  const query = options.search.trim().toLowerCase()
  return items.filter((item) => {
    if (options.status === 'unread' && !item.unread) {
      return false
    }
    if (options.status === 'read' && item.unread) {
      return false
    }
    if (options.severity !== 'all') {
      const matchesSeverity =
        options.severity === 'info'
          ? item.severity === 'info' || item.severity === 'success'
          : item.severity === options.severity
      if (!matchesSeverity) {
        return false
      }
    }
    if (!query) {
      return true
    }
    return (
      item.title.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query)
    )
  })
}
