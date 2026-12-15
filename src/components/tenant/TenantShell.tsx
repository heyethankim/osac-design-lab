import type { ReactNode } from 'react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
  NavGroup,
  NavItem,
  NavList,
  Page,
  PageSection,
  PageSidebar,
  PageSidebarBody,
  PageToggleButton,
  Toolbar,
  ToolbarContent,
  ToolbarGroup,
  ToolbarItem,
} from '@patternfly/react-core'
import type { TenantNavGroup, TenantNavItem } from '../../tenantShell/constants'
import { flattenTenantNavItems } from '../../tenantShell/constants'
import { isNorthSummitBankOrganization } from '../../providerAdmin/organizations'
import { TenantContextSwitcher } from '../provider-admin/TenantContextSwitcher'
import { NotificationCenter } from '../quotaNotifications/NotificationCenter'
import { MastheadHelpMenu } from '../shared/MastheadHelpMenu'
import { UserPreferencesModal } from '../shared/UserPreferencesModal'
import { BlueSolaceMastheadLogo } from './BlueSolaceMastheadLogo'
import { NorthsummitBankMastheadLogo } from './NorthsummitBankMastheadLogo'

type TenantShellRole = 'tenant-admin' | 'tenant-user' | 'idp-manager'

type TenantShellProps = {
  role: TenantShellRole
  displayName: string
  accountRoleLabel?: string
  navItems?: TenantNavItem[]
  navGroups?: TenantNavGroup[]
  children?: ReactNode
  showNavigation?: boolean
  activeNavId?: string
  onNavChange?: (
    navId: string,
    options?: { notificationId?: string },
  ) => void
  disabledNavIds?: string[]
  isOnboardingLayout?: boolean
  organizationSlug?: string
  companyLogoSrc?: string | null
  companyLogoAlt?: string
  /**
   * Design Lab tenant-context-switcher topic: keep the masthead switcher visible
   * so admins can change tenants or return to Provider Admin.
   */
  tenantContextSwitcherTopicId?: string
  tenantContextWorkspaceSlug?: string
}

const roleLabels: Record<TenantShellRole, string> = {
  'tenant-admin': 'Tenant Admin',
  'tenant-user': 'Tenant user',
  'idp-manager': 'IdP manager',
}

