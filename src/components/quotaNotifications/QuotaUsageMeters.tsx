import { Label, Progress, ProgressMeasureLocation, Tooltip } from '@patternfly/react-core'
import {
  QUOTA_DIMENSIONS,
  type QuotaDimensionId,
  type QuotaLimits,
} from '../../quotaNotifications/demoData'
import {
  dimensionStateToProgressVariant,
  getQuotaDimensionState,
  getQuotaPercent,
} from '../../quotaNotifications/thresholds'

type QuotaUsageMetersProps = {
  used: QuotaLimits
  limits: QuotaLimits
  /** Limit which dimensions to show; defaults to the full set. */
  resourceIds?: readonly QuotaDimensionId[]
  className?: string
}

export function QuotaUsageMeters({
  used,
  limits,
  resourceIds,
  className,
}: QuotaUsageMetersProps) {
  const dimensions = resourceIds
    ? QUOTA_DIMENSIONS.filter((dimension) => resourceIds.includes(dimension.id))
    : QUOTA_DIMENSIONS

  return (
    <div className={['quota-usage-meters', className].filter(Boolean).join(' ')}>
      {dimensions.map((dimension) => {
        const limit = limits[dimension.id]
        const consumed = used[dimension.id]
        const state = getQuotaDimensionState(consumed, limit)
        const percent =
          state === 'zero-default' ? 0 : state === 'over-limit' ? 100 : getQuotaPercent(consumed, limit)

        return (
          <div key={dimension.id} className="quota-usage-meters__row">
            <div className="quota-usage-meters__label">
              <span>{dimension.label}</span>
              {state === 'zero-default' ? (
                <Tooltip content="Default limit: 0 — provisioning disabled until configured.">
                  <Label color="grey" isCompact>
                    Unconfigured
                  </Label>
                </Tooltip>
              ) : null}
              {state === 'over-limit' ? (
                <Tooltip content="Existing resources stay active. New provisioning is blocked until usage drops.">
                  <Label color="orange" isCompact>
                    Over limit
                  </Label>
                </Tooltip>
              ) : null}
            </div>
            <Progress
              value={percent}
              measureLocation={ProgressMeasureLocation.none}
              size="sm"
              variant={dimensionStateToProgressVariant(state)}
              aria-label={
                state === 'zero-default'
                  ? `${dimension.label} unconfigured (0 / 0)`
                  : `${dimension.label} ${consumed} of ${limit}`
              }
            />
            <span className="quota-usage-meters__count">
              {state === 'zero-default' ? '0 / 0' : `${consumed} / ${limit}`}
            </span>
          </div>
        )
      })}
    </div>
  )
}
