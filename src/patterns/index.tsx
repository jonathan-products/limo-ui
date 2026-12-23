"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useState, type ReactNode } from "react"
import { ChevronsLeftRight, UserPlus } from "lucide-react"
import { clsx } from "clsx"
import { Avatar, Select } from "../controls/index.js"

const en = {
  "Team members": "Team members",
  Invite: "Invite",
  "No members yet": "No members yet",
  "Role for ": "Role for ",
  "Compare images": "Compare images",
}
const copy = {
  en,
  "zh-CN": {
    "Team members": "团队成员",
    Invite: "邀请",
    "No members yet": "暂无成员",
    "Role for ": "角色：",
    "Compare images": "比较图片",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface TeamMember {
  id: string
  name: string
  role: string
  email?: string
  image?: string
  readOnly?: boolean
}
export interface TeamAccessProps {
  title?: ReactNode
  members: readonly TeamMember[]
  roles: readonly string[]
  onInvite?: () => void
  onRoleChange?: (id: string, role: string) => void
  className?: string
}
export function TeamAccess({ title, members, roles, onInvite, onRoleChange, className }: TeamAccessProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const options = roles.map((role) => ({ value: role, label: role }))
  return (
    <div className={clsx("limo-team", className)}>
      <div className="limo-team-head">
        <strong>{title ?? m["Team members"]}</strong>
        {onInvite && (
          <button type="button" onClick={onInvite}>
            <UserPlus size={15} />
            {m.Invite}
          </button>
        )}
      </div>
      <AdaptiveHeight>
        {!members.length && <span>{m["No members yet"]}</span>}
        <ul>
          {members.map((member) => (
            <li key={member.id}>
              <Avatar size="md" src={member.image} fallback={member.name.trim().slice(0, 1)} />
              <div className="limo-identity">
                <strong>{member.name}</strong>
                {member.email && <span>{member.email}</span>}
              </div>
              {member.readOnly || !onRoleChange || !roles.length ? (
                <span className="limo-fixed-role">{member.role}</span>
              ) : (
                <Select
                  className="limo-role"
                  size="sm"
                  popupAlign="end"
                  aria-label={m["Role for "] + member.name}
                  value={member.role}
                  options={
                    roles.includes(member.role)
                      ? options
                      : [{ value: member.role, label: member.role, disabled: true }, ...options]
                  }
                  onValueChange={(role) => onRoleChange(member.id, role)}
                />
              )}
            </li>
          ))}
        </ul>
      </AdaptiveHeight>
    </div>
  )
}

export interface ImageCompareProps {
  before: string
  after: string
  alt: string
  label?: string
  value?: number
  defaultValue?: number
  onValueChange?: (position: number) => void
  className?: string
  monochromeBefore?: boolean
}
export function ImageCompare({
  before,
  after,
  alt,
  label,
  value,
  defaultValue = 50,
  onValueChange,
  className,
  monochromeBefore,
}: ImageCompareProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [position, setPosition] = useState(defaultValue)
  const raw = value ?? position
  const percent = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 50
  return (
    <div className={clsx("limo-compare", className)}>
      <img src={after} alt={alt} loading="lazy" />
      <img
        src={before}
        alt=""
        loading="lazy"
        style={{
          clipPath: "inset(0 " + (100 - percent) + "% 0 0)",
          filter: monochromeBefore ? "grayscale(1)" : undefined,
        }}
      />
      <span style={{ left: percent + "%" }}>
        <ChevronsLeftRight size={17} />
      </span>
      <input
        type="range"
        aria-label={label ?? m["Compare images"]}
        min={0}
        max={100}
        value={percent}
        onChange={(e) => {
          const next = e.currentTarget.valueAsNumber
          if (value === undefined) setPosition(next)
          onValueChange?.(next)
        }}
      />
    </div>
  )
}
export * from "./SankeyChart.js"
export * from "./TreeView.js"
export * from "./FileTree.js"
export * from "./Result.js"
