import { Label } from '@patternfly/react-core'

type RequestedByDisplayProps = {
  value: string
}

export function parseRequestedBy(value: string): { name: string; role: string | null } {
  const match = value.match(/^(.*?)\s*\(([^)]+)\)\s*$/)
  if (match) {
    return { name: match[1].trim(), role: match[2].trim() }
  }
  return { name: value.trim(), role: null }
}

/** Name + compact role label — same treatment as the masthead account toggle. */
export function RequestedByDisplay({ value }: RequestedByDisplayProps) {
  const { name, role } = parseRequestedBy(value)
  return (
    <span className="osac-masthead-account-toggle provider-admin-quotas__requested-by">
      <span className="osac-masthead-account-toggle__name">{name}</span>
      {role ? (
        <Label color="grey" isCompact className="osac-masthead-account-toggle__role-label">
          {role}
        </Label>
      ) : null}
    </span>
  )
}
