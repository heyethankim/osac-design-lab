import { useState } from 'react'
import { Button, Content } from '@patternfly/react-core'
import { PlusIcon } from '@patternfly/react-icons/dist/esm/icons/plus-icon'
import { TenantAdminWorkspacePageHeader } from '../../components/tenant-admin/TenantAdminWorkspacePageHeader'
import { CreateSubscriptionWizard } from '../../components/quotaNotifications/CreateSubscriptionWizard'
import { NotificationSubscriptionDetailsPage } from '../../components/quotaNotifications/NotificationSubscriptionDetailsPage'
import { NotificationSubscriptionsHub } from '../../components/quotaNotifications/NotificationSubscriptionsHub'
import {
  unsubscribe,
  type NotificationSubscription,
} from '../../quotaNotifications/notificationsPrototype'

const DEFAULT_EMAIL = 'cmorgan@northsummitbank.com'

export function TenantUserNotificationsPage() {
  const [isWizardOpen, setIsWizardOpen] = useState(false)
  const [selected, setSelected] = useState<NotificationSubscription | null>(null)
  const [startInEditMode, setStartInEditMode] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const openCreate = () => {
    setSelected(null)
    setIsWizardOpen(true)
  }

  const openDetails = (
    subscription: NotificationSubscription,
    options?: { edit?: boolean },
  ) => {
    setSelected(subscription)
    setStartInEditMode(Boolean(options?.edit))
  }

  const closeWizard = () => {
    setIsWizardOpen(false)
  }

  const handleCreated = (subscription: NotificationSubscription) => {
    setRefreshKey((key) => key + 1)
    setSelected(subscription)
    setStartInEditMode(false)
  }

  const handleDeleted = () => {
    if (selected) {
      unsubscribe(selected.id)
    }
    setSelected(null)
    setStartInEditMode(false)
    setRefreshKey((key) => key + 1)
  }

  if (isWizardOpen) {
    return (
      <CreateSubscriptionWizard
        key="create"
        isOpen
        owner="tenant-user"
        defaultEmail={DEFAULT_EMAIL}
        onClose={closeWizard}
        onCreated={handleCreated}
        parentLabel="Notifications"
      />
    )
  }

  if (selected) {
    return (
      <NotificationSubscriptionDetailsPage
        key={selected.id}
        subscription={selected}
        startInEditMode={startInEditMode}
        onBack={() => {
          setSelected(null)
          setStartInEditMode(false)
          setRefreshKey((key) => key + 1)
        }}
        onChanged={(subscription) => {
          setSelected(subscription)
          setStartInEditMode(false)
          setRefreshKey((key) => key + 1)
        }}
        onDeleted={handleDeleted}
      />
    )
  }

  return (
    <div className="provider-admin-workspace-page tenant-user-notifications">
      <TenantAdminWorkspacePageHeader
        title="Notifications"
        lede="Route your events to email, webhook, or Slack."
        action={
          <Button
            variant="primary"
            icon={<PlusIcon aria-hidden />}
            className="provider-admin-workspace-page__action"
            onClick={openCreate}
          >
            Create notification rule
          </Button>
        }
      />
      <Content component="p" className="tenant-admin-notifications__api-hint">
        Personal only. Team rules are managed by Tenant Admin.
      </Content>
      <NotificationSubscriptionsHub
        owner="tenant-user"
        onOpenDetails={openDetails}
        refreshKey={refreshKey}
      />
    </div>
  )
}
