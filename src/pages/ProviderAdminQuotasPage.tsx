import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Content,
  Flex,
  FlexItem,
  Form,
  FormGroup,
  FormSelect,
  FormSelectOption,
  Label,
  NumberInput,
  Progress,
  ProgressMeasureLocation,
  Tab,
  Tabs,
  TabTitleText,
  ToggleGroup,
  ToggleGroupItem,
} from '@patternfly/react-core'
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table'
import { ProviderAdminWorkspacePageHeader } from '../components/provider-admin/ProviderAdminWorkspacePageHeader'
import { QuotaTenantDetailPanel } from '../components/quotaNotifications/QuotaTenantDetailPanel'
import {
  PLATFORM_PHYSICAL_CAPACITY,
  QUOTA_DIMENSIONS,
  QUOTA_DOMAINS,
  TENANT_QUOTA_ALLOCATIONS,
  getDomainDimensions,
  getQuotaDimension,
  sumAllocated,
  totalGpuLimit,
  totalGpuUsed,
  type QuotaLimits,
  type QuotaProfileId,
  type QuotaDimensionId,
} from '../quotaNotifications/demoData'
import {
  getQuotaProfile,
  listQuotaAuditEvents,
  listQuotaProfiles,
  listQuotaRequests,
  resolveQuotaIncreaseRequest,
  saveQuotaProfileLimits,
  type QuotaAuditEvent,
  type QuotaIncreaseRequest,
} from '../quotaNotifications/quotaFoundation'
import {
  getQuotaPercent,
  getQuotaThresholdTone,
  toProgressVariant,
} from '../quotaNotifications/thresholds'

/** Dimensions editable in the default/profile form (one row per domain leaf). */
const ASSIGN_RESOURCES: readonly QuotaDimensionId[] = QUOTA_DIMENSIONS.map(
  (dimension) => dimension.id,
)

type QuotasTabId = 'defaults' | 'capacity' | 'tenants' | 'requests' | 'audit'
type SavedProfileId = Exclude<QuotaProfileId, 'custom'>

function limitsEqual(left: QuotaLimits, right: QuotaLimits): boolean {
  return ASSIGN_RESOURCES.every((id) => left[id] === right[id])
}

/** Unconfigured / safeguard: every dimension at 0 blocks provisioning until capacity is assigned. */
function isAllZeroLimits(limits: QuotaLimits): boolean {
  return ASSIGN_RESOURCES.every((id) => limits[id] <= 0)
}

const ALL_ZERO_PROFILE_HELPER =
  'All dimensions are 0. Tenants using this profile cannot provision until capacity is assigned.'

