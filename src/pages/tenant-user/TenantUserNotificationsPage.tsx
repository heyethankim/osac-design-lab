import { useState } from 'react'
import { TenantAdminWorkspacePageHeader } from '../../components/tenant-admin/TenantAdminWorkspacePageHeader'
import { NotificationSubscriptionDetailsPage } from '../../components/quotaNotifications/NotificationSubscriptionDetailsPage'
import { NotificationSubscriptionsHub } from '../../components/quotaNotifications/NotificationSubscriptionsHub'
import type { NotificationSubscription } from '../../quotaNotifications/notificationsPrototype'

export function TenantUserNotificationsPage() {
  const [selected, setSelected] = useState<NotificationSubscription | null>(null)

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

  return (
    <div className="provider-admin-workspace-page tenant-user-notifications">
      <TenantAdminWorkspacePageHeader
        title="Notifications"
        lede="View personal notification rules that apply to you. Creating and editing rules is managed by your tenant administrators in v1."
      />
      <NotificationSubscriptionsHub
        owner="tenant-user"
        readOnly
        onOpenDetails={(subscription) => setSelected(subscription)}
      />
    </div>
  )
}
