import { useEffect, useState } from 'react'
import {
  Content,
  Label,
  Progress,
  ProgressMeasureLocation,
  Tab,
  TabTitleText,
  Tabs,
  Tooltip,
} from '@patternfly/react-core'
import {
  QUOTA_DOMAINS,
  getDomainDimensions,
  type QuotaDomainId,
  type QuotaLimits,
} from '../../quotaNotifications/demoData'
import {
  dimensionStateToProgressVariant,
  getQuotaDimensionState,
  getQuotaPercent,
  type QuotaDimensionState,
} from '../../quotaNotifications/thresholds'
import { QuotaUtilizationDonut } from './QuotaUtilizationDonut'

type QuotaDimensionPanelProps = {
  used: QuotaLimits
  limits: QuotaLimits
  /** Optional sub-allocated totals (shown when provided). */
  allocatedToProjects?: QuotaLimits
  className?: string
  defaultDomainId?: QuotaDomainId
  /** Remount/sync key when the underlying tenant or project changes. */
  resetKey?: string
  /** Hide the per-domain description line. */
  hideDomainLede?: boolean
  /** Progress meters (default) or donut utilization cards. */
  visualization?: 'progress' | 'donut'
  /** Tabbed domains (default) or list every domain on one page. */
  domainLayout?: 'tabs' | 'stacked'
}

function stateBadge(state: QuotaDimensionState) {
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
        <Tooltip content="Existing resources stay active. New provisioning and scale-ups are blocked until usage drops below the limit.">
          <Label color="orange" isCompact>
            Over limit
          </Label>
        </Tooltip>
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
      return null
  }
}

function formatCount(used: number, limit: number, state: QuotaDimensionState): string {
  if (state === 'zero-default') {
    return '0 / 0'
  }
  return `${used} / ${limit}`
}

function displayPercent(used: number, limit: number, state: QuotaDimensionState): number {
  if (state === 'zero-default') {
    return 0
  }
  if (limit <= 0) {
    return used > 0 ? 100 : 0
  }
  return Math.round((used / limit) * 100)
}

function DomainMeasures({
  domainId,
  used,
  limits,
  allocatedToProjects,
  visualization,
}: {
  domainId: QuotaDomainId
  used: QuotaLimits
  limits: QuotaLimits
  allocatedToProjects?: QuotaLimits
  visualization: 'progress' | 'donut'
}) {
  const dimensions = getDomainDimensions(domainId)

  if (visualization === 'donut') {
    return (
      <div className="quota-dimension-panel__donuts" role="list">
        {dimensions.map((dimension) => {
          const consumed = used[dimension.id]
          const limit = limits[dimension.id]
          const state = getQuotaDimensionState(consumed, limit)
          const percent = displayPercent(consumed, limit, state)
          return (
            <div key={dimension.id} className="quota-dimension-panel__donut-item" role="listitem">
              <QuotaUtilizationDonut
                label={dimension.label}
                used={consumed}
                limit={limit}
                unit={dimension.unit}
                percent={percent}
                state={state}
                badge={stateBadge(state)}
                allocated={allocatedToProjects?.[dimension.id]}
              />
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="quota-dimension-panel__rows" role="list">
      {dimensions.map((dimension) => {
        const consumed = used[dimension.id]
        const limit = limits[dimension.id]
        const state = getQuotaDimensionState(consumed, limit)
        const percent =
          state === 'zero-default'
            ? 0
            : state === 'over-limit'
              ? 100
              : getQuotaPercent(consumed, limit)
        const allocated = allocatedToProjects?.[dimension.id]
        const badge = stateBadge(state)

        return (
          <div key={dimension.id} className="quota-dimension-panel__row" role="listitem">
            <div className="quota-dimension-panel__label">
              <span className="quota-dimension-panel__name">{dimension.label}</span>
              {badge}
            </div>
            <Progress
              value={percent}
              measureLocation={ProgressMeasureLocation.none}
              size="sm"
              variant={dimensionStateToProgressVariant(state)}
              aria-label={`${dimension.label} ${formatCount(consumed, limit, state)} ${dimension.unit}`}
            />
            <div className="quota-dimension-panel__meta">
              <span className="quota-dimension-panel__count">
                {formatCount(consumed, limit, state)}
                {state !== 'zero-default' ? ` ${dimension.unit}` : null}
              </span>
              {allocated !== undefined ? (
                <span className="quota-dimension-panel__allocated">
                  Allocated to projects: {allocated}
                </span>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function QuotaDimensionPanel({
  used,
  limits,
  allocatedToProjects,
  className,
  defaultDomainId = 'vmaas',
  resetKey,
  hideDomainLede = false,
  visualization = 'progress',
  domainLayout = 'tabs',
}: QuotaDimensionPanelProps) {
  const [activeDomain, setActiveDomain] = useState<QuotaDomainId>(defaultDomainId)

  useEffect(() => {
    setActiveDomain(defaultDomainId)
  }, [defaultDomainId, resetKey])

  const activeDomainMeta = QUOTA_DOMAINS.find((domain) => domain.id === activeDomain)

  if (domainLayout === 'stacked') {
    return (
      <div
        className={['quota-dimension-panel', 'quota-dimension-panel--stacked', className]
          .filter(Boolean)
          .join(' ')}
      >
        {QUOTA_DOMAINS.map((domain) => (
          <section
            key={domain.id}
            className="quota-dimension-panel__domain"
            aria-labelledby={`quota-domain-section-${domain.id}`}
          >
            <Content
              component="h3"
              id={`quota-domain-section-${domain.id}`}
              className="quota-dimension-panel__domain-title"
            >
              {domain.label}
            </Content>
            {!hideDomainLede ? (
              <p className="quota-dimension-panel__domain-lede">{domain.description}</p>
            ) : null}
            <DomainMeasures
              domainId={domain.id}
              used={used}
              limits={limits}
              allocatedToProjects={allocatedToProjects}
              visualization={visualization}
            />
          </section>
        ))}
      </div>
    )
  }

  return (
    <div className={['quota-dimension-panel', className].filter(Boolean).join(' ')}>
      <Tabs
        activeKey={activeDomain}
        onSelect={(_event, key) => setActiveDomain(String(key) as QuotaDomainId)}
        aria-label="Quota domains"
        className="quota-dimension-panel__tabs"
      >
        {QUOTA_DOMAINS.map((domain) => (
          <Tab
            key={domain.id}
            eventKey={domain.id}
            title={<TabTitleText>{domain.label}</TabTitleText>}
          />
        ))}
      </Tabs>

      {!hideDomainLede && activeDomainMeta ? (
        <p className="quota-dimension-panel__domain-lede">{activeDomainMeta.description}</p>
      ) : null}

      <DomainMeasures
        domainId={activeDomain}
        used={used}
        limits={limits}
        allocatedToProjects={allocatedToProjects}
        visualization={visualization}
      />
    </div>
  )
}
