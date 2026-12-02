import { useState } from 'react'
import { RhUiQuestionMarkCircleFillIcon } from '@patternfly/react-icons/dist/esm/icons/rh-ui-question-mark-circle-fill-icon'
import {
  Divider,
  Dropdown,
  DropdownItem,
  DropdownList,
  MenuToggle,
} from '@patternfly/react-core'

export type MastheadHelpPersona =
  | 'provider-admin'
  | 'tenant-admin'
  | 'tenant-user'
  | 'idp-manager'

type HelpItem = {
  id: string
  label: string
}

type MastheadHelpMenuProps = {
  persona: MastheadHelpPersona
}

function itemsForPersona(persona: MastheadHelpPersona): {
  primary: HelpItem[]
  secondary: HelpItem[]
} {
  const primary: HelpItem[] =
    persona === 'idp-manager'
      ? [
          { id: 'documentation', label: 'Documentation' },
          { id: 'share-feedback', label: 'Share feedback' },
        ]
      : [
          { id: 'guided-tour', label: 'Guided tour' },
          { id: 'quick-starts', label: 'Quick starts' },
          { id: 'documentation', label: 'Documentation' },
          { id: 'share-feedback', label: 'Share feedback' },
        ]

  const secondary: HelpItem[] =
    persona === 'provider-admin'
      ? [
          { id: 'getting-started', label: 'Getting started' },
          { id: 'about', label: 'About' },
        ]
      : [
          { id: 'contact-provider', label: 'Contact provider' },
          { id: 'about', label: 'About' },
        ]

  return { primary, secondary }
}

/** Masthead ? menu — items are placeholders until destinations are wired. */
export function MastheadHelpMenu({ persona }: MastheadHelpMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { primary, secondary } = itemsForPersona(persona)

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
          aria-label="Help"
          icon={<RhUiQuestionMarkCircleFillIcon />}
        />
      )}
    >
      <DropdownList>
        {primary.map((item) => (
          <DropdownItem key={item.id} value={item.id}>
            {item.label}
          </DropdownItem>
        ))}
        <Divider component="li" />
        {secondary.map((item) => (
          <DropdownItem key={item.id} value={item.id}>
            {item.label}
          </DropdownItem>
        ))}
      </DropdownList>
    </Dropdown>
  )
}
