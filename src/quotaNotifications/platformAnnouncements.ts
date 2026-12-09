/**
 * Provider Admin platform announcements — broadcast maintenance / system alerts
 * into Tenant Admin and Tenant User in-console inboxes (not the PA drawer).
 */

import { storageClearKey, storageGet, storageSet } from './demoStorage'

export type PlatformAnnouncementSeverity = 'warning' | 'info' | 'critical'

export type PlatformAnnouncement = {
  id: string
  title: string
  body: string
  severity: PlatformAnnouncementSeverity
  createdAt: string
  /** Display timestamp for the inbox (relative-style copy for the prototype). */
  timestampLabel: string
  actor: string
}

const STORAGE_KEY = 'osac.notifications.platformAnnouncements.v1'

const DEMO_ANNOUNCEMENTS: PlatformAnnouncement[] = [
  {
    id: 'announce-maint-east',
    title: 'Scheduled maintenance — East region',
    body: 'Hypervisor maintenance window Saturday 02:00–06:00 UTC. Expect brief control-plane reconnects; workloads stay running.',
    severity: 'warning',
    createdAt: '2026-12-01T18:00:00Z',
    timestampLabel: 'Yesterday',
    actor: 'Alex Johnson',
  },
]

function readJson(): PlatformAnnouncement[] {
  try {
    const raw = storageGet(STORAGE_KEY)
    if (!raw) {
      const seed = [...DEMO_ANNOUNCEMENTS]
      storageSet(STORAGE_KEY, JSON.stringify(seed))
      return seed
    }
    return JSON.parse(raw) as PlatformAnnouncement[]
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

export function createPlatformAnnouncement(input: {
  title: string
  body: string
  severity: PlatformAnnouncementSeverity
}): PlatformAnnouncement {
  const next: PlatformAnnouncement = {
    id: `announce-${crypto.randomUUID().slice(0, 8)}`,
    title: input.title.trim(),
    body: input.body.trim(),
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
