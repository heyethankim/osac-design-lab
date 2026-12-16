import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { syncWorkspaceCatalogItemParam, syncWorkspaceNavParam } from '../shared/workspaceNavUrl'
import { useWorkspaceWizardWidth } from '../shared/useWorkspaceWizardWidth'
import { TenantShell } from '../components/tenant/TenantShell'
import { DEMO_TENANT_DISPLAY_ADMIN, isDemoTenantId, type DemoTenantId } from '../demoTenant'
import {
  TOPIC_ADDON_OPERATORS,
  TOPIC_MULTI_SERVICE_CATALOG,
  TOPIC_NOTIFICATIONS,
  TOPIC_QUOTA_MANAGEMENT,
  TOPIC_SERVICE_ACCOUNTS,
  TOPIC_TENANT_CONTEXT_SWITCHER,
} from '../designHub/topics'
import { PlaceholderTenantAdminPage } from './PlaceholderTenantAdminPage'
import { ProviderAdminExternalNetworksPage } from './infrastructure/ProviderAdminExternalNetworksPage'
import { ProviderAdminVirtualNetworksPage } from './infrastructure/ProviderAdminVirtualNetworksPage'
import { TenantAdminCatalogPage } from './tenant-admin/TenantAdminCatalogPage'
import { TenantAdminOverviewPage } from './tenant-admin/TenantAdminOverviewPage'
import { TenantAdminAdministratorsPage } from './tenant-admin/TenantAdminAdministratorsPage'
import { TenantAdminBillingPage } from './tenant-admin/TenantAdminBillingPage'
import { TenantAdminProjectsTeamsPage } from './tenant-admin/TenantAdminProjectsTeamsPage'
import { TenantAdminNotificationsPage } from './tenant-admin/TenantAdminNotificationsPage'
import { TenantAdminQuotasPage } from './tenant-admin/TenantAdminQuotasPage'
import { TenantAdminServiceAccountsPage } from './tenant-admin/TenantAdminServiceAccountsPage'
import { TenantSecretsPage } from './tenant/TenantSecretsPage'
import { TenantUserInstancesPage } from './tenant-user/TenantUserInstancesPage'
import {
  TENANT_ADMIN_NAV_ITEMS,
  isServicesNavId,
  type TenantAdminNavId,
  type TenantAdminNavItem,
} from '../tenantAdmin/constants'
import {
  getTenantAdminDesign2NavItems,
  getTenantAdminDesign2PlaceholderCopy,
  isTenantAdminDesign2PlaceholderNavId,
} from '../tenantAdmin/design2Nav'
import { getWorkspaceOrganization } from '../tenantAdmin/organizations'
import { resolveOrganizationCompanyLogo } from '../providerAdmin/organizations'
import {
  getTenantActiveNav,
  ensureTenantDemoProjects,
  setTenantActiveNav,
  setTenantOnboardingComplete,
  addTenantProject,
} from '../tenantAdmin/storage'
import type { TenantProject } from '../tenantAdmin/projects'
import {
  getProjectScopeId,
  isAllProjectsScope,
  setProjectScopeId,
  type ProjectScopeId,
} from '../tenantUser/projectScope'
import type { CatalogServiceId } from '../providerSetup/templateDemo'
import {
  activateProviderRegisteredOrganizationBySlug,
  ensureProviderDemoOrganizations,
  getProviderCatalogDraft,
} from '../providerSetup/storage'
import {
  shouldHideDemoServicesInstances,
  syncNorthSummitBillingInactiveScenarioFromSearch,
} from '../demo/billingInactiveScenario'
import {
  addTenantUserInstance,
  ensureAddonOperatorsProvisionedCluster,
  ensureTenantDemoInstances,
  getOrEnsureTenantUserInstances,
  updateTenantUserInstance,
} from '../tenantUser/storage'
import {
  getTenantInstanceServiceId,
  isStickyDemoProvisioningInstance,
  type TenantInstance,
} from '../tenantUser/instances'
import {
  CLUSTER_PROVISIONING_DEMO_DURATION_MS,
  getClusterProvisioningDemoRemainingMs,
} from '../tenantUser/clusterProvisioning'
import {
  LAUNCH_INSTANCE_PROVISIONING_DURATION_MS,
  LAUNCH_INSTANCE_SERVICES_PROVISIONING_MS,
} from '../tenantUser/launchInstanceWizard'

