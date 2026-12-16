import { beforeEach, describe, expect, it } from 'vitest'
import {
  createSubscription,
  filterSubscriptions,
  listSubscriptions,
  resetNotificationSubscriptionsStore,
  sendTestNotification,
  unsubscribe,
  updateSubscription,
} from './notificationsPrototype'

describe('notification subscriptions (prototype)', () => {
  beforeEach(() => {
    resetNotificationSubscriptionsStore()
  })

  it('lists, creates, pauses, and unsubscribes tenant-admin rules', () => {
    const created = createSubscription({
      name: 'my-vm-alerts',
      channel: 'email',
      target: 'user@example.com',
      events: ['vm.provisioned', 'vm.failed'],
      scope: 'tenant',
      owner: 'tenant-admin',
    })

    expect(listSubscriptions('tenant-admin').some((item) => item.id === created.id)).toBe(true)

    updateSubscription(created.id, { enabled: false })
    expect(listSubscriptions('tenant-admin').find((item) => item.id === created.id)?.enabled).toBe(
      false,
    )

    expect(unsubscribe(created.id)).toBe(true)
    expect(listSubscriptions('tenant-admin').some((item) => item.id === created.id)).toBe(false)
  })

  it('sends a test notification to email and webhook destinations', () => {
    const email = sendTestNotification({
      channel: 'email',
      target: 'user@example.com',
    })
    expect(email.status).toBe('delivered')

    const webhook = sendTestNotification({
      channel: 'slack',
      target: 'https://hooks.slack.com/services/T/B/X',
    })
    expect(webhook.status).toBe('delivered')
    expect(webhook.detail).toMatch(/Slack/i)
  })

  it('fails test notification without a destination', () => {
    const result = sendTestNotification({ channel: 'webhook', target: '  ' })
    expect(result.status).toBe('failed')
  })

  it('filters subscriptions by channel, status, and search', () => {
    // Seed empty store so demo subscriptions do not affect assertions.
    createSubscription({
      name: 'seed-then-clear',
      channel: 'email',
      target: 'seed@example.com',
      events: ['vm.failed'],
      scope: 'tenant',
      owner: 'tenant-admin',
    })
    for (const item of listSubscriptions()) {
      unsubscribe(item.id)
    }

    createSubscription({
      name: 'email-alerts',
      channel: 'email',
      target: 'ops@example.com',
      events: ['quota.exceeded'],
      scope: 'tenant',
      owner: 'tenant-admin',
    })
    const slack = createSubscription({
      name: 'slack-alerts',
      channel: 'slack',
      target: 'https://hooks.slack.com/services/T/B/X',
      events: ['vm.failed'],
      scope: 'tenant',
      owner: 'tenant-admin',
    })
    updateSubscription(slack.id, { enabled: false })

    const all = listSubscriptions('tenant-admin')
    expect(filterSubscriptions(all, '', 'email', 'all')).toHaveLength(1)
    expect(filterSubscriptions(all, '', 'all', 'inactive')).toEqual([
      expect.objectContaining({ id: slack.id }),
    ])
    expect(filterSubscriptions(all, 'ops@', 'all', 'all')).toHaveLength(1)
    expect(filterSubscriptions(all, '', 'all', 'all', 'vm.failed')).toEqual([
      expect.objectContaining({ id: slack.id }),
    ])
  })
})
