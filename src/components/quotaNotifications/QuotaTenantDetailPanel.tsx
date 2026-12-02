import { Content, Label, Progress, ProgressMeasureLocation, Tooltip } from '@patternfly/react-core'
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table'
import {
  QUOTA_DOMAINS,
  QUOTA_DIMENSIONS,
  getQuotaDomain,
  type QuotaLimits,
} from '../../quotaNotifications/demoData'
import {
  getQuotaDimensionState,
  getQuotaPercent,
  type QuotaDimensionState,
} from '../../quotaNotifications/thresholds'
import { QuotaUtilizationDonut } from './QuotaUtilizationDonut'

type QuotaTenantDetailPanelProps = {
  used: QuotaLimits
  limits: QuotaLimits
  allocatedToProjects?: QuotaLimits
  className?: string
  /** When false, skip Needs attention donuts and show the measures table only. */
  showAttention?: boolean
}

function stateLabel(state: QuotaDimensionState) {
  switch (state) {
    case 'zero-default':
      return (
        <Tooltip content="Default limit: 0 — provisioning disabled until configured.">
          <Label color="grey" isCompact>
            Unconfigured
          </Label>
        </Tooltip>
      )
    case 'over-limit':
      return (
        <Label color="orange" isCompact>
          Over limit
        </Label>
      )
    case 'danger':
      return (
        <Label color="red" isCompact>
          Critical
        </Label>
      )
    case 'warning':
      return (
        <Label color="orange" isCompact>
          Near limit
        </Label>
      )
    default:
      return (
        <Label color="green" isCompact>
          OK
        </Label>
      )
  }
}

/** Donuts for near-limit, critical, and over-limit — not healthy or unconfigured. */
function isAttentionState(state: QuotaDimensionState): boolean {
  return state === 'warning' || state === 'danger' || state === 'over-limit'
}

const ATTENTION_SEVERITY: Record<QuotaDimensionState, number> = {
  'over-limit': 0,
  danger: 1,
  warning: 2,
  healthy: 3,
  'zero-default': 4,
}

/** Demo keeps the attention strip short — show the worst few only. */
const MAX_ATTENTION_CHARTS = 3

function displayPercent(used: number, limit: number, state: QuotaDimensionState): number {
  if (state === 'zero-default') {
    return 0
  }
  if (limit <= 0) {
    return used > 0 ? 100 : 0
  }
  return Math.round((used / limit) * 100)
}

function formatUsedLimit(used: number, limit: number, state: QuotaDimensionState): string {
  if (state === 'zero-default') {
    return '0 / 0'
  }
  return `${used} / ${limit}`
}

/** Domain order from QUOTA_DOMAINS; dimensions follow that order. */
const ORDERED_DIMENSIONS = QUOTA_DOMAINS.flatMap((domain) =>
  QUOTA_DIMENSIONS.filter((dimension) => dimension.domainId === domain.id),
)

export function QuotaTenantDetailPanel({
  used,
  limits,
  allocatedToProjects,
  className,
  showAttention = true,
}: QuotaTenantDetailPanelProps) {
  const rows = ORDERED_DIMENSIONS.map((dimension) => {
    const consumed = used[dimension.id]
    const limit = limits[dimension.id]
    const state = getQuotaDimensionState(consumed, limit)
    const percent = displayPercent(consumed, limit, state)
    return {
      dimension,
      domain: getQuotaDomain(dimension.domainId),
      consumed,
      limit,
      state,
      percent,
      allocated: allocatedToProjects?.[dimension.id],
    }
  })

  const attentionRows = showAttention
    ? rows
        .filter((row) => isAttentionState(row.state))
        .sort((left, right) => {
          const bySeverity =
            ATTENTION_SEVERITY[left.state] - ATTENTION_SEVERITY[right.state]
          if (bySeverity !== 0) {
            return bySeverity
          }
          return right.percent - left.percent
        })
        .slice(0, MAX_ATTENTION_CHARTS)
    : []

  return (
    <div className={['quota-tenant-detail', className].filter(Boolean).join(' ')}>
      {showAttention ? (
        attentionRows.length > 0 ? (
          <section
            className="quota-tenant-detail__attention"
            aria-labelledby="quota-tenant-attention"
          >
            <Content
              component="h3"
              id="quota-tenant-attention"
              className="quota-tenant-detail__heading"
            >
              Needs attention ({attentionRows.length})
            </Content>
            <div className="quota-tenant-detail__donuts" role="list">
              {attentionRows.map((row) => (
                <div
                  key={row.dimension.id}
                  className="quota-tenant-detail__donut-item"
                  role="listitem"
                >
                  <QuotaUtilizationDonut
                    label={row.dimension.label}
                    used={row.consumed}
                    limit={row.limit}
                    unit={row.dimension.unit}
                    percent={row.percent}
                    state={row.state}
                    badge={stateLabel(row.state)}
                    allocated={row.allocated}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : (
          <Content component="p" className="quota-tenant-detail__all-clear">
            No measures need attention.
          </Content>
        )
      ) : null}

      <section className="quota-tenant-detail__inventory" aria-labelledby="quota-tenant-inventory">
        <Content component="h3" id="quota-tenant-inventory" className="quota-tenant-detail__heading">
          {showAttention ? 'All measures' : 'Measures'}
        </Content>
        <Table
          aria-label="Tenant quota measures"
          variant="compact"
          className="quota-tenant-detail__table"
        >
          <Thead>
            <Tr>
              <Th>Measure</Th>
              <Th>Status</Th>
              <Th>Usage</Th>
            </Tr>
          </Thead>
          <Tbody>
            {rows.map((row) => (
              <Tr key={row.dimension.id}>
                <Td dataLabel="Measure">
                  <div className="quota-tenant-detail__measure">
                    <span className="quota-tenant-detail__measure-name">
                      {row.dimension.label}
                    </span>
                    <span className="quota-tenant-detail__measure-domain">
                      {row.domain.label}
                    </span>
                  </div>
                </Td>
                <Td dataLabel="Status">{stateLabel(row.state)}</Td>
                <Td dataLabel="Usage">
                  <div className="quota-tenant-detail__usage">
                    <div className="quota-tenant-detail__usage-text">
                      <span className="quota-tenant-detail__usage-count">
                        {formatUsedLimit(row.consumed, row.limit, row.state)}
                        <span className="quota-tenant-detail__usage-unit">
                          {' '}
                          {row.dimension.unit}
                        </span>
                      </span>
                      <span className="quota-tenant-detail__usage-percent">
                        {row.state === 'zero-default' ? '—' : `${row.percent}%`}
                      </span>
                    </div>
                    <Progress
                      value={
                        row.state === 'zero-default'
                          ? 0
                          : row.state === 'over-limit'
                            ? 100
                            : getQuotaPercent(row.consumed, row.limit)
                      }
                      measureLocation={ProgressMeasureLocation.none}
                      size="sm"
                      className="quota-tenant-detail__usage-bar"
                      aria-label={`${row.dimension.label} ${formatUsedLimit(row.consumed, row.limit, row.state)} ${row.dimension.unit}`}
                    />
                  </div>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </section>
    </div>
  )
}
