import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircleIcon } from '@patternfly/react-icons/dist/esm/icons/check-circle-icon'
import { ExternalLinkAltIcon } from '@patternfly/react-icons/dist/esm/icons/external-link-alt-icon'
import { SyncIcon } from '@patternfly/react-icons/dist/esm/icons/sync-icon'
import { UsersIcon } from '@patternfly/react-icons/dist/esm/icons/users-icon'
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardTitle,
  Content,
  FormSelect,
  FormSelectOption,
  Label,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from '@patternfly/react-core'
import { Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table'
import {
  BILLING_PLATFORM_OPTIONS,
  getBillingPlatformOption,
  type BillingPlatformId,
} from '../billing/billingPlatforms'
import {
  buildM360AccountDetailPath,
  formatM360PortalValue,
  getM360AccountStatusLabelColor,
  getM360AccountTenantName,
  getM360ApprovalStatusLabelColor,
  listM360PortalAccounts,
  type M360BillingAccount,
} from '../billing/m360Accounts'
import { listZuoraPortalAccounts } from '../billing/zuoraAccounts'
import { M360BillingAccountLink } from '../components/billing/M360BillingAccountLink'
import { ProviderAdminWorkspacePageHeader } from '../components/provider-admin/ProviderAdminWorkspacePageHeader'
import { RouterButton } from '../components/RouterButton'
import type { RegisteredOrganization } from '../providerAdmin/organizations'
import { getProviderRegisteredOrganizations } from '../providerSetup/storage'
import { buildProviderOrganizationWorkspacePath } from '../shared/workspaceNavUrl'

const M360_ACCOUNTS_PATH = '/m360/accounts'

type BillingPlatformFilter = 'all' | BillingPlatformId

type LinkedBillingAccountRow = {
  platformId: BillingPlatformId
  account: M360BillingAccount
}

function findOrganizationForBillingAccount(
  account: M360BillingAccount,
  organizations: RegisteredOrganization[],
): RegisteredOrganization | null {
  const references = [
    account.linkedTenantSlug,
    account.externalId,
    account.accountName,
  ].filter((value): value is string => Boolean(value?.trim()))

  return (
    organizations.find((organization) =>
      references.some(
        (reference) =>
          organization.slug === reference ||
          organization.tenantId === reference ||
          organization.name === reference ||
          organization.m360AccountId === reference ||
          organization.billingAccountId === reference ||
          organization.billingAccountName === reference,
      ),
    ) ?? null
  )
}

function isLinkedTenantAccount(account: M360BillingAccount): boolean {
  return Boolean(account.externalId?.trim() || account.linkedTenantSlug?.trim())
}

function toLinkedRows(
  platformId: BillingPlatformId,
  accounts: readonly M360BillingAccount[],
): LinkedBillingAccountRow[] {
  return accounts.filter(isLinkedTenantAccount).map((account) => ({ platformId, account }))
}

export function ProviderAdminBillingPage() {
  const [platformFilter, setPlatformFilter] = useState<BillingPlatformFilter>('all')
  const organizations = useMemo(() => getProviderRegisteredOrganizations(), [])
  const m360Accounts = useMemo(() => listM360PortalAccounts(), [])
  const zuoraAccounts = useMemo(() => listZuoraPortalAccounts(), [])

  const allLinkedRows = useMemo(() => {
    const rows = [
      ...toLinkedRows('m360', m360Accounts),
      ...toLinkedRows('zuora', zuoraAccounts),
    ]
    return rows.sort((left, right) =>
      getM360AccountTenantName(left.account).localeCompare(
        getM360AccountTenantName(right.account),
      ),
    )
  }, [m360Accounts, zuoraAccounts])

  const linkedRows = useMemo(
    () =>
      platformFilter === 'all'
        ? allLinkedRows
        : allLinkedRows.filter((row) => row.platformId === platformFilter),
    [allLinkedRows, platformFilter],
  )

  const activeCount = useMemo(() => {
    const accounts =
      platformFilter === 'zuora'
        ? zuoraAccounts
        : platformFilter === 'm360'
          ? m360Accounts
          : [...m360Accounts, ...zuoraAccounts]
    return accounts.filter((account) => account.accountStatus === 'Active').length
  }, [m360Accounts, platformFilter, zuoraAccounts])

  const linkedCount = linkedRows.length
  const selectedPlatform = getBillingPlatformOption(
    platformFilter === 'all' ? null : platformFilter,
  )

  return (
    <div className="provider-admin-workspace-page provider-admin-billing">
      <ProviderAdminWorkspacePageHeader
        title="Billing"
        lede="Account status comes from the connected billing platform. Linked tenants have an External ID set for this platform."
        action={
          <RouterButton
            to={M360_ACCOUNTS_PATH}
            variant="primary"
            icon={<ExternalLinkAltIcon aria-hidden />}
            iconPosition="end"
          >
            Open M360 accounts
          </RouterButton>
        }
      />

      <Alert variant="info" isInline title="Account balances are not shown in this console">
        <Content component="p">
          External billing platforms are used for account status and tenant linking only.
        </Content>
      </Alert>

      <div className="provider-admin-billing__kpi-grid provider-admin-billing__kpi-grid--two">
        <Card isFullHeight className="provider-admin-billing__kpi-card">
          <CardHeader>
            <CardTitle>
              <CheckCircleIcon className="provider-admin-billing__kpi-icon" aria-hidden />
              Active billing accounts
            </CardTitle>
          </CardHeader>
          <CardBody>
            <Title headingLevel="h2" size="4xl" className="provider-admin-billing__kpi-value">
              {activeCount}
            </Title>
            <Content component="p" className="provider-admin-billing__kpi-hint">
              {selectedPlatform
                ? `Accounts with Active status in ${selectedPlatform.shortLabel}`
                : 'Accounts with Active status across connected platforms'}
            </Content>
          </CardBody>
        </Card>

        <Card isFullHeight className="provider-admin-billing__kpi-card">
          <CardHeader>
            <CardTitle>
              <UsersIcon className="provider-admin-billing__kpi-icon" aria-hidden />
              Linked tenants
            </CardTitle>
          </CardHeader>
          <CardBody>
            <Title headingLevel="h2" size="4xl" className="provider-admin-billing__kpi-value">
              {linkedCount}
            </Title>
            <Content component="p" className="provider-admin-billing__kpi-hint">
              Billing accounts linked to a tenant
            </Content>
          </CardBody>
        </Card>
      </div>

      <Card className="provider-admin-billing__table-card">
        <CardHeader>
          <CardTitle>Linked tenants</CardTitle>
        </CardHeader>
        <CardBody>
          <Toolbar className="provider-admin-billing__table-toolbar">
            <ToolbarContent alignItems="center">
              <ToolbarGroup gap={{ default: 'gapSm' }}>
                <ToolbarItem>
                  <FormSelect
                    className="provider-admin-billing__platform-filter"
                    id="billing-platform-filter"
                    value={platformFilter}
                    onChange={(_event, value) =>
                      setPlatformFilter(value as BillingPlatformFilter)
                    }
                    aria-label="Filter by billing platform"
                  >
                    <FormSelectOption value="all" label="All platforms" />
                    {BILLING_PLATFORM_OPTIONS.map((platform) => (
                      <FormSelectOption
                        key={platform.id}
                        value={platform.id}
                        label={platform.label}
                      />
                    ))}
                  </FormSelect>
                </ToolbarItem>
                <ToolbarItem>
                  <Button variant="secondary" icon={<SyncIcon aria-hidden />} iconPosition="end">
                    Refresh
                  </Button>
                </ToolbarItem>
              </ToolbarGroup>
              <ToolbarGroup align={{ default: 'alignEnd' }} gap={{ default: 'gapSm' }}>
                <ToolbarItem>
                  <Content component="p" className="provider-admin-billing__table-meta">
                    {linkedRows.length} linked{' '}
                    {linkedRows.length === 1 ? 'tenant' : 'tenants'}
                  </Content>
                </ToolbarItem>
              </ToolbarGroup>
            </ToolbarContent>
          </Toolbar>

          {linkedRows.length === 0 ? (
            <Content component="p" className="provider-admin-billing__empty">
              No billing accounts are linked to a tenant yet. Link an account during tenant
              onboarding, or open a billing platform to manage linking.
            </Content>
          ) : (
            <Table
              aria-label="Linked tenants"
              className="provider-admin-billing__table catalog-data-table"
            >
              <Thead>
                <Tr>
                  <Th>Linked tenant</Th>
                  <Th>Platform</Th>
                  <Th>Billing account</Th>
                  <Th>Account number</Th>
                  <Th>Status</Th>
                  <Th>Approval</Th>
                  <Th>External ID</Th>
                </Tr>
              </Thead>
              <Tbody>
                {linkedRows.map(({ platformId, account }) => {
                  const platformLabel =
                    getBillingPlatformOption(platformId)?.shortLabel ?? platformId
                  const accountName = getM360AccountTenantName(account)
                  const statusColor = getM360AccountStatusLabelColor(account.accountStatus)
                  const approvalColor = getM360ApprovalStatusLabelColor(account.approvalStatus)
                  const linkedOrganization = findOrganizationForBillingAccount(
                    account,
                    organizations,
                  )
                  const linkedTenantLabel =
                    linkedOrganization?.name ||
                    account.linkedTenantSlug ||
                    account.externalId

                  return (
                    <Tr
                      key={`${platformId}-${account.accountId}`}
                      className={
                        account.accountStatus === 'Inactive'
                          ? 'provider-admin-billing__table-row--inactive'
                          : undefined
                      }
                    >
                      <Td dataLabel="Linked tenant">
                        {linkedOrganization ? (
                          <Link
                            to={buildProviderOrganizationWorkspacePath(linkedOrganization.id)}
                            className="provider-admin-billing__tenant-link"
                          >
                            {linkedTenantLabel}
                          </Link>
                        ) : (
                          formatM360PortalValue(linkedTenantLabel)
                        )}
                      </Td>
                      <Td dataLabel="Platform">
                        <Label isCompact>{platformLabel}</Label>
                      </Td>
                      <Td dataLabel="Billing account">
                        {platformId === 'm360' ? (
                          <M360BillingAccountLink
                            to={buildM360AccountDetailPath(accountName)}
                            className="provider-admin-billing__account-link"
                          >
                            {formatM360PortalValue(account.accountName)}
                          </M360BillingAccountLink>
                        ) : (
                          formatM360PortalValue(account.accountName)
                        )}
                      </Td>
                      <Td dataLabel="Account number">
                        {formatM360PortalValue(account.accountNumber)}
                      </Td>
                      <Td dataLabel="Status">
                        {statusColor ? (
                          <Label color={statusColor} isCompact>
                            {account.accountStatus}
                          </Label>
                        ) : (
                          '—'
                        )}
                      </Td>
                      <Td dataLabel="Approval">
                        <Label color={approvalColor} isCompact>
                          {account.approvalStatus}
                        </Label>
                      </Td>
                      <Td dataLabel="External ID">
                        {formatM360PortalValue(account.externalId)}
                      </Td>
                    </Tr>
                  )
                })}
              </Tbody>
            </Table>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
