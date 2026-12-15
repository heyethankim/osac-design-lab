import { useState } from 'react'
import {
  Alert,
  Content,
  ExpandableSection,
  Label,
} from '@patternfly/react-core'
import {
  CATALOG_PROVISION_FAILURE,
  CATALOG_PROVISION_RELATED_ERRORS,
} from '../../quotaNotifications/catalogProvisionErrors'

/** Compact diagnostics for a catalog item detail — not for the Catalog list page. */
export function CatalogProvisionErrorsPanel() {
  const [isRelatedExpanded, setIsRelatedExpanded] = useState(false)
  const relatedCount = CATALOG_PROVISION_RELATED_ERRORS.length

  return (
    <div className="catalog-provision-errors catalog-provision-errors--detail">
      <Alert
        variant="warning"
        isInline
        title={`Publish blocked · ${relatedCount} checks — template validation failed`}
        className="catalog-provision-errors__alert"
      >
        <ExpandableSection
          toggleText={isRelatedExpanded ? 'Hide checks' : 'Show checks'}
          onToggle={(_event, isExpanded) => setIsRelatedExpanded(isExpanded)}
          isExpanded={isRelatedExpanded}
          className="catalog-provision-errors__related"
        >
          <ul className="catalog-provision-errors__list">
            {CATALOG_PROVISION_RELATED_ERRORS.map((error) => (
              <li key={error.id} className="catalog-provision-errors__item">
                <div className="catalog-provision-errors__item-header">
                  <Content component="p" className="catalog-provision-errors__item-title">
                    {error.title}
                  </Content>
                  <Label color="orange" isCompact>
                    Blocked
                  </Label>
                </div>
                <Content component="p" className="catalog-provision-errors__item-detail">
                  {error.detail}
                </Content>
                <Content component="p" className="catalog-provision-errors__item-time">
                  {error.timestamp}
                </Content>
              </li>
            ))}
          </ul>
        </ExpandableSection>
      </Alert>
    </div>
  )
}

export function isCatalogPublishBlockedDemoItem(displayName: string): boolean {
  return displayName === CATALOG_PROVISION_FAILURE.catalogItemDisplayName
}
