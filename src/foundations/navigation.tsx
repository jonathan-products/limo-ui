"use client"

import { DirectionProvider } from "@base-ui/react/direction-provider"
import { NavigationMenu as BaseNav } from "@base-ui/react/navigation-menu"
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group"
import { Toolbar as BaseToolbar } from "@base-ui/react/toolbar"
import { clsx } from "clsx"
import { ChevronDown } from "lucide-react"
import {
  useEffect,
  useState,
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react"
import { Button, Toggle, type ButtonProps } from "../controls/actions.js"
import { DropdownMenu, type DropdownMenuItem } from "../overlays/anchored.js"
import { useCompositeDirection } from "../useCompositeDirection.js"
import { usePopupMotion } from "../usePopupMotion.js"
import { Link } from "./layout.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

export { SlideToConfirm, type SlideToConfirmProps } from "./SlideToConfirm.js"

const en = { breadcrumbs: "Breadcrumbs", skip: "Skip to content", contents: "On this page" }
const messages = {
  en,
  "zh-CN": { breadcrumbs: "面包屑导航", skip: "跳至内容", contents: "本页内容" },
} satisfies Record<LimoLocale, typeof en>

export interface ButtonGroupProps extends ComponentPropsWithoutRef<"div"> {
  orientation?: "horizontal" | "vertical"
}

export function ButtonGroup({ orientation = "horizontal", className, ...props }: ButtonGroupProps) {
  return (
    <div
      role="group"
      {...props}
      className={clsx("limo-button-group", className)}
      data-orientation={orientation}
    />
  )
}

export interface SplitButtonProps {
  actionLabel: ReactNode
  menuLabel: string
  onAction: () => void
  items: readonly DropdownMenuItem[]
  onSelect?: (id: string) => void
  disabled?: boolean
  size?: ButtonProps["size"]
  variant?: ButtonProps["variant"]
  className?: string
}

export function SplitButton({
  actionLabel,
  menuLabel,
  onAction,
  items,
  onSelect,
  disabled,
  size,
  variant,
  className,
}: SplitButtonProps) {
  return (
    <ButtonGroup
      aria-label={typeof actionLabel === "string" ? actionLabel : menuLabel}
      className={className}
    >
      <Button size={size} variant={variant} disabled={disabled} onClick={onAction}>
        {actionLabel}
      </Button>
      <DropdownMenu
        align="end"
        items={items}
        onSelect={onSelect}
        trigger={
          <Button
            size={size}
            variant={variant}
            iconOnly
            disabled={disabled || items.length === 0}
            aria-label={menuLabel}
          >
            <ChevronDown size={16} className="limo-menu-chevron" aria-hidden />
          </Button>
        }
      />
    </ButtonGroup>
  )
}

export interface ToggleGroupOption {
  value: string
  label: ReactNode
  disabled?: boolean
  /** Accessible name for an icon-only option. */
  accessibleLabel?: string
}

export interface ToggleGroupProps extends Omit<
  ComponentPropsWithoutRef<"div">,
  "defaultValue" | "children"
> {
  options: readonly ToggleGroupOption[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  multiple?: boolean
  orientation?: "horizontal" | "vertical"
  disabled?: boolean
  onValueChange?: (value: string[]) => void
}

export function ToggleGroup({
  options,
  onValueChange,
  className,
  orientation = "horizontal",
  ...props
}: ToggleGroupProps) {
  const { ref, direction } = useCompositeDirection(props.dir)
  return (
    <DirectionProvider direction={direction}>
      <BaseToggleGroup
        {...props}
        ref={ref}
        className={clsx("limo-toggle-group", className)}
        orientation={orientation}
        data-orientation={orientation}
        onValueChange={(value) => onValueChange?.(value)}
      >
        {options.map((option) => (
          <Toggle
            key={option.value}
            value={option.value}
            disabled={option.disabled}
            aria-label={option.accessibleLabel}
          >
            {option.label}
          </Toggle>
        ))}
      </BaseToggleGroup>
    </DirectionProvider>
  )
}

export interface ToolbarProps extends ComponentPropsWithoutRef<"div"> {
  orientation?: "horizontal" | "vertical"
  disabled?: boolean
  loopFocus?: boolean
}

// Base UI registers its button, link and input with an orientation and a roving tabindex.
const toolbarCommand = ":is(a, button, input)[data-orientation][tabindex], .limo-toggle-group .limo-toggle"

const handleToolbarKey: NonNullable<BaseToolbar.Root.Props["onKeyDown"]> = (event) => {
  const root = event.currentTarget
  const target = event.target as HTMLElement
  // Leave native caret movement and controls in nested or portaled widgets alone.
  if (
    event.defaultPrevented ||
    event.nativeEvent.isComposing ||
    !target.matches(toolbarCommand) ||
    target.closest('[role="toolbar"]') !== root
  ) {
    event.preventBaseUIHandler()
    return
  }
  if (target.matches("input") || (event.key !== "Home" && event.key !== "End")) return
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const commands = Array.from(root.querySelectorAll<HTMLElement>(toolbarCommand)).filter(
    (item) =>
      item.closest('[role="toolbar"]') === root &&
      !item.matches(':disabled, [aria-disabled="true"]') &&
      !item.closest("[hidden], [inert]") &&
      item.checkVisibility?.({ visibilityProperty: true }) !== false,
  )
  event.preventDefault()
  event.stopPropagation()
  const next = event.key === "Home" ? commands[0] : commands.at(-1)
  next?.focus()
}

export function Toolbar({ className, orientation = "horizontal", onKeyDown, ...props }: ToolbarProps) {
  const { ref, direction } = useCompositeDirection(props.dir)
  return (
    <DirectionProvider direction={direction}>
      <BaseToolbar.Root
        {...props}
        ref={ref}
        orientation={orientation}
        data-orientation={orientation}
        className={clsx("limo-toolbar", className)}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          handleToolbarKey(event)
        }}
      />
    </DirectionProvider>
  )
}

