import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Badge, Tab, Tabs, TabTitleText } from '@patternfly/react-core'
import { TenantAdminWorkspacePageHeader } from '../../components/tenant-admin/TenantAdminWorkspacePageHeader'
import { NotificationInboxDetailsPage } from '../../components/quotaNotifications/NotificationInboxDetailsPage'
import { NotificationSubscriptionDetailsPage } from '../../components/quotaNotifications/NotificationSubscriptionDetailsPage'
import { NotificationSubscriptionsHub } from '../../components/quotaNotifications/NotificationSubscriptionsHub'
import { NotificationsInboxHub } from '../../components/quotaNotifications/NotificationsInboxHub'
import { usePersonaInbox } from '../../components/quotaNotifications/usePersonaInbox'
import type { DemoNotification } from '../../quotaNotifications/demoData'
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
  const {
    items: inboxItems,
    dismissedItems,
    markRead,
    markUnread,
    markAllRead,
    dismiss,
    restore,
    getById,
    isDismissed,
  } = usePersonaInbox(PERSONA)

  useEffect(() => {
    if (notificationParam) {
      setActiveTab('alerts')
      markRead(notificationParam)
    }
  }, [notificationParam, markRead])

  const unreadCount = inboxItems.filter((item) => item.unread).length
  const selectedInbox: DemoNotification | null = notificationParam
    ? getById(notificationParam)
    : null
  const selectedInboxDismissed = notificationParam
    ? isDismissed(notificationParam)
    : false

  useEffect(() => {
    if (notificationParam && !selectedInbox) {
      syncWorkspaceNotificationParam(setSearchParams, null)
    }
  }, [notificationParam, selectedInbox, setSearchParams])

  const openInboxDetails = (notification: DemoNotification) => {
    markRead(notification.id)
    syncWorkspaceNotificationParam(setSearchParams, notification.id)
    setActiveTab('alerts')
  }

  const closeInboxDetails = () => {
    syncWorkspaceNotificationParam(setSearchParams, null)
  }

  const dismissInbox = (notificationId: string) => {
    dismiss(notificationId)
    if (notificationParam === notificationId) {
      syncWorkspaceNotificationParam(setSearchParams, null)
    }
  }

  const restoreInbox = (notificationId: string) => {
    restore(notificationId)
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
          isDismissed={selectedInboxDismissed}
          onMarkAsRead={() => markRead(selectedInbox.id)}
          onMarkAsUnread={() => markUnread(selectedInbox.id)}
          onDismiss={() => dismissInbox(selectedInbox.id)}
          onRestore={() => restoreInbox(selectedInbox.id)}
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
            dismissedItems={dismissedItems}
            onOpenDetails={openInboxDetails}
            onMarkAsRead={markRead}
            onMarkAllAsRead={markAllRead}
            onDismiss={dismissInbox}
            onRestore={restoreInbox}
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
