# UX design — Create cluster catalog item

**Persona:** Provider Admin  
**Topic:** Catalog item creation (Design 2)  
**Prototype:** `CreateClusterCatalogItemWizard`  
**Entry URL:**

```
http://127.0.0.1:5176/provider/workspace?nav=catalog&design=2&hub=1&topic=catalog-item-creation&action=create-catalog-item&service=cluster
```

**Add-on operators deep link** (`topic=addon-operators`, opens on that step):

```
http://127.0.0.1:5176/provider/workspace?nav=catalog&design=2&hub=1&topic=addon-operators&action=create-catalog-item&service=cluster&step=addon-operators
```

Design 2 opens the cluster wizard when `service=cluster` (bare metal uses the same `design=2` without `service`). Step ids: `details` · `cluster-version` · `node-topology` · `addon-operators` · `review`.

---

## Goal

Let a Provider Admin define an **OpenShift cluster** catalog offering: visibility scope, identity, automation template, default cluster version, node topology, and optional add-on operators — then save it as **unpublished**.

---

## Entry & chrome

| Element | Behavior |
| --- | --- |
| Entry | Catalog → Create → Clusters (Design 2), or deep link above |
| Shell | Full-page wizard (`CatalogWizardPageShell`) |
| Title | **Create cluster catalog item** |
| Escape | Back to catalog / wizard Close |
| Hub | Design hub banner when `hub=1` (topic: Catalog item creation) |

---

## Flow overview

```
Details → Cluster version → Node topology → Add-on operators → Review → Create (unpublished)
```

Five steps. Cluster-specific configuration sits between Details and Review.

---

## Step 1 — Details

![Details step — Create cluster catalog item](screenshots/01-general.png)

**Lede:** Set scope, name, description, and provisioning template. Names are unique per tenant.

| Field | Required | UX notes |
| --- | --- | --- |
| **Scope** | Yes | Card radio: **Global** or **Tenant scoped** (same pattern as bare metal). |
| **Tenant** | If tenant scoped | FormSelect of registered organizations. |
| **Name** | Yes | Kubernetes resource name field. Default suggests a cluster-oriented display name. |
| **Description** | No | Multi-line; suggested cluster description. |
| **Provisioning template** | Yes | FormSelect (`standard-cluster-template`, `gpu-cluster-template`). |

**Next** disabled until name is valid, template is set, and (if tenant scoped) a tenant is selected.

---

## Step 2 — Cluster version

![Cluster version step — Create cluster catalog item](screenshots/02-cluster-version.png)

**Lede:** Choose the OpenShift version for this catalog item.

| Field | Required | UX notes |
| --- | --- | --- |
| **Cluster version** | Yes | Selectable cards for each available OCP version. |
| | | **Latest** blue label on the newest version. |
| | | Lifecycle label (color from lifecycle meta). |
| | | Expandable **features** list per version (toggle does not change selection). |
| Editable switch | — | **Editable at provisioning** / **Locked** on the field label. |

**Next** disabled until a version is selected.

---

## Step 3 — Node topology

![Node topology step — Create cluster catalog item](screenshots/03-node-topology.png)

**Lede:** Define default node sets, machine types, and node counts for this offering.

| Field | Required | UX notes |
| --- | --- | --- |
| **Node sets** table | Yes | Columns: Name, Machine type, Number of nodes, Remove. |
| Name | Yes | K8s resource name per row (e.g. `workers`). |
| Machine type | Yes | Cluster machine-type select (rates from M360). |
| Number of nodes | Yes | Clamped between min/max node counts. |
| Add node set | — | Link button; capped at max node sets. |
| Remove | — | Disabled when only one row remains. |
| Editable switch | — | Topology editable/locked at provisioning. |

**Rate estimate (live):**

- Estimated total (hourly + monthly)  
- Per machine-type line subtotals  
- Rate card name  

If no matching M360 rates exist for the selected machine types: **warning** alert — *M360 rate line missing* — and **Next stays disabled** until estimates resolve.

---

## Step 4 — Add-on operators

![Add-on operators step — Create cluster catalog item](screenshots/04-addon-operators.png)

**Lede:** Select one or more operators to pre-install.

| Field | Required | UX notes |
| --- | --- | --- |
| **Operators** | No (can be empty) | `ClusterAddonOperatorsStep`: filter, category, multi-select with per-operator mode. |
| Editable switch | — | When **Locked**, selections are forced to mandatory mode. When **Editable at provisioning**, tenants may adjust later. |

Version context comes from the Cluster version step (operators filtered/linked to that version).

---

## Step 5 — Review

![Review step — Create cluster catalog item](screenshots/05-review.png)

**Lede:** Confirm settings before creating.

### Details
- Scope, Name, Description, Provisioning template  
- Status: **Unpublished**

### Cluster version
- Selected version ± Editable badge  

### Node topology
- One review row per node set (formatted name / machine type / count) ± Editable badge  

### Add-on operators
- List of operator name + mode label, or **None**  
- Purple **Editable at provisioning** label when operators step is editable  

### Estimate
Same topology estimate block when rates are available.

### Alert
Info inline: **Starts as unpublished**.

Primary footer action: **Create**.

---

## Outcomes

1. Payload created with `serviceId: cluster`, `status: unpublished`.
2. Scope maps: Global → `global-public`; Tenant scoped → `vip-enterprise` + tenant ids.
3. Topology, version, and add-on selections are stored for later publish / tenant launch.
4. User returns to Catalog.

---

## Validation summary

| Gate | Rule |
| --- | --- |
| Leave Details | Valid K8s name; template; tenant if scoped |
| Leave Cluster version | Version selected |
| Leave Node topology | ≥1 node set; valid names; machine type; node count ≥ min; **M360 estimate present** |
| Leave Add-on operators | Always allowed (empty OK) |
| Create | All prior gates satisfied |

---

## Design notes

- Longer than bare metal because clusters need **version + topology + operators**.
- **Editable at provisioning** appears on version, topology, and operators — each independently.
- Rate **blocking** on topology is intentional: cluster offerings should not be created without priced machine types on the default rate card.
- Feature expanders on version cards keep selection cards scannable while still exposing release detail.
- Add-ons are optional so PA can ship a minimal cluster SKU and layer operators later via edit/publish flows.
