import { useMemo, useState, type ReactNode } from 'react'
import {
  Alert,
  Button,
  CodeBlock,
  CodeBlockCode,
  Content,
  DescriptionList,
  DescriptionListDescription,
  DescriptionListGroup,
  DescriptionListTerm,
  Form,
  FormGroup,
  HelperText,
  HelperTextItem,
  Label,
  LabelGroup,
  MenuToggle,
  Select,
  SelectList,
  SelectOption,
  Switch,
  TextInput,
  Title,
} from '@patternfly/react-core'
import { EnvelopeIcon } from '@patternfly/react-icons/dist/esm/icons/envelope-icon'
import { FolderIcon } from '@patternfly/react-icons/dist/esm/icons/folder-icon'
import { OutlinedUserIcon } from '@patternfly/react-icons/dist/esm/icons/outlined-user-icon'
import { RhStandardOfficeIcon } from '@patternfly/react-icons/dist/esm/icons/rh-standard-office-icon'
import { SlackIcon } from '@patternfly/react-icons/dist/esm/icons/slack-icon'
import { UsersIcon } from '@patternfly/react-icons/dist/esm/icons/users-icon'
import { NetworkInventoryCreateWizardShell } from '../networking/NetworkInventoryCreateWizardShell'
import { KubernetesResourceNameField } from '../shared/KubernetesResourceNameHelper'
import { isValidKubernetesResourceName } from '../../shared/kubernetesResourceName'
import { DEMO_TENANT_PROJECT_NAME } from '../../tenantAdmin/projects'
import {
  HIGH_FREQUENCY_EVENTS,
  channelLabel,
  createSubscription,
  eventTopicGroupsFor,
  groupSelectedEvents,
  listNotificationProjectOptions,
  listSubscriptions,
  sampleWebhookPayload,
  scopeLabel,
  sendTestNotification,
  subscriptionScopeChoicesFor,
  type CreateSubscriptionInput,
  type EventTriggerId,
  type NotificationChannel,
  type NotificationSubscription,
  type SubscriptionOwner,
  type SubscriptionScope,
} from '../../quotaNotifications/notificationsPrototype'
import { NETWORK_INVENTORY_CREATE_REVIEW_STEP } from '../../networking/networkInventoryCreateWizard'

const PROJECT_OPTIONS = listNotificationProjectOptions()

const CREATE_NOTIFICATION_STEPS_WITH_SCOPE = [
  { id: 'general', label: 'General' },
  { id: 'events', label: 'Events' },
  { id: 'scope', label: 'Scope' },
  NETWORK_INVENTORY_CREATE_REVIEW_STEP,
] as const

/** Provider Admin v1 has a single platform scope — skip the chooser step. */
const CREATE_NOTIFICATION_STEPS_PROVIDER = [
  { id: 'general', label: 'General' },
  { id: 'events', label: 'Events' },
  NETWORK_INVENTORY_CREATE_REVIEW_STEP,
] as const

function createNotificationStepsFor(owner: SubscriptionOwner) {
  return owner === 'provider-admin'
    ? CREATE_NOTIFICATION_STEPS_PROVIDER
    : CREATE_NOTIFICATION_STEPS_WITH_SCOPE
}

type ChannelOption = {
  id: NotificationChannel
  title: string
  description: string
  icon: ReactNode
}

const CHANNEL_OPTIONS: ChannelOption[] = [
  {
    id: 'email',
    title: 'Email',
    description: 'Send alerts to an inbox.',
    icon: <EnvelopeIcon />,
  },
  {
    id: 'webhook',
    title: 'Webhook',
    description: 'POST JSON to your endpoint.',
    icon: <span className="notification-subscription-wizard__webhook-icon" />,
  },
  {
    id: 'slack',
    title: 'Slack',
    description: 'Post to a Slack incoming webhook.',
    icon: <SlackIcon />,
  },
]

type ScopeOption = {
  id: SubscriptionScope
  title: string
  description: string
  icon: ReactNode
}

function scopeIconFor(scope: SubscriptionScope): ReactNode {
  switch (scope) {
    case 'platform':
    case 'tenant':
      return <RhStandardOfficeIcon />
    case 'project':
      return <FolderIcon />
    case 'resources_i_created':
      return <OutlinedUserIcon />
    case 'all_team_resources':
      return <UsersIcon />
  }
}

