import { useMemo, useState } from 'react'
import {
  Alert,
  Card,
  CardBody,
  CardTitle,
  Content,
  FormSelect,
  FormSelectOption,
  Label,
} from '@patternfly/react-core'
import { DEMO_FLAVOR_OPTIONS, type QuotaLimits } from '../../quotaNotifications/demoData'
import {
  checkQuotaDeltaFits,
  explainQuotaFailures,
} from '../../quotaNotifications/quotaFoundation'

type ResizeScaleQuotaGuardrailsProps = {
  projectId: string
  used: QuotaLimits
  limits: QuotaLimits
}

export function ResizeScaleQuotaGuardrails({
  projectId,
  used,
  limits,
}: ResizeScaleQuotaGuardrailsProps) {
  const [selectedId, setSelectedId] = useState(DEMO_FLAVOR_OPTIONS[1].id)
  const selected =
    DEMO_FLAVOR_OPTIONS.find((flavor) => flavor.id === selectedId) ?? DEMO_FLAVOR_OPTIONS[1]

  const delta = useMemo(() => {
    // Resize/scale delta = target size minus current small footprint already counted in used.
    const currentFootprint = DEMO_FLAVOR_OPTIONS[0]
    return {
      vcpu: Math.max(0, selected.vcpu - currentFootprint.vcpu),
      memoryGiB: Math.max(0, selected.memoryGiB - currentFootprint.memoryGiB),
      gpuH100: Math.max(0, selected.gpuH100 - currentFootprint.gpuH100),
    }
  }, [selected])

  const fit = useMemo(() => checkQuotaDeltaFits(projectId, delta), [projectId, delta])
  const remainingAfter = {
    vcpu: used.vcpu + delta.vcpu,
    memoryGiB: used.memoryGiB + delta.memoryGiB,
    gpuH100: used.gpuH100 + delta.gpuH100,
  }

  return (
    <Card isCompact className="quota-provision-guardrails">
      <CardTitle>Resize / scale pre-check</CardTitle>
      <CardBody>
        <Content component="p" className="quota-provision-guardrails__lede">
          Quota is checked before resize or scale-up the same way as provisioning. Lowering a
          ceiling never removes running workloads — only growth is blocked.
        </Content>

        <label className="quota-provision-guardrails__label" htmlFor="quota-resize-select">
          Target size
        </label>
        <FormSelect
          id="quota-resize-select"
          value={selectedId}
          aria-label="Target size"
          onChange={(_event, value) => setSelectedId(value)}
          className="quota-provision-guardrails__select"
        >
          {DEMO_FLAVOR_OPTIONS.map((flavor) => {
            const growth = {
              vcpu: Math.max(0, flavor.vcpu - DEMO_FLAVOR_OPTIONS[0].vcpu),
              memoryGiB: Math.max(0, flavor.memoryGiB - DEMO_FLAVOR_OPTIONS[0].memoryGiB),
              gpuH100: Math.max(0, flavor.gpuH100 - DEMO_FLAVOR_OPTIONS[0].gpuH100),
            }
            const result = checkQuotaDeltaFits(projectId, growth)
            const reason = !result.ok ? explainQuotaFailures(result.failures) : ''
            return (
              <FormSelectOption
                key={flavor.id}
                isDisabled={!result.ok}
                value={flavor.id}
                label={
                  result.ok
                    ? `${flavor.label} · +${growth.vcpu} vCPU · +${growth.memoryGiB} GiB`
                    : `${flavor.label} — blocked (${reason})`
                }
              />
            )
          })}
        </FormSelect>

        {!fit.ok ? (
          <Alert
            variant="danger"
            isInline
            title="Scale-up exceeds hierarchical quota"
            className="quota-provision-guardrails__alert"
          >
            {explainQuotaFailures(fit.failures)}
          </Alert>
        ) : (
          <div className="quota-provision-guardrails__summary" aria-live="polite">
            <Content component="p" className="quota-provision-guardrails__summary-title">
              Usage after scale-up
            </Content>
            <div className="quota-provision-guardrails__chips">
              <Label color="blue">
                vCPU {remainingAfter.vcpu} / {limits.vcpu}
              </Label>
              <Label color="blue">
                Memory {remainingAfter.memoryGiB} / {limits.memoryGiB} GiB
              </Label>
              <Label color="blue">
                H100 {remainingAfter.gpuH100} / {limits.gpuH100}
              </Label>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  )
}
