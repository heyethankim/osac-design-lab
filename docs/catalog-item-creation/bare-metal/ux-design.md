# UX design — Create bare metal catalog item

**Persona:** Provider Admin  
**Topic:** Catalog item creation (Design 2)  
**Prototype:** `CreateVmCatalogItemWizard`  
**Entry URL:**

```
http://127.0.0.1:5176/provider/workspace?nav=catalog&action=create-catalog-item&design=2&hub=1&topic=catalog-item-creation
```

Design 2 bare metal **omits a Service step** (`service` query param is absent). Opening Create for Bare metal routes straight into this wizard.

---

## Goal

Let a Provider Admin define a **bare metal** catalog offering: who can see it, how it is named, which automation template provisions it, and which instance type + OS tenants get by default — then save it as **unpublished**.

---

## Entry & chrome

| Element | Behavior |
| --- | --- |
| Entry | Catalog → Create catalog item → Bare metal (Design 2), or deep link above |
| Shell | Full-page wizard (`CatalogWizardPageShell`) |
| Title | **Create bare metal catalog item** |
| Escape | Back to catalog / wizard Close |
| Hub | Design hub banner when `hub=1` (topic: Catalog item creation) |

---

## Flow overview

```
General → Hardware → Review → Create (unpublished)
```

Three steps. No Service picker in Design 2.

---

## Step 1 — General

![General step — Create bare metal catalog item](screenshots/01-general.png)

**Lede:** Set scope, name, description, and provisioning template. Names are unique per tenant.

| Field | Required | UX notes |
| --- | --- | --- |
| **Scope** | Yes | Card radio: **Global** (“Available to all tenants on the platform”) or **Tenant scoped** (“Assigned to one tenant”). Selected card shows a compact Selected badge. |
| **Tenant** | If tenant scoped | FormSelect of registered organizations. Hidden when Global. |
| **Name** | Yes | Kubernetes resource name field (DNS-1123 style validation). |
| **Description** | No | Multi-line text; default copy suggests dedicated hardware use. |
| **Provisioning template** | Yes | FormSelect (`ocp-virt-rhel-vm`, `ocp-virt-gpu-vm`, `ocp-virt-windows-vm`). |

**Next** disabled until name is valid, template is set, and (if tenant scoped) a tenant is selected.

---

## Step 2 — Hardware

![Hardware step — Create bare metal catalog item](screenshots/02-hardware.png)

**Lede:** Choose the instance type and OS for this catalog item.

| Field | Required | UX notes |
| --- | --- | --- |
| **Instance type** | Yes | Select from bare-metal instance types (M360 rate summary on options). Label switch: **Editable at provisioning** / **Locked**. |
| **OS** | Yes | Linux disk images only in Design 2 Hardware. Same editable/locked switch. |

**Rate estimate (live):**

- **Estimated total** — hourly + monthly  
- Breakdown: Hardware + OS license  
- Rate card display name (default M360 card)

Editable switches control whether tenants can change the value when they provision from this catalog item. Review later surfaces a purple **Editable at provisioning** label when on.

---

## Step 3 — Review

![Review step — Create bare metal catalog item](screenshots/03-review.png)

**Lede:** Confirm settings before creating.

### General
- Scope (Global or tenant display name)
- Name, Description, Provisioning template
- Status: **Unpublished**

### Hardware
- Instance type (label · detail) ± Editable badge  
- OS (label · detail) ± Editable badge  

### Estimate
Same estimated total / Hardware / OS license breakdown as Hardware step.

### Alert
Info inline: **Starts as unpublished** — publish from the catalog when ready for tenants.

Primary footer action: **Create**.

---

## Outcomes

1. Payload created with `serviceId: baremetal`, `status: unpublished`.
2. Scope maps to publish scope: Global → `global-public`; Tenant scoped → `vip-enterprise` + tenant ids.
3. User returns to Catalog; item can be published later.

---

## Validation summary

| Gate | Rule |
| --- | --- |
| Leave General | Valid K8s name; template selected; tenant if scoped |
| Create | Same as General + instance type + OS selected |

---

## Design notes

- **Dedicated bare metal wizard** — not the multi-service Design 1 publish wizard.
- **Editable at provisioning** is the key PA control for what tenants may override later.
- Pricing is always estimate-only from the default M360 rate card; missing rates should not block bare metal create the same way cluster topology can.
- Names are framed as unique per tenant to avoid collisions on tenant-scoped offerings.