export function TenantShell({
  role,
  displayName,
  accountRoleLabel,
  navItems = [],
  navGroups = [],
  children,
  showNavigation = true,
  activeNavId: activeNavIdProp,
  onNavChange,
  disabledNavIds = [],
  isOnboardingLayout = false,
  organizationSlug,
  companyLogoSrc = null,
  companyLogoAlt,
  tenantContextSwitcherTopicId,
  tenantContextWorkspaceSlug,
}: TenantShellProps) {
  const showTenantContextSwitcher = Boolean(
    tenantContextSwitcherTopicId && tenantContextWorkspaceSlug,
  )
  const navigate = useNavigate()
  const [, setIsNotificationDrawerExpanded] = useState(false)
  const flattenedNavItems =
    navGroups.length > 0
      ? flattenTenantNavItems(navGroups.flatMap((group) => group.items))
      : flattenTenantNavItems(navItems)
  const notificationPersona =
    role === 'tenant-user' ? 'tenant-user' : role === 'tenant-admin' ? 'tenant-admin' : null
  const [internalActiveNavId, setInternalActiveNavId] = useState(flattenedNavItems[0]?.id ?? '')
  const activeNavId = activeNavIdProp ?? internalActiveNavId
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false)

  const renderNavItem = (item: TenantNavItem) => {
    if (item.children?.length) {
      const isSectionActive = item.children.some((child) => child.id === activeNavId)

      return (
        <NavExpandable
          key={item.id}
          id={`tenant-${role}-nav-${item.id}`}
          title={item.label}
          isExpanded
          isActive={isSectionActive}
        >
          {item.children.map((child) => (
            <NavItem
              key={child.id}
              itemId={child.id}
              isActive={activeNavId === child.id}
              className={disabledNavIds.includes(child.id) ? 'pf-m-disabled' : undefined}
              to="#"
              preventDefault
              onClick={() => {
                if (disabledNavIds.includes(child.id) || activeNavId !== child.id) {
                  return
                }
                if (onNavChange) {
                  onNavChange(child.id)
                } else {
                  setInternalActiveNavId(child.id)
                }
              }}
            >
              {child.label}
            </NavItem>
          ))}
        </NavExpandable>
      )
    }

    return (
      <NavItem
        key={item.id}
        itemId={item.id}
        isActive={activeNavId === item.id}
        className={disabledNavIds.includes(item.id) ? 'pf-m-disabled' : undefined}
        to="#"
        preventDefault
        onClick={() => {
          if (disabledNavIds.includes(item.id) || activeNavId !== item.id) {
            return
          }
          if (onNavChange) {
            onNavChange(item.id)
          } else {
            setInternalActiveNavId(item.id)
          }
        }}
      >
        {item.label}
      </NavItem>
    )
  }

  const roleLabel = accountRoleLabel ?? roleLabels[role]
  const showNorthSummitBrand =
    organizationSlug != null
      ? isNorthSummitBankOrganization({ slug: organizationSlug })
      : !companyLogoSrc && role !== 'idp-manager'

  const masthead = (
    <Masthead>
      <MastheadMain>
        <MastheadToggle>
          <PageToggleButton variant="plain" aria-label="Global navigation">
            <BarsIcon />
          </PageToggleButton>
        </MastheadToggle>
        <MastheadBrand>
          <MastheadLogo
            className={
              showNorthSummitBrand
                ? 'northsummit-masthead-logo'
                : role === 'idp-manager' || companyLogoSrc
                  ? 'bluesolace-masthead-logo'
                  : 'northsummit-masthead-logo'
            }
          >
            {showNorthSummitBrand ? (
              <NorthsummitBankMastheadLogo />
            ) : role === 'idp-manager' ? (
              <BlueSolaceMastheadLogo />
            ) : companyLogoSrc ? (
              <div
                className="bluesolace-masthead-brand"
                role="img"
                aria-label={companyLogoAlt || 'Tenant'}
              >
                <img
                  src={companyLogoSrc}
                  alt=""
                  className="bluesolace-masthead-brand__img"
                  draggable={false}
                />
              </div>
            ) : (
              <NorthsummitBankMastheadLogo />
            )}
          </MastheadLogo>
        </MastheadBrand>
      </MastheadMain>

      <MastheadContent className="northsummit-masthead-content">
        {showTenantContextSwitcher ? (
          <Toolbar
            ouiaId="tenant-masthead-context"
            className="tenant-masthead-context"
          >
            <ToolbarContent alignItems="center">
              <ToolbarItem>
                <TenantContextSwitcher
                  topicId={tenantContextSwitcherTopicId!}
                  activeTenantSlug={tenantContextWorkspaceSlug}
                />
              </ToolbarItem>
            </ToolbarContent>
          </Toolbar>
        ) : (
          <span className="northsummit-masthead-content__spacer" aria-hidden />
        )}
        <Toolbar ouiaId="tenant-masthead-utilities-toolbar" className="northsummit-masthead-utilities-toolbar">
          <ToolbarContent>
            <ToolbarGroup align={{ default: 'alignEnd' }}>
              <ToolbarGroup variant="action-group-plain">
                {notificationPersona ? (
                  <ToolbarItem>
                    <NotificationCenter
                      persona={notificationPersona}
                      onExpandedChange={setIsNotificationDrawerExpanded}
                      onNavigate={(navTarget, options) => onNavChange?.(navTarget, options)}
                    />
                  </ToolbarItem>
                ) : null}
                <ToolbarItem>
                  <MastheadHelpMenu persona={role} />
                </ToolbarItem>
              </ToolbarGroup>
              <ToolbarGroup>
                <ToolbarItem>
                  <Dropdown
                    isOpen={isUserMenuOpen}
                    onSelect={() => setIsUserMenuOpen(false)}
                    onOpenChange={setIsUserMenuOpen}
                    popperProps={{ position: 'right' }}
                    toggle={(toggleRef) => (
                      <MenuToggle
                        ref={toggleRef}
                        isExpanded={isUserMenuOpen}
                        onClick={() => setIsUserMenuOpen((open) => !open)}
                        icon={<UserIcon />}
                        className="osac-masthead-account-menu-toggle"
                        aria-label={`${displayName}, ${roleLabel}`}
                      >
                        <span className="osac-masthead-account-toggle">
                          <span className="osac-masthead-account-toggle__name">{displayName}</span>
                          <Label color="grey" isCompact className="osac-masthead-account-toggle__role-label">
                            {roleLabel}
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
                          setIsUserMenuOpen(false)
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

  const sidebar = (
    <PageSidebar>
      <PageSidebarBody isFilled>
        <div className="osac-shell-sidebar-inner">
          <div className="osac-shell-sidebar-product">
            <p className="osac-shell-sidebar-product__title">Cloud Extensions</p>
            <Divider className="osac-shell-sidebar-product__divider" />
          </div>
          <Nav
            className="osac-app-shell-nav"
            aria-label="Primary"
            onSelect={(_event, item) => {
              const nextNavId = String(item.itemId)
              if (disabledNavIds.includes(nextNavId)) {
                return
              }
              if (onNavChange) {
                onNavChange(nextNavId)
              } else {
                setInternalActiveNavId(nextNavId)
              }
            }}
          >
            {navGroups.length > 0 ? (
              navGroups.map((group) => (
                <NavGroup key={group.id} title={group.label}>
                  {group.items.map((item) => renderNavItem(item))}
                </NavGroup>
              ))
            ) : (
              <NavList>{navItems.map((item) => renderNavItem(item))}</NavList>
            )}
          </Nav>
        </div>
      </PageSidebarBody>
    </PageSidebar>
  )

  return (
    <>
      <Page
        masthead={masthead}
        sidebar={showNavigation ? sidebar : undefined}
        isManagedSidebar={showNavigation}
        className={[
          'tenant-shell-page',
          isOnboardingLayout ? 'tenant-shell-page--onboarding' : undefined,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <PageSection
          isWidthLimited={isOnboardingLayout}
          isCenterAligned={isOnboardingLayout}
          className="tenant-shell-page__main osac-page-main-section"
        >
          {children}
        </PageSection>
      </Page>
      <UserPreferencesModal
        isOpen={isPreferencesModalOpen}
        onClose={() => setIsPreferencesModalOpen(false)}
      />
    </>
  )
}
