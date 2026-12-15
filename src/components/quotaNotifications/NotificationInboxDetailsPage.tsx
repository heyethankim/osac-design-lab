import {
  Button,
  Content,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Label,
} from '@patternfly/react-core'
import type { DemoNotification } from '../../quotaNotifications/demoData'
import {
  inboxSeverityLabel,
  inboxSeverityLabelColor,
} from '../../quotaNotifications/notificationsInbox'
import { EntityDetailsPageShell } from '../shared/EntityDetailsPageShell'

type NotificationInboxDetailsPageProps = {
  notification: DemoNotification
  onBack: () => void
  onMarkAsRead?: () => void
  onMarkAsUnread?: () => void
  onDismiss?: () => void
  onOpenRelated?: () => void
}

export function NotificationInboxDetailsPage({
  notification,
  onBack,
  onMarkAsRead,
  onMarkAsUnread,
  onDismiss,
  onOpenRelated,
}: NotificationInboxDetailsPageProps) {
  return (
    <EntityDetailsPageShell
      parentLabel="Alerts"
      onBack={onBack}
      title={notification.title}
      actions={
        <>
          {notification.unread ? (
            onMarkAsRead ? (
              <Button variant="secondary" onClick={onMarkAsRead}>
                Mark as read
              </Button>
            ) : null
          ) : onMarkAsUnread ? (
            <Button variant="secondary" onClick={onMarkAsUnread}>
              Mark as unread
            </Button>
          ) : null}
          {onDismiss ? (
            <Button variant="secondary" onClick={onDismiss}>
              Dismiss
            </Button>
          ) : null}
        </>
      }
    >
      <div className="notification-inbox-details__summary">
        <Label color={inboxSeverityLabelColor(notification.severity)} isCompact>
          {inboxSeverityLabel(notification.severity)}
        </Label>
        <Content component="p" className="notification-inbox-details__message">
          {notification.description}
        </Content>
      </div>

      <DescriptionList isHorizontal isCompact>
        <DescriptionListGroup>
          <DescriptionListTerm>Status</DescriptionListTerm>
          <DescriptionListDescription>
            {notification.unread ? 'Unread' : 'Read'}
          </DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Received</DescriptionListTerm>
          <DescriptionListDescription>{notification.timestamp}</DescriptionListDescription>
        </DescriptionListGroup>
        {onOpenRelated ? (
          <DescriptionListGroup>
            <DescriptionListTerm>Affected resource</DescriptionListTerm>
            <DescriptionListDescription>
              <Button variant="link" isInline onClick={onOpenRelated}>
                {notification.actionLabel}
              </Button>
            </DescriptionListDescription>
          </DescriptionListGroup>
        ) : null}
      </DescriptionList>
    </EntityDetailsPageShell>
  )
}
