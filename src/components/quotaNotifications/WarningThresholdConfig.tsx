import { useMemo, useState } from 'react'
import {
  Button,
  Card,
  CardBody,
  CardTitle,
  Content,
  Form,
  FormGroup,
  NumberInput,
} from '@patternfly/react-core'
import {
  QUOTA_DOMAINS,
  getQuotaDimension,
  type QuotaDimensionId,
} from '../../quotaNotifications/demoData'
import {
  DEFAULT_WARNING_THRESHOLD_PERCENT,
  getWarningThresholds,
  resetWarningThresholds,
  setAllWarningThresholds,
  setWarningThreshold,
  type WarningThresholdMap,
} from '../../quotaNotifications/warningThresholds'

/** Primary dimensions shown for threshold config (avoid a 14-row wall). */
const CONFIGURABLE_DIMENSIONS: readonly QuotaDimensionId[] = [
  'vcpu',
  'memoryGiB',
  'gpuH100',
  'gpuA100',
  'volumeCount',
  'storageStandardGiB',
  'imageCount',
  'publicIps',
  'controlPlanes',
]

type WarningThresholdConfigProps = {
  className?: string
}

export function WarningThresholdConfig({ className }: WarningThresholdConfigProps) {
  const [thresholds, setThresholds] = useState<WarningThresholdMap>(() => getWarningThresholds())
  const [bulkPercent, setBulkPercent] = useState(DEFAULT_WARNING_THRESHOLD_PERCENT)

  const rows = useMemo(
    () =>
      CONFIGURABLE_DIMENSIONS.map((id) => {
        const dimension = getQuotaDimension(id)
        const domain = QUOTA_DOMAINS.find((entry) => entry.id === dimension.domainId)
        return { dimension, domainLabel: domain?.label ?? dimension.domainId }
      }),
    [],
  )

  const handleDimensionChange = (id: QuotaDimensionId, value: number) => {
    setThresholds(setWarningThreshold(id, value))
  }

  return (
    <Card className={['warning-threshold-config', className].filter(Boolean).join(' ')}>
      <CardTitle>Warning thresholds</CardTitle>
      <CardBody>
        <Content component="p" className="provider-admin-quotas__section-lede">
          Trigger in-console and webhook alerts when usage crosses each threshold. Default is{' '}
          {DEFAULT_WARNING_THRESHOLD_PERCENT}% capacity. 100% still blocks new provisioning.
        </Content>

        <Form className="warning-threshold-config__bulk">
          <FormGroup label="Apply to all dimensions" fieldId="threshold-bulk">
            <div className="warning-threshold-config__bulk-row">
              <NumberInput
                id="threshold-bulk"
                value={bulkPercent}
                min={1}
                max={99}
                onMinus={() => setBulkPercent((current) => Math.max(1, current - 1))}
                onPlus={() => setBulkPercent((current) => Math.min(99, current + 1))}
                onChange={(event) => {
                  const next = Number((event.target as HTMLInputElement).value)
                  if (Number.isFinite(next)) {
                    setBulkPercent(next)
                  }
                }}
                unit="%"
              />
              <Button
                variant="secondary"
                onClick={() => {
                  setThresholds(setAllWarningThresholds(bulkPercent))
                }}
              >
                Apply to all
              </Button>
              <Button
                variant="link"
                onClick={() => {
                  setThresholds(resetWarningThresholds())
                  setBulkPercent(DEFAULT_WARNING_THRESHOLD_PERCENT)
                }}
              >
                Reset defaults
              </Button>
            </div>
          </FormGroup>
        </Form>

        <Form className="warning-threshold-config__grid">
          {rows.map(({ dimension, domainLabel }) => (
            <FormGroup
              key={dimension.id}
              label={`${dimension.label} (${domainLabel})`}
              fieldId={`threshold-${dimension.id}`}
            >
              <NumberInput
                id={`threshold-${dimension.id}`}
                value={thresholds[dimension.id]}
                min={1}
                max={99}
                onMinus={() =>
                  handleDimensionChange(dimension.id, thresholds[dimension.id] - 1)
                }
                onPlus={() =>
                  handleDimensionChange(dimension.id, thresholds[dimension.id] + 1)
                }
                onChange={(event) => {
                  const next = Number((event.target as HTMLInputElement).value)
                  if (Number.isFinite(next)) {
                    handleDimensionChange(dimension.id, next)
                  }
                }}
                unit="%"
              />
            </FormGroup>
          ))}
        </Form>
      </CardBody>
    </Card>
  )
}
