import { beforeEach, describe, expect, it } from 'vitest'
import {
  createPlatformAnnouncement,
  deletePlatformAnnouncement,
  listPlatformAnnouncements,
  resetPlatformAnnouncementsStore,
} from './platformAnnouncements'

describe('platform announcements', () => {
  beforeEach(() => {
    resetPlatformAnnouncementsStore()
  })

  it('seeds demo platform broadcasts', () => {
    const items = listPlatformAnnouncements()
    expect(items.length).toBeGreaterThanOrEqual(4)
    expect(items.some((item) => /maintenance/i.test(item.title))).toBe(true)
    expect(items.some((item) => /TLS|certificate/i.test(item.title))).toBe(true)
    expect(items.some((item) => /storage/i.test(item.title))).toBe(true)
  })

  it('prepends a new broadcast', () => {
    const created = createPlatformAnnouncement({
      title: 'Emergency patch window',
      body: 'Control plane restart in 30 minutes.',
      severity: 'critical',
    })
    const items = listPlatformAnnouncements()
    expect(items[0]?.id).toBe(created.id)
    expect(items[0]?.severity).toBe('critical')
    expect(items[0]?.title).toBe('Emergency patch window')
  })

  it('deletes a broadcast', () => {
    const created = createPlatformAnnouncement({
      title: 'Delete me',
      body: 'Temporary notice.',
      severity: 'info',
    })
    expect(deletePlatformAnnouncement(created.id)).toBe(true)
    expect(listPlatformAnnouncements().some((item) => item.id === created.id)).toBe(false)
  })
})