function scopeOptionsFor(owner: SubscriptionOwner): ScopeOption[] {
  return subscriptionScopeChoicesFor(owner).map((choice) => ({
    id: choice.id,
    title: choice.label,
    description: choice.description,
    icon: scopeIconFor(choice.id),
  }))
}

type CreateSubscriptionWizardProps = {
  isOpen: boolean
  owner: SubscriptionOwner
  defaultEmail: string
  onClose: () => void
  onCreated: (subscription: NotificationSubscription) => void
  /** When set, open in edit mode (updates name/target/events/scope via recreate-simple: caller handles). */
  initial?: NotificationSubscription | null
  onSaveEdit?: (id: string, input: CreateSubscriptionInput) => void
  parentLabel?: string
}

function createDefaults(owner: SubscriptionOwner, defaultEmail: string) {
  if (owner === 'provider-admin') {
    return {
      name: 'platform-capacity-alerts',
      channel: 'email' as NotificationChannel,
      target: defaultEmail,
      secret: '',
      events: [
        'capacity.pool_warning',
        'quota.increase_requested',
        'tenant.onboarding_failed',
      ] as EventTriggerId[],
      scope: 'platform' as SubscriptionScope,
      projectNames: [] as string[],
    }
  }

  if (owner === 'tenant-admin') {
    return {
      name: 'team-quota-cluster-alerts',
      channel: 'email' as NotificationChannel,
      target: defaultEmail,
      secret: '',
      events: [
        'cluster.failed',
        'quota.threshold_warning',
        'quota.exceeded',
        'system.health_alert',
      ] as EventTriggerId[],
      scope: 'tenant' as SubscriptionScope,
      projectNames: [DEMO_TENANT_PROJECT_NAME] as string[],
    }
  }

  return {
    name: 'my-vm-ready-failed',
    channel: 'email' as NotificationChannel,
    target: defaultEmail,
    secret: '',
    events: ['vm.provisioned', 'vm.failed'] as EventTriggerId[],
    scope: 'resources_i_created' as SubscriptionScope,
    projectNames: [DEMO_TENANT_PROJECT_NAME] as string[],
  }
}

function recentDestinationsFor(owner: SubscriptionOwner, channel: NotificationChannel): string[] {
  const seen = new Set<string>()
  const destinations: string[] = []
  for (const subscription of listSubscriptions(owner)) {
    if (subscription.channel !== channel) {
      continue
    }
    const value = subscription.target.trim()
    if (!value || seen.has(value)) {
      continue
    }
    seen.add(value)
    destinations.push(value)
    if (destinations.length >= 3) {
      break
    }
  }
  return destinations
}

function SelectableChoiceCard({
  titleId,
  title,
  description,
  icon,
  isSelected,
  onSelect,
  selectionMode,
}: {
  titleId: string
  title: string
  description: string
  icon: ReactNode
  isSelected: boolean
  onSelect: () => void
  selectionMode: 'single' | 'multiple'
}) {
  return (
    <button
      type="button"
      role={selectionMode === 'single' ? 'radio' : 'checkbox'}
      aria-checked={isSelected}
      aria-labelledby={titleId}
      className={`provider-setup-template__cluster-version-mode-card${
        isSelected ? ' provider-setup-template__cluster-version-mode-card--selected' : ''
      }`}
      onClick={onSelect}
    >
      {isSelected ? (
        <Label
          color="grey"
          isCompact
          className="provider-setup-template__select-card-selected-badge"
        >
          Selected
        </Label>
      ) : null}
      <span className="provider-setup-template__cluster-version-mode-icon" aria-hidden>
        {icon}
      </span>
      <span className="provider-setup-template__cluster-version-mode-copy">
        <Title
          id={titleId}
          headingLevel="h3"
          size="md"
          className="provider-setup-template__select-card-title"
        >
          {title}
        </Title>
        <Content component="p" className="provider-setup-template__select-card-detail">
          {description}
        </Content>
      </span>
    </button>
  )
}

