"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Accordion as BaseAccordion } from "@base-ui/react/accordion"
import { Tabs as BaseTabs } from "@base-ui/react/tabs"
import { clsx } from "clsx"
import { ChevronDown } from "lucide-react"
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import type { ChoiceOption } from "./choices.js"

export interface PanelItem extends ChoiceOption {
  content: ReactNode
}

interface PanelProps extends Omit<ComponentPropsWithoutRef<"div">, "children" | "defaultValue"> {
  items: readonly PanelItem[]
  keepMounted?: boolean
}

export interface TabsProps extends PanelProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  {
    items,
    keepMounted,
    className,
    defaultValue,
    onValueChange,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    ...props
  },
  ref,
) {
  if (!items.length) return null
  const initial = defaultValue ?? items.find((item) => !item.disabled)?.value ?? null
  return (
    <BaseTabs.Root
      {...props}
      ref={ref}
      className={clsx("limo-tabs", className)}
      defaultValue={initial}
      onValueChange={(next) => {
        if (typeof next === "string") onValueChange?.(next)
      }}
    >
      <BaseTabs.List
        activateOnFocus
        aria-label={label}
        aria-labelledby={labelledBy}
        className="limo-tab-list"
      >
        {items.map(({ value, label, disabled }) => (
          <BaseTabs.Tab key={value} value={value} disabled={disabled} className="limo-tab">
            {label}
          </BaseTabs.Tab>
        ))}
        <BaseTabs.Indicator className="limo-tab-indicator" />
      </BaseTabs.List>
      <AdaptiveHeight>
        {items.map(({ value, content }) => (
          <BaseTabs.Panel className="limo-tab-panel" key={value} value={value} keepMounted={keepMounted}>
            {content}
          </BaseTabs.Panel>
        ))}
      </AdaptiveHeight>
    </BaseTabs.Root>
  )
})

export interface AccordionProps extends PanelProps {
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  multiple?: boolean
  disabled?: boolean
  /** Heading depth for each trigger, relative to the surrounding document. */
  headingLevel?: 2 | 3 | 4 | 5 | 6
}

export const Accordion = forwardRef<HTMLDivElement, AccordionProps>(function Accordion(
  { items, value, defaultValue, keepMounted, className, headingLevel = 2, ...props },
  ref,
) {
  const Heading = `h${headingLevel}` as const
  return (
    <BaseAccordion.Root<string>
      {...props}
      ref={ref}
      className={clsx("limo-accordion", className)}
      value={value?.slice()}
      defaultValue={defaultValue?.slice()}
    >
      {items.map(({ value, label, content, disabled }) => (
        <BaseAccordion.Item key={value} value={value} disabled={disabled} className="limo-accordion-item">
          <BaseAccordion.Header className="limo-accordion-header" render={<Heading />}>
            <BaseAccordion.Trigger className="limo-accordion-trigger">
              {label}
              <ChevronDown size={16} aria-hidden="true" />
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel className="limo-accordion-panel" keepMounted={keepMounted}>
            <AdaptiveHeight>
              <div className="limo-accordion-content">{content}</div>
            </AdaptiveHeight>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  )
})
