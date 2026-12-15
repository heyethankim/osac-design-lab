/**
 * Alerts detail presentation — UI-owned category mapping and optional
 * related-resource resolution. Unknown event types fall back to System event.
 */

import type { DemoNotification } from './demoData'
import { isNotificationsWorkspaceNav } from './notificationsInbox'

export type InboxCategoryLabel =
  | 'Cluster'
  | 'Virtual machines'
  | 'Bare metal'
  | 'Networking'
  | 'Quota'
  | 'Catalog'
  | 'Tenants'
  | 'Project'
  | 'System event'

/** Kind label shown before the link name (matches drawer deep-link targets). */
export type InboxRelatedResourceKind =
  | 'Cluster'
  | 'Compute instance'
  | 'Bare-metal instance'
  | 'Subnet'
  | 'Virtual network'
  | 'External IP'
  | 'Quota'
  | 'Catalog'
  | 'Tenant'
  | 'Project'

export type InboxRelatedResource = {
  kind?: InboxRelatedResourceKind
  /** Display name for the link (resource id / friendly name when known). */
  name: string
  /** Prefer this for the clickable text when set — matches the drawer action. */
  actionLabel: string
}

function titleSuggestsQuota(notification: DemoNotification): boolean {
  return /quota|limit|gpu|h100|a100|capacity|vcpu|fully allocated/i.test(
    `${notification.title} ${notification.description} ${notification.detail ?? ''}`,
  )
}

/**
 * Derive category from nav target / copy. Keep raw backend event strings out of
 * the chrome; unknown types → System event.
 */
export function resolveInboxCategoryLabel(
  notification: DemoNotification,
): InboxCategoryLabel {
  const nav = notification.navTarget

  if (notification.quotaFocus || nav === 'administration-quotas' || nav === 'quotas') {
    return 'Quota'
  }
  if (nav === 'services-clusters') {
    return 'Cluster'
  }
  if (nav === 'services-virtual-machines') {
    return 'Virtual machines'
  }
  if (nav === 'services-bare-metal' || nav.startsWith('services-bare-metal')) {
    return 'Bare metal'
  }
  if (
    nav.includes('subnet') ||
    nav.includes('virtual-network') ||
    nav.includes('external-ip') ||
    nav === 'networking'
  ) {
    return 'Networking'
  }
  if (nav === 'catalog') {
    return 'Catalog'
  }
  if (nav === 'administration-organizations') {
    return 'Tenants'
  }
  if (nav === 'projects-teams') {
    return titleSuggestsQuota(notification) ? 'Quota' : 'Project'
  }
  if (titleSuggestsQuota(notification)) {
    return 'Quota'
  }
  if (isNotificationsWorkspaceNav(nav)) {
    return 'System event'
  }

  return 'System event'
}

function stripActionVerb(actionLabel: string): string {
  return actionLabel.replace(/^(open|view|go to)\s+/i, '').trim() || actionLabel
}

/** Pull a likely resource name from title copy when present. */
function guessResourceName(notification: DemoNotification): string | null {
  const titled =
    notification.title.match(
      /\b((?:payments|prod|ml|edge)[\w.-]*|[\w-]+-(?:ocp|api|01|vm))\b/i,
    )?.[1] ?? null
  if (titled) {
    return titled
  }
  return null
}

function related(
  notification: DemoNotification,
  kind: InboxRelatedResourceKind | undefined,
  name: string,
): InboxRelatedResource {
  return { kind, name, actionLabel: notification.actionLabel }
}

/**
 * Same deep-link the masthead drawer exposes via `actionLabel`.
 * Omit only when the target is just the Notifications page (no useful resource).
 */
export function resolveInboxRelatedResource(
  notification: DemoNotification,
): InboxRelatedResource | null {
  const nav = notification.navTarget
  if (isNotificationsWorkspaceNav(nav)) {
    return null
  }

  const fallbackName = stripActionVerb(notification.actionLabel)
  const guessed = guessResourceName(notification)

  if (nav === 'services-clusters') {
    return related(notification, 'Cluster', guessed ?? fallbackName)
  }
  if (nav === 'services-virtual-machines') {
    return related(notification, 'Compute instance', guessed ?? fallbackName)
  }
  if (nav === 'services-bare-metal' || nav.startsWith('services-bare-metal')) {
    return related(notification, 'Bare-metal instance', guessed ?? fallbackName)
  }
  if (nav.includes('subnet')) {
    return related(notification, 'Subnet', guessed ?? fallbackName)
  }
  if (nav.includes('virtual-network')) {
    return related(notification, 'Virtual network', guessed ?? fallbackName)
  }
  if (nav.includes('external-ip')) {
    return related(notification, 'External IP', guessed ?? fallbackName)
  }
  if (notification.quotaFocus === 'platform-gpu') {
    return related(notification, 'Quota', 'Platform GPU capacity')
  }
  if (nav === 'administration-quotas' || nav === 'quotas') {
    return related(
      notification,
      'Quota',
      notification.persona === 'provider-admin'
        ? 'Platform capacity'
        : notification.persona === 'tenant-user'
          ? 'Project usage'
          : 'Tenant allocation',
    )
  }
  if (nav === 'catalog') {
    return related(notification, 'Catalog', guessed ?? fallbackName)
  }
  if (nav === 'administration-organizations') {
    return related(notification, 'Tenant', guessed ?? fallbackName)
  }
  if (nav === 'projects-teams') {
    return related(notification, 'Project', guessed ?? fallbackName)
  }

  // Any other drawer deep-link — keep the same action label the drawer shows.
  return related(notification, undefined, fallbackName)
}

/** Full message for Alerts detail — prefers `detail`, falls back to short summary. */
export function inboxMessageBody(notification: DemoNotification): string | null {
  const body = (notification.detail ?? notification.description)?.trim() ?? ''
  return body.length > 0 ? body : null
}
