import { useCallback, useEffect, useMemo, useState } from 'react'
import type { NotificationPersona } from '../../quotaNotifications/demoData'
import {
  dismissInboxNotifications,
  getSyncedInboxNotification,
  INBOX_STATE_CHANGED_EVENT,
  isInboxNotificationDismissed,
  listDismissedInboxNotifications,
  listSyncedInboxNotifications,
  markInboxNotificationUnread,
  markInboxNotificationsRead,
  restoreInboxNotifications,
} from '../../quotaNotifications/notificationsInbox'

/** Live inbox list + mutations shared with the masthead drawer. */
export function usePersonaInbox(persona: NotificationPersona) {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const refresh = () => setTick((current) => current + 1)
    window.addEventListener(INBOX_STATE_CHANGED_EVENT, refresh)
    window.addEventListener('osac-announcements-changed', refresh)
    return () => {
      window.removeEventListener(INBOX_STATE_CHANGED_EVENT, refresh)
      window.removeEventListener('osac-announcements-changed', refresh)
    }
  }, [])

  const items = useMemo(() => {
    void tick
    return listSyncedInboxNotifications(persona)
  }, [persona, tick])

  const dismissedItems = useMemo(() => {
    void tick
    return listDismissedInboxNotifications(persona)
  }, [persona, tick])

  const markRead = useCallback((notificationIds: string | readonly string[]) => {
    markInboxNotificationsRead(
      persona,
      typeof notificationIds === 'string' ? [notificationIds] : notificationIds,
    )
  }, [persona])

  const markUnread = useCallback((notificationId: string) => {
    markInboxNotificationUnread(persona, notificationId)
  }, [persona])

  const markAllRead = useCallback(() => {
    markInboxNotificationsRead(
      persona,
      listSyncedInboxNotifications(persona).map((item) => item.id),
    )
  }, [persona])

  const dismiss = useCallback((notificationIds: string | readonly string[]) => {
    dismissInboxNotifications(
      persona,
      typeof notificationIds === 'string' ? [notificationIds] : notificationIds,
    )
  }, [persona])

  const restore = useCallback((notificationIds: string | readonly string[]) => {
    restoreInboxNotifications(
      persona,
      typeof notificationIds === 'string' ? [notificationIds] : notificationIds,
    )
  }, [persona])

  const getById = useCallback(
    (notificationId: string) => getSyncedInboxNotification(persona, notificationId),
    [persona, tick],
  )

  const isDismissed = useCallback(
    (notificationId: string) => isInboxNotificationDismissed(persona, notificationId),
    [persona, tick],
  )

  return {
    items,
    dismissedItems,
    markRead,
    markUnread,
    markAllRead,
    dismiss,
    restore,
    getById,
    isDismissed,
  }
}
