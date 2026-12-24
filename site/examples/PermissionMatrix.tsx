import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { PermissionMatrix, type PermissionGrant } from "@limo-ui/react"

const en = {
  Admin: "Admin",
  Editor: "Editor",
  Reviewer: "Reviewer",
  "Publish pages": "Publish pages",
  "Review drafts": "Review drafts",
  "Manage billing": "Manage billing",
  Permissions: "Permissions",
}
const copy = {
  en,
  "zh-CN": {
    Admin: "管理员",
    Editor: "编辑者",
    Reviewer: "评审者",
    "Publish pages": "发布页面",
    "Review drafts": "评审草稿",
    "Manage billing": "管理账单",
    Permissions: "权限",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const roles = [
    { id: "admin", label: t("Admin") },
    { id: "editor", label: t("Editor") },
    { id: "reviewer", label: t("Reviewer") },
  ]

  const permissions = [
    { id: "publish", label: t("Publish pages") },
    { id: "review", label: t("Review drafts") },
    { id: "billing", label: t("Manage billing") },
  ]
  const [grants, setGrants] = useState<PermissionGrant[]>([
    ...permissions.map(({ id }) => ({ roleId: "admin", permissionId: id, allowed: true, locked: true })),
    { roleId: "editor", permissionId: "publish", allowed: true },
    { roleId: "reviewer", permissionId: "review", allowed: true },
  ])
  return (
    <PermissionMatrix
      caption={t("Permissions")}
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
