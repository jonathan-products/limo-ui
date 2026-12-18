"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"

import { clsx } from "clsx"
import { Inbox } from "lucide-react"
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"

export interface EmptyStateProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  title: ReactNode
  /** When omitted, children provide the description. */
  description?: ReactNode
  action?: ReactNode
  /** Decorative, noninteractive content. Pass null to omit it. */
  icon?: ReactNode
  /** Heading depth relative to the surrounding document. */
  headingLevel?: 2 | 3 | 4 | 5 | 6
}

function hasContent(content: ReactNode) {
  return content != null && content !== "" && typeof content !== "boolean"
}

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  {
    title,
    children,
    description = children,
    action,
    icon = <Inbox size={24} />,
    headingLevel = 2,
    className,
    ...props
  },
  ref,
) {
  const Heading = `h${headingLevel}` as const

  return (
    <div {...props} ref={ref} className={clsx("limo-empty-state", className)}>
      <AdaptiveHeight contentClassName="limo-empty-state-layout">
        {hasContent(icon) && (
          <span className="limo-empty-state-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <div className="limo-empty-state-content">
          <Heading className="limo-empty-state-title">{title}</Heading>
          {hasContent(description) && <div className="limo-empty-state-description">{description}</div>}
        </div>
        {hasContent(action) && <div className="limo-empty-state-action">{action}</div>}
      </AdaptiveHeight>
    </div>
  )
})
