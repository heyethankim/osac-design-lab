# UX design — Notifications

**Topic:** Notifications (Design Lab)  
**Status:** In review · Fix version **0.6**  
**Jira:** [OSAC-75](https://redhat.atlassian.net/browse/OSAC-75)  
**Authors:** Ethan Kim  
**Updated:** December 10, 2026  
**Personas:** Provider Admin · Tenant Admin · Tenant User  
**Prototype hub:** [Red Hat Cloud Extensions Design Lab](https://heyethankim.github.io/osac-design-lab/)

**Live entry URLs:**

```
# Provider Admin
https://heyethankim.github.io/osac-design-lab/provider/workspace?nav=administration-notifications&topic=notifications&design=2&hub=1

# Tenant Admin (North Summit Bank)
https://heyethankim.github.io/osac-design-lab/tenant-admin/northsummit/workspace?nav=administration-notifications&topic=notifications&design=2&hub=1

# Tenant User (North Summit Bank)
https://heyethankim.github.io/osac-design-lab/tenant-user/northsummit/workspace?nav=notifications&topic=notifications&design=2&hub=1
```

---

## Goal

Let operators **automate alerts** for platform and tenant resource events (email, webhook, Slack), and let Provider Admins **broadcast** one-time maintenance/system messages into in-console inboxes — without implying Tenant Users can create rules in v1.

---

## Design summary (v1)

| Capability | Provider Admin | Tenant Admin | Tenant User |
| --- | --- | --- | --- |
| Notification rules list | Own platform rules | Shared tenant rules | Same tenant rules (**read-only**) |
| Create / edit / delete rules | Yes | Yes | No |
| Scope | Entire platform (fixed) | Entire tenant or specific projects | View only |
| Event catalog | Platform monitoring | Compute / clusters / quota & health | View only |
| Broadcasts | Yes (Rules + Broadcasts tabs) | — | Receives in inbox drawer |
| Drawer → “Manage notification rules” | Yes | Yes | Hidden |

Tenant Admin and Tenant User **share one rule set**. Only admins mutate it.

---

## Information architecture

### Navigation

| Persona | Nav location | Page tabs |
| --- | --- | --- |
| Provider Admin | Administration → Notifications | **Alerts** → Rules → Broadcasts |
| Tenant Admin | Administration → Notifications | **Alerts** → Rules |
| Tenant User | Administration → Notifications | **Alerts** → Rules (read-only) |

Design hub banner (`hub=1`) switches persona via **Provider Admin / Tenant Admin / Tenant User** tabs.

### Two delivery surfaces

1. **Alerts** — in-console event instances (table + detail). Masthead drawer is the quick view of the same feed.  
2. **Rules** — durable subscriptions that push to email / webhook / Slack when events fire.  
3. **Broadcasts** (Provider Admin only) — one-shot announcements into every persona’s alerts feed.

Rules are **not** the same as alert rows. A rule like `my-vm-ready-failed` configures delivery; alerts are discrete event instances.

### Alerts tab (table)

Toolbar (client-side on the demo list — flexible if v1 APIs lack server filters/batch):

- Status: All / Unread / Read  
- Severity: All / Critical / Warning / Info (Info includes success-style events)  
- Search by title or message  
- Bulk: row selection → **Mark selected as read**; **Mark all as read** (same pattern as the drawer)

Row click (and drawer item click) opens the alert detail page (`?notification=`). Related-resource links (e.g. Open Quotas) remain available from the drawer and detail actions.

---

## Provider Admin

**Lede:** Automate alerts for platform events, or send one-time broadcasts for maintenance.

### Rules tab

Toolbar:

- Channel filter (All / Email / Webhook / Slack)
- Status filter (All / Active / Inactive)
- Search by name or target
- Grid / list view toggle

Rule cards/rows show: name, channel + target, event count, scope, Active/Inactive control, kebab (View details / Edit / Delete).

**Primary CTA:** Create notification rule

Demo seeds (Entire platform):

| Name | Channel | Target | Events (demo) |
| --- | --- | --- | --- |
| `platform-capacity-alerts` | Email | ops@cloud-provider.example | Capacity pool warning, Quota increase requested, Tenant onboarding failed |
| `platform-health-pager` | Webhook | events.pagerduty.example… | Health alert, Capacity pool warning |
| `tenant-lifecycle-slack` | Slack | hooks.slack.com… | Tenant onboarding failed, Quota increase requested |

### Create notification rule (wizard)

```
General → Events → Review → Create notification rule
```

Scope step is **omitted** in v1 (only Entire platform). Review still shows Scope = Entire platform.

#### General

| Field | Required | Notes |
| --- | --- | --- |
| Name | Yes | Kubernetes resource name |
| Channel | Yes | Cards: Email / Webhook / Slack |
| Email or endpoint URL | Yes | Destination is per-rule in v1 |
| Optional secret | Webhook/Slack | Auth header / signing secret |
| Test | — | Sends a prototype test delivery |

#### Events

Platform monitoring topics (switches):

| Event | Description |
| --- | --- |
| Tenant onboarding failed | Organization failed to complete onboarding |
| Quota increase requested | Tenant requested additional quota |
| Capacity pool warning | Capacity pool above 90% utilization |
| Health alert | Platform health needs attention |

#### Review

Name, channel, destination, events, scope (Entire platform).

### Edit / details

Full details page. Scope is **read-only Entire platform** (aligned with create). Active toggle remains available.

### Broadcasts tab

**Primary CTA:** Send broadcast

Modal fields: Title, Severity (info / warning / critical), Message.  
Broadcasts appear in Tenant Admin and Tenant User notification drawers (Provider Admin drawer stays ops/capacity-focused and does not mirror tenant inboxes).

Demo seeds: TLS certificate rotation (critical), performance storage tier (info), East region maintenance (warning), H100 capacity arriving (info).

---

## Tenant Admin

**Lede:** Create and manage tenant notification rules. Tenant users can view these rules but cannot change them.

### Rules hub

Same toolbar / grid-list pattern as Provider Admin. No Broadcasts tab.

Demo seeds (shared with Tenant User):

| Name | Channel | Target | Scope (demo) |
| --- | --- | --- | --- |
| `prod-cluster-alerts` | Slack | hooks.slack.com… | Entire tenant |
| `quota-warnings-team` | Email | team@northsummitbank.com | Specific projects |
| `my-vm-ready-failed` | Email | cmorgan@northsummitbank.com | Entire tenant |

### Create notification rule (wizard)

```
General → Events → Scope → Review → Create notification rule
```

#### General

Same channel / destination pattern as Provider Admin. Default email: `team@northsummitbank.com`.

#### Events

Tenant catalog:

- **Virtual machines** — Ready to use, Failed, Changed, Deleted  
- **Clusters** — Ready to use, Failed, State changed  
- **Quota & health** — Approaching limit, Over limit, Health alert  

High-frequency events (e.g. VM Changed, Cluster State changed) may show an anti-fatigue note when combined with broad scopes; digests are out of scope for v1.

#### Scope

| Option | Description |
| --- | --- |
| Entire tenant | All projects and resources in this tenant |
| Specific projects | Multi-select project picker (required when selected) |

#### Review

Name, channel, destination, events, scope (± project list).

### Edit / details

Editable name, channel, destination, events, scope. Project picker when scope is Specific projects. Delete from kebab / details actions.

---

## Tenant User

**Lede:** View notification rules for your tenant. Only tenant administrators can create, edit, or delete rules.

### Permissions (v1)

- Sees the **same** tenant rule list as Tenant Admin  
- **No** Create notification rule CTA  
- Hub status is a label (Active/Inactive), not a toggle  
- Kebab: View details only  
- Details page: read-only (no Edit / Delete)  
- Notification drawer: **no** “Manage notification rules” link  
- Launch wizard: no “Email me when ready/failed” opt-in (would create rules)

Empty state copy points users to ask a tenant administrator if alerts are needed.

---

## Notification drawer (all personas)

Masthead notification badge opens a PatternFly drawer under the masthead.

| Feature | Behavior |
| --- | --- |
| Groups | Critical alerts + Other (with critical-only filter) |
| Actions | Mark all read, Clear all |
| Item click | Opens **Notifications → Alerts** detail for that item |
| Related link | Still deep-links into workspace (quotas, instances, etc.) |
| Manage rules link | Provider Admin + Tenant Admin only |

Drawer content is demo alert data (`DEMO_NOTIFICATIONS`) plus, for tenants, platform announcements.

---

## Channels & destinations

| Channel | Destination | Notes |
| --- | --- | --- |
| Email | Address | Default varies by persona |
| Webhook | HTTPS URL | Optional secret; sample JSON payload in wizard |
| Slack | Incoming webhook URL | Same POST pattern as webhook |

Reusable named channels are called out as future work; v1 configures destination **per rule**.

---

## Prototype implementation map

| Surface | Primary modules |
| --- | --- |
| Provider page | `ProviderAdminNotificationsPage` |
| Tenant Admin page | `TenantAdminNotificationsPage` |
| Tenant User page | `TenantUserNotificationsPage` |
| Rules hub | `NotificationSubscriptionsHub` (`readOnly` for Tenant User) |
| Create wizard | `CreateSubscriptionWizard` |
| Rule details | `NotificationSubscriptionDetailsPage` |
| Alerts table | `NotificationsInboxHub` |
| Alert detail | `NotificationInboxDetailsPage` |
| Broadcasts | `PlatformAnnouncementsHub` + announcements store |
| Drawer | `NotificationCenter` |
| Alert list helpers | `quotaNotifications/notificationsInbox.ts` |
| Data / events / scopes | `quotaNotifications/notificationsPrototype.ts` |
| Design hub topic | `TOPIC_NOTIFICATIONS` in `designHub/topics.ts` |

Local-only prototype (localStorage). Not a real notification backend. Alerts filters and bulk mark-read are **client-side** on the fetched demo list so engineering can later swap in server filters/batch APIs without changing the UX shape.

---

## Outcomes & principles

1. **Admins own rules; users consume.** Tenant User is view-only on the shared tenant list.  
2. **Scope matches persona.** Provider Admin is always Entire platform; Tenant Admin chooses tenant vs projects.  
3. **Separate broadcast from subscribe.** Broadcasts are one-shot inbox messages; rules are ongoing external delivery.  
4. **Don’t conflate rules with alerts.** Rules configure delivery; **Alerts** (page + drawer) show event instances.  
5. **Immediate delivery only.** No digests in v1; call that out when high-frequency events + broad scopes are selected.

---

## Open / future

- Named reusable channels (shared destinations)  
- Digest / batching  
- Provider Admin scopes beyond Entire platform (e.g. per-tenant)  
- Tenant User self-serve personal rules (explicitly out of v1)  
- Real API wiring (`/api/v1/notifications/subscriptions` sketched in prototype)
