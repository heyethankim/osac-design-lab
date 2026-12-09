import { useMemo, useState } from 'react'
import {
  Alert,
  AlertActionCloseButton,
  AlertActionLink,
  Button,
  Content,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Dropdown,
  DropdownItem,
  DropdownList,
  Flex,
  Label,
  MenuToggle,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalVariant,
  Title,
  Tooltip,
} from '@patternfly/react-core'
import { EllipsisVIcon } from '@patternfly/react-icons/dist/esm/icons/ellipsis-v-icon'
import { PlusCircleIcon } from '@patternfly/react-icons/dist/esm/icons/plus-circle-icon'
import { getCatalogServiceIcon } from '../../catalog/serviceIcons'
import { CATALOG_SERVICE_LABELS } from '../../providerSetup/templateDemo'
import { AddProjectMemberModal } from './AddProjectMemberModal'
import { EntityDetailsPageShell } from '../shared/EntityDetailsPageShell'
import { EntityDetailsActionsDropdown } from '../shared/EntityDetailsActionsDropdown'
import {
  getTenantProjectMemberRoleLabelColor,
  getTenantProjectMemberRoleShortLabel,
  CREATE_PROJECT_WIZARD_DEMO,
} from '../../tenantAdmin/createProjectWizard'
import {
  DEMO_TENANT_ROOT_PROJECT_DESCRIPTION,
  getChildTenantProjects,
  getEffectiveProjectMembers,
  getInstancesForTenantProject,
  getTenantProjectAncestors,
  getTenantProjectById,
  getTenantProjectEnvironmentLabel,
  getTenantProjectInstanceQuotaLabel,
  getTenantProjectMemberCountLabel,
  getTenantProjectPoolLabel,
  getTenantProjectServicesLabel,
  isTenantRootProject,
  TENANT_PROJECTS_TEAMS_DEMO,
  type EffectiveTenantProjectMember,
  type TenantProject,
  type TenantProjectMember,
} from '../../tenantAdmin/projects'
import { normalizeMemberEmail, resolveTenantUserDisplayName } from '../../tenantUser/projects'
import {
  formatTenantInstanceCreatedAt,
  getTenantInstanceServiceId,
  getTenantInstanceStatusLabel,
  type TenantInstance,
} from '../../tenantUser/instances'

type TenantProjectDetailsPageProps = {
  project: TenantProject
  projects: readonly TenantProject[]
  instances: readonly TenantInstance[]
  onBack: () => void
  onOpenProject: (project: TenantProject) => void
  onCreateNested: (project: TenantProject) => void
  onEdit: (project: TenantProject) => void
  onDelete: (projectId: string) => void
  onAddMember: (projectId: string, member: TenantProjectMember) => void
  onRemoveMember: (projectId: string, memberId: string) => void
  onNavigateToInstance: (instance: TenantInstance) => void
  /** Opens Quotas → Projects for this project. */
  onManageQuotas?: (project: TenantProject) => void
  readOnly?: boolean
  currentUserEmail?: string
  promptAddMembers?: boolean
  onDismissAddMembersPrompt?: () => void
  /** Compact stacked layout for the topology sidebar. */
  variant?: 'page' | 'sidebar'
}

function formatCreatedAt(iso: string): string {
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function getInstanceStatusColor(
  status: TenantInstance['status'],
): 'green' | 'blue' | 'orange' | 'red' | 'grey' {
  switch (status) {
    case 'running':
      return 'green'
    case 'provisioning':
    case 'restarting':
      return 'blue'
    case 'stopped':
      return 'grey'
    case 'failed':
      return 'red'
    default:
      return 'grey'
  }
}

function ProjectMemberRowActions({
  member,
  onRequestRemove,
}: {
  member: TenantProjectMember
  onRequestRemove: (member: TenantProjectMember) => void
}) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dropdown
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      onSelect={() => setIsOpen(false)}
      popperProps={{ position: 'right' }}
      toggle={(toggleRef) => (
        <MenuToggle
          ref={toggleRef}
          variant="plain"
          isExpanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
          icon={<EllipsisVIcon />}
          aria-label={`Actions for ${member.name}`}
        />
      )}
    >
      <DropdownList>
        <DropdownItem value="remove" isDanger onClick={() => onRequestRemove(member)}>
          {TENANT_PROJECTS_TEAMS_DEMO.removeMemberLabel}
        </DropdownItem>
      </DropdownList>
    </Dropdown>
  )
}

