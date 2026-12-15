/**
 * Provider Admin platform announcements — broadcast maintenance / system alerts
 * into Tenant Admin and Tenant User in-console inboxes (not the PA drawer).
 */

import { storageClearKey, storageGet, storageSet } from './demoStorage'

export type PlatformAnnouncementSeverity = 'warning' | 'info' | 'critical'

export type PlatformAnnouncement = {
  id: string
  title: string
  /** Short copy for the masthead drawer / Alerts table. */
  summary: string
  /** Full message for Alerts detail. */
  body: string
  severity: PlatformAnnouncementSeverity
  createdAt: string
  /** Display timestamp for the inbox (relative-style copy for the prototype). */
  timestampLabel: string
  actor: string
}

const STORAGE_KEY = 'osac.notifications.platformAnnouncements.v5'

const DEMO_ANNOUNCEMENTS: PlatformAnnouncement[] = [
  {
    id: 'announce-tls-rotate',
    title: 'API TLS certificate rotation tonight',
    summary: 'TLS renews tonight 23:00–23:20 UTC. Brief API reconnect possible.',
    body: 'Console and API TLS certificates renew tonight 23:00–23:20 UTC. Long-lived clients may reconnect once; workloads are unaffected. Update pinned trust stores before 22:30 UTC if needed.',
    severity: 'critical',
    createdAt: '2026-12-14T15:10:00Z',
    timestampLabel: '3 hr ago',
    actor: 'Alex Johnson',
  },
  {
    id: 'announce-storage-tier',
    title: 'New performance storage tier available',
    summary: 'performance-ssd tier is live in us-east-1 for volume create.',
    body: 'The performance-ssd block storage tier is available in us-east-1. Create new volumes from Catalog or Storage → Tiers. Existing standard volumes are unchanged.',
    severity: 'info',
    createdAt: '2026-12-13T09:20:00Z',
    timestampLabel: '1 day ago',
    actor: 'Alex Johnson',
  },
  {
    id: 'announce-maint-east',
    title: 'Scheduled maintenance — East region',
    summary: 'us-east-1 hypervisor window Saturday 02:00–06:00 UTC.',
    body: 'Hypervisor maintenance in us-east-1 Saturday 02:00–06:00 UTC. Expect brief control-plane reconnects; running workloads stay up via live migration where supported.',
    severity: 'warning',
    createdAt: '2026-12-01T18:00:00Z',
    timestampLabel: 'Yesterday',
    actor: 'Alex Johnson',
  },
  {
    id: 'announce-gpu-inventory',
    title: 'Additional H100 capacity arriving next week',
    summary: '8× H100 arriving us-east-1 next Tuesday after burn-in.',
    body: 'Eight NVIDIA H100 GPUs arrive in us-east-1 next Tuesday (ready window ~14:00–18:00 UTC). Soft allocation opens after burn-in; waitlisted increase requests are filled first.',
    severity: 'info',
    createdAt: '2026-12-10T11:00:00Z',
    timestampLabel: '5 days ago',
    actor: 'Alex Johnson',
  },
]

function normalizeAnnouncement(
  item: Partial<PlatformAnnouncement> & Pick<PlatformAnnouncement, 'id' | 'title' | 'body'>,
): PlatformAnnouncement {
  const body = item.body?.trim() ?? ''
  return {
    id: item.id,
    title: item.title,
    summary: item.summary?.trim() || summaryFromBody(body),
    body,
    severity: item.severity ?? 'info',
    createdAt: item.createdAt ?? new Date().toISOString(),
    timestampLabel: item.timestampLabel ?? 'Just now',
    actor: item.actor ?? 'Alex Johnson',
  }
}

function readJson(): PlatformAnnouncement[] {
  try {
    const raw = storageGet(STORAGE_KEY)
    if (!raw) {
      const seed = [...DEMO_ANNOUNCEMENTS]
      storageSet(STORAGE_KEY, JSON.stringify(seed))
      return seed
    }
    const parsed = JSON.parse(raw) as Array<
      Partial<PlatformAnnouncement> & Pick<PlatformAnnouncement, 'id' | 'title' | 'body'>
    >
    return parsed.map(normalizeAnnouncement)
  } catch {
    return [...DEMO_ANNOUNCEMENTS]
  }
}

function writeJson(items: PlatformAnnouncement[]): void {
  storageSet(STORAGE_KEY, JSON.stringify(items))
}

export function listPlatformAnnouncements(): PlatformAnnouncement[] {
  return readJson().slice().sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
}

function emitAnnouncementsChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('osac-announcements-changed'))
  }
}

function summaryFromBody(body: string): string {
  const trimmed = body.trim()
  const firstSentence = trimmed.match(/^[^.!?]+[.!?]?/)?.[0]?.trim() ?? trimmed
  if (firstSentence.length <= 140) {
    return firstSentence
  }
  return `${firstSentence.slice(0, 137).trimEnd()}…`
}

export function createPlatformAnnouncement(input: {
  title: string
  body: string
  severity: PlatformAnnouncementSeverity
}): PlatformAnnouncement {
  const body = input.body.trim()
  const next: PlatformAnnouncement = {
    id: `announce-${crypto.randomUUID().slice(0, 8)}`,
    title: input.title.trim(),
    summary: summaryFromBody(body),
    body,
    severity: input.severity,
    createdAt: new Date().toISOString(),
    timestampLabel: 'Just now',
    actor: 'Alex Johnson',
  }
  const all = [next, ...listPlatformAnnouncements()]
  writeJson(all)
  emitAnnouncementsChanged()
  return next
}

/** v1 broadcasts support create and delete only — no schedule, expire, or archive. */
export function deletePlatformAnnouncement(id: string): boolean {
  const current = listPlatformAnnouncements()
  const remaining = current.filter((item) => item.id !== id)
  if (remaining.length === current.length) {
    return false
  }
  writeJson(remaining)
  emitAnnouncementsChanged()
  return true
}

export function resetPlatformAnnouncementsStore(): void {
  storageClearKey(STORAGE_KEY)
}
