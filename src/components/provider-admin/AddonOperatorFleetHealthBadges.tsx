import { Label } from '@patternfly/react-core'
import type { AddonOperatorFleetSummary } from '../../providerAdmin/addonOperatorFleetHealth'

type AddonOperatorFleetHealthBadgesProps = {
  summary: AddonOperatorFleetSummary
  /** Optional prefix label shown before chips (e.g. "Fleet"). */
  prefix?: string
  className?: string
}

/**
 * Aggregated install health for Provider Admin operator cards / Tenant Admin
 * catalog-item health — Installed / Failed / Installing / Pending counts.
 */
export function AddonOperatorFleetHealthBadges({
  summary,
  prefix,
  className,
}: AddonOperatorFleetHealthBadgesProps) {
  if (summary.total === 0) {
    return (
      <div className={['addon-operator-fleet-health', className].filter(Boolean).join(' ')}>
        {prefix ? (
          <span className="addon-operator-fleet-health__prefix">{prefix}</span>
        ) : null}
        <span className="addon-operator-fleet-health__empty">No clusters yet</span>
      </div>
    )
  }

  return (
    <div
      className={['addon-operator-fleet-health', className].filter(Boolean).join(' ')}
      aria-label={`Fleet health: ${summary.installed} installed, ${summary.failed} failed, ${summary.installing} installing, ${summary.pending} pending across ${summary.total} clusters`}
    >
      {prefix ? (
        <span className="addon-operator-fleet-health__prefix">{prefix}</span>
      ) : null}
      <div className="addon-operator-fleet-health__badges">
        {summary.installed > 0 ? (
          <Label color="green" isCompact>
            {summary.installed} Installed
          </Label>
        ) : null}
        {summary.failed > 0 ? (
          <Label color="red" isCompact>
            {summary.failed} Failed
          </Label>
        ) : null}
        {summary.installing > 0 ? (
          <Label color="blue" isCompact>
            {summary.installing} Installing
          </Label>
        ) : null}
        {summary.pending > 0 ? (
          <Label color="orange" isCompact>
            {summary.pending} Pending
          </Label>
        ) : null}
      </div>
    </div>
  )
}