function ProjectMemberPersonRow({
  member,
  parentProject,
  projects,
  onRequestRemove,
  currentUserEmail,
  readOnly = false,
}: {
  member: EffectiveTenantProjectMember
  parentProject: TenantProject | null
  projects: readonly TenantProject[]
  onRequestRemove: (member: TenantProjectMember) => void
  currentUserEmail?: string
  readOnly?: boolean
}) {
  const isCurrentUser =
    currentUserEmail !== undefined &&
    normalizeMemberEmail(member.email) === normalizeMemberEmail(currentUserEmail)
  const displayName =
    normalizeMemberEmail(member.name) !== normalizeMemberEmail(member.email)
      ? member.name
      : resolveTenantUserDisplayName(projects, member.email)

  return (
    <li
      className={`provider-admin-organizations__account-person${
        isCurrentUser ? ' provider-admin-organizations__account-person--current-user' : ''
      }`}
    >
      <div className="provider-admin-organizations__account-person-main">
        <div className="provider-admin-organizations__account-person-text">
          <Content component="p" className="provider-admin-organizations__primary-cell">
            {displayName}
          </Content>
          <Content component="p" className="provider-admin-organizations__secondary-cell">
            {member.email}
          </Content>
          {member.inherited ? (
            <Content component="p" className="provider-admin-organizations__secondary-cell">
              Inherited from {member.inheritedFromProjectName ?? parentProject?.name ?? 'parent'}
            </Content>
          ) : null}
        </div>
        <Label
          isCompact
          color={getTenantProjectMemberRoleLabelColor(member.role)}
          className="provider-admin-organizations__account-person-role"
        >
          {getTenantProjectMemberRoleShortLabel(member.role)}
        </Label>
      </div>
      {readOnly || member.inherited ? null : (
        <ProjectMemberRowActions member={member} onRequestRemove={onRequestRemove} />
      )}
    </li>
  )
}