export function ProviderAdminQuotasPage() {
  const [activeTab, setActiveTab] = useState<QuotasTabId>('defaults')
  const [profiles, setProfiles] = useState(() => listQuotaProfiles())
  const [profileId, setProfileId] = useState<SavedProfileId>('medium')
  const savedProfile = profiles.find((profile) => profile.id === profileId) ?? getQuotaProfile('medium')
  const [draftLimits, setDraftLimits] = useState<QuotaLimits>(() => ({ ...savedProfile.limits }))
  const [selectedTenantId, setSelectedTenantId] = useState(TENANT_QUOTA_ALLOCATIONS[0].tenantId)
  const [requests, setRequests] = useState<QuotaIncreaseRequest[]>(() => listQuotaRequests())
  const [auditEvents, setAuditEvents] = useState<QuotaAuditEvent[]>(() => listQuotaAuditEvents())
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  useEffect(() => {
    const refresh = () => {
      setRequests(listQuotaRequests())
      setAuditEvents(listQuotaAuditEvents())
      setProfiles(listQuotaProfiles())
    }
    window.addEventListener('osac-quota-foundation-changed', refresh)
    return () => window.removeEventListener('osac-quota-foundation-changed', refresh)
  }, [])

  const isDirty = !limitsEqual(draftLimits, savedProfile.limits)
  const selectedTenant =
    TENANT_QUOTA_ALLOCATIONS.find((tenant) => tenant.tenantId === selectedTenantId) ??
    TENANT_QUOTA_ALLOCATIONS[0]
  const selectedTenantProfileLabel =
    selectedTenant.profileId === 'custom'
      ? selectedTenant.limits.vcpu <= 0
        ? 'Unconfigured'
        : 'Custom'
      : profiles.find((profile) => profile.id === selectedTenant.profileId)?.label ??
        selectedTenant.profileId

  const capacityRows = useMemo(
    () =>
      ASSIGN_RESOURCES.map((dimensionId) => {
        const dimension = getQuotaDimension(dimensionId)
        const physical = PLATFORM_PHYSICAL_CAPACITY[dimensionId]
        const allocated = sumAllocated(dimensionId)
        const ratio = physical > 0 ? allocated / physical : 0
        return { dimension, physical, allocated, ratio }
      }),
    [],
  )

  const handleProfileChange = (nextId: SavedProfileId) => {
    const next = listQuotaProfiles().find((profile) => profile.id === nextId) ?? getQuotaProfile(nextId)
    setProfileId(nextId)
    setDraftLimits({ ...next.limits })
    setStatusMessage(null)
  }

  const setLimit = (dimensionId: QuotaDimensionId, value: number) => {
    setDraftLimits((current) => ({
      ...current,
      [dimensionId]: Math.max(0, value),
    }))
    setStatusMessage(null)
  }

  const handleSaveDefaults = () => {
    if (profileId === 'unlimited') {
      return
    }
    const saved = saveQuotaProfileLimits(profileId, draftLimits)
    setProfiles(listQuotaProfiles())
    setDraftLimits({ ...saved.limits })
    setAuditEvents(listQuotaAuditEvents())
    setStatusMessage(
      isAllZeroLimits(saved.limits)
        ? `${saved.label} profile saved with all dimensions at 0`
        : `${saved.label} profile saved`,
    )
  }

  const showAllZeroHelper = profileId !== 'unlimited' && isAllZeroLimits(draftLimits)

  const handleDiscardDefaults = () => {
    setDraftLimits({ ...savedProfile.limits })
    setStatusMessage(null)
  }

  const pendingCount = requests.filter((item) => item.status === 'pending').length

  const handleResolve = (id: string, decision: 'approved' | 'denied') => {
    resolveQuotaIncreaseRequest(id, decision)
    setRequests(listQuotaRequests())
    setAuditEvents(listQuotaAuditEvents())
  }

  return (
    <div className="provider-admin-workspace-page provider-admin-quotas">
      <ProviderAdminWorkspacePageHeader
        title="Quotas"
        lede="Platform quota profiles, capacity, and increase requests."
      />

      <Tabs
        activeKey={activeTab}
        onSelect={(_event, eventKey) => setActiveTab(String(eventKey) as QuotasTabId)}
        aria-label="Quota management"
        className="provider-admin-quotas__tabs"
      >
        <Tab eventKey="defaults" title={<TabTitleText>Defaults</TabTitleText>} />
        <Tab eventKey="capacity" title={<TabTitleText>Capacity</TabTitleText>} />
        <Tab eventKey="tenants" title={<TabTitleText>Tenants</TabTitleText>} />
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
        <Tab eventKey="audit" title={<TabTitleText>Audit</TabTitleText>} />
      </Tabs>

      {activeTab === 'defaults' ? (
        <Card className="provider-admin-quotas__profiles">
          <CardBody>
            <div className="provider-admin-quotas__defaults-toolbar">
              <ToggleGroup
                aria-label="Quota profile"
                className="provider-admin-quotas__toggle-group"
              >
                {profiles.map((profile) => (
                  <ToggleGroupItem
                    key={profile.id}
                    text={profile.label}
                    isSelected={profileId === profile.id}
                    onChange={() => handleProfileChange(profile.id as SavedProfileId)}
                  />
                ))}
              </ToggleGroup>

              <Flex
                gap={{ default: 'gapSm' }}
                alignItems={{ default: 'alignItemsCenter' }}
                className="provider-admin-quotas__defaults-actions"
              >
                <FlexItem className="provider-admin-quotas__defaults-status" aria-live="polite">
                  {isDirty ? (
                    <Content component="p" className="provider-admin-quotas__defaults-status-text">
                      Unsaved changes
                    </Content>
                  ) : statusMessage ? (
                    <Content
                      component="p"
                      className="provider-admin-quotas__defaults-status-text provider-admin-quotas__defaults-status-text--success"
                    >
                      {statusMessage}
                    </Content>
                  ) : null}
                </FlexItem>
                <Button
                  variant="primary"
                  onClick={handleSaveDefaults}
                  isDisabled={!isDirty || profileId === 'unlimited'}
                >
                  Save profile
                </Button>
                <Button
                  variant="link"
                  onClick={handleDiscardDefaults}
                  isDisabled={!isDirty || profileId === 'unlimited'}
                >
                  Discard
                </Button>
              </Flex>
            </div>

            {showAllZeroHelper ? (
              <Alert
                variant="warning"
                isInline
                title={ALL_ZERO_PROFILE_HELPER}
                className="provider-admin-quotas__all-zero-helper"
              />
            ) : null}

            <div className="provider-admin-quotas__limits-by-domain">
              {QUOTA_DOMAINS.map((domain) => (
                <section
                  key={domain.id}
                  className="provider-admin-quotas__limits-domain"
                  aria-labelledby={`quota-domain-${domain.id}`}
                >
                  <Content
                    component="h3"
                    id={`quota-domain-${domain.id}`}
                    className="provider-admin-quotas__limits-domain-title"
                  >
                    {domain.label}
                  </Content>
                  <Form className="provider-admin-quotas__limits-form">
                    {getDomainDimensions(domain.id).map((dimension) => {
                      const unlimited = profileId === 'unlimited'
                      return (
                        <FormGroup
                          key={dimension.id}
                          label={
                            unlimited
                              ? `${dimension.label} (∞)`
                              : `${dimension.label} (${dimension.unit})`
                          }
                          fieldId={`quota-${dimension.id}`}
                        >
                          <NumberInput
                            id={`quota-${dimension.id}`}
                            value={unlimited ? 0 : draftLimits[dimension.id]}
                            min={0}
                            isDisabled={unlimited}
                            onMinus={() =>
                              setLimit(dimension.id, draftLimits[dimension.id] - 1)
                            }
                            onPlus={() =>
                              setLimit(dimension.id, draftLimits[dimension.id] + 1)
                            }
                            onChange={(event) => {
                              const next = Number((event.target as HTMLInputElement).value)
                              if (Number.isFinite(next)) {
                                setLimit(dimension.id, next)
                              }
                            }}
                          />
                        </FormGroup>
                      )
                    })}
                  </Form>
                </section>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : null}

      {activeTab === 'capacity' ? (
        <Card className="provider-admin-quotas__capacity">
          <CardBody>
            <Content component="p" className="provider-admin-quotas__section-lede">
              Over-commit ratios stop admins from over-promising scarce hardware such as GPUs.
            </Content>
            <Table aria-label="Platform capacity allocation" className="provider-admin-quotas__table">
              <Thead>
                <Tr>
                  <Th>Dimension</Th>
                  <Th>Allocated / physical</Th>
                  <Th>Ratio</Th>
                </Tr>
              </Thead>
              <Tbody>
                {capacityRows.map(({ dimension, physical, allocated, ratio }) => {
                  const tone = getQuotaThresholdTone(allocated, physical)
                  return (
                    <Tr key={dimension.id}>
                      <Td dataLabel="Dimension">{dimension.label}</Td>
                      <Td dataLabel="Allocated / physical">
                        <div className="provider-admin-quotas__progress">
                          <Content component="p">
                            {allocated} / {physical} {dimension.unit}
                          </Content>
                          <Progress
                            value={getQuotaPercent(allocated, physical)}
                            measureLocation={ProgressMeasureLocation.none}
                            size="sm"
                            variant={toProgressVariant(tone)}
                            aria-label={`${dimension.label} allocated ${allocated} of ${physical}`}
                          />
                        </div>
                      </Td>
                      <Td dataLabel="Ratio">
                        <Label color={ratio > 1 ? 'orange' : ratio >= 0.9 ? 'red' : 'green'}>
                          {ratio.toFixed(2)}×
                        </Label>
                      </Td>
                    </Tr>
                  )
                })}
              </Tbody>
            </Table>
          </CardBody>
        </Card>
      ) : null}

      {activeTab === 'tenants' ? (
        <Card className="provider-admin-quotas__tenants">
          <CardBody>
            <div className="provider-admin-quotas__tenant-toolbar">
              <div className="provider-admin-quotas__tenant-select">
                <label
                  htmlFor="quota-tenant-select"
                  className="provider-admin-quotas__tenant-select-label"
                >
                  Tenant
                </label>
                <FormSelect
                  id="quota-tenant-select"
                  value={selectedTenantId}
                  onChange={(_event, value) => setSelectedTenantId(value)}
                  aria-label="Select tenant"
                >
                  {TENANT_QUOTA_ALLOCATIONS.map((tenant) => (
                    <FormSelectOption
                      key={tenant.tenantId}
                      value={tenant.tenantId}
                      label={tenant.tenantName}
                    />
                  ))}
                </FormSelect>
              </div>

              <div className="provider-admin-quotas__tenant-summary" aria-live="polite">
                <Label color="grey" isCompact>
                  {selectedTenantProfileLabel}
                </Label>
                {(
                  [
                    ['vCPU', selectedTenant.used.vcpu, selectedTenant.limits.vcpu],
                    [
                      'Memory',
                      selectedTenant.used.memoryGiB,
                      selectedTenant.limits.memoryGiB,
                      'GiB',
                    ],
                    [
                      'GPUs',
                      totalGpuUsed(selectedTenant.used),
                      totalGpuLimit(selectedTenant.limits),
                    ],
                    [
                      'Images',
                      selectedTenant.used.imageCount,
                      selectedTenant.limits.imageCount,
                    ],
                  ] as const
                ).map(([label, used, limit, unit]) => {
                  const unlimited = selectedTenant.profileId === 'unlimited'
                  return (
                    <span key={label} className="provider-admin-quotas__tenant-summary-item">
                      <span className="provider-admin-quotas__tenant-summary-label">{label}</span>
                      <span className="provider-admin-quotas__tenant-summary-value">
                        {used}/{unlimited ? '∞' : limit}
                        {unit ? ` ${unit}` : ''}
                      </span>
                    </span>
                  )
                })}
              </div>
            </div>

            <QuotaTenantDetailPanel
              key={selectedTenant.tenantId}
              used={selectedTenant.used}
              limits={selectedTenant.limits}
              allocatedToProjects={selectedTenant.allocatedToProjects}
            />
          </CardBody>
        </Card>
      ) : null}

      {activeTab === 'requests' ? (
        <Card className="provider-admin-quotas__requests">
          <CardBody>
            <Content component="p" className="provider-admin-quotas__section-lede">
              Approve to raise the tenant limit; deny leaves current usage unchanged.
            </Content>
            <Table aria-label="Quota increase requests" className="provider-admin-quotas__table">
              <Thead>
                <Tr>
                  <Th>Tenant</Th>
                  <Th>Request</Th>
                  <Th>Requested by</Th>
                  <Th>Status</Th>
                  <Th screenReaderText="Actions" />
                </Tr>
              </Thead>
              <Tbody>
                {requests.map((item) => (
                  <Tr key={item.id}>
                    <Td dataLabel="Tenant">
                      <Content component="p" className="provider-admin-quotas__primary-cell">
                        {item.tenantName}
                      </Content>
                      {item.projectName ? (
                        <Content component="p" className="provider-admin-quotas__secondary-cell">
                          Project: {item.projectName}
                        </Content>
                      ) : null}
                    </Td>
                    <Td dataLabel="Request">{item.summary}</Td>
                    <Td dataLabel="Requested by">{item.requestedBy}</Td>
                    <Td dataLabel="Status">
                      <Label
                        color={
                          item.status === 'approved'
                            ? 'green'
                            : item.status === 'denied'
                              ? 'red'
                              : 'orange'
                        }
                      >
                        {item.status}
                      </Label>
                    </Td>
                    <Td dataLabel="Actions">
                      {item.status === 'pending' ? (
                        <Flex gap={{ default: 'gapSm' }}>
                          <Button
                            variant="primary"
                            onClick={() => handleResolve(item.id, 'approved')}
                          >
                            Approve
                          </Button>
                          <Button
                            variant="secondary"
                            onClick={() => handleResolve(item.id, 'denied')}
                          >
                            Deny
                          </Button>
                        </Flex>
                      ) : (
                        <Content component="p" className="provider-admin-quotas__secondary-cell">
                          {item.resolvedBy ?? '—'}
                        </Content>
                      )}
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </CardBody>
        </Card>
      ) : null}

      {activeTab === 'audit' ? (
        <Card className="provider-admin-quotas__audit">
          <CardBody>
            <Content component="p" className="provider-admin-quotas__section-lede">
              Audit trail for profile applies, limit changes, increase decisions, and project
              reallocations. Historical reporting and billing stay out of scope.
            </Content>
            <Table aria-label="Quota audit history" className="provider-admin-quotas__table">
              <Thead>
                <Tr>
                  <Th>When</Th>
                  <Th>Actor</Th>
                  <Th>Action</Th>
                  <Th>Detail</Th>
                </Tr>
              </Thead>
              <Tbody>
                {auditEvents.map((event) => (
                  <Tr key={event.id}>
                    <Td dataLabel="When">
                      {event.at.includes('T')
                        ? new Date(event.at).toLocaleString()
                        : event.at}
                    </Td>
                    <Td dataLabel="Actor">{event.actor}</Td>
                    <Td dataLabel="Action">{event.action}</Td>
                    <Td dataLabel="Detail">{event.detail}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </CardBody>
        </Card>
      ) : null}
    </div>
  )
}
