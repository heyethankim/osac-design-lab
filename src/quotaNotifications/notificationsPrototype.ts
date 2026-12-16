/**
 * Conceptual prototype: self-service notification subscriptions
 * (email / webhook / Slack-via-webhook). Local only — not a real backend.
 */

import {
  DEMO_FRAUD_DETECTION_PROJECT_NAME,
  DEMO_TENANT_PROJECT_NAME,
  DEMO_TENANT_ROOT_PROJECT_NAME,
  isTenantRootProject,
} from '../tenantAdmin/projects'
import { getTenantProjects } from '../tenantAdmin/storage'

export type NotificationChannel = 'email' | 'webhook' | 'slack'

export type EventTriggerId =
  | 'vm.provisioned'
  | 'vm.updated'
  | 'vm.deleted'
  | 'vm.failed'
  | 'cluster.ready'
  | 'cluster.state_changed'
  | 'cluster.failed'
  | 'quota.threshold_warning'
  | 'quota.exceeded'
  | 'system.health_alert'
  | 'tenant.onboarding_failed'
  | 'quota.increase_requested'
  | 'capacity.pool_warning'

export type EventTopic = {
  id: EventTriggerId
  title: string
  description: string
}

export type EventTopicGroup = {
  id: string
  label: string
  topics: readonly EventTopic[]
}

/** Canonical event catalog — wizard, review, detail, and hub share these titles. */
export const EVENT_TOPIC_GROUPS: readonly EventTopicGroup[] = [
  {
    id: 'compute',
    label: 'Virtual machines',
    topics: [
      {
        id: 'vm.provisioned',
        title: 'Ready to use',
        description: 'A VM finished provisioning.',
      },
      {
        id: 'vm.failed',
        title: 'Failed',
        description: 'Provisioning or a VM action failed.',
      },
      {
        id: 'vm.updated',
        title: 'Changed',
        description: 'A VM was updated.',
      },
      {
        id: 'vm.deleted',
        title: 'Deleted',
        description: 'A VM was removed.',
      },
    ],
  },
  {
    id: 'clusters',
    label: 'Clusters',
    topics: [
      {
        id: 'cluster.ready',
        title: 'Ready to use',
        description: 'A cluster finished provisioning.',
      },
      {
        id: 'cluster.failed',
        title: 'Failed',
        description: 'Cluster provisioning or health failed.',
      },
      {
        id: 'cluster.state_changed',
        title: 'State changed',
        description: 'A cluster moved between states.',
      },
    ],
  },
  {
    id: 'quotas',
    label: 'Quota & health',
    topics: [
      {
        id: 'quota.threshold_warning',
        title: 'Approaching limit',
        description: 'Usage is nearing a quota threshold.',
      },
      {
        id: 'quota.exceeded',
        title: 'Over limit',
        description: 'A quota was exceeded.',
      },
      {
        id: 'system.health_alert',
        title: 'Health alert',
        description: 'Platform health needs attention.',
      },
    ],
  },
]

/** Platform-level events available to Cloud Provider Admin notification rules. */
export const PLATFORM_EVENT_TOPIC_GROUPS: readonly EventTopicGroup[] = [
  {
    id: 'platform',
    label: 'Platform monitoring',
    topics: [
      {
        id: 'tenant.onboarding_failed',
        title: 'Tenant onboarding failed',
        description: 'An organization failed to complete onboarding.',
      },
      {
        id: 'quota.increase_requested',
        title: 'Quota increase requested',
        description: 'A tenant requested additional quota.',
      },
      {
        id: 'capacity.pool_warning',
        title: 'Capacity pool warning',
        description: 'A cluster capacity pool is above 90% utilization.',
      },
      {
        id: 'system.health_alert',
        title: 'Health alert',
        description: 'Platform health needs attention.',
      },
    ],
  },
]

export type EventTriggerGroup = {
  id: string
  label: string
  events: ReadonlyArray<{ id: EventTriggerId; label: string }>
}

