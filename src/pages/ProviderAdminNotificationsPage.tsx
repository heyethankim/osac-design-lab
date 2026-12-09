import { useEffect, useState } from 'react'
import {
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
import { NotificationSubscriptionDetailsPage } from '../components/quotaNotifications/NotificationSubscriptionDetailsPage'
import { NotificationSubscriptionsHub } from '../components/quotaNotifications/NotificationSubscriptionsHub'
import { PlatformAnnouncementsHub } from '../components/quotaNotifications/PlatformAnnouncementsHub'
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

const DEFAULT_EMAIL = 'ops@cloud-provider.example'

type NotificationsTabId = 'rules' | 'broadcasts'

export function ProviderAdminNotificationsPage() {
  const [activeTab, setActiveTab] = useState<NotificationsTabId>('rules')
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

  useEffect(() => {
    const refresh = () => setAnnouncements(listPlatformAnnouncements())
    window.addEventListener('osac-announcements-changed', refresh)
    return () => window.removeEventListener('osac-announcements-changed', refresh)
  }, [])

  const openBroadcast = () => {
    setBroadcastTitle('')
    setBroadcastBody('')
    setBroadcastSeverity('warning')
    setBroadcastStatus(null)
    setIsBroadcastOpen(true)
  }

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

  const handleBroadcast = () => {
    if (!broadcastTitle.trim() || !broadcastBody.trim()) {
      setBroadcastStatus('Title and message are required.')
      return
    }
    createPlatformAnnouncement({
      title: broadcastTitle,
      body: broadcastBody,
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

  return (
    <div className="provider-admin-workspace-page provider-admin-notifications tenant-admin-notifications">
      <ProviderAdminWorkspacePageHeader
        title="Notifications"
        lede="Automate alerts for platform events, or send one-time broadcasts for maintenance."
        action={
          activeTab === 'rules' ? (
            <Button
              variant="primary"
              icon={<PlusIcon aria-hidden />}
              className="provider-admin-workspace-page__action"
              onClick={openCreate}
            >
              Create notification rule
            </Button>
          ) : (
            <Button
              variant="primary"
              className="provider-admin-workspace-page__action"
              onClick={openBroadcast}
            >
              Send broadcast
            </Button>
          )
        }
      />

      <Tabs
        activeKey={activeTab}
        onSelect={(_event, eventKey) => setActiveTab(String(eventKey) as NotificationsTabId)}
        aria-label="Notifications"
        className="provider-admin-notifications__tabs"
      >
        <Tab eventKey="rules" title={<TabTitleText>Rules</TabTitleText>} />
        <Tab eventKey="broadcasts" title={<TabTitleText>Broadcasts</TabTitleText>} />
      </Tabs>

      {activeTab === 'rules' ? (
        <div className="provider-admin-notifications__tab-panel">
          <Content component="p" className="provider-admin-notifications__section-lede">
            Automated rules for platform-level events such as onboarding failures, quota requests,
            and capacity warnings.
          </Content>
          <NotificationSubscriptionsHub
            owner="provider-admin"
            onOpenDetails={openDetails}
            refreshKey={refreshKey}
          />
        </div>
      ) : (
        <div className="provider-admin-notifications__tab-panel">
          <Content component="p" className="provider-admin-notifications__section-lede">
            One-time announcements for maintenance windows and system alerts. These land in tenant
            inboxes and are not notification rules.
          </Content>
          <PlatformAnnouncementsHub
            announcements={announcements}
            onBroadcast={openBroadcast}
            onDeleted={() => setAnnouncements(listPlatformAnnouncements())}
          />
        </div>
      )}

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
