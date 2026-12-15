import { useState } from 'react'
import {
  Button,
  Content,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Label,
  Switch,
  Tab,
  Tabs,
  TabTitleText,
} from '@patternfly/react-core'
import { ExpandableRowContent, Table, Tbody, Td, Th, Thead, Tr } from '@patternfly/react-table'
import {
  formatOpenShiftMinorBound,
  type CatalogAddonOperatorRow,
  type AddonOperatorCatalogUsage,
} from '../../providerAdmin/addonOperatorsCatalog'
import {
  addonOperatorInstallStatusColor,
  addonOperatorInstallStatusLabel,
  getAddonOperatorFleetSummary,
  listAddonOperatorClusterInstalls,
  type AddonOperatorClusterInstall,
} from '../../providerAdmin/addonOperatorFleetHealth'
import { EntityDetailsPageShell } from '../shared/EntityDetailsPageShell'
import { AddonOperatorFleetHealthBadges } from './AddonOperatorFleetHealthBadges'

type AddonOperatorDetailsTab = 'details' | 'cluster-health'

type AddonOperatorDetailsPageProps = {
  operator: CatalogAddonOperatorRow
  usedBy: readonly AddonOperatorCatalogUsage[]
  onBack: () => void
  onPublishedChange: (published: boolean) => void
  onOpenCatalogItem?: (catalogItemId: string) => void
}

