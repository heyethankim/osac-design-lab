import { useEffect, useRef, useState } from 'react'
import {
  Card,
  Content,
  Flex,
  FlexItem,
  ProgressStep,
  ProgressStepper,
  Spinner,
} from '@patternfly/react-core'
import {
  CLUSTER_PROVISIONING_LEAF_COUNT,
  formatClusterProvisioningRemainingLabel,
  getClusterProvisioningActiveLeafIndex,
  resolveClusterProvisioningStages,
  type ClusterProvisioningStageView,
  type ClusterProvisioningStepStatus,
} from '../../tenantUser/clusterProvisioning'

type ClusterProvisioningProgressCardProps = {
  startedAt: string
  onStagesComplete?: () => void
  className?: string
}

function stageVariant(
  status: ClusterProvisioningStepStatus,
): 'default' | 'success' | 'pending' | 'warning' | 'danger' {
  if (status === 'completed') {
    return 'success'
  }
  if (status === 'warning') {
    return 'warning'
  }
  if (status === 'failed') {
    return 'danger'
  }
  if (status === 'in-progress') {
    return 'default'
  }
  return 'pending'
}

function getStageSubtext(stage: ClusterProvisioningStageView): string | undefined {
  const active =
    stage.steps.find(
      (step) =>
        step.status === 'in-progress' ||
        step.status === 'warning' ||
        step.status === 'failed',
    ) ??
    (stage.status === 'completed' ? stage.steps[stage.steps.length - 1] : undefined) ??
    stage.steps[0]
  return active?.message ?? active?.label
}

export function ClusterProvisioningProgressCard({
  startedAt,
  onStagesComplete,
  className,
}: ClusterProvisioningProgressCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())
  const completedRef = useRef(false)
  const onStagesCompleteRef = useRef(onStagesComplete)
  onStagesCompleteRef.current = onStagesComplete

  useEffect(() => {
    const intervalId = window.setInterval(() => setNowMs(Date.now()), 100)
    return () => window.clearInterval(intervalId)
  }, [startedAt])

  const activeLeafIndex = getClusterProvisioningActiveLeafIndex(startedAt, nowMs)
  const remainingLabel = formatClusterProvisioningRemainingLabel(activeLeafIndex)
  const stages = resolveClusterProvisioningStages(activeLeafIndex)

  useEffect(() => {
    if (activeLeafIndex < CLUSTER_PROVISIONING_LEAF_COUNT || completedRef.current) {
      return
    }
    completedRef.current = true
    onStagesCompleteRef.current?.()
  }, [activeLeafIndex])

  return (
    <Card
      className={[
        'tenant-user-launch-wizard__boot-log',
        'cluster-provisioning-progress',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Flex
        alignItems={{ default: 'alignItemsCenter' }}
        justifyContent={{ default: 'justifyContentSpaceBetween' }}
        className="tenant-user-launch-wizard__boot-log-header"
      >
        <FlexItem>
          <Content component="p" className="tenant-user-launch-wizard__boot-log-title">
            Installation progress
          </Content>
        </FlexItem>
        <FlexItem>
          <Content component="p" className="tenant-user-launch-wizard__boot-log-remaining">
            {remainingLabel}
          </Content>
        </FlexItem>
      </Flex>

      <ProgressStepper
        key={`cluster-stages-${activeLeafIndex}`}
        isCenterAligned
        aria-label="Cluster installation stages"
        className="cluster-provisioning-progress__stepper"
      >
        {stages.map((stage) => {
          const descriptionText = getStageSubtext(stage)
          const isCurrent =
            stage.status === 'in-progress' ||
            stage.status === 'warning' ||
            (stage.status === 'failed' &&
              !stages.some(
                (other) => other.status === 'in-progress' || other.status === 'warning',
              ))

          return (
            <ProgressStep
              key={stage.id}
              id={`cluster-provision-stage-${stage.id}`}
              titleId={`cluster-provision-stage-${stage.id}-title`}
              variant={stageVariant(stage.status)}
              isCurrent={isCurrent}
              description={descriptionText}
              icon={
                stage.status === 'in-progress' ? (
                  <Spinner
                    size="sm"
                    className="cluster-provisioning-progress__stage-spinner"
                    aria-label={`${stage.label} in progress`}
                  />
                ) : undefined
              }
              aria-label={`${stage.label}, ${stage.status}${
                descriptionText ? `, ${descriptionText}` : ''
              }`}
            >
              {stage.label}
            </ProgressStep>
          )
        })}
      </ProgressStepper>
    </Card>
  )
}
