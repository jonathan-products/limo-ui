"use client"

import { forwardRef, useId, type ReactNode } from "react"
import { clsx } from "clsx"
import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Card, type CardProps } from "../controls/status.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

export type ResultStatus = "success" | "warning" | "error" | "info"

export interface ResultProps extends Omit<CardProps, "title" | "children"> {
  title: ReactNode
  status?: ResultStatus
  /** Use localized text to distinguish the outcome without relying on color. */
  statusLabel?: string
  headingLevel?: 2 | 3 | 4 | 5 | 6
  description?: ReactNode
  details?: ReactNode
  actions?: ReactNode
  /** Decorative, noninteractive content. Pass null to omit the status glyph. */
  icon?: ReactNode
}

const variants = {
  success: { Icon: CircleCheck },
  warning: { Icon: TriangleAlert },
  error: { Icon: CircleX },
  info: { Icon: Info },
}

const messages = {
  en: { success: "Success", warning: "Warning", error: "Error", info: "Information" },
  "zh-CN": { success: "成功", warning: "警告", error: "错误", info: "信息" },
} satisfies Record<LimoLocale, Record<ResultStatus, string>>

function hasContent(content: ReactNode) {
  return content != null && content !== "" && typeof content !== "boolean"
}

export const Result = forwardRef<HTMLDivElement, ResultProps>(function Result(
  {
    title,
    status = "info",
    statusLabel,
    headingLevel = 2,
    description,
    details,
    actions,
    icon,
    className,
    ...props
  },
  ref,
) {
  const { locale } = useLimoLocale()
  const label = messages[locale][status]
  const id = useId()
  const Heading = `h${headingLevel}` as const
  const { Icon } = variants[status]
  const mark = icon === undefined ? <Icon size={22} strokeWidth={1.75} focusable="false" /> : icon
  const showDescription = hasContent(description)

  return (
    <Card
      role="group"
      aria-labelledby={id + "-title " + id + "-status"}
      aria-describedby={showDescription ? id + "-description" : undefined}
      {...props}
      ref={ref}
      data-status={status}
      className={clsx("limo-result", className)}
    >
      <AdaptiveHeight contentClassName="limo-result-body">
        <div className="limo-result-intro">
          {hasContent(mark) && (
            <span key={status} className="limo-result-mark" aria-hidden="true">
              {mark}
            </span>
          )}
          <div className="limo-result-copy">
            <span className="limo-result-status" id={id + "-status"}>
              {statusLabel?.trim() || label}
            </span>
            <Heading id={id + "-title"}>{title}</Heading>
            {showDescription && (
              <div id={id + "-description"} className="limo-result-description">
                {description}
              </div>
            )}
          </div>
        </div>
        {hasContent(details) && <div className="limo-result-details">{details}</div>}
        {hasContent(actions) && <div className="limo-result-actions">{actions}</div>}
      </AdaptiveHeight>
    </Card>
  )
})
