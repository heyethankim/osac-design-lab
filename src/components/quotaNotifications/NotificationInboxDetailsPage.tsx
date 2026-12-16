import {
  Button,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Label,
} from '@patternfly/react-core'
import type { DemoNotification } from '../../quotaNotifications/demoData'
import {
  inboxMessageBody,
  resolveInboxCategoryLabel,
  resolveInboxRelatedResource,
} from '../../quotaNotifications/inboxDetailPresentation'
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
  onRestore?: () => void
  /** When true, show Restore instead of Dismiss. */
  isDismissed?: boolean
  onOpenRelated?: () => void
}

export function NotificationInboxDetailsPage({
  notification,
  onBack,
  onMarkAsRead,
  onDismiss,
  onRestore,
  isDismissed = false,
  onOpenRelated,
}: NotificationInboxDetailsPageProps) {
  const message = inboxMessageBody(notification)
  const category = resolveInboxCategoryLabel(notification)
  const related = resolveInboxRelatedResource(notification)
  const showOpenAction = Boolean(related && onOpenRelated)
  // Detail severity vocabulary is Info / Warning / Critical (success → Info).
  const severityForDetail =
    notification.severity === 'success' ? 'info' : notification.severity

  return (
    <EntityDetailsPageShell
      className="notification-inbox-details"
      parentLabel="Alerts"
      onBack={onBack}
      title={notification.title}
      actions={
        <>
          {showOpenAction ? (
            <Button variant="primary" onClick={onOpenRelated}>
              {related?.actionLabel ?? notification.actionLabel}
            </Button>
          ) : null}
          {isDismissed ? (
            onRestore ? (
              <Button variant="secondary" onClick={onRestore}>
                Restore
              </Button>
            ) : null
          ) : (
            <>
              {notification.unread && onMarkAsRead ? (
                <Button variant="secondary" onClick={onMarkAsRead}>
                  Mark as read
                </Button>
              ) : null}
              {onDismiss ? (
                <Button variant="secondary" onClick={onDismiss}>
                  Dismiss
                </Button>
              ) : null}
            </>
          )}
        </>
      }
    >
      <DescriptionList className="notification-inbox-details__fields">
        <DescriptionListGroup>
          <DescriptionListTerm>Severity</DescriptionListTerm>
          <DescriptionListDescription>
            <Label color={inboxSeverityLabelColor(severityForDetail)} isCompact>
              {inboxSeverityLabel(severityForDetail)}
            </Label>
          </DescriptionListDescription>
        </DescriptionListGroup>
        {message ? (
          <DescriptionListGroup>
            <DescriptionListTerm>Description</DescriptionListTerm>
            <DescriptionListDescription>{message}</DescriptionListDescription>
          </DescriptionListGroup>
        ) : null}
        <DescriptionListGroup>
          <DescriptionListTerm>Timestamp</DescriptionListTerm>
          <DescriptionListDescription>{notification.timestamp}</DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Status</DescriptionListTerm>
          <DescriptionListDescription>
            {isDismissed ? 'Dismissed' : notification.unread ? 'Unread' : 'Read'}
          </DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Source</DescriptionListTerm>
          <DescriptionListDescription>
            {onOpenRelated ? (
              <Button
                variant="link"
                isInline
                className="notification-inbox-details__source-link"
                onClick={onOpenRelated}
              >
                {category}
              </Button>
            ) : (
              category
            )}
          </DescriptionListDescription>
        </DescriptionListGroup>
      </DescriptionList>
    </EntityDetailsPageShell>
  )
}