export function TenantProjectDetailsPage({
  project,
  projects,
  instances,
  onBack,
  onOpenProject,
  onCreateNested,
  onEdit,
  onDelete,
  onAddMember,
  onRemoveMember,
  onNavigateToInstance,
  onManageQuotas,
  readOnly = false,
  currentUserEmail,
  promptAddMembers = false,
  onDismissAddMembersPrompt,
  variant = 'page',
}: TenantProjectDetailsPageProps) {
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const [memberPendingRemove, setMemberPendingRemove] = useState<TenantProjectMember | null>(null)
  const showAddMembersPrompt = promptAddMembers && !readOnly
  const isRootProject = isTenantRootProject(project)

  const parentProject = useMemo(
    () =>
      project.parentProjectId ? getTenantProjectById(projects, project.parentProjectId) : null,
    [project.parentProjectId, projects],
  )

  const breadcrumbAncestors = useMemo(
    () =>
      getTenantProjectAncestors(projects, project.id)
        .filter((ancestor) =>
          readOnly && currentUserEmail
            ? getEffectiveProjectMembers(projects, ancestor).some(
                (member) =>
                  normalizeMemberEmail(member.email) === normalizeMemberEmail(currentUserEmail),
              )
            : true,
        )
        .map((ancestor) => ({
          label: ancestor.name,
          onClick: () => onOpenProject(ancestor),
        })),
    [currentUserEmail, onOpenProject, project.id, projects, readOnly],
  )

  const nestedProjects = useMemo(() => {
    const children = getChildTenantProjects(projects, project.id)
    if (!readOnly || !currentUserEmail) {
      return children
    }

    return children.filter((nestedProject) =>
      getEffectiveProjectMembers(projects, nestedProject).some(
        (member) => normalizeMemberEmail(member.email) === normalizeMemberEmail(currentUserEmail),
      ),
    )
  }, [currentUserEmail, project.id, projects, readOnly])

  const effectiveMembers = useMemo(
    () => getEffectiveProjectMembers(projects, project),
    [project, projects],
  )

  const currentUserMembership = useMemo(() => {
    if (!currentUserEmail) {
      return null
    }

    return (
      effectiveMembers.find(
        (member) =>
          normalizeMemberEmail(member.email) === normalizeMemberEmail(currentUserEmail),
      ) ?? null
    )
  }, [currentUserEmail, effectiveMembers])

  const canCreateNested = !readOnly || currentUserMembership?.role === 'manager'
  const showCreateNestedAction = !readOnly || Boolean(currentUserMembership)

  const projectInstances = useMemo(
    () => getInstancesForTenantProject(instances, project),
    [instances, project],
  )

  const closeRemoveMember = () => {
    setMemberPendingRemove(null)
  }

  const handleConfirmRemoveMember = () => {
    if (!memberPendingRemove) {
      return
    }
    onRemoveMember(project.id, memberPendingRemove.id)
    setMemberPendingRemove(null)
  }

  const description = isRootProject
    ? DEMO_TENANT_ROOT_PROJECT_DESCRIPTION
    : TENANT_PROJECTS_TEAMS_DEMO.detailsLede
  const editDisabled = isRootProject || (readOnly && currentUserMembership?.role !== 'manager')
  const deleteDisabled = editDisabled
  const editDisabledReason = isRootProject
    ? TENANT_PROJECTS_TEAMS_DEMO.rootProjectEditDeniedTooltip
    : TENANT_PROJECTS_TEAMS_DEMO.editProjectDeniedTooltip
  const deleteDisabledReason = isRootProject
    ? TENANT_PROJECTS_TEAMS_DEMO.rootProjectDeleteDeniedTooltip
    : TENANT_PROJECTS_TEAMS_DEMO.deleteProjectDeniedTooltip
  const showHeaderActions = !readOnly || Boolean(currentUserMembership)

  const actionButtons = showHeaderActions ? (
    <Flex
      className="tenant-project-topology-side-panel__actions"
      gap={{ default: 'gapSm' }}
      alignItems={{ default: 'alignItemsCenter' }}
      flexWrap={{ default: 'wrap' }}
    >
      {showCreateNestedAction ? (
        canCreateNested ? (
          <Button variant="secondary" onClick={() => onCreateNested(project)}>
            {TENANT_PROJECTS_TEAMS_DEMO.createNestedProjectLabel}
          </Button>
        ) : (
          <Tooltip content={TENANT_PROJECTS_TEAMS_DEMO.createNestedProjectDeniedTooltip}>
            <Button variant="secondary" isDisabled>
              {TENANT_PROJECTS_TEAMS_DEMO.createNestedProjectLabel}
            </Button>
          </Tooltip>
        )
      ) : null}
      {editDisabled ? (
        <Tooltip content={editDisabledReason}>
          <Button variant="secondary" isDisabled>
            Edit
          </Button>
        </Tooltip>
      ) : (
        <Button variant="secondary" onClick={() => onEdit(project)}>
          Edit
        </Button>
      )}
      {deleteDisabled ? (
        <Tooltip content={deleteDisabledReason}>
          <Button variant="danger" isDisabled>
            Delete
          </Button>
        </Tooltip>
      ) : (
        <Button variant="danger" onClick={() => onDelete(project.id)}>
          Delete
        </Button>
      )}
    </Flex>
  ) : null

  const detailsBody = (
    <>
      {variant === 'sidebar' ? (
        <div className="tenant-project-topology-side-panel__header">
          <Title id="tenant-project-details-title" headingLevel="h2" size="xl">
            {project.name}
          </Title>
          <Content component="p" className="tenant-project-topology-side-panel__lede">
            {description}
          </Content>
          {actionButtons}
        </div>
      ) : null}
        {showAddMembersPrompt ? (
          <Alert
            variant="success"
            isInline
            title={TENANT_PROJECTS_TEAMS_DEMO.postCreateMembersPromptTitle}
            className="tenant-admin-project-details__post-create-alert"
            actionClose={
              onDismissAddMembersPrompt ? (
                <AlertActionCloseButton
                  onClose={onDismissAddMembersPrompt}
                  aria-label="Dismiss project created notice"
                />
              ) : undefined
            }
          >
            {(
              effectiveMembers.some((member) => member.inherited)
                ? TENANT_PROJECTS_TEAMS_DEMO.postCreateInheritedMembersPromptBody
                : TENANT_PROJECTS_TEAMS_DEMO.postCreateMembersPromptBody
            )}{' '}
            <AlertActionLink
              component="button"
              onClick={() => {
                onDismissAddMembersPrompt?.()
                setIsAddMemberOpen(true)
              }}
            >
              {TENANT_PROJECTS_TEAMS_DEMO.postCreateMembersPromptAction}
            </AlertActionLink>
          </Alert>
        ) : null}
        <div
          className={[
            'entity-details-page__columns',
            'entity-details-page__columns--with-rail',
            variant === 'sidebar' ? 'tenant-project-details-body--sidebar' : null,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <div className="entity-details-page__main-stack">
            <div className="entity-details-page__columns entity-details-page__columns--2">
              <div className="entity-details-page__column">
                <Title headingLevel="h2" size="lg" className="entity-details-page__section-title">
                  Overview
                </Title>
                <DescriptionList
                  isCompact
                  className="entity-details-page__dl"
                  aria-label="Project overview"
                >
                  <DescriptionListGroup>
                    <DescriptionListTerm>Description</DescriptionListTerm>
                    <DescriptionListDescription>
                      {project.description.trim() || CREATE_PROJECT_WIZARD_DEMO.reviewNoDescription}
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                  {parentProject ? (
                    <DescriptionListGroup>
                      <DescriptionListTerm>Parent project</DescriptionListTerm>
                      <DescriptionListDescription>
                        <Button variant="link" isInline onClick={() => onOpenProject(parentProject)}>
                          {parentProject.name}
                        </Button>
                      </DescriptionListDescription>
                    </DescriptionListGroup>
                  ) : null}
                  {currentUserMembership && readOnly ? (
                    <DescriptionListGroup>
                      <DescriptionListTerm>Your role</DescriptionListTerm>
                      <DescriptionListDescription>
                        {getTenantProjectMemberRoleShortLabel(currentUserMembership.role)}
                        {currentUserMembership.inherited
                          ? ` (inherited from ${
                              currentUserMembership.inheritedFromProjectName ??
                              parentProject?.name ??
                              'parent'
                            })`
                          : ''}
                      </DescriptionListDescription>
                    </DescriptionListGroup>
                  ) : null}
                  <DescriptionListGroup>
                    <DescriptionListTerm>Project ID</DescriptionListTerm>
                    <DescriptionListDescription>
                      <code>{project.id}</code>
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                  <DescriptionListGroup>
                    <DescriptionListTerm>Created</DescriptionListTerm>
                    <DescriptionListDescription>
                      {formatCreatedAt(project.createdAt)}
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                  <DescriptionListGroup>
                    <DescriptionListTerm>Instance quota</DescriptionListTerm>
                    <DescriptionListDescription>
                      {onManageQuotas && !isRootProject ? (
                        <Button
                          variant="link"
                          isInline
                          onClick={() => onManageQuotas(project)}
                        >
                          {getTenantProjectInstanceQuotaLabel(projects, project)}
                        </Button>
                      ) : (
                        getTenantProjectInstanceQuotaLabel(projects, project)
                      )}
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                  <DescriptionListGroup>
                    <DescriptionListTerm>IP pool</DescriptionListTerm>
                    <DescriptionListDescription>
                      {getTenantProjectPoolLabel(project)}
                    </DescriptionListDescription>
                  </DescriptionListGroup>
                </DescriptionList>
              </div>

              <div className="entity-details-page__column">
                <Title headingLevel="h2" size="lg" className="entity-details-page__section-title">
                  Services ({projectInstances.length})
                </Title>
                {projectInstances.length === 0 ? (
                  <Content component="p" className="provider-admin-organizations__secondary-cell">
                    {TENANT_PROJECTS_TEAMS_DEMO.servicesEmpty}
                  </Content>
                ) : (
                  <ul className="tenant-admin-project-details__list" aria-label="Project services">
                    {projectInstances.map((instance) => {
                      const serviceId = getTenantInstanceServiceId(instance)
                      return (
                        <li key={instance.id} className="tenant-admin-project-details__list-item">
                          <div className="tenant-admin-project-details__service-row">
                            <span
                              className="tenant-admin-project-details__service-icon"
                              aria-hidden
                            >
                              {getCatalogServiceIcon(serviceId)}
                            </span>
                            <div className="tenant-admin-project-details__service-copy">
                              <Button
                                variant="link"
                                isInline
                                className="tenant-admin-project-details__service-link"
                                onClick={() => onNavigateToInstance(instance)}
                              >
                                {instance.name}
                              </Button>
                              <Content
                                component="p"
                                className="tenant-admin-project-details__meta"
                              >
                                {CATALOG_SERVICE_LABELS[serviceId]} ·{' '}
                                {formatTenantInstanceCreatedAt(instance.createdAt)}
                              </Content>
                            </div>
                            <Label color={getInstanceStatusColor(instance.status)} isCompact>
                              {getTenantInstanceStatusLabel(instance.status)}
                            </Label>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="entity-details-page__column entity-details-page__conditions-band">
              <div className="entity-details-page__section-header">
                <Title headingLevel="h2" size="lg" className="entity-details-page__section-title">
                  {TENANT_PROJECTS_TEAMS_DEMO.nestedProjectsTitle} ({nestedProjects.length})
                </Title>
                {showCreateNestedAction ? (
                  canCreateNested ? (
                    <Button
                      variant="link"
                      isInline
                      icon={<PlusCircleIcon />}
                      className="provider-admin-organizations__accounts-add"
                      onClick={() => onCreateNested(project)}
                    >
                      {TENANT_PROJECTS_TEAMS_DEMO.createLabel}
                    </Button>
                  ) : (
                    <Tooltip content={TENANT_PROJECTS_TEAMS_DEMO.createNestedProjectDeniedTooltip}>
                      <Button
                        variant="link"
                        isInline
                        icon={<PlusCircleIcon />}
                        className="provider-admin-organizations__accounts-add"
                        isDisabled
                      >
                        {TENANT_PROJECTS_TEAMS_DEMO.createLabel}
                      </Button>
                    </Tooltip>
                  )
                ) : null}
              </div>
              {nestedProjects.length === 0 ? (
                <Content component="p" className="provider-admin-organizations__secondary-cell">
                  {TENANT_PROJECTS_TEAMS_DEMO.nestedProjectsEmpty}
                </Content>
              ) : (
                <ul className="tenant-admin-project-details__list" aria-label="Nested projects">
                  {nestedProjects.map((nestedProject) => (
                    <li key={nestedProject.id} className="tenant-admin-project-details__list-item">
                      <div className="tenant-admin-project-details__nested-row">
                        <div>
                          <Button
                            variant="link"
                            isInline
                            className="tenant-admin-project-details__service-link"
                            onClick={() => onOpenProject(nestedProject)}
                          >
                            {nestedProject.name}
                          </Button>
                          <Content component="p" className="tenant-admin-project-details__meta">
                            {getTenantProjectEnvironmentLabel(nestedProject.environmentType)} ·{' '}
                            {getTenantProjectInstanceQuotaLabel(projects, nestedProject)} ·{' '}
                            {getTenantProjectMemberCountLabel(projects, nestedProject)} ·{' '}
                            {getTenantProjectServicesLabel(instances, nestedProject)}
                          </Content>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="entity-details-page__rail-stack">
            <div className="entity-details-page__column entity-details-page__column--config">
              <div className="entity-details-page__column-block">
                <div className="entity-details-page__section-header entity-details-page__section-header--config provider-admin-organizations__accounts-header">
                  <Title
                    headingLevel="h2"
                    size="md"
                    className="entity-details-page__section-title entity-details-page__section-title--config"
                  >
                    Project members ({effectiveMembers.length})
                  </Title>
                  {readOnly ? null : (
                    <Button
                      variant="link"
                      isInline
                      icon={<PlusCircleIcon />}
                      className="provider-admin-organizations__accounts-add"
                      onClick={() => setIsAddMemberOpen(true)}
                    >
                      {TENANT_PROJECTS_TEAMS_DEMO.addMemberLabel}
                    </Button>
                  )}
                </div>
                {effectiveMembers.length === 0 ? (
                  <Content component="p" className="provider-admin-organizations__secondary-cell">
                    {TENANT_PROJECTS_TEAMS_DEMO.membersEmpty}
                  </Content>
                ) : (
                  <ul
                    className="provider-admin-organizations__account-people"
                    aria-label="Project members"
                  >
                    {effectiveMembers.map((member) => (
                      <ProjectMemberPersonRow
                        key={member.id}
                        member={member}
                        parentProject={parentProject}
                        projects={projects}
                        onRequestRemove={setMemberPendingRemove}
                        currentUserEmail={currentUserEmail}
                        readOnly={readOnly}
                      />
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </>
  )

  return (
    <>
      {variant === 'sidebar' ? (
        <div className="tenant-project-topology-side-panel">{detailsBody}</div>
      ) : (
        <EntityDetailsPageShell
          className="tenant-admin-project-details"
          parentLabel="Projects"
          breadcrumbAncestors={breadcrumbAncestors}
          onBack={onBack}
          title={project.name}
          titleId="tenant-project-details-title"
          description={description}
          actions={
            readOnly ? (
              currentUserMembership || (onManageQuotas && !isRootProject) ? (
                <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
                  {onManageQuotas && !isRootProject ? (
                    <Button variant="secondary" onClick={() => onManageQuotas(project)}>
                      Manage quotas
                    </Button>
                  ) : null}
                  {currentUserMembership ? (
                    <EntityDetailsActionsDropdown
                      onEdit={() => onEdit(project)}
                      editDisabled={editDisabled}
                      editDisabledReason={editDisabledReason}
                      onRemove={() => onDelete(project.id)}
                      removeDisabled={deleteDisabled}
                      removeDisabledReason={deleteDisabledReason}
                      removeLabel="Delete"
                    />
                  ) : null}
                </Flex>
              ) : undefined
            ) : (
              <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
                {onManageQuotas && !isRootProject ? (
                  <Button variant="secondary" onClick={() => onManageQuotas(project)}>
                    Manage quotas
                  </Button>
                ) : null}
                <EntityDetailsActionsDropdown
                  onEdit={() => onEdit(project)}
                  editDisabled={editDisabled}
                  editDisabledReason={editDisabledReason}
                  onRemove={() => onDelete(project.id)}
                  removeDisabled={deleteDisabled}
                  removeDisabledReason={deleteDisabledReason}
                  removeLabel="Delete"
                />
              </Flex>
            )
          }
        >
          {detailsBody}
        </EntityDetailsPageShell>
      )}


      <AddProjectMemberModal
        project={isAddMemberOpen ? project : null}
        onClose={() => setIsAddMemberOpen(false)}
        onAdd={onAddMember}
      />

      <Modal
        variant={ModalVariant.small}
        isOpen={memberPendingRemove !== null}
        onClose={closeRemoveMember}
        aria-labelledby="remove-project-member-title"
        aria-describedby="remove-project-member-description"
      >
        <ModalHeader
          title="Remove member?"
          titleIconVariant="warning"
          labelId="remove-project-member-title"
        />
        <ModalBody>
          <Content component="p" id="remove-project-member-description">
            {memberPendingRemove ? (
              <>
                <strong>{memberPendingRemove.name}</strong> will be removed from{' '}
                <strong>{project.name}</strong>.
              </>
            ) : (
              'This member will be removed from the project.'
            )}
          </Content>
        </ModalBody>
        <ModalFooter>
          <Button variant="danger" onClick={handleConfirmRemoveMember}>
            Remove
          </Button>
          <Button variant="link" onClick={closeRemoveMember}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </>
  )
}