export function ToolbarButton(props: Omit<ButtonProps, "focusableWhileLoading">) {
  return (
    <BaseToolbar.Button
      render={<Button {...props} data-limo-toolbar-button="" />}
      disabled={props.disabled || props.loading}
      focusableWhenDisabled={false}
    />
  )
}

export interface BreadcrumbItem {
  label: ReactNode
  href?: string
}

export interface BreadcrumbsProps {
  items: readonly BreadcrumbItem[]
  label?: string
  separator?: ReactNode
  className?: string
}

export function Breadcrumbs({ items, label, separator = "/", className }: BreadcrumbsProps) {
  const { locale } = useLimoLocale()
  if (!items.length) return null
  return (
    <nav aria-label={label ?? messages[locale].breadcrumbs} className={clsx("limo-breadcrumbs", className)}>
      <ol>
        {items.map((item, index) => (
          <li key={index}>
            {index > 0 && (
              <span aria-hidden="true" className="limo-breadcrumb-separator">
                {separator}
              </span>
            )}
            {index === items.length - 1 ? (
              <span aria-current="page">{item.label}</span>
            ) : item.href ? (
              <Link href={item.href} tone="inherit">
                {item.label}
              </Link>
            ) : (
              <span>{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export interface NavigationMenuLink {
  label: ReactNode
  href: string
  current?: boolean
}

export type NavigationMenuItem =
  | (NavigationMenuLink & { id: string; links?: never })
  | { id: string; label: ReactNode; links: readonly NavigationMenuLink[] }

export interface NavigationMenuProps {
  label: string
  items: readonly NavigationMenuItem[]
  className?: string
}

function MenuLink({ item, closeOnClick }: { item: NavigationMenuLink; closeOnClick?: boolean }) {
  return (
    <BaseNav.Link
      href={item.href}
      active={item.current}
      closeOnClick={closeOnClick}
      aria-current={item.current ? "page" : undefined}
      className="limo-nav-link"
    >
      {item.label}
    </BaseNav.Link>
  )
}

export function NavigationMenu({ label, items, className }: NavigationMenuProps) {
  const { change, instant } = usePopupMotion()
  return (
    <BaseNav.Root
      onValueChange={(next, details) => change(next !== null, details)}
      aria-label={label}
      className={clsx("limo-navigation-menu", className)}
    >
      <BaseNav.List className="limo-nav-list">
        {items.map((item) => (
          <BaseNav.Item key={item.id} value={item.id}>
            {item.links ? (
              <>
                <BaseNav.Trigger
                  data-limo-instant={instant}
                  className="limo-button"
                  data-variant="ghost"
                  type="button"
                  disabled={!item.links.length}
                >
                  {item.label}
                  <ChevronDown className="limo-menu-chevron" size={14} aria-hidden />
                </BaseNav.Trigger>
                <BaseNav.Content className="limo-nav-content">
                  <ul>
                    {item.links.map((link) => (
                      <li key={link.href}>
                        <MenuLink item={link} closeOnClick />
                      </li>
                    ))}
                  </ul>
                </BaseNav.Content>
              </>
            ) : (
              <MenuLink item={item} />
            )}
          </BaseNav.Item>
        ))}
      </BaseNav.List>
      <BaseNav.Portal>
        <BaseNav.Positioner align="start" sideOffset={6} className="limo-positioner">
          <BaseNav.Popup className="limo-overlay limo-nav-popup" data-limo-instant={instant}>
            <BaseNav.Viewport />
          </BaseNav.Popup>
        </BaseNav.Positioner>
      </BaseNav.Portal>
    </BaseNav.Root>
  )
}

function jumpTo(event: MouseEvent<HTMLAnchorElement>, id: string) {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const target = event.currentTarget.ownerDocument.getElementById(id)
  if (!target) return
  event.preventDefault()
  target.focus({ preventScroll: true })
  target.scrollIntoView?.({ block: "start" })
}

export interface SkipLinkProps extends Omit<ComponentPropsWithoutRef<"a">, "href"> {
  /** The target must be focusable, for example <main tabIndex={-1}>. */
  targetId: string
}

export function SkipLink({ targetId, className, onClick, children, ...props }: SkipLinkProps) {
  const { locale } = useLimoLocale()
  return (
    <Link
      {...props}
      href={`#${encodeURIComponent(targetId)}`}
      className={clsx("limo-skip-link", className)}
      onClick={(event) => {
        onClick?.(event)
        jumpTo(event, targetId)
      }}
    >
      {children === undefined ? messages[locale].skip : children}
    </Link>
  )
}

export interface TableOfContentsItem {
  id: string
  label: ReactNode
}

export interface FloatingTableOfContentsProps {
  items: readonly TableOfContentsItem[]
  /** Scrolling element. Defaults to the browser window. */
  scrollRoot?: RefObject<HTMLElement | null>
  /** Pixel distance from the scroll viewport at which a heading becomes current. */
  offset?: number
  label?: string
  className?: string
}

function useScrollHeading(
  items: readonly TableOfContentsItem[],
  scrollRoot: FloatingTableOfContentsProps["scrollRoot"],
  offset: number,
) {
  const [active, setActive] = useState<string>()
  // Labels can change without reconnecting the scroll observers.
  const ids = JSON.stringify(items.map((item) => item.id))
  useEffect(() => {
    const root = scrollRoot?.current
    const owner = root?.ownerDocument ?? document
    const view = owner.defaultView ?? window
    const targets = (JSON.parse(ids) as string[])
      .map((id) => owner.getElementById(id))
      .filter((target): target is HTMLElement => target !== null && (!root || root.contains(target)))
    const scroller = root ?? owner.scrollingElement
    function update() {
      const line = (root?.getBoundingClientRect().top ?? 0) + offset
      const atEnd =
        scroller &&
        scroller.scrollTop > 0 &&
        scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1
      const leading = targets
        .slice()
        .reverse()
        .find((target) => target.getBoundingClientRect().top <= line)
      setActive((atEnd ? targets.at(-1) : (leading ?? targets[0]))?.id)
    }
    const source = root ?? view
    source.addEventListener("scroll", update, { passive: true })
    view.addEventListener("resize", update)
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null
    observer?.observe(root ?? owner.documentElement)
    targets.forEach((target) => observer?.observe(target))
    update()
    return () => {
      observer?.disconnect()
      source.removeEventListener("scroll", update)
      view.removeEventListener("resize", update)
    }
  }, [ids, offset, scrollRoot])
  return active
}

export function FloatingTableOfContents({
  items,
  offset = 48,
  scrollRoot,
  label,
  className,
}: FloatingTableOfContentsProps) {
  const { locale } = useLimoLocale()
  const active = useScrollHeading(items, scrollRoot, offset)
  if (!items.length) return null
  return (
    <nav
      aria-label={label ?? messages[locale].contents}
      className={clsx("limo-table-of-contents", className)}
    >
      <ol>
        {items.map((item) => (
          <li key={item.id}>
            <Link
              tone="inherit"
              href={`#${encodeURIComponent(item.id)}`}
              aria-current={active === item.id ? "location" : undefined}
              onClick={(event) => jumpTo(event, item.id)}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}
