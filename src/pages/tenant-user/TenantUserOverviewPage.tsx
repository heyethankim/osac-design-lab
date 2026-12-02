import { TenantAdminWorkspacePageHeader } from '../../components/tenant-admin/TenantAdminWorkspacePageHeader'

export function TenantUserOverviewPage() {
  return (
    <div className="provider-admin-workspace-page tenant-user-overview">
      <TenantAdminWorkspacePageHeader
        title="Overview"
        lede="Monitor your project instances, catalog access, and recent activity."
      />
    </div>
  )
}
