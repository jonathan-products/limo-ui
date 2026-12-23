"use client"

import { clsx } from "clsx"
import { useRef, useState, type ReactNode } from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Badge, type Tone } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"
import { Dialog } from "../overlays/surfaces.js"

const en = {
  Active: "Active",
  Paused: "Paused",
  "Ends at renewal": "Ends at renewal",
  Expired: "Expired",
  Subscription: "Subscription",
  "Go back": "Go back",
  Completed: "Completed",
  "In progress": "In progress",
  Pending: "Pending",
  "Needs attention": "Needs attention",
  "Get help": "Get help",
  "No tracking updates": "No tracking updates",
  "Order tracking": "Order tracking",
  "Delivery status": "Delivery status",
  "Tracking updates": "Tracking updates",
}
const subscriptionCopy = {
  en,
  "zh-CN": {
    Active: "生效中",
    Paused: "已暂停",
    "Ends at renewal": "续订时到期",
    Expired: "已过期",
    Subscription: "订阅",
    "Go back": "返回",
    Completed: "已完成",
    "In progress": "进行中",
    Pending: "待处理",
    "Needs attention": "需要关注",
    "Get help": "获取帮助",
    "No tracking updates": "暂无物流更新",
    "Order tracking": "订单跟踪",
    "Delivery status": "配送状态",
    "Tracking updates": "物流更新",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

function useSubscriptionCopy() {
  const { locale } = useLimoLocale()
  return { locale, t: (key: keyof typeof en) => subscriptionCopy[locale][key] }
}

export type SubscriptionStatus = "active" | "paused" | "ending" | "expired"

const subscriptionStates: Record<SubscriptionStatus, { title: keyof typeof en; tone: Tone }> = {
  active: { title: "Active", tone: "success" },
  paused: { title: "Paused", tone: "warning" },
  ending: { title: "Ends at renewal", tone: "warning" },
  expired: { title: "Expired", tone: "neutral" },
}

export interface SubscriptionAction {
  id: string
  label: string
  confirmTitle: string
  details: ReactNode
  confirmLabel?: string
  danger?: boolean
  disabled?: boolean
}

export interface SubscriptionManagementProps {
  planName: string
  status: SubscriptionStatus
  price?: ReactNode
  nextDate?: { dateTime: string; label: string; reason: string }
  actions: readonly SubscriptionAction[]
  onAction: (id: string) => void
  busy?: boolean
  error?: string
  className?: string
}

export function SubscriptionManagement({
  planName,
  status,
  price,
  nextDate,
  actions,
  onAction,
  busy,
  error,
  className,
}: SubscriptionManagementProps) {
  const { t } = useSubscriptionCopy()
  const [selected, setSelected] = useState<string>()
  const action = actions.find(({ id }) => selected === id)
  const originatingButton = useRef<HTMLButtonElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)
  const pending = useRef(false)
  const state = subscriptionStates[status]

  function close() {
    pending.current = false
    setSelected(undefined)
  }

  return (
    <section aria-label={t("Subscription")} className={clsx("limo-subscription-manager", className)}>
      <AdaptiveHeight contentClassName="limo-commerce-stack">
        <div className="limo-subscription-heading">
          <Heading level={3} size="sm">
            {planName}
          </Heading>
          <Badge tone={state.tone}>{t(state.title)}</Badge>
        </div>
        {price != null && <Text size="sm">{price}</Text>}
        {nextDate && (
          <Text size="sm" tone="muted">
            {nextDate.reason} <time dateTime={nextDate.dateTime}>{nextDate.label}</time>
          </Text>
        )}
        {error && (
          <Text role="alert" size="sm" tone="danger">
            {error}
          </Text>
        )}
      </AdaptiveHeight>
      <div className="limo-commerce-actions">
        {actions.map((entry) => (
          <Button
            key={entry.id}
            size="sm"
            variant={entry.danger ? "ghost" : "secondary"}
            disabled={busy || entry.disabled}
            aria-haspopup="dialog"
            onClick={(event) => {
              pending.current = true
              originatingButton.current = event.currentTarget
              setSelected(entry.id)
            }}
          >
            {entry.label}
          </Button>
        ))}
      </div>
      <Dialog
        title={action?.confirmTitle}
        open={action !== undefined}
        onOpenChange={(next) => {
          if (!next) close()
        }}
        initialFocus={backButton}
        finalFocus={originatingButton}
        footer={
          <>
            <Button ref={backButton} size="sm" variant="secondary" onClick={close}>
              {t("Go back")}
            </Button>
            <Button
              size="sm"
              variant={action?.danger ? "danger" : "primary"}
              disabled={busy || action?.disabled}
              onClick={() => {
                if (!pending.current || !action || action.disabled || busy) return
                close()
                onAction(action.id)
              }}
            >
              {action?.confirmLabel ?? action?.label}
            </Button>
          </>
        }
      >
        {action?.details != null && <Text size="sm">{action.details}</Text>}
      </Dialog>
    </section>
  )
}

export type OrderMilestoneStatus = "completed" | "current" | "pending" | "problem"

export interface OrderMilestone {
  id: string
  title: string
  status: OrderMilestoneStatus
  time?: { dateTime: string; label: string }
  details?: ReactNode
}

export interface OrderTrackingProps {
  reference?: string
  milestones: readonly OrderMilestone[]
  onHelp?: () => void
  helpLabel?: string
  emptyLabel?: string
  className?: string
}

const milestoneStates: Record<OrderMilestoneStatus, { label: keyof typeof en; tone: Tone }> = {
  completed: { label: "Completed", tone: "success" },
  current: { label: "In progress", tone: "accent" },
  pending: { label: "Pending", tone: "neutral" },
  problem: { label: "Needs attention", tone: "warning" },
}

export function OrderTracking({
  reference,
  milestones,
  onHelp,
  helpLabel,
  emptyLabel,
  className,
}: OrderTrackingProps) {
  const { t } = useSubscriptionCopy()
  const current = milestones
    .slice()
    .reverse()
    .find(({ status }) => status === "current" || status === "problem")
  return (
    <section aria-label={t("Order tracking")} className={clsx("limo-order-tracking", className)}>
      <div className="limo-subscription-heading">
        <Heading level={3} size="sm">
          {t("Delivery status")}
        </Heading>
        {reference && (
          <Text as="span" size="sm" tone="muted">
            {reference}
          </Text>
        )}
      </div>
      <AdaptiveHeight>
        {milestones.length ? (
          <ol className="limo-tracking-updates" aria-label={t("Tracking updates")}>
            {milestones.map((milestone) => {
              const state = milestoneStates[milestone.status]
              return (
                <li
                  key={milestone.id}
                  aria-current={current?.id === milestone.id ? "step" : undefined}
                  data-status={milestone.status}
                >
                  <div className="limo-subscription-heading">
                    <Text as="span" size="sm" weight="semibold">
                      {milestone.title}
                    </Text>
                    <Badge tone={state.tone}>{t(state.label)}</Badge>
                  </div>
                  {milestone.time && (
                    <Text tone="muted" size="xs">
                      <time dateTime={milestone.time.dateTime}>{milestone.time.label}</time>
                    </Text>
                  )}
                  {milestone.details != null && (
                    <Text tone="muted" size="sm">
                      {milestone.details}
                    </Text>
                  )}
                </li>
              )
            })}
          </ol>
        ) : (
          <Text size="sm" tone="muted">
            {emptyLabel ?? t("No tracking updates")}
          </Text>
        )}
      </AdaptiveHeight>
      {onHelp && (
        <div>
          <Button size="sm" variant="secondary" onClick={onHelp}>
            {helpLabel ?? t("Get help")}
          </Button>
        </div>
      )}
    </section>
  )
}
