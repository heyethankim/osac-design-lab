import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Content,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Form,
  FormGroup,
  Label,
  LabelGroup,
  MenuToggle,
  Select,
  SelectList,
  SelectOption,
  Switch,
  TextInput,
  Title,
  Tooltip,
} from '@patternfly/react-core'

import { EnvelopeIcon } from '@patternfly/react-icons/dist/esm/icons/envelope-icon'
import { SlackIcon } from '@patternfly/react-icons/dist/esm/icons/slack-icon'
import { EntityDetailsActionsDropdown } from '../shared/EntityDetailsActionsDropdown'
import { EntityDetailsPageShell } from '../shared/EntityDetailsPageShell'
import { KubernetesResourceNameField } from '../shared/KubernetesResourceNameHelper'
import { isValidKubernetesResourceName } from '../../shared/kubernetesResourceName'
import {
  EVENT_TOPIC_GROUPS,
  NOTIFICATIONS_DEMO_TENANT_SLUG,
  channelLabel,
  groupSelectedEvents,
  listNotificationProjectOptions,
  scopeLabel,
  subscriptionScopeChoicesFor,
  updateSubscription,
  type EventTriggerId,
  type NotificationChannel,
  type NotificationSubscription,
  type SubscriptionScope,
} from '../../quotaNotifications/notificationsPrototype'
import type { TenantProject } from '../../tenantAdmin/projects'
import { getTenantProjects } from '../../tenantAdmin/storage'
import {
  NOTIFICATION_CARD_ICON,
  renderInventoryCardIcon,
} from '../catalog/inventoryCardIcons'

const PROJECT_OPTIONS = listNotificationProjectOptions()

type NotificationSubscriptionDetailsPageProps = {
  subscription: NotificationSubscription
  onBack: () => void
  onChanged: (subscription: NotificationSubscription) => void
  onDeleted: () => void
  /** Open already in edit mode (e.g. Edit from the hub kebab). */
  startInEditMode?: boolean
  /** Hide edit/delete controls (Tenant User v1 permissions). */
  readOnly?: boolean
  tenantSlug?: string
  /** Navigate to a project detail on the Projects page. */
  onNavigateToProject?: (project: TenantProject) => void
}

function channelLabelColor(channel: NotificationChannel) {
  if (channel === 'email') {
    return 'blue' as const
  }
  if (channel === 'slack') {
    return 'purple' as const
  }
  return 'grey' as const
}