export function AddonOperatorDetailsPage({
  operator,
  usedBy,
  onBack,
  onPublishedChange,
  onOpenCatalogItem,
}: AddonOperatorDetailsPageProps) {
  const isPublished = operator.status === 'published'
  const [activeTab, setActiveTab] = useState<AddonOperatorDetailsTab>('details')
  const fleetSummary = getAddonOperatorFleetSummary(operator.id)
  const clusterInstalls = listAddonOperatorClusterInstalls(operator.id)
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set())

  const toggleExpanded = (installId: string) => {
    setExpandedIds((current) => {
      const next = new Set(current)
      if (next.has(installId)) {
        next.delete(installId)
      } else {
        next.add(installId)
      }
      return next
    })
  }

  return (
    <EntityDetailsPageShell
      parentLabel="Add-on operators"
      onBack={onBack}
      title={operator.name}
      description={operator.description}
      icon={
        <img
          src={operator.logoSrc}
          alt=""
          width={40}
          height={40}
          className="provider-admin-addon-operators__detail-logo"
        />
      }
      actions={
        <Switch
          id={`addon-operator-detail-publish-${operator.id}`}
          label={isPublished ? 'Published' : 'Unpublished'}
          isChecked={isPublished}
          onChange={(_event, checked) => onPublishedChange(checked)}
        />
      }
    >
      <Tabs
        activeKey={activeTab}
        onSelect={(_event, eventKey) =>
          setActiveTab(String(eventKey) as AddonOperatorDetailsTab)
        }
        aria-label={`${operator.name} details`}
        className="provider-admin-addon-operators__detail-tabs"
      >
        <Tab eventKey="details" title={<TabTitleText>Details</TabTitleText>} />
        <Tab
          eventKey="cluster-health"
          title={
            <TabTitleText>
              Cluster health
              {clusterInstalls.length > 0 ? ` (${clusterInstalls.length})` : ''}
            </TabTitleText>
          }
        />
      </Tabs>

      {activeTab === 'details' ? (
        <div className="entity-details-page__columns entity-details-page__columns--2">
          <div className="entity-details-page__column">
            <DescriptionList
              isCompact
              className="entity-details-page__dl"
              aria-label={`${operator.name} details`}
            >
              <DescriptionListGroup>
                <DescriptionListTerm>Category</DescriptionListTerm>
                <DescriptionListDescription>{operator.category}</DescriptionListDescription>
              </DescriptionListGroup>
              <DescriptionListGroup>
                <DescriptionListTerm>Vendor</DescriptionListTerm>
                <DescriptionListDescription>{operator.vendor}</DescriptionListDescription>
              </DescriptionListGroup>
              <DescriptionListGroup>
                <DescriptionListTerm>OpenShift versions</DescriptionListTerm>
                <DescriptionListDescription>
                  {formatOpenShiftMinorBound(operator.minOpenShiftMinor)}
                  {' – '}
                  {formatOpenShiftMinorBound(operator.maxOpenShiftMinor)}
                </DescriptionListDescription>
              </DescriptionListGroup>
              <DescriptionListGroup>
                <DescriptionListTerm>Dependencies</DescriptionListTerm>
                <DescriptionListDescription>{operator.dependencyNote}</DescriptionListDescription>
              </DescriptionListGroup>
              <DescriptionListGroup>
                <DescriptionListTerm>Requirements</DescriptionListTerm>
                <DescriptionListDescription>
                  {operator.requirementNote.trim() || '—'}
                </DescriptionListDescription>
              </DescriptionListGroup>
            </DescriptionList>
          </div>
          <div className="entity-details-page__column">
            <DescriptionList
              isCompact
              className="entity-details-page__dl"
              aria-label={`${operator.name} catalog usage`}
            >
              <DescriptionListGroup>
                <DescriptionListTerm>Used by catalog items</DescriptionListTerm>
                <DescriptionListDescription>
                  {usedBy.length === 0 ? (
                    'None yet'
                  ) : (
                    <ul className="provider-admin-addon-operators__used-by">
                      {usedBy.map((item) => (
                        <li key={item.catalogItemId}>
                          {onOpenCatalogItem ? (
                            <Button
                              variant="link"
                              isInline
                              onClick={() => onOpenCatalogItem(item.catalogItemId)}
                            >
                              {item.displayName}
                            </Button>
                          ) : (
                            item.displayName
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </DescriptionListDescription>
              </DescriptionListGroup>
            </DescriptionList>
          </div>
        </div>
      ) : (
        <div className="provider-admin-addon-operators__cluster-health">
          <AddonOperatorFleetHealthBadges summary={fleetSummary} />

          {clusterInstalls.length === 0 ? (
            <Content component="p">No provisioned clusters are using this operator yet.</Content>
          ) : (
            <Table
              aria-label={`Clusters using ${operator.name}`}
              className="provider-admin-quotas__table provider-admin-addon-operators__health-table"
            >
              <Thead>
                <Tr>
                  <Th screenReaderText="Expand" />
                  <Th>Cluster</Th>
                  <Th>Tenant</Th>
                  <Th>Catalog item</Th>
                  <Th>Status</Th>
                  <Th>Updated</Th>
                </Tr>
              </Thead>
              {clusterInstalls.map((install, rowIndex) => (
                <ClusterHealthRow
                  key={install.id}
                  install={install}
                  rowIndex={rowIndex}
                  isExpanded={expandedIds.has(install.id)}
                  onToggle={() => toggleExpanded(install.id)}
                />
              ))}
            </Table>
          )}
        </div>
      )}
    </EntityDetailsPageShell>
  )
}

function ClusterHealthRow({
  install,
  rowIndex,
  isExpanded,
  onToggle,
}: {
  install: AddonOperatorClusterInstall
  rowIndex: number
  isExpanded: boolean
  onToggle: () => void
}) {
  const canExpand = Boolean(install.errorMessage)

  return (
    <Tbody isExpanded={canExpand ? isExpanded : undefined}>
      <Tr isContentExpanded={canExpand ? isExpanded : undefined}>
        <Td
          expand={
            canExpand
              ? {
                  rowIndex,
                  isExpanded,
                  onToggle,
                  expandId: `addon-operator-cluster-${install.id}`,
                }
              : undefined
          }
        />
        <Td dataLabel="Cluster">{install.clusterName}</Td>
        <Td dataLabel="Tenant">{install.tenantName}</Td>
        <Td dataLabel="Catalog item">{install.catalogItemName}</Td>
        <Td dataLabel="Status">
          <Label color={addonOperatorInstallStatusColor(install.status)} isCompact>
            {addonOperatorInstallStatusLabel(install.status)}
          </Label>
        </Td>
        <Td dataLabel="Updated">{install.updatedLabel}</Td>
      </Tr>
      {canExpand ? (
        <Tr isExpanded={isExpanded}>
          <Td />
          <Td colSpan={5} dataLabel="Error">
            <ExpandableRowContent>
              <Content component="p" className="provider-admin-addon-operators__health-error">
                {install.errorMessage}
              </Content>
            </ExpandableRowContent>
          </Td>
        </Tr>
      ) : null}
    </Tbody>
  )
}