const TENANT_ADMIN_PLACEHOLDER_PAGES: Partial<
  Record<TenantAdminNavId, { title: string; description: string }>
> = {
  'storage-volumes': {
    title: 'Volumes',
    description:
      'Create and manage the disks attached to your workloads. Read-only for the design preview.',
  },
  'administration-identity-providers': {
    title: 'Identity provider',
    description:
      'Plug in how people sign in — connect your IdP so the right folks get access.',
  },
}

function isTenantAdminNavId(value: string | null): value is TenantAdminNavId {
  return (
    value === 'overview' ||
    value === 'catalog' ||
    value === 'services-baremetal' ||
    value === 'services-clusters' ||
    value === 'services-models' ||
    value === 'services-virtual-machines' ||
    value === 'projects-teams' ||
    value === 'storage-volumes' ||
    value === 'administration-roles' ||
    value === 'administration-service-accounts' ||
    value === 'administration-quotas' ||
    value === 'administration-notifications' ||
    value === 'administration-billing' ||
    value === 'administration-identity-providers' ||
    value === 'administration-activity-log' ||
    value === 'networking-virtual-networks' ||
    value === 'networking-subnets' ||
    value === 'networking-security-groups' ||
    value === 'networking-external-ip-pools' ||
    value === 'secrets'
  )
}

function normalizeTenantAdminNavParam(value: string | null): TenantAdminNavId | null {
  if (isTenantAdminNavId(value)) {
    return value
  }
  // Drawer / deep-link aliases — bare ids are not Tenant Admin routes and would
  // otherwise fall through the workspace switch to Overview.
  if (value === 'notifications') {
    return 'administration-notifications'
  }
  if (value === 'quotas') {
    return 'administration-quotas'
  }
  if (value === 'administrators') {
    return 'administration-roles'
  }
  if (value === 'billing') {
    return 'administration-billing'
  }
  if (value === 'services' || value === 'my-instances' || value === 'instances') {
    return 'services-baremetal'
  }
  return null
}

function getLockedServiceIdFromNav(navId: TenantAdminNavId): CatalogServiceId | null {
  switch (navId) {
    case 'services-baremetal':
      return 'baremetal'
    case 'services-clusters':
      return 'cluster'
    case 'services-models':
      return 'models'
    case 'services-virtual-machines':
      return 'virtual-machine'
    default:
      return null
  }
}

function getServicesNavId(serviceId: CatalogServiceId): TenantAdminNavId {
  switch (serviceId) {
    case 'cluster':
      return 'services-clusters'
    case 'models':
      return 'services-models'
    case 'virtual-machine':
      return 'services-virtual-machines'
    default:
      return 'services-baremetal'
  }
}

/** Seeds Tenant Admin state so landing-page prototype links can open finished screens. */
function ensureTenantAdminPostOnboardingPrototype(
  tenant: string,
  navId: TenantAdminNavId,
  searchParams?: URLSearchParams,
) {
  setTenantOnboardingComplete(tenant)
  setTenantActiveNav(tenant, navId)
  ensureProviderDemoOrganizations()
  activateProviderRegisteredOrganizationBySlug(tenant)
  if (searchParams) {
    syncNorthSummitBillingInactiveScenarioFromSearch(searchParams)
  }
}

function readInitialTenantAdminNav(
  tenant: string,
  searchParams: URLSearchParams,
): TenantAdminNavId {
  const requestedNav = normalizeTenantAdminNavParam(searchParams.get('nav'))
  if (requestedNav) {
    ensureTenantAdminPostOnboardingPrototype(tenant, requestedNav, searchParams)
    return requestedNav
  }

  syncNorthSummitBillingInactiveScenarioFromSearch(searchParams)
  return getTenantActiveNav(tenant)
}

