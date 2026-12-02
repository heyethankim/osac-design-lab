import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  AlertActionCloseButton,
  Badge,
  Button,
  Card,
  CardBody,
  Content,
  Form,
  FormGroup,
  Label,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalVariant,
  NumberInput,
  Tab,
  Tabs,
  TabTitleText,
} from '@patternfly/react-core'
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table'
import { TenantAdminWorkspacePageHeader } from '../../components/tenant-admin/TenantAdminWorkspacePageHeader'
import { QuotaTenantDetailPanel } from '../../components/quotaNotifications/QuotaTenantDetailPanel'
import { WarningThresholdConfig } from '../../components/quotaNotifications/WarningThresholdConfig'
import {
  totalGpuLimit,
  totalGpuUsed,
  type ProjectQuotaRow,
  type QuotaDimensionId,
} from '../../quotaNotifications/demoData'
import {
  getProjectAncestors,
  getTenantQuotaLimits,
  getTenantQuotaUsed,
  listProjectQuotas,
  listQuotaRequests,
  maxAssignableProjectLimit,
  submitQuotaIncreaseRequest,
  updateProjectQuotaLimit,
  type QuotaIncreaseRequest,
} from '../../quotaNotifications/quotaFoundation'
import { DEMO_TENANT_PROJECT_NAME } from '../../tenantAdmin/projects'
import { getQuotaDimensionState, getQuotaPercent } from '../../quotaNotifications/thresholds'

const EDIT_DIMENSIONS: readonly QuotaDimensionId[] = [
  'vcpu',
  'memoryGiB',
  'gpuH100',
  'gpuA100',
  'imageCount',
]

const TENANT_NAME = 'North Summit Bank'

type QuotasTabId = 'ceiling' | 'projects' | 'thresholds' | 'requests'

function requestStatusColor(status: QuotaIncreaseRequest['status']): 'orange' | 'green' | 'red' {
  if (status === 'pending') {
    return 'orange'
  }
  if (status === 'approved') {
    return 'green'
  }
  return 'red'
}