export const EVENT_TRIGGER_GROUPS: readonly EventTriggerGroup[] = EVENT_TOPIC_GROUPS.map(
  (group) => ({
    id: group.id,
    label: group.label,
    events: group.topics.map((topic) => ({ id: topic.id, label: topic.title })),
  }),
)

export const EVENT_TRIGGER_LABELS: Record<EventTriggerId, string> = Object.fromEntries(
  [...EVENT_TOPIC_GROUPS, ...PLATFORM_EVENT_TOPIC_GROUPS].flatMap((group) =>
    group.topics.map((topic) => [topic.id, topic.title]),
  ),
) as Record<EventTriggerId, string>

/** Selected events grouped under catalog sections (tenant or platform). */
export function groupSelectedEvents(
  eventIds: readonly EventTriggerId[],
): Array<{ id: string; label: string; topics: EventTopic[] }> {
  const selected = new Set(eventIds)
  const groups = [...EVENT_TOPIC_GROUPS, ...PLATFORM_EVENT_TOPIC_GROUPS]
  const seen = new Set<string>()
  return groups
    .filter((group) => {
      if (seen.has(group.id)) {
        return false
      }
      seen.add(group.id)
      return true
    })
    .map((group) => ({
      id: group.id,
      label: group.label,
      topics: group.topics.filter((topic) => selected.has(topic.id)),
    }))
    .filter((group) => group.topics.length > 0)
}

/** High-frequency events that warrant an anti-fatigue note. */
export const HIGH_FREQUENCY_EVENTS: ReadonlySet<EventTriggerId> = new Set([
  'vm.updated',
  'cluster.state_changed',
])

export type SubscriptionScope =
  | 'platform'
  | 'tenant'
  | 'project'
  | 'resources_i_created'
  | 'all_team_resources'

export type SubscriptionOwner = 'provider-admin' | 'tenant-admin' | 'tenant-user'

export type SubscriptionScopeChoice = {
  id: SubscriptionScope
  label: string
  description: string
}

/** Scope choices by persona. Provider Admin v1 is platform-wide only (no per-creator scope). */
export function subscriptionScopeChoicesFor(
  owner: SubscriptionOwner,
): readonly SubscriptionScopeChoice[] {
  if (owner === 'provider-admin') {
    return [
      {
        id: 'platform',
        label: 'Entire platform',
        description: 'Platform and tenant lifecycle events delivered to this rule’s destination.',
      },
    ]
  }

  if (owner === 'tenant-admin') {
    return [
      {
        id: 'tenant',
        label: 'Entire tenant',
        description: 'All projects and resources in this tenant.',
      },
      {
        id: 'project',
        label: 'Specific projects',
        description: 'Limit alerts to one or more projects.',
      },
    ]
  }

  return [
    {
      id: 'resources_i_created',
      label: 'Resources I created',
      description: 'Only workloads you launched.',
    },
    {
      id: 'all_team_resources',
      label: 'All team resources',
      description: 'Anything in projects you can access.',
    },
  ]
}

export function eventTopicGroupsFor(owner: SubscriptionOwner): readonly EventTopicGroup[] {
  return owner === 'provider-admin' ? PLATFORM_EVENT_TOPIC_GROUPS : EVENT_TOPIC_GROUPS
}

export type NotificationSubscription = {
  id: string
  name: string
  channel: NotificationChannel
  /** Email address or webhook/Slack URL. */
  target: string
  /** Optional auth header / signing secret for webhook & Slack. */
  secret?: string
  events: EventTriggerId[]
  scope: SubscriptionScope
  /** Project names when scope is project (one or more). */
  projectNames?: string[]
  enabled: boolean
  owner: SubscriptionOwner
  createdAt: string
}

export type CreateSubscriptionInput = {
  name: string
  channel: NotificationChannel
  target: string
  secret?: string
  events: EventTriggerId[]
  scope: SubscriptionScope
  projectNames?: string[]
  owner: SubscriptionOwner
}

export type DeliveryAttempt = {
  id: string
  channel: NotificationChannel
  target: string
  event: EventTriggerId
  status: 'delivered' | 'failed'
  detail: string
  at: string
}

const SUBS_KEY = 'osac.notifications.subscriptions.v11'

