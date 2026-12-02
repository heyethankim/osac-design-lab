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
  TextArea,
  TextInput,
} from '@patternfly/react-core'
import { ProviderAdminWorkspacePageHeader } from '../components/provider-admin/ProviderAdminWorkspacePageHeader'
import { PlatformAnnouncementsHub } from '../components/quotaNotifications/PlatformAnnouncementsHub'
import {
  createPlatformAnnouncement,
  listPlatformAnnouncements,
  type PlatformAnnouncement,
  type PlatformAnnouncementSeverity,
} from '../quotaNotifications/platformAnnouncements'

export function ProviderAdminNotificationsPage() {
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>(() =>
    listPlatformAnnouncements(),
  )
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false)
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
  }

  return (
    <div className="provider-admin-workspace-page provider-admin-notifications tenant-admin-notifications">
      <ProviderAdminWorkspacePageHeader
        title="Notifications"
        lede="Broadcast maintenance and system alerts across the entire platform. Tenant Admins and Tenant Users manage their own event routing separately."
        action={
          <Button
            variant="primary"
            className="provider-admin-workspace-page__action"
            onClick={openBroadcast}
          >
            Broadcast
          </Button>
        }
      />

      <PlatformAnnouncementsHub announcements={announcements} onBroadcast={openBroadcast} />

      <Modal
        variant={ModalVariant.small}
        isOpen={isBroadcastOpen}
        onClose={() => setIsBroadcastOpen(false)}
        aria-labelledby="provider-admin-broadcast-title"
      >
        <ModalHeader title="Broadcast announcement" labelId="provider-admin-broadcast-title" />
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
