import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Badge,
  Button,
  Content,
  Form,
  FormGroup,
  FormSelect,
  FormSelectOption,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalVariant,
  Tab,
  Tabs,
  TabTitleText,
  TextArea,
  TextInput,
} from '@patternfly/react-core'
import { PlusIcon } from '@patternfly/react-icons/dist/esm/icons/plus-icon'
import { ProviderAdminWorkspacePageHeader } from '../components/provider-admin/ProviderAdminWorkspacePageHeader'
import { CreateSubscriptionWizard } from '../components/quotaNotifications/CreateSubscriptionWizard'
import { NotificationInboxDetailsPage } from '../components/quotaNotifications/NotificationInboxDetailsPage'
import { NotificationSubscriptionDetailsPage } from '../components/quotaNotifications/NotificationSubscriptionDetailsPage'
import { NotificationSubscriptionsHub } from '../components/quotaNotifications/NotificationSubscriptionsHub'
import { NotificationsInboxHub } from '../components/quotaNotifications/NotificationsInboxHub'
import { PlatformAnnouncementsHub } from '../components/quotaNotifications/PlatformAnnouncementsHub'
import type { DemoNotification } from '../quotaNotifications/demoData'
import { usePersonaInbox } from '../components/quotaNotifications/usePersonaInbox'
import {
  unsubscribe,
  type NotificationSubscription,
} from '../quotaNotifications/notificationsPrototype'
import {
  createPlatformAnnouncement,
  listPlatformAnnouncements,
  type PlatformAnnouncement,
  type PlatformAnnouncementSeverity,
} from '../quotaNotifications/platformAnnouncements'
import {
  getWorkspaceNotificationParam,
  getWorkspaceNotificationsTabParam,
  syncWorkspaceNotificationParam,
  syncWorkspaceNotificationsTabParam,
} from '../shared/workspaceNavUrl'

const DEFAULT_EMAIL = 'ops@cloud-provider.example'
const PERSONA = 'provider-admin' as const

type NotificationsTabId = 'alerts' | 'rules' | 'broadcasts'

type ProviderAdminNotificationsPageProps = {
  onNavigateRelated?: (
    navTarget: string,
    options?: {
      quotaFocus?: 'platform-gpu' | null
      catalogFocus?: 'publish-blocked' | null
    },
  ) => void
}