/** Demo tenant used by the Notifications hub/wizard project picker. */
export const NOTIFICATIONS_DEMO_TENANT_SLUG = 'northsummit'

/** In-memory fallback when `localStorage` is unavailable (Node tests). */
const memoryStore = new Map<string, string>()

function storageGet(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key)
    }
  } catch {
    /* ignore */
  }
  return memoryStore.get(key) ?? null
}

function storageSet(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value)
      return
    }
  } catch {
    /* ignore */
  }
  memoryStore.set(key, value)
}

function storageClearKey(key: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key)
    }
  } catch {
    /* ignore */
  }
  memoryStore.delete(key)
}

/** Test helper: reset prototype subscription store. */
export function resetNotificationSubscriptionsStore(): void {
  storageClearKey(SUBS_KEY)
}

const DEMO_SUBSCRIPTIONS: NotificationSubscription[] = [
  {
    id: 'sub-platform-capacity',
    name: 'platform-capacity-alerts',
    channel: 'email',
    target: 'ops@cloud-provider.example',
    events: ['capacity.pool_warning', 'quota.increase_requested', 'tenant.onboarding_failed'],
    scope: 'platform',
    enabled: true,
    owner: 'provider-admin',
    createdAt: '2026-11-19T16:00:00Z',
  },
  {
    id: 'sub-platform-health-webhook',
    name: 'platform-health-pager',
    channel: 'webhook',
    target: 'https://events.pagerduty.example/v2/enqueue/osac-platform',
    secret: 'pd-signing-••••••••',
    events: ['system.health_alert', 'capacity.pool_warning'],
    scope: 'platform',
    enabled: true,
    owner: 'provider-admin',
    createdAt: '2026-11-24T10:15:00Z',
  },
  {
    id: 'sub-platform-onboarding-slack',
    name: 'tenant-lifecycle-slack',
    channel: 'slack',
    target: 'https://hooks.slack.com/services/T000/B001/XXXX',
    events: ['tenant.onboarding_failed', 'quota.increase_requested'],
    scope: 'platform',
    enabled: true,
    owner: 'provider-admin',
    createdAt: '2026-12-02T13:40:00Z',
  },
  {
    id: 'sub-prod-cluster',
    name: 'prod-cluster-alerts',
    channel: 'slack',
    target: 'https://hooks.slack.com/services/T000/B000/XXXX',
    events: ['cluster.failed', 'cluster.state_changed', 'system.health_alert'],
    scope: 'tenant',
    enabled: true,
    owner: 'tenant-admin',
    createdAt: '2026-11-20T14:00:00Z',
  },
  {
    id: 'sub-quota-email',
    name: 'quota-warnings-team',
    channel: 'email',
    target: 'team@northsummitbank.com',
    events: ['quota.threshold_warning', 'quota.exceeded'],
    scope: 'project',
    projectNames: [DEMO_TENANT_PROJECT_NAME, DEMO_FRAUD_DETECTION_PROJECT_NAME],
    enabled: true,
    owner: 'tenant-admin',
    createdAt: '2026-11-21T09:30:00Z',
  },
  {
    id: 'sub-my-vms',
    name: 'my-vm-ready-failed',
    channel: 'email',
    target: 'cmorgan@northsummitbank.com',
    events: ['vm.provisioned', 'vm.failed'],
    scope: 'tenant',
    enabled: true,
    owner: 'tenant-admin',
    createdAt: '2026-11-22T11:00:00Z',
  },
]

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = storageGet(key)
    if (!raw) {
      return fallback
    }
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  storageSet(key, JSON.stringify(value))
}

export function listSubscriptions(owner?: SubscriptionOwner): NotificationSubscription[] {
  const stored = readJson<NotificationSubscription[] | null>(SUBS_KEY, null)
  const all = stored ?? (() => {
    writeJson(SUBS_KEY, DEMO_SUBSCRIPTIONS)
    return [...DEMO_SUBSCRIPTIONS]
  })()
  return owner ? all.filter((item) => item.owner === owner) : all
}

export function getSubscription(id: string): NotificationSubscription | null {
  return listSubscriptions().find((item) => item.id === id) ?? null
}

