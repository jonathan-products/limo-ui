"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { clsx } from "clsx"
import { Check, ChevronsUpDown } from "lucide-react"
import { useId, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { useRowSelection } from "../useRowSelection.js"
import { Button } from "../controls/actions.js"
import { Avatar } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"
import { SkipLink } from "../foundations/navigation.js"
import { DropdownMenu, type DropdownMenuItem } from "../overlays/anchored.js"

export { ResizablePanels, type ResizablePanelsProps } from "./workspace-panels.js"

const en = {
  skip: "Skip to content",
  choose: "Choose workspace",
  switch: "Switch workspace",
  current: "Current workspace",
  account: "Account menu",
  separator: ": ",
}
const messages = {
  en,
  "zh-CN": {
    skip: "跳至内容",
    choose: "选择工作区",
    switch: "切换工作区",
    current: "当前工作区",
    account: "账户菜单",
    separator: "：",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface AppShellProps extends ComponentPropsWithoutRef<"div"> {
  header?: ReactNode
  navigation?: ReactNode
  mobileNavigation?: ReactNode
  contentId?: string
  /** Set to `section` when embedding your shell in another page's main region. */
  contentAs?: "main" | "section"
  skipLabel?: string
}

export function AppShell({
  header,
  navigation,
  mobileNavigation,
  contentId,
  contentAs: Content = "main",
  skipLabel,
  className,
  children,
  ...props
}: AppShellProps) {
  const { locale } = useLimoLocale()
  const generatedId = useId()
  const id = contentId ?? generatedId
  return (
    <div className={clsx("limo-app-shell", className)} {...props}>
      <SkipLink targetId={id}>{skipLabel ?? messages[locale].skip}</SkipLink>
      <AdaptiveHeight>
        {header != null && <div className="limo-app-shell-header">{header}</div>}
        <div className="limo-app-shell-layout" data-navigation={navigation != null ? "" : undefined}>
          {navigation != null && (
            <div
              className="limo-app-shell-navigation"
              data-alternate={mobileNavigation != null ? "" : undefined}
            >
              {navigation}
            </div>
          )}
          <Content id={id} tabIndex={-1} className="limo-app-shell-content">
            {children}
          </Content>
        </div>
        {mobileNavigation != null && <div className="limo-app-shell-mobile">{mobileNavigation}</div>}
      </AdaptiveHeight>
    </div>
  )
}

export interface WorkspaceLink {
  id: string
  label: string
  href: string
  icon?: ReactNode
  current?: boolean
}

export interface SidebarSection {
  /** Stable section identity when the translated title changes. */
  id?: string
  title?: string
  links: readonly WorkspaceLink[]
}

export interface SidebarProps {
  label: string
  sections: readonly SidebarSection[]
  className?: string
}

function WorkspaceNavLink({ item }: { item: WorkspaceLink }) {
  return (
    <a href={item.href} aria-current={item.current ? "page" : undefined} className="limo-workspace-link">
      {item.icon != null && <span aria-hidden="true">{item.icon}</span>}
      <span>{item.label}</span>
    </a>
  )
}

export function Sidebar({ label, sections, className }: SidebarProps) {
  const nav = useRef<HTMLElement>(null)
  const current = sections.flatMap(({ links }) => links).find((link) => link.current)
  useRowSelection(nav, ".limo-workspace-link[aria-current]", current?.id, sections)
  return (
    <nav ref={nav} aria-label={label} className={clsx("limo-sidebar", className)}>
      {sections.map((section, index) => (
        <div key={section.id ?? section.title ?? index}>
          {section.title && <p className="limo-sidebar-label">{section.title}</p>}
          <ul>
            {section.links.map((link) => (
              <li key={link.id}>
                <WorkspaceNavLink item={link} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6
  className?: string
}

export function PageHeader({ title, description, actions, headingLevel = 1, className }: PageHeaderProps) {
  const header = (
    <header className={clsx("limo-page-header", className)}>
      <div>
        <Heading level={headingLevel}>{title}</Heading>
        {description != null && (
          <Text tone="muted" size="sm">
            {description}
          </Text>
        )}
      </div>
      {actions != null && <div className="limo-page-header-actions">{actions}</div>}
    </header>
  )
  return <AdaptiveHeight>{header}</AdaptiveHeight>
}

export interface WorkspaceOption {
  id: string
  name: string
  icon?: ReactNode
  disabled?: boolean
}

export interface WorkspaceSwitcherProps {
  workspaces: readonly WorkspaceOption[]
  value: string | null
  onValueChange: (id: string) => void
  placeholder?: string
  label?: string
}

export function WorkspaceSwitcher({
  workspaces,
  value,
  onValueChange,
  placeholder,
  label,
}: WorkspaceSwitcherProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const switchLabel = label ?? copy.switch
  const selected = workspaces.find(({ id }) => id === value)
  const items = workspaces.map((workspace) => ({
    id: workspace.id,
    label: workspace.name,
    disabled: workspace.disabled,
    icon: workspace.id === value ? <Check size={16} aria-label={copy.current} /> : workspace.icon,
  }))
  return (
    <DropdownMenu
      items={items}
      onSelect={onValueChange}
      trigger={
        <Button
          variant="secondary"
          className="limo-workspace-trigger"
          disabled={!items.length}
          aria-label={selected ? switchLabel + copy.separator + selected.name : switchLabel}
        >
          <span key={selected?.id} className="limo-workspace-name">
            {selected?.name ?? placeholder ?? copy.choose}
          </span>
          <ChevronsUpDown aria-hidden size={15} />
        </Button>
      }
    />
  )
}

export interface AccountMenuProps {
  name: string
  fallback: ReactNode
  avatar?: string
  items: readonly DropdownMenuItem[]
  onSelect?: (id: string) => void
  label?: string
}

export function AccountMenu({ name, fallback, avatar, items, onSelect, label }: AccountMenuProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <DropdownMenu
      items={items}
      onSelect={onSelect}
      align="end"
      trigger={
        <Button
          variant="secondary"
          className="limo-workspace-trigger"
          disabled={!items.length}
          aria-label={(label ?? copy.account) + copy.separator + name}
        >
          <Avatar aria-hidden="true" src={avatar} fallback={fallback} size="sm" />
          <span>{name}</span>
        </Button>
      }
    />
  )
}

export interface MobileTabBarProps {
  items: readonly WorkspaceLink[]
  label: string
  className?: string
}

export function MobileTabBar({ items, label, className }: MobileTabBarProps) {
  return (
    <nav aria-label={label} className={clsx("limo-mobile-tab-bar", className)}>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <WorkspaceNavLink item={item} />
          </li>
        ))}
      </ul>
    </nav>
  )
}

export { DockablePanel, type DockablePanelMode, type DockablePanelProps } from "./DockablePanel.js"
