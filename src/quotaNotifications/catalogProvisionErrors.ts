/** Demo related checks for a Provider Admin catalog validation alert. */

export type CatalogProvisionRelatedError = {
  id: string
  title: string
  detail: string
  timestamp: string
}

/** Primary catalog issue called out by the grouped notification. */
export const CATALOG_PROVISION_FAILURE = {
  catalogItemDisplayName: 'cluster-node-sets-object',
  summary: "Template validation failed — tenants can't launch until checks pass.",
} as const

export const CATALOG_PROVISION_RELATED_ERRORS: readonly CatalogProvisionRelatedError[] = [
  {
    id: 'cpe-01',
    title: 'Master template revision mismatch',
    detail: 'Catalog item pins template rev 14; inventory master is on rev 16.',
    timestamp: '3 hr ago',
  },
  {
    id: 'cpe-02',
    title: 'Host type unavailable',
    detail: 'gpu.large is referenced by the default node set but has 0 free machines.',
    timestamp: '3 hr ago',
  },
  {
    id: 'cpe-03',
    title: 'Rate card line incomplete',
    detail: 'No hourly rate for host type gpu.large on the attached rate card.',
    timestamp: '2 hr ago',
  },
]
