/**
 * In-console notification inbox — shared list for the masthead drawer and
 * Notifications → Alerts tab. Local prototype only.
 *
 * Read / unread / dismiss state is shared (localStorage) so the drawer and
 * full-page Alerts table stay in sync per persona.
 */

import {
  DEMO_NOTIFICATIONS,
  type DemoNotification,
  type NotificationPersona,
  type NotificationSeverity,
} from './demoData'
import { storageGet, storageSet } from './demoStorage'
import { listPlatformAnnouncements } from './platformAnnouncements'

export const INBOX_STATE_CHANGED_EVENT = 'osac-inbox-changed'

function readKey(persona: NotificationPersona): string {
  return `osac.inbox.read.${persona}.v1`
}

function unreadKey(persona: NotificationPersona): string {
  return `osac.inbox.unread.${persona}.v1`
}

function dismissedKey(persona: NotificationPersona): string {
  return `osac.inbox.dismissed.${persona}.v1`
}

function readIdSet(key: string): Set<string> {
  try {
    const raw = storageGet(key)
    if (!raw) {
      return new Set()
    }
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((id): id is string => typeof id === 'string'))
    }
  } catch {
    /* ignore */
  }
  return new Set()
}

function writeIdSet(key: string, ids: Set<string>, persona: NotificationPersona): void {
  storageSet(key, JSON.stringify([...ids]))
  window.dispatchEvent(
    new CustomEvent(INBOX_STATE_CHANGED_EVENT, { detail: { persona } }),
  )
}

/** Active inbox: All / Unread / Read. Dismissed is a separate recoverable view. */
export type InboxReadStatusFilter = 'all' | 'unread' | 'read' | 'dismissed'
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
    description: announcement.summary,
    detail: announcement.body,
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

function applyInboxReadState(
  persona: NotificationPersona,
  items: readonly DemoNotification[],
): DemoNotification[] {
  const readIds = readIdSet(readKey(persona))
  const unreadIds = readIdSet(unreadKey(persona))
  return items.map((item) => {
    if (unreadIds.has(item.id)) {
      return { ...item, unread: true }
    }
    if (readIds.has(item.id)) {
      return { ...item, unread: false }
    }
    return item
  })
}

export function isInboxNotificationDismissed(
  persona: NotificationPersona,
  notificationId: string,
): boolean {
  return readIdSet(dismissedKey(persona)).has(notificationId)
}

/** Active inbox (excludes dismissed) for drawer + Alerts default view. */
export function listSyncedInboxNotifications(
  persona: NotificationPersona,
): DemoNotification[] {
  const dismissedIds = readIdSet(dismissedKey(persona))
  return applyInboxReadState(
    persona,
    listInboxNotifications(persona).filter((item) => !dismissedIds.has(item.id)),
  )
}

/** Dismissed alerts — recoverable via Restore on the Alerts tab. */
export function listDismissedInboxNotifications(
  persona: NotificationPersona,
): DemoNotification[] {
  const dismissedIds = readIdSet(dismissedKey(persona))
  return applyInboxReadState(
    persona,
    listInboxNotifications(persona).filter((item) => dismissedIds.has(item.id)),
  )
}

/** Resolve one alert with read state, including dismissed (for detail deep-links). */
export function getSyncedInboxNotification(
  persona: NotificationPersona,
  notificationId: string,
): DemoNotification | null {
  const base = getInboxNotification(persona, notificationId)
  if (!base) {
    return null
  }
  return applyInboxReadState(persona, [base])[0] ?? null
}

export function markInboxNotificationsRead(
  persona: NotificationPersona,
  notificationIds: readonly string[],
): void {
  if (notificationIds.length === 0) {
    return
  }
  const readIds = readIdSet(readKey(persona))
  const unreadIds = readIdSet(unreadKey(persona))
  let changed = false
  for (const id of notificationIds) {
    if (!readIds.has(id)) {
      readIds.add(id)
      changed = true
    }
    if (unreadIds.delete(id)) {
      changed = true
    }
  }
  if (!changed) {
    return
  }
  storageSet(readKey(persona), JSON.stringify([...readIds]))
  storageSet(unreadKey(persona), JSON.stringify([...unreadIds]))
  window.dispatchEvent(
    new CustomEvent(INBOX_STATE_CHANGED_EVENT, { detail: { persona } }),
  )
}

export function markInboxNotificationUnread(
  persona: NotificationPersona,
  notificationId: string,
): void {
  const readIds = readIdSet(readKey(persona))
  const unreadIds = readIdSet(unreadKey(persona))
  const removed = readIds.delete(notificationId)
  const added = !unreadIds.has(notificationId)
  if (added) {
    unreadIds.add(notificationId)
  }
  if (!removed && !added) {
    return
  }
  storageSet(readKey(persona), JSON.stringify([...readIds]))
  storageSet(unreadKey(persona), JSON.stringify([...unreadIds]))
  window.dispatchEvent(
    new CustomEvent(INBOX_STATE_CHANGED_EVENT, { detail: { persona } }),
  )
}

export function dismissInboxNotifications(
  persona: NotificationPersona,
  notificationIds: readonly string[],
): void {
  if (notificationIds.length === 0) {
    return
  }
  const dismissedIds = readIdSet(dismissedKey(persona))
  let changed = false
  for (const id of notificationIds) {
    if (!dismissedIds.has(id)) {
      dismissedIds.add(id)
      changed = true
    }
  }
  if (!changed) {
    return
  }
  writeIdSet(dismissedKey(persona), dismissedIds, persona)
}

/** Return dismissed alerts to the active inbox (drawer + Alerts). */
export function restoreInboxNotifications(
  persona: NotificationPersona,
  notificationIds: readonly string[],
): void {
  if (notificationIds.length === 0) {
    return
  }
  const dismissedIds = readIdSet(dismissedKey(persona))
  let changed = false
  for (const id of notificationIds) {
    if (dismissedIds.delete(id)) {
      changed = true
    }
  }
  if (!changed) {
    return
  }
  writeIdSet(dismissedKey(persona), dismissedIds, persona)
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
    // `dismissed` is handled by swapping the source list in the hub.
    if (options.status === 'unread' && !item.unread) {
      return false
    }
    if (options.status === 'read' && item.unread) {
      return false
    }
    if (options.status === 'dismissed') {
      /* source list is already dismissed-only */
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
      item.description.toLowerCase().includes(query) ||
      (item.detail?.toLowerCase().includes(query) ?? false)
    )
  })
}
