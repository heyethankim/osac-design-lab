import { Alert, AlertActionLink } from '@patternfly/react-core'

type QuotaBlockingBannerProps = {
  title: string
  children: string
  actionLabel?: string
  onAction?: () => void
  variant?: 'danger' | 'warning'
}

export function QuotaBlockingBanner({
  title,
  children,
  actionLabel = 'Request quota increase',
  onAction,
  variant = 'danger',
}: QuotaBlockingBannerProps) {
  return (
    <Alert
      variant={variant}
      isInline
      title={title}
      className="quota-blocking-banner"
      actionLinks={
        onAction ? (
          <AlertActionLink onClick={onAction}>{actionLabel}</AlertActionLink>
        ) : undefined
      }
    >
      <p>{children}</p>
    </Alert>
  )
}