export function ProviderAdminNotificationsPage({
  onNavigateRelated,
}: ProviderAdminNotificationsPageProps) {
  const [searchParams, setSearchParams] = useSearchParams()
  const notificationParam = getWorkspaceNotificationParam(searchParams)
  const notificationsTabParam = getWorkspaceNotificationsTabParam(searchParams)
  const [activeTab, setActiveTab] = useState<NotificationsTabId>(() =>
    notificationsTabParam === 'rules' ? 'rules' : 'alerts',
  )
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>(() =>
    listPlatformAnnouncements(),
  )
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false)
  const [isWizardOpen, setIsWizardOpen] = useState(false)
  const [selected, setSelected] = useState<NotificationSubscription | null>(null)
  const [startInEditMode, setStartInEditMode] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [broadcastTitle, setBroadcastTitle] = useState('')
  const [broadcastBody, setBroadcastBody] = useState('')
  const [broadcastSeverity, setBroadcastSeverity] =
    useState<PlatformAnnouncementSeverity>('warning')
  const [broadcastStatus, setBroadcastStatus] = useState<string | null>(null)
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
      return
    }
    if (notificationsTabParam === 'rules') {
      setActiveTab('rules')
    }
  }, [notificationParam, notificationsTabParam, markRead])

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

  const openBroadcast = () => {
    setBroadcastTitle('')
    setBroadcastBody('')
    setBroadcastSeverity('warning')
    setBroadcastStatus(null)
    setIsBroadcastOpen(true)
  }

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

  const handleBroadcast = () => {
    if (!broadcastTitle.trim() || !broadcastBody.trim()) {
      setBroadcastStatus('Title and message are required.')
      return
    }
    createPlatformAnnouncement({
      title: broadcastTitle.trim(),
      body: broadcastBody.trim(),
      severity: broadcastSeverity,
    })
    setAnnouncements(listPlatformAnnouncements())
    setIsBroadcastOpen(false)
    setActiveTab('broadcasts')
  }

  const handleCreated = (subscription: NotificationSubscription) => {
    setRefreshKey((key) => key + 1)
    setSelected(subscription)
    setStartInEditMode(false)
    setIsWizardOpen(false)
    setActiveTab('rules')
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
        owner="provider-admin"
        defaultEmail={DEFAULT_EMAIL}
        onClose={() => setIsWizardOpen(false)}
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

  if (selectedInbox) {
    return (
      <div className="provider-admin-workspace-page provider-admin-notifications tenant-admin-notifications">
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
                  onNavigateRelated(selectedInbox.navTarget, {
                    quotaFocus: selectedInbox.quotaFocus ?? null,
                    catalogFocus: selectedInbox.catalogFocus ?? null,
                  })
                }
              : undefined
          }
        />
      </div>
    )
  }

  const headerAction =
    activeTab === 'rules' ? (
      <Button
        variant="primary"
        icon={<PlusIcon aria-hidden />}
        className="provider-admin-workspace-page__action"
        onClick={openCreate}
      >
        Create notification rule
      </Button>
    ) : activeTab === 'broadcasts' ? (
      <Button
        variant="primary"
        className="provider-admin-workspace-page__action"
        onClick={openBroadcast}
      >
        Send broadcast
      </Button>
    ) : undefined

  return (
    <div className="provider-admin-workspace-page provider-admin-notifications tenant-admin-notifications">
      <ProviderAdminWorkspacePageHeader
        title="Notifications"
        lede="Review in-console alerts, automate rules for platform events, or send one-time broadcasts."
        action={headerAction}
      />

      <Tabs
        activeKey={activeTab}
        onSelect={(_event, eventKey) => {
          const nextTab = String(eventKey) as NotificationsTabId
          setActiveTab(nextTab)
          syncWorkspaceNotificationsTabParam(
            setSearchParams,
            nextTab === 'rules' ? 'rules' : null,
          )
        }}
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
        <Tab eventKey="broadcasts" title={<TabTitleText>Broadcasts</TabTitleText>} />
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
      ) : null}

      {activeTab === 'rules' ? (
        <div className="provider-admin-notifications__tab-panel">
          <NotificationSubscriptionsHub
            owner="provider-admin"
            onOpenDetails={openDetails}
            refreshKey={refreshKey}
          />
        </div>
      ) : null}

      {activeTab === 'broadcasts' ? (
        <div className="provider-admin-notifications__tab-panel">
          <PlatformAnnouncementsHub
            announcements={announcements}
            onBroadcast={openBroadcast}
            onDeleted={() => setAnnouncements(listPlatformAnnouncements())}
          />
        </div>
      ) : null}

      <Modal
        variant={ModalVariant.small}
        isOpen={isBroadcastOpen}
        onClose={() => setIsBroadcastOpen(false)}
        aria-labelledby="provider-admin-broadcast-title"
      >
        <ModalHeader title="Send broadcast" labelId="provider-admin-broadcast-title" />
        <ModalBody>
          <Content component="p" className="provider-admin-quotas__section-lede">
            Send a maintenance or system alert to every persona&apos;s in-console inbox.
          </Content>
          <Form className="provider-admin-notifications__broadcast-form">
            <FormGroup label="Title" isRequired fieldId="pa-broadcast-title">
              <TextInput
                id="pa-broadcast-title"
                value={broadcastTitle}
                onChange={(_event, value) => {
                  setBroadcastTitle(value)
                  setBroadcastStatus(null)
                }}
                placeholder="e.g. Saturday maintenance window"
              />
            </FormGroup>
            <FormGroup label="Severity" fieldId="pa-broadcast-severity">
              <FormSelect
                id="pa-broadcast-severity"
                value={broadcastSeverity}
                onChange={(_event, value) =>
                  setBroadcastSeverity(value as PlatformAnnouncementSeverity)
                }
                aria-label="Announcement severity"
              >
                <FormSelectOption value="info" label="Info" />
                <FormSelectOption value="warning" label="Warning" />
                <FormSelectOption value="critical" label="Critical" />
              </FormSelect>
            </FormGroup>
            <FormGroup label="Message" isRequired fieldId="pa-broadcast-body">
              <TextArea
                id="pa-broadcast-body"
                value={broadcastBody}
                onChange={(_event, value) => {
                  setBroadcastBody(value)
                  setBroadcastStatus(null)
                }}
                rows={4}
                placeholder="Describe impact, window, and any required tenant action."
              />
            </FormGroup>
            {broadcastStatus ? (
              <Content component="p" className="platform-announcements-panel__status">
                {broadcastStatus}
              </Content>
            ) : null}
          </Form>
        </ModalBody>
        <ModalFooter>
          <Button variant="primary" onClick={handleBroadcast}>
            Broadcast to all tenants
          </Button>
          <Button variant="link" onClick={() => setIsBroadcastOpen(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}
