import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Badge, Tab, Tabs, TabTitleText } from '@patternfly/react-core'
import { TenantAdminWorkspacePageHeader } from '../../components/tenant-admin/TenantAdminWorkspacePageHeader'
import { NotificationInboxDetailsPage } from '../../components/quotaNotifications/NotificationInboxDetailsPage'
import { NotificationSubscriptionDetailsPage } from '../../components/quotaNotifications/NotificationSubscriptionDetailsPage'
import { NotificationSubscriptionsHub } from '../../components/quotaNotifications/NotificationSubscriptionsHub'
import { NotificationsInboxHub } from '../../components/quotaNotifications/NotificationsInboxHub'
import type { DemoNotification } from '../../quotaNotifications/demoData'
import { listInboxNotifications } from '../../quotaNotifications/notificationsInbox'
import type { NotificationSubscription } from '../../quotaNotifications/notificationsPrototype'
import {
  getWorkspaceNotificationParam,
  syncWorkspaceNotificationParam,
} from '../../shared/workspaceNavUrl'

const PERSONA = 'tenant-user' as const

type NotificationsTabId = 'alerts' | 'rules'

type TenantUserNotificationsPageProps = {
  onNavigateRelated?: (navTarget: string) => void
}

/** Same tenant rules as Tenant Admin; view-only for v1 permissions. */
export function TenantUserNotificationsPage({
  onNavigateRelated,
}: TenantUserNotificationsPageProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const notificationParam = getWorkspaceNotificationParam(searchParams)
  const [activeTab, setActiveTab] = useState<NotificationsTabId>('alerts')
  const [selected, setSelected] = useState<NotificationSubscription | null>(null)
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(() => new Set())
  const [dismissedIds, setDismissedIds] = useState<ReadonlySet<string>>(() => new Set())
  const [announcementTick, setAnnouncementTick] = useState(0)

  useEffect(() => {
    const refresh = () => setAnnouncementTick((tick) => tick + 1)
    window.addEventListener('osac-announcements-changed', refresh)
    return () => window.removeEventListener('osac-announcements-changed', refresh)
  }, [])

  useEffect(() => {
    if (notificationParam) {
      setActiveTab('alerts')
      setReadIds((current) => new Set([...current, notificationParam]))
    }
  }, [notificationParam])

  const inboxItems = useMemo(() => {
    void announcementTick
    return listInboxNotifications(PERSONA)
      .filter((item) => !dismissedIds.has(item.id))
      .map((item) => (readIds.has(item.id) ? { ...item, unread: false } : item))
  }, [announcementTick, dismissedIds, readIds])

  const unreadCount = inboxItems.filter((item) => item.unread).length
  const selectedInbox: DemoNotification | null = notificationParam
    ? (inboxItems.find((item) => item.id === notificationParam) ?? null)
    : null

  useEffect(() => {
    if (notificationParam && !selectedInbox) {
      syncWorkspaceNotificationParam(setSearchParams, null)
    }
  }, [notificationParam, selectedInbox, setSearchParams])

  const openInboxDetails = (notification: DemoNotification) => {
    setReadIds((current) => new Set([...current, notification.id]))
    syncWorkspaceNotificationParam(setSearchParams, notification.id)
    setActiveTab('alerts')
  }

  const closeInboxDetails = () => {
    syncWorkspaceNotificationParam(setSearchParams, null)
  }

  const markInboxRead = (notificationId: string) => {
    setReadIds((current) => new Set([...current, notificationId]))
  }

  const markInboxUnread = (notificationId: string) => {
    setReadIds((current) => {
      const next = new Set(current)
      next.delete(notificationId)
      return next
    })
  }

  const dismissInbox = (notificationId: string) => {
    setDismissedIds((current) => new Set([...current, notificationId]))
    if (notificationParam === notificationId) {
      syncWorkspaceNotificationParam(setSearchParams, null)
    }
  }

  const markAllInboxRead = () => {
    setReadIds((current) => new Set([...current, ...inboxItems.map((item) => item.id)]))
  }

  if (selected) {
    return (
      <NotificationSubscriptionDetailsPage
        key={selected.id}
        subscription={selected}
        readOnly
        onBack={() => setSelected(null)}
        onChanged={() => undefined}
        onDeleted={() => undefined}
      />
    )
  }

  if (selectedInbox) {
    return (
      <div className="provider-admin-workspace-page tenant-user-notifications">
        <NotificationInboxDetailsPage
          notification={selectedInbox}
          onBack={closeInboxDetails}
          onMarkAsRead={() => markInboxRead(selectedInbox.id)}
          onMarkAsUnread={() => markInboxUnread(selectedInbox.id)}
          onDismiss={() => dismissInbox(selectedInbox.id)}
          onOpenRelated={
            onNavigateRelated
              ? () => {
                  closeInboxDetails()
                  onNavigateRelated(selectedInbox.navTarget)
                }
              : undefined
          }
        />
      </div>
    )
  }

  return (
    <div className="provider-admin-workspace-page tenant-user-notifications">
      <TenantAdminWorkspacePageHeader
        title="Notifications"
        lede="Review in-console alerts and view notification rules for your tenant. Only tenant administrators can create, edit, or delete rules."
      />

      <Tabs
        activeKey={activeTab}
        onSelect={(_event, eventKey) => setActiveTab(String(eventKey) as NotificationsTabId)}
        aria-label="Notifications"
        className="provider-admin-notifications__tabs"
      >
        <Tab
          eventKey="alerts"
          title={
            <TabTitleText>
              Alerts
              {unreadCount > 0 ? (
                <Badge isRead className="provider-admin-quotas__tab-count">
                  {unreadCount}
                </Badge>
              ) : null}
            </TabTitleText>
          }
        />
        <Tab eventKey="rules" title={<TabTitleText>Rules</TabTitleText>} />
      </Tabs>

      {activeTab === 'alerts' ? (
        <div className="provider-admin-notifications__tab-panel">
          <NotificationsInboxHub
            items={inboxItems}
            onOpenDetails={openInboxDetails}
            onMarkAsRead={markInboxRead}
            onMarkAllAsRead={markAllInboxRead}
            onDismiss={dismissInbox}
          />
        </div>
      ) : (
        <div className="provider-admin-notifications__tab-panel">
          <NotificationSubscriptionsHub
            owner="tenant-admin"
            readOnly
            onOpenDetails={(subscription) => setSelected(subscription)}
          />
        </div>
      )}
    </div>
  )
}