export function CreateSubscriptionWizard({
  isOpen,
  owner,
  defaultEmail,
  onClose,
  onCreated,
  initial = null,
  onSaveEdit,
  parentLabel = 'Notifications',
}: CreateSubscriptionWizardProps) {
  const isEdit = Boolean(initial)
  const defaults = createDefaults(owner, defaultEmail)
  const eventTopicGroups = eventTopicGroupsFor(owner)
  const [name, setName] = useState(initial?.name ?? defaults.name)
  const [channel, setChannel] = useState<NotificationChannel>(initial?.channel ?? defaults.channel)
  const [target, setTarget] = useState(initial?.target ?? defaults.target)
  const [secret, setSecret] = useState(initial?.secret ?? defaults.secret)
  const [events, setEvents] = useState<EventTriggerId[]>(initial?.events ?? defaults.events)
  const [scope, setScope] = useState<SubscriptionScope>(initial?.scope ?? defaults.scope)
  const [projectNames, setProjectNames] = useState<string[]>(
    initial?.projectNames ?? defaults.projectNames,
  )
  const recentDestinations = useMemo(
    () => recentDestinationsFor(owner, channel).filter((value) => value !== target.trim()),
    [owner, channel, target],
  )
  const [isProjectSelectOpen, setIsProjectSelectOpen] = useState(false)
  const [testMessage, setTestMessage] = useState<string | null>(null)

  const scopeOptions = useMemo(() => scopeOptionsFor(owner), [owner])
  const wizardSteps = useMemo(() => createNotificationStepsFor(owner), [owner])

  const showHighFrequencyNote = useMemo(
    () =>
      events.some((event) => HIGH_FREQUENCY_EVENTS.has(event)) &&
      (scope === 'tenant' || scope === 'all_team_resources'),
    [events, scope],
  )

  const reset = () => {
    const next = createDefaults(owner, defaultEmail)
    setName(initial?.name ?? next.name)
    setChannel(initial?.channel ?? next.channel)
    setTarget(initial?.target ?? next.target)
    setSecret(initial?.secret ?? next.secret)
    setEvents(initial?.events ?? next.events)
    setScope(initial?.scope ?? next.scope)
    setProjectNames(initial?.projectNames ?? next.projectNames)
    setIsProjectSelectOpen(false)
    setTestMessage(null)
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  const selectChannel = (next: NotificationChannel) => {
    setChannel(next)
    setTestMessage(null)
    if (next === 'email') {
      setTarget(defaultEmail)
    } else if (!target.startsWith('http')) {
      setTarget(
        next === 'slack'
          ? 'https://hooks.slack.com/services/T000/B000/XXXX'
          : 'https://hooks.northsummitbank.example/osac/events',
      )
    }
  }

  const toggleEvent = (id: EventTriggerId) => {
    setEvents((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  const isDeliveryValid = isValidKubernetesResourceName(name) && target.trim().length > 0
  const isEventsValid = events.length > 0
  const isScopeValid = scope !== 'project' || projectNames.length > 0

  const handleTest = () => {
    const result = sendTestNotification({ channel, target })
    setTestMessage(
      result.status === 'delivered'
        ? result.detail
        : `Test failed: ${result.detail}`,
    )
  }

  const handleFinish = () => {
    const resolvedScope = owner === 'provider-admin' ? 'platform' : scope
    const input: CreateSubscriptionInput = {
      name: name.trim(),
      channel,
      target,
      secret: channel === 'email' ? undefined : secret,
      events,
      scope: resolvedScope,
      projectNames: resolvedScope === 'project' ? projectNames : undefined,
      owner,
    }
    if (isEdit && initial && onSaveEdit) {
      onSaveEdit(initial.id, input)
    } else {
      onCreated(createSubscription(input))
    }
    handleClose()
  }

  const renderStepContent = (stepId: string) => {
    if (stepId === 'general') {
      return (
        <Form className="notification-subscription-wizard__form">
          <FormGroup label="Name" isRequired fieldId="sub-name">
            <KubernetesResourceNameField
              id="sub-name"
              value={name}
              onChange={setName}
              placeholder="e.g. prod-cluster-alerts"
              aria-label="Notification name"
              isRequired
            />
          </FormGroup>
          <FormGroup label="Channel" fieldId="sub-channel">
            <div
              className="provider-setup-template__cluster-version-mode-options create-vm-catalog-wizard__scope-options create-vm-catalog-wizard__option-grid--3"
              role="radiogroup"
              aria-label="Channel"
            >
              {CHANNEL_OPTIONS.map((option) => (
                <SelectableChoiceCard
                  key={option.id}
                  titleId={`sub-channel-title-${option.id}`}
                  title={option.title}
                  description={option.description}
                  icon={option.icon}
                  isSelected={channel === option.id}
                  onSelect={() => selectChannel(option.id)}
                  selectionMode="single"
                />
              ))}
            </div>
          </FormGroup>
          <FormGroup
            label={channel === 'email' ? 'Email address' : 'Endpoint URL'}
            isRequired
            fieldId="sub-target"
          >
            <TextInput
              id="sub-target"
              value={target}
              onChange={(_e, value) => {
                setTarget(value)
                setTestMessage(null)
              }}
            />
            <HelperText>
              <HelperTextItem>
                Destination is configured per rule for v1. Reusable named channels are planned for a
                later release.
              </HelperTextItem>
            </HelperText>
            {recentDestinations.length > 0 ? (
              <div className="notification-subscription-wizard__recent-destinations">
                <Content component="p" className="notification-subscription-wizard__recent-lede">
                  Recent destinations
                </Content>
                <div className="notification-subscription-wizard__recent-list">
                  {recentDestinations.map((destination) => (
                    <Button
                      key={destination}
                      variant="link"
                      isInline
                      onClick={() => {
                        setTarget(destination)
                        setTestMessage(null)
                      }}
                    >
                      {destination}
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}
          </FormGroup>
          {channel !== 'email' ? (
            <FormGroup label="Optional secret / auth header" fieldId="sub-secret">
              <TextInput
                id="sub-secret"
                value={secret}
                type="password"
                onChange={(_e, value) => setSecret(value)}
                placeholder="Bearer token or signing secret"
              />
            </FormGroup>
          ) : null}
          <div className="notification-subscription-wizard__test">
            <Button variant="secondary" onClick={handleTest} isDisabled={!target.trim()}>
              Send test notification
            </Button>
            {testMessage ? (
              <HelperText>
                <HelperTextItem
                  variant={testMessage.startsWith('Test failed') ? 'error' : 'success'}
                >
                  {testMessage}
                </HelperTextItem>
              </HelperText>
            ) : null}
          </div>
          {channel !== 'email' ? (
            <div className="notification-subscription-wizard__payload">
              <Title headingLevel="h3" size="md">
                Sample JSON payload
              </Title>
              <Content component="p">
                Message templates are not customizable. Your endpoint must accept this schema.
              </Content>
              <CodeBlock>
                <CodeBlockCode>{sampleWebhookPayload()}</CodeBlockCode>
              </CodeBlock>
            </div>
          ) : null}
        </Form>
      )
    }

    if (stepId === 'events') {
      return (
        <Form className="notification-subscription-wizard__form">
          <Content component="p" className="notification-subscription-wizard__step-lede">
            Choose what you want to hear about.
          </Content>
          {eventTopicGroups.map((group) => (
            <FormGroup key={group.id} label={group.label} fieldId={`sub-events-${group.id}`}>
              <div
                className="notification-subscription-wizard__event-list"
                role="group"
                aria-label={group.label}
              >
                {group.topics.map((topic) => {
                  const isOn = events.includes(topic.id)
                  const titleId = `sub-event-title-${topic.id}`
                  return (
                    <div key={topic.id} className="notification-subscription-wizard__event-row">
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
                        id={`sub-event-${topic.id}`}
                        aria-labelledby={titleId}
                        isChecked={isOn}
                        onChange={() => toggleEvent(topic.id)}
                      />
                    </div>
                  )
                })}
              </div>
            </FormGroup>
          ))}
          {showHighFrequencyNote ? (
            <Alert
              variant="info"
              isInline
              title="Events are sent immediately as they occur (digest batching is not supported)."
            />
          ) : null}
        </Form>
      )
    }

    if (stepId === 'scope') {
      return (
        <Form className="notification-subscription-wizard__form">
          <FormGroup label="Scope" fieldId="sub-scope">
            <div
              className="provider-setup-template__cluster-version-mode-options create-vm-catalog-wizard__scope-options create-vm-catalog-wizard__option-grid--2"
              role="radiogroup"
              aria-label="Scope"
            >
              {scopeOptions.map((option) => (
                <SelectableChoiceCard
                  key={option.id}
                  titleId={`sub-scope-title-${option.id}`}
                  title={option.title}
                  description={option.description}
                  icon={option.icon}
                  isSelected={scope === option.id}
                  onSelect={() => setScope(option.id)}
                  selectionMode="single"
                />
              ))}
            </div>
          </FormGroup>
          {scope === 'project' ? (
            <FormGroup label="Projects" isRequired fieldId="sub-projects">
              <Select
                id="sub-projects"
                role="menu"
                isOpen={isProjectSelectOpen}
                selected={projectNames}
                onOpenChange={(isOpen) => setIsProjectSelectOpen(isOpen)}
                onSelect={(_event, value) => {
                  const next = String(value)
                  setProjectNames((current) =>
                    current.includes(next)
                      ? current.filter((name) => name !== next)
                      : [...current, next],
                  )
                }}
                toggle={(toggleRef) => (
                  <MenuToggle
                    ref={toggleRef}
                    id="sub-projects-toggle"
                    aria-label="Projects"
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
                  {PROJECT_OPTIONS.map((name) => (
                    <SelectOption
                      key={name}
                      value={name}
                      hasCheckbox
                      isSelected={projectNames.includes(name)}
                    >
                      {name}
                    </SelectOption>
                  ))}
                </SelectList>
              </Select>
            </FormGroup>
          ) : null}
          {showHighFrequencyNote ? (
            <Alert
              variant="info"
              isInline
              title="Events are sent immediately as they occur (digest batching is not supported)."
            />
          ) : null}
        </Form>
      )
    }

    const selectedEventGroups = groupSelectedEvents(events)
    const channelOption = CHANNEL_OPTIONS.find((option) => option.id === channel)

    return (
      <DescriptionList isCompact className="notification-subscription-wizard__review">
        <DescriptionListGroup>
          <DescriptionListTerm>Name</DescriptionListTerm>
          <DescriptionListDescription>{name.trim() || '—'}</DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Channel</DescriptionListTerm>
          <DescriptionListDescription>
            {channelOption?.title ?? channelLabel(channel)}
          </DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>
            {channel === 'email' ? 'Email address' : 'Endpoint URL'}
          </DescriptionListTerm>
          <DescriptionListDescription>{target.trim() || '—'}</DescriptionListDescription>
        </DescriptionListGroup>
        {channel !== 'email' ? (
          <DescriptionListGroup>
            <DescriptionListTerm>Secret / auth header</DescriptionListTerm>
            <DescriptionListDescription>
              {secret.trim() ? 'Configured' : 'None'}
            </DescriptionListDescription>
          </DescriptionListGroup>
        ) : null}
        <DescriptionListGroup>
          <DescriptionListTerm>Events</DescriptionListTerm>
          <DescriptionListDescription>
            {selectedEventGroups.length === 0 ? (
              '—'
            ) : (
              <div className="notification-subscription-wizard__review-events">
                {selectedEventGroups.map((group) => (
                  <div
                    key={group.id}
                    className="notification-subscription-wizard__review-event-group"
                  >
                    <Content
                      component="p"
                      className="notification-subscription-wizard__review-event-group-label"
                    >
                      {group.label}
                    </Content>
                    <LabelGroup numLabels={8}>
                      {group.topics.map((topic) => (
                        <Label key={topic.id} isCompact>
                          {topic.title}
                        </Label>
                      ))}
                    </LabelGroup>
                  </div>
                ))}
              </div>
            )}
          </DescriptionListDescription>
        </DescriptionListGroup>
        <DescriptionListGroup>
          <DescriptionListTerm>Scope</DescriptionListTerm>
          <DescriptionListDescription>
            {scopeLabel(scope, scope === 'project' ? projectNames : undefined)}
          </DescriptionListDescription>
        </DescriptionListGroup>
      </DescriptionList>
    )
  }

  const getStepFooter = (stepId: string) => {
    if (stepId === 'general') {
      return { isNextDisabled: !isDeliveryValid }
    }
    if (stepId === 'events') {
      return { isNextDisabled: !isEventsValid }
    }
    if (stepId === 'scope') {
      return { isNextDisabled: !isScopeValid }
    }
    if (stepId === 'review') {
      return {
        nextButtonText: isEdit ? 'Save' : 'Create notification rule',
        onNext: handleFinish,
        isNextDisabled: !isDeliveryValid || !isEventsValid || !isScopeValid,
      }
    }
    return undefined
  }

  return (
    <div className="notification-subscription-wizard">
      <NetworkInventoryCreateWizardShell
        isOpen={isOpen}
        presentation="page"
        parentLabel={parentLabel}
        title={isEdit ? 'Edit notification rule' : 'Create notification rule'}
        titleId="create-notification-wizard-title"
        steps={wizardSteps}
        renderStepContent={renderStepContent}
        getStepFooter={getStepFooter}
        onClose={handleClose}
        leaveConfirmPrimaryActionLabel={isEdit ? 'Discard changes' : 'Leave'}
        className="notification-subscription-wizard"
      />
    </div>
  )
}