export function createSubscription(input: CreateSubscriptionInput): NotificationSubscription {
  const next: NotificationSubscription = {
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    channel: input.channel,
    target: input.target.trim(),
    secret: input.secret?.trim() || undefined,
    events: input.events,
    scope: input.scope,
    projectNames:
      input.projectNames?.map((name) => name.trim()).filter(Boolean) || undefined,
    enabled: true,
    owner: input.owner,
    createdAt: new Date().toISOString(),
  }
  writeJson(SUBS_KEY, [...listSubscriptions(), next])
  return next
}

export function updateSubscription(
  id: string,
  patch: Partial<
    Pick<
      NotificationSubscription,
      'enabled' | 'name' | 'channel' | 'target' | 'secret' | 'events' | 'scope' | 'projectNames'
    >
  >,
): NotificationSubscription | null {
  const all = listSubscriptions()
  const index = all.findIndex((item) => item.id === id)
  if (index < 0) {
    return null
  }
  const updated = { ...all[index], ...patch }
  const next = [...all]
  next[index] = updated
  writeJson(SUBS_KEY, next)
  return updated
}

export function unsubscribe(subscriptionId: string): boolean {
  const all = listSubscriptions()
  const next = all.filter((item) => item.id !== subscriptionId)
  if (next.length === all.length) {
    return false
  }
  writeJson(SUBS_KEY, next)
  return true
}

export function channelLabel(channel: NotificationChannel): string {
  switch (channel) {
    case 'email':
      return 'Email'
    case 'webhook':
      return 'Webhook'
    case 'slack':
      return 'Slack'
  }
}

export type NotificationChannelFilter = 'all' | NotificationChannel
export type NotificationStatusFilter = 'all' | 'active' | 'inactive'
export type NotificationEventFilter = 'all' | EventTriggerId

export function channelFilterLabel(channel: NotificationChannelFilter): string {
  return channel === 'all' ? 'All channels' : channelLabel(channel)
}

export function statusFilterLabel(status: NotificationStatusFilter): string {
  switch (status) {
    case 'all':
      return 'All statuses'
    case 'active':
      return 'Active'
    case 'inactive':
      return 'Inactive'
  }
}

export function eventFilterLabel(event: NotificationEventFilter): string {
  return event === 'all' ? 'All events' : EVENT_TRIGGER_LABELS[event]
}

/** Distinct event options for the Rules table filter (stable label order). */
export function notificationEventFilterOptions(): Array<{
  value: NotificationEventFilter
  label: string
}> {
  const seen = new Set<EventTriggerId>()
  const options: Array<{ value: NotificationEventFilter; label: string }> = [
    { value: 'all', label: 'All events' },
  ]
  for (const group of [...EVENT_TOPIC_GROUPS, ...PLATFORM_EVENT_TOPIC_GROUPS]) {
    for (const topic of group.topics) {
      if (seen.has(topic.id)) {
        continue
      }
      seen.add(topic.id)
      options.push({ value: topic.id, label: topic.title })
    }
  }
  return options
}

export function buildNotificationFilterParts(
  searchValue: string,
  selectedChannel: NotificationChannelFilter = 'all',
  selectedStatus: NotificationStatusFilter = 'all',
  selectedEvent: NotificationEventFilter = 'all',
): string[] {
  const parts: string[] = []

  if (selectedChannel !== 'all') {
    parts.push(`channel: ${channelLabel(selectedChannel)}`)
  }

  if (selectedEvent !== 'all') {
    parts.push(`event: ${eventFilterLabel(selectedEvent)}`)
  }

  if (selectedStatus !== 'all') {
    parts.push(`status: ${statusFilterLabel(selectedStatus)}`)
  }

  if (searchValue.trim()) {
    parts.push(`search: "${searchValue.trim()}"`)
  }

  return parts
}