export function TenantAdminWorkspacePage() {
  const { tenant: tenantParam } = useParams<{ tenant: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  useWorkspaceWizardWidth()
  const isValidTenant = Boolean(tenantParam && isDemoTenantId(tenantParam))
  const tenant: DemoTenantId = isDemoTenantId(tenantParam ?? '')
    ? (tenantParam as DemoTenantId)
    : 'northsummit'

  const [organization, setOrganization] = useState(() => getWorkspaceOrganization(tenant))
  const [activeNavId, setActiveNavId] = useState<TenantAdminNavId>(() =>
    isValidTenant ? readInitialTenantAdminNav(tenant, searchParams) : 'overview',
  )
  const [projects, setProjects] = useState<TenantProject[]>(() => ensureTenantDemoProjects(tenant))
  const [projectScopeId, setProjectScopeIdState] = useState<ProjectScopeId>(() =>
    getProjectScopeId(tenant),
  )
  const [instances, setInstances] = useState(() => {
    if (!isValidTenant) {
      return []
    }
    if (shouldHideDemoServicesInstances(tenant)) {
      return []
    }
    return getOrEnsureTenantUserInstances(tenant, getWorkspaceOrganization(tenant).name)
  })
  const [openVirtualNetworkId, setOpenVirtualNetworkId] = useState<string | null>(null)
  const [openSubnetId, setOpenSubnetId] = useState<string | null>(null)
  const [openSecurityGroupId, setOpenSecurityGroupId] = useState<string | null>(null)
  const [openCatalogItemKey, setOpenCatalogItemKey] = useState<string | null>(null)
  const [openInstanceId, setOpenInstanceId] = useState<string | null>(null)
  const [openProjectId, setOpenProjectId] = useState<string | null>(null)
  const [openQuotaProjectId, setOpenQuotaProjectId] = useState<string | null>(null)
  const [navContentKey, setNavContentKey] = useState(0)
  const provisioningTimersRef = useRef<Map<string, number>>(new Map())

  useLayoutEffect(() => {
    if (!isValidTenant) {
      return
    }

    // Login and prototype shortcuts both land here with onboarding already complete.
    setTenantOnboardingComplete(tenant)
    ensureProviderDemoOrganizations()
    activateProviderRegisteredOrganizationBySlug(tenant)
    syncNorthSummitBillingInactiveScenarioFromSearch(searchParams)
    const workspaceOrganization = getWorkspaceOrganization(tenant)
    setOrganization(workspaceOrganization)
    const topic = searchParams.get('topic')?.trim()
    setInstances(
      shouldHideDemoServicesInstances(tenant)
        ? []
        : topic === TOPIC_ADDON_OPERATORS
          ? ensureAddonOperatorsProvisionedCluster(tenant, workspaceOrganization.name)
          : ensureTenantDemoInstances(tenant, workspaceOrganization.name),
    )
    setProjects(ensureTenantDemoProjects(tenant))
    setProjectScopeIdState(getProjectScopeId(tenant))

    const requestedNav = normalizeTenantAdminNavParam(searchParams.get('nav'))
    if (requestedNav) {
      ensureTenantAdminPostOnboardingPrototype(tenant, requestedNav, searchParams)
      setActiveNavId(requestedNav)
      setTenantActiveNav(tenant, requestedNav)
      return
    }

    syncWorkspaceNavParam(setSearchParams, getTenantActiveNav(tenant), { replace: true })
  }, [isValidTenant, searchParams, setSearchParams, tenant])

  if (!isValidTenant) {
    return <Navigate to="/" replace />
  }

  const catalogDraft = getProviderCatalogDraft()
  const displayName = organization.tenantAdminName ?? DEMO_TENANT_DISPLAY_ADMIN[tenant]
  const lockedServiceId = getLockedServiceIdFromNav(activeNavId)
  const topicId = searchParams.get('topic')?.trim()
  const designParam = searchParams.get('design')?.trim()
  const isMultiServiceCatalogDesign2 =
    topicId === TOPIC_MULTI_SERVICE_CATALOG && designParam === '2'
  const isTenantContextSwitcher =
    topicId === TOPIC_TENANT_CONTEXT_SWITCHER && (designParam === '2' || !designParam)
  const isQuotaManagementDesign2 =
    topicId === TOPIC_QUOTA_MANAGEMENT && (designParam === '2' || !designParam)
  const isNotificationsDesign2 =
    topicId === TOPIC_NOTIFICATIONS && (designParam === '2' || !designParam)
  const isAddonOperatorsDesign2 =
    topicId === TOPIC_ADDON_OPERATORS && (designParam === '2' || !designParam)
  const isServiceAccountsDesign2 =
    topicId === TOPIC_SERVICE_ACCOUNTS && designParam === '2'
  const useDesign2Nav =
    isMultiServiceCatalogDesign2 ||
    isTenantContextSwitcher ||
    isQuotaManagementDesign2 ||
    isNotificationsDesign2 ||
    isAddonOperatorsDesign2
  const navItems = useMemo((): TenantAdminNavItem[] => {
    if (useDesign2Nav) {
      return getTenantAdminDesign2NavItems()
    }
    if (!isServiceAccountsDesign2) {
      return [...TENANT_ADMIN_NAV_ITEMS]
    }
    return TENANT_ADMIN_NAV_ITEMS.map((item) => {
      if (item.id !== 'administration' || !item.children?.length) {
        return item
      }
      return {
        ...item,
        children: item.children.map((child) =>
          child.id === 'administration-roles' ? { ...child, label: 'Users' } : child,
        ),
      }
    })
  }, [isServiceAccountsDesign2, useDesign2Nav])

  const handleProjectScopeChange = (scopeId: ProjectScopeId) => {
    setProjectScopeIdState(scopeId)
    setProjectScopeId(tenant, scopeId)
  }

  const handleNavChange = (
    navId: string,
    options?: { notificationId?: string; notificationsTab?: 'rules' | null },
  ) => {
    const nextNavId =
      normalizeTenantAdminNavParam(navId) ??
      (isTenantAdminNavId(navId) ? navId : null)
    if (!nextNavId) {
      return
    }
    setActiveNavId(nextNavId)
    setTenantActiveNav(tenant, nextNavId)
    setNavContentKey((current) => current + 1)
    syncWorkspaceNavParam(setSearchParams, nextNavId, {
      showLanding: true,
      notificationId: options?.notificationId,
      notificationsTab: options?.notificationsTab,
    })
    if (isServicesNavId(nextNavId)) {
      const topic = searchParams.get('topic')?.trim()
      setInstances(
        shouldHideDemoServicesInstances(tenant)
          ? []
          : topic === TOPIC_ADDON_OPERATORS
            ? ensureAddonOperatorsProvisionedCluster(tenant, organization.name)
            : ensureTenantDemoInstances(tenant, organization.name),
      )
    }
  }

  const clearProvisioningTimer = (instanceId: string) => {
    const timeoutId = provisioningTimersRef.current.get(instanceId)
    if (timeoutId !== undefined) {
      window.clearTimeout(timeoutId)
      provisioningTimersRef.current.delete(instanceId)
    }
  }

  const scheduleProvisioningCompletion = (instanceId: string, delayMs: number) => {
    if (isStickyDemoProvisioningInstance(instanceId)) {
      return
    }
    clearProvisioningTimer(instanceId)
    const timeoutId = window.setTimeout(() => {
      setInstances((current) =>
        updateTenantUserInstance(
          tenant,
          instanceId,
          {
            status: 'running',
            provisionedAt: new Date().toISOString(),
          },
          current,
        ),
      )
      provisioningTimersRef.current.delete(instanceId)
    }, Math.max(0, delayMs))
    provisioningTimersRef.current.set(instanceId, timeoutId)
  }

  const handleProvisioningStarted = (instance: TenantInstance) => {
    setInstances((current) => addTenantUserInstance(tenant, instance, current))
    const serviceId = getTenantInstanceServiceId(instance)
    const delayMs =
      serviceId === 'cluster'
        ? CLUSTER_PROVISIONING_DEMO_DURATION_MS
        : LAUNCH_INSTANCE_PROVISIONING_DURATION_MS
    scheduleProvisioningCompletion(instance.id, delayMs)
  }

  const handleNavigateToServices = (instanceId: string, serviceId: CatalogServiceId) => {
    clearProvisioningTimer(instanceId)
    setInstances((current) =>
      updateTenantUserInstance(
        tenant,
        instanceId,
        {
          status: 'provisioning',
          provisionedAt: null,
        },
        current,
      ),
    )
    const delayMs =
      serviceId === 'cluster'
        ? (() => {
            const instance = getOrEnsureTenantUserInstances(tenant).find(
              (item) => item.id === instanceId,
            )
            return instance
              ? getClusterProvisioningDemoRemainingMs(instance.createdAt)
              : CLUSTER_PROVISIONING_DEMO_DURATION_MS
          })()
        : LAUNCH_INSTANCE_SERVICES_PROVISIONING_MS
    scheduleProvisioningCompletion(instanceId, delayMs)
    setOpenInstanceId(instanceId)
    handleNavChange(getServicesNavId(serviceId))
  }

  const renderWorkspaceContent = () => {
    if (useDesign2Nav && isTenantAdminDesign2PlaceholderNavId(activeNavId)) {
      const design2Placeholder = getTenantAdminDesign2PlaceholderCopy(activeNavId)
      if (design2Placeholder) {
        return (
          <PlaceholderTenantAdminPage
            title={design2Placeholder.title}
            description={design2Placeholder.description}
          />
        )
      }
    }

    const placeholder = TENANT_ADMIN_PLACEHOLDER_PAGES[activeNavId]
    if (placeholder) {
      return (
        <PlaceholderTenantAdminPage
          title={placeholder.title}
          description={placeholder.description}
        />
      )
    }

    switch (activeNavId) {
      case 'services-baremetal':
      case 'services-clusters':
      case 'services-models':
      case 'services-virtual-machines':
        return (
          <TenantUserInstancesPage
            tenantSlug={tenant}
            instances={instances}
            onInstancesChange={setInstances}
            projects={projects}
            projectScopeId={projectScopeId}
            onProjectScopeChange={handleProjectScopeChange}
            organization={organization}
            lockedServiceId={lockedServiceId ?? 'baremetal'}
            onNavigateToCatalogItem={(catalogItemDisplayName) => {
              handleNavChange('catalog')
              syncWorkspaceCatalogItemParam(setSearchParams, catalogItemDisplayName)
            }}
            openInstanceId={openInstanceId}
            onOpenInstanceConsumed={() => setOpenInstanceId(null)}
            onNavigateToProject={(project) => {
              setOpenProjectId(project.id)
              handleNavChange('projects-teams')
            }}
            onNavigateToCreateProject={() => {
              handleNavChange('projects-teams')
            }}
          />
        )
      case 'catalog':
        return (
          <TenantAdminCatalogPage
            organization={organization}
            catalogDraft={catalogDraft}
            projects={projects}
            initialProjectId={isAllProjectsScope(projectScopeId) ? null : projectScopeId}
            onProjectScopeChange={handleProjectScopeChange}
            onCreateProject={(project) => {
              addTenantProject(tenant, project)
              setProjects((current) => [...current, project])
            }}
            onNavigateToProjectsTeams={() => handleNavChange('projects-teams')}
            onNavigateToBilling={() => handleNavChange('administration-billing')}
            existingInstanceNames={instances.map((instance) => instance.name)}
            openCatalogItemKey={openCatalogItemKey}
            onOpenCatalogItemConsumed={() => setOpenCatalogItemKey(null)}
            onProvisioningStarted={handleProvisioningStarted}
            onDismissDuringProvisioning={handleNavigateToServices}
            onWizardFinished={handleNavigateToServices}
          />
        )
      case 'projects-teams':
        return (
          <TenantAdminProjectsTeamsPage
            tenantSlug={tenant}
            organization={organization}
            projects={projects}
            instances={instances}
            onProjectsChange={setProjects}
            openProjectId={openProjectId}
            onOpenProjectConsumed={() => setOpenProjectId(null)}
            onNavigateToQuotas={(projectId) => {
              setOpenQuotaProjectId(projectId ?? null)
              handleNavChange('administration-quotas')
            }}
            onNavigateToInstance={(instance) => {
              const project = projects.find((entry) => entry.name === instance.projectName)
              if (project) {
                handleProjectScopeChange(project.id)
              }
              setOpenInstanceId(instance.id)
              handleNavChange(getServicesNavId(getTenantInstanceServiceId(instance)))
            }}
          />
        )
      case 'administration-roles':
        return (
          <TenantAdminAdministratorsPage
            organization={organization}
            onOrganizationChange={setOrganization}
            title={isServiceAccountsDesign2 || useDesign2Nav ? 'Users' : undefined}
            lede={
              isServiceAccountsDesign2 || useDesign2Nav
                ? 'Manage human users and their tenant access for your organization.'
                : undefined
            }
          />
        )
      case 'administration-service-accounts':
        return <TenantAdminServiceAccountsPage tenantSlug={tenant} />
      case 'administration-quotas':
        return (
          <TenantAdminQuotasPage
            tenantSlug={tenant}
            initialProjectId={openQuotaProjectId}
            onInitialProjectConsumed={() => setOpenQuotaProjectId(null)}
          />
        )
      case 'administration-notifications':
        return (
          <TenantAdminNotificationsPage
            tenantSlug={tenant}
            onNavigateToProject={(project) => {
              setOpenProjectId(project.id)
              handleNavChange('projects-teams')
            }}
            onNavigateRelated={(navTarget) => handleNavChange(navTarget)}
          />
        )
      case 'administration-billing':
        return <TenantAdminBillingPage organization={organization} />
      case 'networking-virtual-networks':
        return (
          <ProviderAdminVirtualNetworksPage
            tenantSlug={tenant}
            openVirtualNetworkId={openVirtualNetworkId}
            openSubnetId={openSubnetId}
            openSecurityGroupId={openSecurityGroupId}
            onOpenVirtualNetworkConsumed={() => setOpenVirtualNetworkId(null)}
            onOpenSubnetConsumed={() => setOpenSubnetId(null)}
            onOpenSecurityGroupConsumed={() => setOpenSecurityGroupId(null)}
          />
        )
      case 'networking-external-ip-pools':
        return (
          <ProviderAdminExternalNetworksPage
            tenantSlug={tenant}
            scopeOrganization={organization}
            serviceInstances={instances}
            onNavigateToServiceInstance={(instance) => {
              const project = projects.find((entry) => entry.name === instance.projectName)
              if (project) {
                handleProjectScopeChange(project.id)
              }
              setOpenInstanceId(instance.id)
              handleNavChange(getServicesNavId(getTenantInstanceServiceId(instance)))
            }}
          />
        )
      case 'secrets':
        return <TenantSecretsPage tenantSlug={tenant} />
      case 'overview':
      default:
        return <TenantAdminOverviewPage />
    }
  }

  return (
    <TenantShell
      role="tenant-admin"
      displayName={displayName}
      navItems={navItems}
      showNavigation
      activeNavId={activeNavId}
      onNavChange={handleNavChange}
      companyLogoSrc={resolveOrganizationCompanyLogo(organization)}
      companyLogoAlt={organization.name}
      organizationSlug={organization.slug}
      tenantContextSwitcherTopicId={
        isTenantContextSwitcher ? TOPIC_TENANT_CONTEXT_SWITCHER : undefined
      }
      tenantContextWorkspaceSlug={isTenantContextSwitcher ? tenant : undefined}
    >
      <div key={navContentKey}>{renderWorkspaceContent()}</div>
    </TenantShell>
  )
}
