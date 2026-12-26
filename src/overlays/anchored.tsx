"use client"

import { Check } from "lucide-react"
import { ActionSheet, useSheetPresentation } from "./TouchSheet.js"
import { Menu } from "@base-ui/react/menu"
import { Popover as Floating } from "@base-ui/react/popover"
import { Tooltip as Hint } from "@base-ui/react/tooltip"
import { clsx } from "clsx"
import {
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useContext,
  useId,
  useRef,
  useState,
  type AriaAttributes,
  type ReactElement,
  type ReactNode,
} from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { ActionLabel, rootProps, type ActionItem, type AnchoredProps, type FocusProps } from "./shared.js"
import { usePopupMotion } from "../usePopupMotion.js"

export interface PopoverProps extends AnchoredProps, FocusProps {
  title: ReactNode
  dir?: "ltr" | "rtl"
  description?: ReactNode
  children: ReactNode
}

export const Popover = forwardRef<HTMLDivElement, PopoverProps>(function Popover(props, ref) {
  const { trigger, title, description, side, align, className, style, dir, children } = props
  return (
    <Floating.Root {...rootProps(props)}>
      <Floating.Trigger render={trigger} />
      <Floating.Portal>
        <Floating.Positioner side={side} align={align} sideOffset={8} className="limo-positioner" dir={dir}>
          <Floating.Popup
            ref={ref}
            initialFocus={props.initialFocus}
            finalFocus={props.finalFocus}
            className={clsx("limo-overlay limo-popover", className)}
            style={style}
          >
            <AdaptiveHeight className="limo-surface-size" contentClassName="limo-surface-layout">
              <div>
                <Floating.Title className="limo-overlay-title">{title}</Floating.Title>
                {description != null && (
                  <Floating.Description className="limo-overlay-description">
                    {description}
                  </Floating.Description>
                )}
              </div>
              {children}
            </AdaptiveHeight>
          </Floating.Popup>
        </Floating.Positioner>
      </Floating.Portal>
    </Floating.Root>
  )
})

const defaultTooltipDelay = 350
const TooltipGroupContext = createContext(false)

export interface TooltipProviderProps {
  children?: ReactNode
  /** Delay in milliseconds before a cold hover opens a tooltip in the group. */
  delay?: number
  /** Delay in milliseconds before closing a hovered tooltip. */
  closeDelay?: number
  /** Milliseconds the group stays warm after closing a tooltip. */
  timeout?: number
}

export function TooltipProvider({
  children,
  delay = defaultTooltipDelay,
  closeDelay = 0,
  timeout = 400,
}: TooltipProviderProps) {
  return (
    <TooltipGroupContext.Provider value={true}>
      <Hint.Provider delay={delay} closeDelay={closeDelay} timeout={timeout}>
        {children}
      </Hint.Provider>
    </TooltipGroupContext.Provider>
  )
}

export interface TooltipProps extends AnchoredProps {
  content: ReactNode
  /** Delay in milliseconds before a cold hover opens the tooltip. */
  delay?: number
}

function describeTrigger(trigger: ReactElement, id: string) {
  if (!isValidElement<AriaAttributes>(trigger)) return trigger
  const ids = [trigger.props["aria-describedby"], id].filter(Boolean)
  return cloneElement(trigger, { "aria-describedby": ids.join(" ") })
}

export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(function Tooltip(props, ref) {
  const { trigger, content, side = "top", align, delay, className, style } = props
  const grouped = useContext(TooltipGroupContext)
  const id = useId()
  const [visible, setVisible] = useState(props.defaultOpen)
  function change(next: boolean) {
    setVisible(next)
    props.onOpenChange?.(next)
  }
  return (
    <Hint.Root open={props.open} defaultOpen={props.defaultOpen} onOpenChange={change}>
      <Hint.Trigger
        render={(props.open ?? visible) ? describeTrigger(trigger, id) : trigger}
        type="button"
        delay={delay ?? (grouped ? undefined : defaultTooltipDelay)}
      />
      <Hint.Portal>
        <Hint.Positioner side={side} align={align} sideOffset={6} className="limo-positioner">
          <Hint.Popup
            role="tooltip"
            id={id}
            ref={ref}
            className={clsx("limo-overlay limo-tooltip", className)}
            style={style}
          >
            <AdaptiveHeight>{content}</AdaptiveHeight>
          </Hint.Popup>
        </Hint.Positioner>
      </Hint.Portal>
    </Hint.Root>
  )
})

export interface DropdownMenuItem extends ActionItem {
  danger?: boolean
}

export type OverlayPresentation = "popover" | "sheet" | "responsive"

export interface DropdownMenuProps extends AnchoredProps {
  /** Defaults to the anchored menu. Responsive uses a bottom sheet on coarse pointers. */
  presentation?: OverlayPresentation
  sheetTitle?: ReactNode
  /** Mark the current action, e.g. the active sort order. */
  selectedId?: string
  items: readonly DropdownMenuItem[]
  onSelect?: (id: string) => void
}

export const DropdownMenu = forwardRef<HTMLDivElement, DropdownMenuProps>(
  function DropdownMenu(props, ref) {
    const { trigger, items, onSelect, side, align = "start", className, style } = props
    const { change, instant } = usePopupMotion(props.onOpenChange)
    // Base UI defers a pointer opening by one frame. Escape can reach the trigger first.
    const dismissedPress = useRef(false)
    const sheet = useSheetPresentation(props.presentation)
    if (sheet) return <ActionSheet {...props} ref={ref} />
    return (
      <Menu.Root
        open={props.open}
        defaultOpen={props.defaultOpen}
        onOpenChange={(open, details) => {
          const { event } = details
          // A keydown during a held press can also turn the subsequent release into a click request.
          const release = event.type === "click" && "detail" in event && event.detail !== 0
          if (open && (event.type === "mousedown" || release) && dismissedPress.current) {
            details.cancel()
            return
          }
          change(open, details)
        }}
      >
        <Menu.Trigger
          render={trigger}
          data-limo-instant={instant}
          onMouseDownCapture={(event) => {
            if (event.button === 0) dismissedPress.current = false
          }}
          onKeyDownCapture={(event) => {
            if (event.key === "Escape") dismissedPress.current = true
          }}
        />
        <Menu.Portal>
          <Menu.Positioner side={side} align={align} sideOffset={6} className="limo-positioner">
            <Menu.Popup
              ref={ref}
              className={clsx("limo-overlay limo-menu", className)}
              style={style}
              data-limo-instant={instant}
            >
              <AdaptiveHeight>
                {items.map((item) => (
                  <Menu.Item
                    key={item.id}
                    className="limo-action-item"
                    label={item.label}
                    aria-current={item.id === props.selectedId || undefined}
                    disabled={item.disabled}
                    data-danger={item.danger || undefined}
                    onClick={() => {
                      item.onSelect?.()
                      onSelect?.(item.id)
                    }}
                  >
                    <ActionLabel item={item} />
                    {item.id === props.selectedId && <Check className="limo-order-check" aria-hidden />}
                  </Menu.Item>
                ))}
              </AdaptiveHeight>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    )
  },
)