export function filterSubscriptions(
  subscriptions: NotificationSubscription[],
  searchValue: string,
  selectedChannel: NotificationChannelFilter = 'all',
  selectedStatus: NotificationStatusFilter = 'all',
  selectedEvent: NotificationEventFilter = 'all',
): NotificationSubscription[] {
  const query = searchValue.trim().toLowerCase()

  return subscriptions.filter((subscription) => {
    if (selectedChannel !== 'all' && subscription.channel !== selectedChannel) {
      return false
    }

    if (selectedEvent !== 'all' && !subscription.events.includes(selectedEvent)) {
      return false
    }

    if (selectedStatus === 'active' && !subscription.enabled) {
      return false
    }

    if (selectedStatus === 'inactive' && subscription.enabled) {
      return false
    }

    if (!query) {
      return true
    }

    return (
      subscription.name.toLowerCase().includes(query) ||
      subscription.target.toLowerCase().includes(query) ||
      channelLabel(subscription.channel).toLowerCase().includes(query) ||
      scopeLabel(subscription.scope, subscription.projectNames).toLowerCase().includes(query) ||
      subscription.events.some((event) =>
        EVENT_TRIGGER_LABELS[event].toLowerCase().includes(query),
      )
    )
  })
}

/** Project names from the tenant Projects page (excludes the Root workspace). */
export function listNotificationProjectOptions(
  tenantSlug: string = NOTIFICATIONS_DEMO_TENANT_SLUG,
): string[] {
  return getTenantProjects(tenantSlug)
    .filter(
      (project) =>
        !isTenantRootProject(project) && project.name !== DEMO_TENANT_ROOT_PROJECT_NAME,
    )
    .map((project) => project.name)
    .sort((left, right) => left.localeCompare(right))
}

export function scopeLabel(scope: SubscriptionScope, projectNames?: string[]): string {
  switch (scope) {
    case 'platform':
      return 'Entire platform'
    case 'tenant':
      return 'Entire tenant'
    case 'project': {
      const names = projectNames?.filter(Boolean) ?? []
      if (names.length === 0) {
        return 'Specific projects'
      }
      if (names.length === 1) {
        return `Project: ${names[0]}`
      }
      if (names.length === 2) {
        return `Projects: ${names.join(', ')}`
      }
      return `Projects: ${names[0]} +${names.length - 1}`
    }
    case 'resources_i_created':
      return 'Only resources I created'
    case 'all_team_resources':
      return 'All team resources'
  }
}

export function sendTestNotification(input: {
  channel: NotificationChannel
  target: string
}): DeliveryAttempt {
  const target = input.target.trim()
  const at = new Date().toISOString()
  if (!target) {
    return {
      id: `test-${Date.now()}`,
      channel: input.channel,
      target: '',
      event: 'vm.provisioned',
      status: 'failed',
      detail: 'Enter a destination before sending a test.',
      at,
    }
  }
  return {
    id: `test-${Date.now()}`,
    channel: input.channel,
    target,
    event: 'vm.provisioned',
    status: 'delivered',
    detail:
      input.channel === 'email'
        ? `Test email accepted for ${target}`
        : `Test ${channelLabel(input.channel)} POST 202 Accepted → ${target}`,
    at,
  }
}

/** One-off subscription helper (Tenant Admin managed rules only in v1). */
export function createLaunchOptInSubscription(options: {
  email: string
  resourceName: string
  resourceKind: 'virtual-machine' | 'cluster'
}): NotificationSubscription {
  const isCluster = options.resourceKind === 'cluster'
  const slug = options.resourceName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  const name = `${slug || (isCluster ? 'cluster' : 'vm')}-ready-failed`
  return createSubscription({
    name,
    channel: 'email',
    target: options.email,
    events: isCluster ? ['cluster.ready', 'cluster.failed'] : ['vm.provisioned', 'vm.failed'],
    scope: 'tenant',
    owner: 'tenant-admin',
  })
}

export const NOTIFICATION_API_ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/v1/notifications/subscriptions',
    summary: 'List subscriptions',
  },
  {
    method: 'POST',
    path: '/api/v1/notifications/subscriptions',
    summary: 'Create subscription (subscribe)',
  },
  {
    method: 'DELETE',
    path: '/api/v1/notifications/subscriptions/{id}',
    summary: 'Delete subscription (unsubscribe)',
  },
] as const
