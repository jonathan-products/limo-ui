import { useState } from "react"
import { PermissionMatrix, type PermissionGrant } from "@limo-ui/react"

const roles = [
  { id: "admin", label: "Admin" },
  { id: "editor", label: "Editor" },
  { id: "reviewer", label: "Reviewer" },
]

const permissions = [
  { id: "publish", label: "Publish pages" },
  { id: "review", label: "Review drafts" },
  { id: "billing", label: "Manage billing" },
]

export default function Example() {
  const [grants, setGrants] = useState<PermissionGrant[]>([
    ...permissions.map(({ id }) => ({ roleId: "admin", permissionId: id, allowed: true, locked: true })),
    { roleId: "editor", permissionId: "publish", allowed: true },
    { roleId: "reviewer", permissionId: "review", allowed: true },
  ])
  return (
    <PermissionMatrix
      roles={roles}
      permissions={permissions}
      grants={grants}
      onChange={(roleId, permissionId, allowed) =>
        setGrants((current) => [
          ...current.filter((grant) => grant.roleId !== roleId || grant.permissionId !== permissionId),
          { roleId, permissionId, allowed },
        ])
      }
    />
  )
}
