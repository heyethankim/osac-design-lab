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
import {
  DEMO_FLAVOR_OPTIONS,
  remainingQuota,
  type QuotaLimits,
} from '../../quotaNotifications/demoData'
import {
  checkQuotaDeltaFits,
  explainQuotaFailures,
  flavorDelta,
} from '../../quotaNotifications/quotaFoundation'

type ProvisioningQuotaGuardrailsProps = {
  projectId: string
  used: QuotaLimits
  limits: QuotaLimits
}

export function ProvisioningQuotaGuardrails({
  projectId,
  used,
  limits,
}: ProvisioningQuotaGuardrailsProps) {
  const remaining = useMemo(() => remainingQuota(used, limits), [used, limits])
  const [selectedId, setSelectedId] = useState(() => {
    const firstAllowed = DEMO_FLAVOR_OPTIONS.find(
      (flavor) => checkQuotaDeltaFits(projectId, flavorDelta(flavor)).ok,
    )
    return firstAllowed?.id ?? DEMO_FLAVOR_OPTIONS[0].id
  })

  const selected =
    DEMO_FLAVOR_OPTIONS.find((flavor) => flavor.id === selectedId) ?? DEMO_FLAVOR_OPTIONS[0]
  const fit = checkQuotaDeltaFits(projectId, flavorDelta(selected))

  const after: QuotaLimits = {
    ...used,
    vcpu: used.vcpu + selected.vcpu,
    memoryGiB: used.memoryGiB + selected.memoryGiB,
    gpuH100: used.gpuH100 + selected.gpuH100,
  }

  return (
    <Card isCompact className="quota-provision-guardrails">
      <CardTitle>Launch pre-check</CardTitle>
      <CardBody>
        <Content component="p" className="quota-provision-guardrails__lede">
          Quota is checked before provisioning against this project, parent projects, and the
          tenant ceiling. Oversized flavors are disabled with a clear reason.
        </Content>

        <label className="quota-provision-guardrails__label" htmlFor="quota-flavor-select">
          Instance size
        </label>
        <FormSelect
          id="quota-flavor-select"
          value={selectedId}
          aria-label="Instance size"
          onChange={(_event, value) => setSelectedId(value)}
          className="quota-provision-guardrails__select"
        >
          {DEMO_FLAVOR_OPTIONS.map((flavor) => {
            const result = checkQuotaDeltaFits(projectId, flavorDelta(flavor))
            const reason = !result.ok ? explainQuotaFailures(result.failures) : ''
            return (
              <FormSelectOption
                key={flavor.id}
                isDisabled={!result.ok}
                value={flavor.id}
                label={
                  result.ok
                    ? `${flavor.label} · ${flavor.vcpu} vCPU · ${flavor.memoryGiB} GiB · ${flavor.gpuH100} H100`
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
            title="Selection exceeds hierarchical quota"
            className="quota-provision-guardrails__alert"
          >
            {explainQuotaFailures(fit.failures)}
          </Alert>
        ) : (
          <div className="quota-provision-guardrails__summary" aria-live="polite">
            <Content component="p" className="quota-provision-guardrails__summary-title">
              Quota after deployment · {remaining.vcpu} vCPU left now
            </Content>
            <div className="quota-provision-guardrails__chips">
              <Label color="blue">
                vCPU {after.vcpu} / {limits.vcpu}
              </Label>
              <Label color="blue">
                Memory {after.memoryGiB} / {limits.memoryGiB} GiB
              </Label>
              <Label color={after.gpuH100 > limits.gpuH100 ? 'red' : 'blue'}>
                H100 {after.gpuH100} / {limits.gpuH100}
              </Label>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  )
}
