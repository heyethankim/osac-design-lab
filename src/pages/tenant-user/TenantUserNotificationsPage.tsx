import { useState } from 'react'
import { TenantAdminWorkspacePageHeader } from '../../components/tenant-admin/TenantAdminWorkspacePageHeader'
import { NotificationSubscriptionDetailsPage } from '../../components/quotaNotifications/NotificationSubscriptionDetailsPage'
import { NotificationSubscriptionsHub } from '../../components/quotaNotifications/NotificationSubscriptionsHub'
import type { NotificationSubscription } from '../../quotaNotifications/notificationsPrototype'

/** Same tenant rules as Tenant Admin; view-only for v1 permissions. */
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
        lede="View notification rules for your tenant. Only tenant administrators can create, edit, or delete rules."
      />
      <NotificationSubscriptionsHub
        owner="tenant-admin"
        readOnly
        onOpenDetails={(subscription) => setSelected(subscription)}
      />
    </div>
  )
}