export function NotificationSubscriptionDetailsPage({
  subscription,
  onBack,
  onChanged,
  onDeleted,
  startInEditMode = false,
  readOnly = false,
  tenantSlug = NOTIFICATIONS_DEMO_TENANT_SLUG,
  onNavigateToProject,
}: NotificationSubscriptionDetailsPageProps) {
  const [isEditing, setIsEditing] = useState(readOnly ? false : startInEditMode)
  const [name, setName] = useState(subscription.name)
  const [channel, setChannel] = useState<NotificationChannel>(subscription.channel)
  const [target, setTarget] = useState(subscription.target)
  const [secret, setSecret] = useState(subscription.secret ?? '')
  const [events, setEvents] = useState<EventTriggerId[]>([...subscription.events])
  const [scope, setScope] = useState<SubscriptionScope>(subscription.scope)
  const [projectNames, setProjectNames] = useState<string[]>([
    ...(subscription.projectNames ?? []),
  ])
  const [isProjectSelectOpen, setIsProjectSelectOpen] = useState(false)

  useEffect(() => {
    setName(subscription.name)
    setChannel(subscription.channel)
    setTarget(subscription.target)
    setSecret(subscription.secret ?? '')
    setEvents([...subscription.events])
    setScope(subscription.scope)
    setProjectNames([...(subscription.projectNames ?? [])])
    setIsEditing(readOnly ? false : startInEditMode)
  }, [subscription, startInEditMode, readOnly])

  const groupedEvents = useMemo(
    () => groupSelectedEvents(subscription.events),
    [subscription.events],
  )

  const projectsByName = useMemo(() => {
    const map = new Map<string, TenantProject>()
    for (const project of getTenantProjects(tenantSlug)) {
      map.set(project.name, project)
    }
    return map
  }, [tenantSlug])

  const renderProjectLinks = (projectNames: string[]) => (
    <span className="notification-subscription-details__project-links">
      {projectNames.map((name, index) => {
        const project = projectsByName.get(name)
        return (
          <span key={name}>
            {index > 0 ? ', ' : null}
            {project && onNavigateToProject ? (
              <Button
                variant="link"
                isInline
                className="tenant-admin-project-details__service-link"
                onClick={() => onNavigateToProject(project)}
              >
                {name}
              </Button>
            ) : (
              name
            )}
          </span>
        )
      })}
    </span>
  )

  const scopeDescription =
    subscription.scope === 'project' && (subscription.projectNames?.length ?? 0) > 0 ? (
      <>
        {(subscription.projectNames?.length ?? 0) === 1 ? 'Project: ' : 'Projects: '}
        {renderProjectLinks(subscription.projectNames ?? [])}
      </>
    ) : (
      scopeLabel(subscription.scope, subscription.projectNames)
    )

  const isNameValid = isValidKubernetesResourceName(name.trim())
  const isTargetValid = target.trim().length > 0
  const isEventsValid = events.length > 0
  const isScopeValid = scope !== 'project' || projectNames.length > 0
  const canSave = isNameValid && isTargetValid && isEventsValid && isScopeValid

  const resetForm = () => {
    setName(subscription.name)
    setChannel(subscription.channel)
    setTarget(subscription.target)
    setSecret(subscription.secret ?? '')
    setEvents([...subscription.events])
    setScope(subscription.scope)
    setProjectNames([...(subscription.projectNames ?? [])])
  }

  const handleCancelEdit = () => {
    resetForm()
    setIsEditing(false)
  }

  const scopeChoices = useMemo(
    () => subscriptionScopeChoicesFor(subscription.owner),
    [subscription.owner],
  )
  const isProviderAdminScopeFixed = subscription.owner === 'provider-admin'

  const handleSave = () => {
    if (!canSave) {
      return
    }
    const resolvedScope = isProviderAdminScopeFixed ? 'platform' : scope
    const updated = updateSubscription(subscription.id, {
      name: name.trim(),
      channel,
      target: target.trim(),
      secret: secret.trim() || undefined,
      events,
      scope: resolvedScope,
      projectNames: resolvedScope === 'project' ? projectNames : undefined,
    })
    if (updated) {
      onChanged(updated)
      setIsEditing(false)
    }
  }

  const handleToggleEnabled = (enabled: boolean) => {
    const updated = updateSubscription(subscription.id, { enabled })
    if (updated) {
      onChanged(updated)
    }
  }

  const toggleEvent = (eventId: EventTriggerId) => {
    setEvents((current) =>
      current.includes(eventId)
        ? current.filter((id) => id !== eventId)
        : [...current, eventId],
    )
  }

  return (
    <EntityDetailsPageShell
      className="notification-subscription-details"
      parentLabel="Notifications"
      onBack={onBack}
      title={subscription.name}
      titleId="notification-subscription-details-title"
      description={
        <>
          {channelLabel(subscription.channel)} · {scopeDescription}
        </>
      }
      icon={renderInventoryCardIcon(NOTIFICATION_CARD_ICON)}
      actions={
        readOnly ? undefined : isEditing ? (
          <div className="notification-subscription-details__edit-actions">
            <Button variant="primary" onClick={handleSave} isDisabled={!canSave}>
              Save
            </Button>
            <Button variant="link" onClick={handleCancelEdit}>
              Cancel
            </Button>
          </div>
        ) : (
          <EntityDetailsActionsDropdown
            onEdit={() => setIsEditing(true)}
            onRemove={onDeleted}
            removeLabel="Delete"
          />
        )
      }
    >
      <div className="entity-details-page__columns entity-details-page__columns--2">
        <div className="entity-details-page__column">
          <Title headingLevel="h2" size="lg" className="entity-details-page__section-title">
            Overview
          </Title>
          {isEditing ? (
            <Form className="notification-subscription-details__form">
              <FormGroup label="Status" fieldId="notification-detail-enabled">
                <Tooltip content="When inactive, this rule stops Email, Slack, and Webhook delivery. Console Alerts still appear for matching events.">
                  <Switch
                    id="notification-detail-enabled"
                    label={subscription.enabled ? 'Active' : 'Inactive'}
                    isChecked={subscription.enabled}
                    onChange={(_event, checked) => handleToggleEnabled(checked)}
                  />
                </Tooltip>
              </FormGroup>
              <FormGroup label="Name" isRequired fieldId="notification-detail-name">
                <KubernetesResourceNameField
                  id="notification-detail-name"
                  value={name}
                  onChange={setName}
                  placeholder="e.g. prod-cluster-alerts"
                  aria-label="Notification name"
                  isRequired
                />
              </FormGroup>
              <FormGroup label="Channel" fieldId="notification-detail-channel">
                <div
                  className="notification-subscription-details__channel-row"
                  role="radiogroup"
                  aria-label="Channel"
                >
                  {(
                    [
                      { id: 'email', label: 'Email', icon: <EnvelopeIcon /> },
                      { id: 'webhook', label: 'Webhook', icon: null },
                      { id: 'slack', label: 'Slack', icon: <SlackIcon /> },
                    ] as const
                  ).map((option) => (
                    <Button
                      key={option.id}
                      variant={channel === option.id ? 'secondary' : 'tertiary'}
                      onClick={() => setChannel(option.id)}
                      icon={option.icon ?? undefined}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </FormGroup>
              <FormGroup
                label={channel === 'email' ? 'Email address' : 'Endpoint URL'}
                isRequired
                fieldId="notification-detail-target"
              >
                <TextInput
                  id="notification-detail-target"
                  value={target}
                  onChange={(_event, value) => setTarget(value)}
                />
              </FormGroup>
              {channel !== 'email' ? (
                <FormGroup label="Optional secret / auth header" fieldId="notification-detail-secret">
                  <TextInput
                    id="notification-detail-secret"
                    type="password"
                    value={secret}
                    onChange={(_event, value) => setSecret(value)}
                  />
                </FormGroup>
              ) : null}
              <FormGroup label="Scope" fieldId="notification-detail-scope">
                {isProviderAdminScopeFixed || scopeChoices.length === 1 ? (
                  <Content component="p" id="notification-detail-scope">
                    {scopeChoices[0]?.label ?? scopeLabel(scope)}
                  </Content>
                ) : (
                  <div
                    className="notification-subscription-details__channel-row"
                    role="radiogroup"
                    aria-label="Scope"
                  >
                    {scopeChoices.map((option) => (
                      <Button
                        key={option.id}
                        variant={scope === option.id ? 'secondary' : 'tertiary'}
                        onClick={() => setScope(option.id)}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                )}
              </FormGroup>
              {!isProviderAdminScopeFixed && scope === 'project' ? (
                <FormGroup label="Projects" isRequired fieldId="notification-detail-projects">
                  <Select
                    id="notification-detail-projects"
                    role="menu"
                    isOpen={isProjectSelectOpen}
                    selected={projectNames}
                    onOpenChange={setIsProjectSelectOpen}
                    onSelect={(_event, value) => {
                      const next = String(value)
                      setProjectNames((current) =>
                        current.includes(next)
                          ? current.filter((entry) => entry !== next)
                          : [...current, next],
                      )
                    }}
                    toggle={(toggleRef) => (
                      <MenuToggle
                        ref={toggleRef}
                        onClick={() => setIsProjectSelectOpen((open) => !open)}
                        isExpanded={isProjectSelectOpen}
                        isFullWidth
                      >
                        {projectNames.length === 0
                          ? 'Select projects'
                          : projectNames.length === 1
                            ? projectNames[0]
                            : `${projectNames.length} projects selected`}
                      </MenuToggle>
                    )}
                  >
                    <SelectList>
                      {PROJECT_OPTIONS.map((projectName) => (
                        <SelectOption
                          key={projectName}
                          value={projectName}
                          hasCheckbox
                          isSelected={projectNames.includes(projectName)}
                        >
                          {projectName}
                        </SelectOption>
                      ))}
                    </SelectList>
                  </Select>
                </FormGroup>
              ) : null}
            </Form>
          ) : (
            <DescriptionList
              isCompact
              className="entity-details-page__dl"
              aria-label="Notification overview"
            >
              <DescriptionListGroup>
                <DescriptionListTerm>Status</DescriptionListTerm>
                <DescriptionListDescription>
                  <Tooltip content="When inactive, this rule stops Email, Slack, and Webhook delivery. Console Alerts still appear for matching events.">
                    <Switch
                      id={`notification-detail-status-${subscription.id}`}
                      label={subscription.enabled ? 'Active' : 'Inactive'}
                      isChecked={subscription.enabled}
                      onChange={(_event, checked) => handleToggleEnabled(checked)}
                    />
                  </Tooltip>
                </DescriptionListDescription>
              </DescriptionListGroup>
              <DescriptionListGroup>
                <DescriptionListTerm>Channel</DescriptionListTerm>
                <DescriptionListDescription>
                  <Label color={channelLabelColor(subscription.channel)} isCompact>
                    {channelLabel(subscription.channel)}
                  </Label>
                </DescriptionListDescription>
              </DescriptionListGroup>
              <DescriptionListGroup>
                <DescriptionListTerm>
                  {subscription.channel === 'email' ? 'Email address' : 'Endpoint URL'}
                </DescriptionListTerm>
                <DescriptionListDescription>
                  <code className="notification-subscription-details__target">
                    {subscription.target}
                  </code>
                </DescriptionListDescription>
              </DescriptionListGroup>
              {subscription.channel !== 'email' ? (
                <DescriptionListGroup>
                  <DescriptionListTerm>Secret / auth header</DescriptionListTerm>
                  <DescriptionListDescription>
                    {subscription.secret ? 'Configured' : 'None'}
                  </DescriptionListDescription>
                </DescriptionListGroup>
              ) : null}
              <DescriptionListGroup>
                <DescriptionListTerm>Scope</DescriptionListTerm>
                <DescriptionListDescription>{scopeDescription}</DescriptionListDescription>
              </DescriptionListGroup>
            </DescriptionList>
          )}
        </div>

        <div className="entity-details-page__column">
          <Title headingLevel="h2" size="lg" className="entity-details-page__section-title">
            Events
          </Title>
          {isEditing ? (
            <Form className="notification-subscription-details__form">
              {EVENT_TOPIC_GROUPS.map((group) => (
                <FormGroup
                  key={group.id}
                  label={group.label}
                  fieldId={`notification-detail-events-${group.id}`}
                >
                  <div
                    className="notification-subscription-wizard__event-list"
                    role="group"
                    aria-label={group.label}
                  >
                    {group.topics.map((topic) => {
                      const titleId = `notification-detail-event-${topic.id}`
                      return (
                        <div
                          key={topic.id}
                          className="notification-subscription-wizard__event-row"
                        >
                          <div className="notification-subscription-wizard__event-copy">
                            <Title id={titleId} headingLevel="h3" size="md">
                              {topic.title}
                            </Title>
                            <Content
                              component="p"
                              className="notification-subscription-wizard__event-description"
                            >
                              {topic.description}
                            </Content>
                          </div>
                          <Switch
                            id={`notification-detail-switch-${topic.id}`}
                            aria-labelledby={titleId}
                            isChecked={events.includes(topic.id)}
                            onChange={() => toggleEvent(topic.id)}
                          />
                        </div>
                      )
                    })}
                  </div>
                </FormGroup>
              ))}
            </Form>
          ) : groupedEvents.length === 0 ? (
            <Content component="p" className="entity-details-page__lede">
              No events selected.
            </Content>
          ) : (
            <DescriptionList
              isCompact
              className="entity-details-page__dl"
              aria-label="Selected events"
            >
              {groupedEvents.map((group) => (
                <DescriptionListGroup key={group.id}>
                  <DescriptionListTerm>{group.label}</DescriptionListTerm>
                  <DescriptionListDescription>
                    <LabelGroup numLabels={8} className="notification-subscription-details__event-labels">
                      {group.topics.map((topic) => (
                        <Tooltip key={topic.id} content={topic.description}>
                          <Label isCompact>{topic.title}</Label>
                        </Tooltip>
                      ))}
                    </LabelGroup>
                  </DescriptionListDescription>
                </DescriptionListGroup>
              ))}
            </DescriptionList>
          )}
        </div>
      </div>
    </EntityDetailsPageShell>
  )
}
