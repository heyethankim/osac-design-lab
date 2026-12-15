# UX design — Quotas

**Topic:** Quotas (Design Lab)  
**Status:** In review · Fix version **0.6**  
**Jira:** [OSAC-4500](https://redhat.atlassian.net/browse/OSAC-4500)  
**Authors:** Ethan Kim  
**Updated:** December 11, 2026  
**Personas:** Provider Admin · Tenant Admin  
**Prototype hub:** [Red Hat Cloud Extensions Design Lab](https://heyethankim.github.io/osac-design-lab/)

**Live entry URLs:**

```
# Provider Admin
https://heyethankim.github.io/osac-design-lab/provider/workspace?nav=administration-quotas&topic=quota-management&design=2&hub=1

# Tenant Admin (North Summit Bank)
https://heyethankim.github.io/osac-design-lab/tenant-admin/northsummit/workspace?nav=administration-quotas&topic=quota-management&design=2&hub=1
```

Landing blurb: *Platform defaults, tenant overrides, project limits, and increase request workflows.*

---

## Goal

Give Provider Admins control of **platform default limits**, **per-tenant overrides**, and **increase request resolution**, and give Tenant Admins visibility into **tenant limits**, ability to **distribute project limits**, and a clear path to **request increases** — using consistent **Limit** terminology (not “ceiling”).

---

## Design summary (v1)

| Capability | Provider Admin | Tenant Admin | Tenant User |
| --- | --- | --- | --- |
| Platform defaults | Set / clear | — | — |
| Tenant overrides | Set / edit / clear (Inherit) | Views effective tenant limits | — (no Quotas nav) |
| Project limits | — | Set / edit / clear (Inherit) for all non-Root projects | Feels limits at launch (guardrails) |
| Increase requests | Approve / Deny | Submit (additive delta) | — |
| Onboarding | Silent **Medium** profile on register; brief Review note | — | — |

Hierarchy:

```
Platform default limit
  └─ Tenant override (or Inherit → default)
       └─ Project limit (or Inherit → parent/tenant)
            └─ Usage / provisioning guardrails
```

---

## Terminology

| Use | Avoid |
| --- | --- |
| **Limit** | Ceiling |
| **Default limit** | Platform ceiling |
| **Override** | Custom ceiling |
| **Inherit** | (empty / “use parent”) |
| **Not set** | Unlimited unless profile says so |
| Status: **OK** · **Near limit** · **Critical** · **Not set** | Soft/hard jargon in tables |

Instance quota labels on project details stay plain weight (not bold catalog-name links).

---

## Information architecture

### Navigation

| Persona | Nav | Page |
| --- | --- | --- |
| Provider Admin | Administration → Quotas | Defaults · Tenants · Requests |
| Tenant Admin | Administration → Quotas | Limits · Projects · Requests |

Design hub banner switches **Provider Admin / Tenant Admin**.

### Related surfaces

- **Projects** (Tenant Admin) stays the project tree source of truth; Quotas **Projects** tab syncs via `syncProjectQuotasWithTenantProjects`.
- Contextual linkage between Projects ↔ Quotas exists in data/nav context; avoid standalone header CTAs like “View project” on Quotas.
- **Tenant onboarding** no longer has a Quota step; Medium applies by default; Review mentions quotas briefly.
- Launch / resize flows use quota **guardrails** (disable oversized flavors, clear reasons).

---

## Resource model

Quotas are per **resource dimension**, grouped by **service**:

| Service (examples) | Resources (examples) |
| --- | --- |
| Virtual machines | vCPUs, Memory, GPU (H100), GPU (A100) |
| Clusters | Control planes |
| Block storage | Volumes, Standard capacity, Performance capacity |
| Images | Uploaded images |
| Networking | Public IPs, NAT gateways, Virtual networks |
| Bare metal | Bare metal (standard), Bare metal (GPU) |

Tables show human label + API key (e.g. `compute.vcpus`). Filters: service, status / set state, search by resource. Columns are **sortable** on Tenant Admin (and Provider tables use the same PatternFly sort pattern where implemented).

**Not set (0)** means no usable limit for provisioning until a default or override is assigned.

---

## Provider Admin

**Lede:** Default limits, tenant overrides, and increase requests across the platform.

### Defaults tab

Platform-wide baseline for every tenant without an override.

| Element | Behavior |
| --- | --- |
| Helper | “Defaults apply to every tenant that has no override.” |
| Empty warning | If all defaults are Not set, tenants without overrides cannot provision |
| Primary CTA | **Set default limit** |
| Row highlight | After setting a default that was **Not set**, that row uses PatternFly `isRowSelected` briefly (~4s) so the change is easy to spot; cleared on next edit/tab change |
| Row actions | Edit / Clear default |
| Columns | Resource, Service, Default limit, … |

**Set default limit** modal: Service → Resource → absolute limit value.

### Tenants tab

Per-tenant view of effective limits vs usage/status.

| Element | Behavior |
| --- | --- |
| **Usage summary** (top) | Same pattern as Tenant Admin **Limits**: inline alert when the selected tenant has **Critical** or **Near limit** resources. Count links filter (or clear) the table. Hidden when all resources are OK. Not used on Tenant Admin **Projects** (allocation work; tenant-level pressure stays on Limits). |
| Primary CTA | **Set override** |
| Override cell | Numeric limit, or **Inherit** (uses platform default) |
| Row highlight | After setting an override that was **Inherit**, that row uses PatternFly `isRowSelected` briefly (~4s), same as Defaults when leaving **Not set** |
| Filters | Service, status (OK / Near limit / Critical / Not set / Inherit where relevant), search |
| Row actions | Set / Edit override, Clear override (back to Inherit) |

**Set override** uses an absolute limit (not an additive delta). Clearing returns the dimension to Inherit.

### Requests tab

Inbound increase requests from tenants.

| Element | Behavior |
| --- | --- |
| Badge | Pending count on tab |
| Columns | Tenant, resource (via `getQuotaRequestResource`), requested by, summary/deltas, status, actions |
| Actions | **Approve** / **Deny** on pending rows |
| Filters | Service, status (Pending / Approved / Denied), search |

Approval applies the requested increase to tenant limits in the prototype store.

---

## Tenant Admin

**Lede:** Tenant limits, project distribution, and increase requests.

### Limits tab

Read of the tenant’s effective limits (from profile / PA override), usage, and status.

| Element | Behavior |
| --- | --- |
| **Usage summary** (top) | Inline PatternFly alert when any resource is **Critical** or **Near limit**. Title is a short status line; count links filter (or clear) the table. Hidden when all resources are OK. |
| Primary CTA | **Request quota increase** |
| Columns | Resource, Service, Limit, Usage, Status (sortable) |
| Filters | Service, status, search |
| Row kebab | Request increase for that resource (pre-fills modal) |

Tenant Admin does **not** edit tenant-level limits directly; they request increases from the provider.

### Projects tab

Distribute tenant capacity down the project tree.

| Element | Behavior |
| --- | --- |
| Project scope | All **non-Root** projects are eligible for allocation |
| Tree | Indented project rows (`buildProjectQuotaTreeRows`) |
| Limit cell | Explicit value or **Inherit** |
| Cap | Child limit ≤ parent/tenant max (`maxAssignableProjectLimit`) |
| Primary CTA | **Set project limit** |
| Row highlight | After setting a project limit that was **Inherit**, that row uses PatternFly `isRowSelected` briefly (~4s), same as Provider Defaults/Overrides |
| Filters | Service, Inherit/Set, status, search |
| Sort | Sortable headers |

**Set / Edit project limit** modal: absolute project limit for one resource, capped by parent.  
**Clear** → Inherit (use parent/tenant).  
Lowering below current usage is allowed: existing resources stay; new growth is blocked.

### Requests tab

Outbound requests and history for this tenant (pending count badge). Submit from Limits CTA or resource kebab.

### Request quota increase (modal)

Requests are **additive**, not a new absolute tenant limit:

| Field | Notes |
| --- | --- |
| Service | Required |
| Resource | Required (single resource per request) |
| **Increase by** (unit) | Delta ≥ 1 |
| Helper | **Current limit:** … · **New limit:** current + increase |

Primary: **Submit request**.  
This differs from **Set override** / **Set project limit**, which set absolute values.

---

## Status & thresholds

Usage meters/progress use competitor-aligned thresholds (`quotaNotifications/thresholds.ts`):

| Status | Meaning (UX) |
| --- | --- |
| OK | Comfortably under limit |
| Near limit | Approaching threshold (warning) |
| Critical | At/over attention threshold |
| Not set | No limit configured |

Progress variants follow status (success / warning / danger).

---

## Onboarding & profiles

Named profiles (Small / Medium / Large / Unlimited / Custom) still exist in the foundation for assignment, but **Register tenant** no longer includes a Quota wizard step.

- Default on create: **Medium**
- Review step: one-line note that the Medium profile was applied; manage under Quotas later

---

## Guardrails elsewhere

| Surface | Behavior |
| --- | --- |
| Launch / provision | Flavors that don’t fit remaining quota are disabled with a clear reason |
| Resize / scale | Same fit checks |
| Project details | Instance quota shown as plain metadata (not a bold name link) |

---

## Prototype implementation map

| Surface | Primary modules |
| --- | --- |
| Provider Quotas | `ProviderAdminQuotasPage` |
| Tenant Quotas | `TenantAdminQuotasPage` |
| Distribution helper page | `TenantAdminQuotaDistributionPage` (if used in older flows) |
| Foundation / requests / projects | `quotaNotifications/quotaFoundation.ts` |
| Dimensions / profiles / demo | `quotaNotifications/demoData.ts` |
| Thresholds | `quotaNotifications/thresholds.ts` |
| Guardrails | `ProvisioningQuotaGuardrails`, `ResizeScaleQuotaGuardrails` |
| Design hub topic | `TOPIC_QUOTA_MANAGEMENT` in `designHub/topics.ts` |
| Onboarding default | `TenantOnboardingWizard` + `assignTenantQuotaProfile` |

Local-only prototype (localStorage). Not a real quota API.

---

## Outcomes & principles

1. **Defaults → override → project** inheritance keeps the mental model one-way down.  
2. **Limit** is the only capacity noun in UI copy.  
3. **Request increase = additive**; **Set override / project limit = absolute**.  
4. **All non-Root projects** can receive allocation; Root is not a quota target.  
5. Tenant Admins **request**; Provider Admins **approve/deny** and own platform defaults.  
6. Onboarding stays short: silent Medium + Review mention, manage later under Quotas.

---

## Open / future

- Hard enforcement vs soft warning policy beyond demo thresholds  
- Multi-resource increase requests in one submission  
- Provider physical capacity planning views beyond defaults table  
- Audit history UI for limit changes (events already appended in prototype)  
- Real API wiring for defaults, overrides, project quotas, and requests
