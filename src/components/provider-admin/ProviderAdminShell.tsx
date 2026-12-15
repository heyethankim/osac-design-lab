import type { ReactNode } from 'react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BarsIcon } from '@patternfly/react-icons/dist/esm/icons/bars-icon'
import { CogIcon } from '@patternfly/react-icons/dist/esm/icons/cog-icon'
import { UserIcon } from '@patternfly/react-icons/dist/esm/icons/user-icon'
import {
  Divider,
  Dropdown,
  DropdownItem,
  DropdownList,
  Label,
  Masthead,
  MastheadBrand,
  MastheadContent,
  MastheadLogo,
  MastheadMain,
  MastheadToggle,
  MenuToggle,
  Nav,
  NavExpandable,
  NavItem,
  NavList,
  Page,
  PageSection,
  PageSidebar,
  PageSidebarBody,
  PageToggleButton,
  Spinner,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from '@patternfly/react-core'
import {
  PROVIDER_ADMIN_ADMINISTRATION_NAV_ITEMS,
  PROVIDER_ADMIN_NETWORKING_NAV_ID,
  PROVIDER_ADMIN_NETWORKING_NAV_LABEL,
  resolveProviderAdminNavId,
  isAdministrationNavId,
  isNetworkingNavId,
  type ProviderAdminNavId,
} from '../../providerAdmin/constants'
import {
  getProviderAdminDesign2NavRows,
  isAdministrationDesign2NavId,
  isCatalogDesign2NavId,
  isNetworkingDesign2NavId,
  isStorageDesign2NavId,
  PROVIDER_ADMIN_DESIGN2_DEFAULT_EXPANDED,
} from '../../providerAdmin/design2Nav'
import { TOPIC_TENANT_CONTEXT_SWITCHER } from '../../designHub/topics'
import { clearProviderOnboardingState } from '../../providerSetup/storage'
import type { WorkspaceTransition } from '../../providerAdmin/workspace'
import { getWorkspaceTopicParam } from '../../shared/workspaceNavUrl'
import { NotificationCenter } from '../quotaNotifications/NotificationCenter'
import { MastheadHelpMenu } from '../shared/MastheadHelpMenu'
import { UserPreferencesModal } from '../shared/UserPreferencesModal'
import { TenantContextSwitcher } from './TenantContextSwitcher'
import { VertexaCloudMastheadLogo } from './VertexaCloudMastheadLogo'

type ProviderAdminShellProps = {
  children: ReactNode
  showNavigation?: boolean
  activeNavId?: ProviderAdminNavId
  onNavChange?: (
    navId: ProviderAdminNavId,
    options?: { notificationId?: string },
  ) => void
  workspaceTransition?: WorkspaceTransition
  /** When `2`, use Navigation structure Design 2 IA. */
  design?: '1' | '2'
}

function isDesign2GroupActive(groupId: string, activeNavId: ProviderAdminNavId): boolean {
  switch (groupId) {
    case 'catalog':
      return isCatalogDesign2NavId(activeNavId)
    case 'administration':
      return isAdministrationDesign2NavId(activeNavId)
    case 'storage':
      return isStorageDesign2NavId(activeNavId)
    case 'networking':
      return isNetworkingDesign2NavId(activeNavId)
    default:
      return false
  }
}

export function ProviderAdminShell({
  children,
  showNavigation = false,
  activeNavId = 'overview',
  onNavChange,
  workspaceTransition = 'idle',
  design = '1',
}: ProviderAdminShellProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false)
  const [, setIsNotificationDrawerExpanded] = useState(false)
  const isDesign2 = design === '2'
  const topicId = getWorkspaceTopicParam(searchParams)
  const showTenantContextSwitcher = isDesign2 && topicId === TOPIC_TENANT_CONTEXT_SWITCHER
  const design2NavRows = isDesign2 ? getProviderAdminDesign2NavRows() : []
  const [design2Expanded, setDesign2Expanded] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PROVIDER_ADMIN_DESIGN2_DEFAULT_EXPANDED.map((id) => [id, true])),
  )

  const header = (
    <Masthead>
      <MastheadMain>
        <MastheadToggle>
          <PageToggleButton variant="plain" aria-label="Global navigation">
            <BarsIcon />
          </PageToggleButton>
        </MastheadToggle>
        <MastheadBrand>
          <MastheadLogo className="vertexa-masthead-logo">
            <VertexaCloudMastheadLogo />
          </MastheadLogo>
        </MastheadBrand>
      </MastheadMain>

      <MastheadContent className="provider-admin-masthead-content">
        {showTenantContextSwitcher ? (
          <Toolbar ouiaId="provider-admin-masthead-context" className="provider-admin-masthead-context">
            <ToolbarContent alignItems="center">
              <ToolbarItem>
                <TenantContextSwitcher topicId={TOPIC_TENANT_CONTEXT_SWITCHER} />
              </ToolbarItem>
            </ToolbarContent>
          </Toolbar>
        ) : (
          <span className="provider-admin-masthead-content__spacer" aria-hidden />
        )}

        <Toolbar ouiaId="provider-admin-masthead-utilities" className="provider-admin-masthead-utilities">
          <ToolbarContent>
            <ToolbarGroup align={{ default: 'alignEnd' }}>
              <ToolbarGroup variant="action-group-plain">
                <ToolbarItem>
                  <NotificationCenter
                    persona="provider-admin"
                    onExpandedChange={setIsNotificationDrawerExpanded}
                    onNavigate={(navTarget, options) =>
                      onNavChange?.(navTarget as ProviderAdminNavId, options)
                    }
                  />
                </ToolbarItem>
                <ToolbarItem>
                  <MastheadHelpMenu persona="provider-admin" />
                </ToolbarItem>
              </ToolbarGroup>
              <ToolbarGroup>
                <ToolbarItem>
                  <Dropdown
                    isOpen={isUserMenuOpen}
                    onOpenChange={setIsUserMenuOpen}
                    onSelect={() => setIsUserMenuOpen(false)}
                    popperProps={{ position: 'right' }}
                    toggle={(toggleRef) => (
                      <MenuToggle
                        ref={toggleRef}
                        isExpanded={isUserMenuOpen}
                        onClick={() => setIsUserMenuOpen((open) => !open)}
                        icon={<UserIcon />}
                        className="provider-admin-masthead-account-toggle"
                        aria-label="Alex Johnson, Provider Admin"
                      >
                        <span className="provider-admin-masthead-account">
                          <span className="provider-admin-masthead-account__name">Alex Johnson</span>
                          <Label color="grey" isCompact className="provider-admin-masthead-account__role">
                            Provider Admin
                          </Label>
                        </span>
                      </MenuToggle>
                    )}
                  >
                    <DropdownList>
                      <DropdownItem
                        value="user-preferences"
                        icon={<CogIcon />}
                        onClick={() => {
                          setIsUserMenuOpen(false)
                          setIsPreferencesModalOpen(true)
                        }}
                      >
                        User preferences
                      </DropdownItem>
                      <Divider />
                      <DropdownItem
                        value="logout"
                        onClick={() => {
                          clearProviderOnboardingState()
                          navigate('/')
                        }}
                      >
                        Log out
                      </DropdownItem>
                    </DropdownList>
                  </Dropdown>
                </ToolbarItem>
              </ToolbarGroup>
            </ToolbarGroup>
          </ToolbarContent>
        </Toolbar>
      </MastheadContent>
    </Masthead>
  )

  const sidebar = showNavigation ? (
    <PageSidebar>
      <PageSidebarBody isFilled>
        <div className="osac-shell-sidebar-inner">
          <div className="osac-shell-sidebar-product">
            <p className="osac-shell-sidebar-product__title">Cloud Extensions</p>
            <Divider className="osac-shell-sidebar-product__divider" />
          </div>
          <Nav
            className="osac-app-shell-nav"
            aria-label="Provider admin"
            onSelect={(_event, item) => {
              if (isDesign2) {
                // Design 2 items navigate via onClick so re-selecting the active
                // Catalog items link still returns to the catalog landing.
                return
              }
              const navId = resolveProviderAdminNavId(String(item.itemId) as ProviderAdminNavId)
              onNavChange?.(navId)
            }}
            onToggle={(_event, item) => {
              if (!isDesign2) {
                return
              }
              setDesign2Expanded((prev) => ({
                ...prev,
                [String(item.groupId)]: item.isExpanded,
              }))
            }}
          >
            <NavList>
            {isDesign2
              ? design2NavRows.map((row) => {
                  if (row.kind === 'link') {
                    return (
                      <NavItem
                        key={row.id}
                        itemId={row.id}
                        isActive={activeNavId === row.id}
                        to="#"
                        preventDefault
                        onClick={() => onNavChange?.(row.id)}
                      >
                        {row.label}
                      </NavItem>
                    )
                  }

                  return (
                    <NavExpandable
                      key={row.groupId}
                      id={`provider-admin-${row.groupId}-nav`}
                      title={row.label}
                      groupId={row.groupId}
                      isExpanded={design2Expanded[row.groupId] ?? true}
                      isActive={isDesign2GroupActive(row.groupId, activeNavId)}
                    >
                      {row.children.map((child) => (
                        <NavItem
                          key={child.id}
                          itemId={child.id}
                          isActive={activeNavId === child.id}
                          to="#"
                          preventDefault
                          onClick={() => onNavChange?.(child.id)}
                        >
                          {child.label}
                        </NavItem>
                      ))}
                    </NavExpandable>
                  )
                })
              : (
                <>
                  <NavItem
                    itemId="overview"
                    isActive={activeNavId === 'overview'}
                    to="#"
                    preventDefault
                  >
                    Overview
                  </NavItem>
                  <NavItem
                    itemId="catalog"
                    isActive={activeNavId === 'catalog'}
                    to="#"
                    preventDefault
                  >
                    Catalog
                  </NavItem>
                  <NavExpandable
                    id="provider-admin-administration-nav"
                    title="Administration"
                    isExpanded
                    isActive={isAdministrationNavId(activeNavId)}
                  >
                    {PROVIDER_ADMIN_ADMINISTRATION_NAV_ITEMS.map((item) => (
                      <NavItem
                        key={item.id}
                        itemId={item.id}
                        isActive={activeNavId === item.id}
                        to="#"
                        preventDefault
                      >
                        {item.label}
                      </NavItem>
                    ))}
                  </NavExpandable>
                  <NavItem
                    itemId={PROVIDER_ADMIN_NETWORKING_NAV_ID}
                    isActive={isNetworkingNavId(activeNavId)}
                    to="#"
                    preventDefault
                  >
                    {PROVIDER_ADMIN_NETWORKING_NAV_LABEL}
                  </NavItem>
                  <NavItem
                    itemId="secrets"
                    isActive={activeNavId === 'secrets'}
                    to="#"
                    preventDefault
                  >
                    Secrets
                  </NavItem>
                </>
              )}
            </NavList>
          </Nav>
        </div>
      </PageSidebarBody>
    </PageSidebar>
  ) : undefined

  return (
    <>
      <Page
        masthead={header}
        sidebar={sidebar}
        isManagedSidebar={showNavigation}
        className={[
          showNavigation ? 'provider-admin-shell-page' : undefined,
          workspaceTransition === 'entering' ? 'provider-admin-shell-page--entering' : undefined,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <PageSection
          isWidthLimited={!showNavigation}
          isCenterAligned={!showNavigation}
          className="provider-admin-shell__main"
        >
          {workspaceTransition !== 'idle' ? (
            <div
              className={`provider-admin-publishing-overlay provider-admin-publishing-overlay--${workspaceTransition}`}
              aria-live="polite"
              aria-busy="true"
            >
              <Spinner size="xl" aria-label="Publishing catalog item" />
            </div>
          ) : null}
          <div className="provider-admin-shell__content">{children}</div>
        </PageSection>
      </Page>
      <UserPreferencesModal
        isOpen={isPreferencesModalOpen}
        onClose={() => setIsPreferencesModalOpen(false)}
      />
    </>
  )
}
