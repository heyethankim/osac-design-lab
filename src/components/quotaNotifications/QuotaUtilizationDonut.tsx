import type { ReactNode } from 'react'
import type { QuotaDimensionState } from '../../quotaNotifications/thresholds'

type QuotaUtilizationDonutProps = {
  label: string
  used: number
  limit: number
  unit: string
  percent: number
  state: QuotaDimensionState
  badge?: ReactNode
  allocated?: number
}

const RADIUS = 42
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

export function QuotaUtilizationDonut({
  label,
  used,
  limit,
  unit,
  percent,
  state,
  badge,
  allocated,
}: QuotaUtilizationDonutProps) {
  const clamped = Math.max(0, Math.min(100, percent))
  const dash = (clamped / 100) * CIRCUMFERENCE
  const centerLabel =
    state === 'zero-default' ? '—' : state === 'over-limit' ? `${percent}+` : `${percent}%`
  const countLabel =
    state === 'zero-default' ? '0 / 0' : `${used} / ${limit} ${unit}`

  return (
    <div
      className={`quota-utilization-donut quota-utilization-donut--${state}`}
      role="img"
      aria-label={`${label}: ${countLabel}${allocated !== undefined ? `, allocated to projects ${allocated}` : ''}`}
    >
      <div className="quota-utilization-donut__chart">
        <svg viewBox="0 0 108 108" className="quota-utilization-donut__svg" aria-hidden>
          <circle
            className="quota-utilization-donut__track"
            cx="54"
            cy="54"
            r={RADIUS}
            fill="none"
            strokeWidth="4"
          />
          <circle
            className="quota-utilization-donut__value"
            cx="54"
            cy="54"
            r={RADIUS}
            fill="none"
            strokeWidth="4"
            strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
            strokeLinecap="round"
            transform="rotate(-90 54 54)"
          />
        </svg>
        <div className="quota-utilization-donut__center">
          <span className="quota-utilization-donut__percent">{centerLabel}</span>
        </div>
      </div>
      <div className="quota-utilization-donut__caption">
        <div className="quota-utilization-donut__title">
          <span className="quota-utilization-donut__name">{label}</span>
          {badge}
        </div>
        <span className="quota-utilization-donut__count">{countLabel}</span>
        {allocated !== undefined ? (
          <span className="quota-utilization-donut__allocated">
            Allocated to projects: {allocated}
          </span>
        ) : null}
      </div>
    </div>
  )
}