export function TenantAdminQuotasPage() {
  const [activeTab, setActiveTab] = useState<QuotasTabId>('ceiling')
  const [isRequestOpen, setIsRequestOpen] = useState(false)
  const [projects, setProjects] = useState(() => listProjectQuotas())
  const [tenantLimits, setTenantLimits] = useState(() => getTenantQuotaLimits())
  const [tenantUsed] = useState(() => getTenantQuotaUsed())
  const [requests, setRequests] = useState(() => listQuotaRequests())
  const [editError, setEditError] = useState<string | null>(null)
  const [requestStatus, setRequestStatus] = useState<string | null>(null)

  const refresh = () => {
    setProjects(listProjectQuotas())
    setTenantLimits(getTenantQuotaLimits())
    setRequests(listQuotaRequests())
  }

  useEffect(() => {
    const onChange = () => refresh()
    window.addEventListener('osac-quota-foundation-changed', onChange)
    return () => window.removeEventListener('osac-quota-foundation-changed', onChange)
  }, [])

  const tenantRequests = useMemo(
    () => requests.filter((request) => request.tenantName === TENANT_NAME),
    [requests],
  )
  const pendingCount = tenantRequests.filter((request) => request.status === 'pending').length

  const handleLimitChange = (
    project: ProjectQuotaRow,
    dimension: QuotaDimensionId,
    value: number,
  ) => {
    const result = updateProjectQuotaLimit(project.id, dimension, value)
    if (!result.ok) {
      setEditError(result.reason)
      return
    }
    setEditError(null)
    refresh()
  }

  const handleSubmitRequest = () => {
    submitQuotaIncreaseRequest({
      tenantName: TENANT_NAME,
      projectName: DEMO_TENANT_PROJECT_NAME,
      requestedBy: 'Jordan Lee (Tenant Admin)',
      summary: '+2 GPU (H100), +16 vCPU',
      deltas: { gpuH100: 2, vcpu: 16 },
    })
    setIsRequestOpen(false)
    setRequestStatus('Request sent to Provider Admin for approval.')
    setActiveTab('requests')
    refresh()
  }

  return (
    <div className="provider-admin-workspace-page tenant-admin-quotas">
      <TenantAdminWorkspacePageHeader
        title="Quotas"
        lede="Tenant ceiling, project distribution, and increase requests."
        action={
          <Button variant="secondary" onClick={() => setIsRequestOpen(true)}>
            Request quota increase
          </Button>
        }
      />

      {requestStatus ? (
        <Alert
          variant="success"
          title={requestStatus}
          isInline
          className="tenant-admin-quotas__status"
          actionClose={
            <AlertActionCloseButton
              onClose={() => setRequestStatus(null)}
              aria-label="Dismiss request status"
            />
          }
        />
      ) : null}
      {editError ? (
        <Alert
          variant="danger"
          title={editError}
          isInline
          className="tenant-admin-quotas__status"
          actionClose={
            <AlertActionCloseButton
              onClose={() => setEditError(null)}
              aria-label="Dismiss edit error"
            />
          }
        />
      ) : null}

      <Tabs
        activeKey={activeTab}
        onSelect={(_event, eventKey) => setActiveTab(String(eventKey) as QuotasTabId)}
        aria-label="Tenant quota management"
        className="provider-admin-quotas__tabs"
      >
        <Tab eventKey="ceiling" title={<TabTitleText>Ceiling</TabTitleText>} />
        <Tab eventKey="projects" title={<TabTitleText>Projects</TabTitleText>} />
        <Tab eventKey="thresholds" title={<TabTitleText>Thresholds</TabTitleText>} />
        <Tab
          eventKey="requests"
          title={
            <TabTitleText>
              Requests
              {pendingCount > 0 ? (
                <Badge isRead className="provider-admin-quotas__tab-count">
                  {pendingCount}
                </Badge>
              ) : null}
            </TabTitleText>
          }
        />
      </Tabs>

      {activeTab === 'ceiling' ? (
        <Card isCompact className="tenant-admin-quotas__tenant">
          <CardBody>
            <QuotaTenantDetailPanel used={tenantUsed} limits={tenantLimits} />
          </CardBody>
        </Card>
      ) : null}

      {activeTab === 'projects' ? (
        <Card className="tenant-admin-quotas__projects">
          <CardBody>
            <Content component="p" className="provider-admin-quotas__section-lede">
              Nested ceilings cannot exceed a parent or the tenant. Lowering below usage keeps
              existing resources; new provisioning is blocked until usage drops.
            </Content>
            <Table
              aria-label="Project quota distribution"
              variant="compact"
              className="tenant-admin-quotas__projects-table"
            >
              <Thead>
                <Tr>
                  <Th>Project</Th>
                  <Th>Status</Th>
                  <Th>vCPU</Th>
                  <Th>Memory</Th>
                  <Th>GPUs</Th>
                  <Th>Images</Th>
                </Tr>
              </Thead>
              <Tbody>
                {projects.map((project) => {
                  const ancestors = getProjectAncestors(project.id)
                  const gpuUsed = totalGpuUsed(project.used)
                  const gpuLimit = totalGpuLimit(project.limits)
                  const hot =
                    getQuotaPercent(project.used.vcpu, project.limits.vcpu) >= 90 ||
                    getQuotaPercent(gpuUsed, gpuLimit) >= 90
                  const overLimit = (
                    ['vcpu', 'memoryGiB', 'gpuH100', 'gpuA100'] as const
                  ).some(
                    (id) =>
                      getQuotaDimensionState(project.used[id], project.limits[id]) ===
                      'over-limit',
                  )
                  return (
                    <Tr key={project.id}>
                      <Td dataLabel="Project">
                        <Content component="p" className="provider-admin-quotas__primary-cell">
                          {ancestors.length > 0 ? `${'— '.repeat(ancestors.length)}` : ''}
                          {project.name}
                        </Content>
                        {ancestors.length > 0 ? (
                          <Content component="p" className="provider-admin-quotas__secondary-cell">
                            Parent: {ancestors.map((item) => item.name).join(' → ')}
                          </Content>
                        ) : (
                          <Content component="p" className="provider-admin-quotas__secondary-cell">
                            Tenant-scoped
                          </Content>
                        )}
                      </Td>
                      <Td dataLabel="Status">
                        <Label
                          color={overLimit ? 'orange' : hot ? 'red' : 'green'}
                          isCompact
                        >
                          {overLimit ? 'Over limit' : hot ? 'Critical' : 'OK'}
                        </Label>
                      </Td>
                      {EDIT_DIMENSIONS.filter((id) => id === 'vcpu' || id === 'memoryGiB').map(
                        (dimension) => (
                          <Td key={dimension} dataLabel={dimension}>
                            <Form className="tenant-admin-quotas__inline-form">
                              <FormGroup
                                label={`${project.used[dimension]} used / max ${maxAssignableProjectLimit(project.id, dimension)}`}
                                fieldId={`${project.id}-${dimension}`}
                              >
                                <NumberInput
                                  id={`${project.id}-${dimension}`}
                                  value={project.limits[dimension]}
                                  min={0}
                                  max={maxAssignableProjectLimit(project.id, dimension)}
                                  onMinus={() =>
                                    handleLimitChange(
                                      project,
                                      dimension,
                                      project.limits[dimension] - 1,
                                    )
                                  }
                                  onPlus={() =>
                                    handleLimitChange(
                                      project,
                                      dimension,
                                      project.limits[dimension] + 1,
                                    )
                                  }
                                  onChange={(event) => {
                                    const next = Number((event.target as HTMLInputElement).value)
                                    if (Number.isFinite(next)) {
                                      handleLimitChange(project, dimension, next)
                                    }
                                  }}
                                />
                              </FormGroup>
                            </Form>
                          </Td>
                        ),
                      )}
                      <Td dataLabel="GPUs">
                        {gpuUsed} / {gpuLimit}
                        <Content component="p" className="provider-admin-quotas__secondary-cell">
                          H100 {project.limits.gpuH100} · A100 {project.limits.gpuA100}
                        </Content>
                      </Td>
                      <Td dataLabel="Images">
                        {project.used.imageCount} / {project.limits.imageCount}
                      </Td>
                    </Tr>
                  )
                })}
              </Tbody>
            </Table>
          </CardBody>
        </Card>
      ) : null}

      {activeTab === 'thresholds' ? (
        <WarningThresholdConfig className="tenant-admin-quotas__thresholds" />
      ) : null}

      {activeTab === 'requests' ? (
        <Card className="tenant-admin-quotas__requests">
          <CardBody>
            <Content component="p" className="provider-admin-quotas__section-lede">
              Increase requests for {TENANT_NAME}. Provider Admin approves or denies on Quotas →
              Requests.
            </Content>
            <Table
              aria-label="Tenant quota increase requests"
              variant="compact"
              className="tenant-admin-quotas__requests-table"
            >
              <Thead>
                <Tr>
                  <Th>Project</Th>
                  <Th>Request</Th>
                  <Th>Requested by</Th>
                  <Th>Status</Th>
                </Tr>
              </Thead>
              <Tbody>
                {tenantRequests.length === 0 ? (
                  <Tr>
                    <Td colSpan={4}>
                      <Content component="p" className="provider-admin-quotas__secondary-cell">
                        No increase requests yet.
                      </Content>
                    </Td>
                  </Tr>
                ) : (
                  tenantRequests.map((request) => (
                    <Tr key={request.id}>
                      <Td dataLabel="Project">{request.projectName}</Td>
                      <Td dataLabel="Request">{request.summary}</Td>
                      <Td dataLabel="Requested by">{request.requestedBy}</Td>
                      <Td dataLabel="Status">
                        <Label color={requestStatusColor(request.status)} isCompact>
                          {request.status}
                        </Label>
                      </Td>
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </CardBody>
        </Card>
      ) : null}

      <Modal
        variant={ModalVariant.small}
        isOpen={isRequestOpen}
        onClose={() => setIsRequestOpen(false)}
        aria-labelledby="tenant-admin-request-quota-title"
      >
        <ModalHeader title="Request quota increase" labelId="tenant-admin-request-quota-title" />
        <ModalBody>
          <Content component="p">
            Request +2 H100 GPU and +16 vCPU for North Summit Bank ({DEMO_TENANT_PROJECT_NAME}).
            Provider Admin reviews pending requests on Quotas → Requests.
          </Content>
        </ModalBody>
        <ModalFooter>
          <Button variant="primary" onClick={handleSubmitRequest}>
            Submit request
          </Button>
          <Button variant="link" onClick={() => setIsRequestOpen(false)}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  )
}
