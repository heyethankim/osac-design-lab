/**
 * Provider Admin Catalog → Add-on operators library.
 * Publish state is local-only so Create catalog item can offer published operators.
 */

import {
  CLUSTER_ADDON_OPERATORS,
  type ClusterAddonOperatorDefinition,
} from '../catalog/clusterAddonOperators'
import { getProviderCatalogItems } from '../providerSetup/storage'
import { storageGet, storageSet } from '../quotaNotifications/demoStorage'

const PUBLISH_KEY = 'osac.catalog.addonOperators.publish.v1'

/** Operators published by default (used by the demo cluster-addon-operators item). */
const DEFAULT_PUBLISHED_IDS: ReadonlyArray<string> = [
  'nvidia-gpu-operator',
  'node-feature-discovery',
]

export type AddonOperatorPublishStatus = 'published' | 'unpublished'

export type CatalogAddonOperatorRow = ClusterAddonOperatorDefinition & {
  status: AddonOperatorPublishStatus
}

function readPublishedIds(): Set<string> {
  try {
    const raw = storageGet(PUBLISH_KEY)
    if (!raw) {
      return new Set(DEFAULT_PUBLISHED_IDS)
    }
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((id): id is string => typeof id === 'string'))
    }
  } catch {
    /* ignore */
  }
  return new Set(DEFAULT_PUBLISHED_IDS)
}

function writePublishedIds(ids: Set<string>): void {
  storageSet(PUBLISH_KEY, JSON.stringify([...ids]))
  window.dispatchEvent(new CustomEvent('osac-addon-operators-changed'))
}

export function listCatalogAddonOperators(): CatalogAddonOperatorRow[] {
  const published = readPublishedIds()
  return CLUSTER_ADDON_OPERATORS.map((operator): CatalogAddonOperatorRow => ({
    ...operator,
    status: published.has(operator.id) ? 'published' : 'unpublished',
  })).sort((left, right) => left.name.localeCompare(right.name))
}

export function listPublishedCatalogAddonOperators(): ClusterAddonOperatorDefinition[] {
  return listCatalogAddonOperators()
    .filter((operator) => operator.status === 'published')
    .map(({ status: _status, ...operator }) => operator)
}

export function getCatalogAddonOperator(
  operatorId: string,
): CatalogAddonOperatorRow | null {
  return listCatalogAddonOperators().find((operator) => operator.id === operatorId) ?? null
}

export function setCatalogAddonOperatorPublished(
  operatorId: string,
  published: boolean,
): CatalogAddonOperatorRow | null {
  const ids = readPublishedIds()
  if (published) {
    ids.add(operatorId)
  } else {
    ids.delete(operatorId)
  }
  writePublishedIds(ids)
  return getCatalogAddonOperator(operatorId)
}

export function formatOpenShiftMinorBound(minor: number | null | undefined): string {
  if (typeof minor !== 'number') {
    return '—'
  }
  return `4.${minor}.0`
}

/** Compact table/card display, e.g. `4.6.0 – 4.18.0` or `— – 4.18.0`. */
export function formatOpenShiftMinorRange(
  minMinor: number | null | undefined,
  maxMinor: number | null | undefined,
): string {
  return `${formatOpenShiftMinorBound(minMinor)} – ${formatOpenShiftMinorBound(maxMinor)}`
}

export type AddonOperatorCatalogUsage = {
  catalogItemId: string
  displayName: string
}

/** Catalog items that currently attach this operator. */
export function listCatalogItemsUsingAddonOperator(
  operatorId: string,
): AddonOperatorCatalogUsage[] {
  return getProviderCatalogItems()
    .filter((item) =>
      (item.addonOperators ?? []).some((entry) => entry.operatorId === operatorId),
    )
    .map((item) => ({
      catalogItemId: item.catalogItemId,
      displayName: item.displayName,
    }))
}
