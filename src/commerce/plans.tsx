"use client"

import { clsx } from "clsx"
import { useState, type ReactNode } from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Badge, Card } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"

const en = {
  Monthly: "Monthly",
  Yearly: "Yearly",
  "per month": "per month",
  "per year": "per year",
  "No plans available": "No plans available",
  "Pricing plans": "Pricing plans",
  "Billing interval": "Billing interval",
  "Current plan": "Current plan",
  "Choose plan": "Choose plan",
  Choose: "Choose",
  "Compare plans": "Compare plans",
  Included: "Included",
  "Not included": "Not included",
  "No plan features to compare": "No plan features to compare",
  Feature: "Feature",
}
const planCopy = {
  en,
  "zh-CN": {
    Monthly: "每月",
    Yearly: "每年",
    "per month": "每月",
    "per year": "每年",
    "No plans available": "暂无可用方案",
    "Pricing plans": "定价方案",
    "Billing interval": "计费周期",
    "Current plan": "当前方案",
    "Choose plan": "选择方案",
    Choose: "选择",
    "Compare plans": "对比方案",
    Included: "包含",
    "Not included": "不包含",
    "No plan features to compare": "没有可对比的方案功能",
    Feature: "功能",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

function usePlanCopy() {
  const { locale } = useLimoLocale()
  return { locale, t: (key: keyof typeof en) => planCopy[locale][key] }
}

export type BillingInterval = "monthly" | "yearly"

export interface PricingPlan {
  id: string
  name: string
  description?: ReactNode
  price: Readonly<Record<BillingInterval, string>>
  features: readonly string[]
}

export interface PricingTableProps {
  plans: readonly PricingPlan[]
  currentPlanId?: string
  interval?: BillingInterval
  defaultInterval?: BillingInterval
  onIntervalChange?: (interval: BillingInterval) => void
  onChoose: (id: string, interval: BillingInterval) => void
  className?: string
}

const intervals: readonly { id: BillingInterval; label: keyof typeof en; period: keyof typeof en }[] = [
  { id: "monthly", label: "Monthly", period: "per month" },
  { id: "yearly", label: "Yearly", period: "per year" },
]

export function PricingTable({
  plans,
  currentPlanId,
  interval,
  defaultInterval = "monthly",
  onIntervalChange,
  onChoose,
  className,
}: PricingTableProps) {
  const { t } = usePlanCopy()
  const [local, setLocal] = useState(defaultInterval)
  const billing = interval ?? local
  const period = intervals.find(({ id }) => id === billing)?.period
  const pricing = !plans.length ? (
    <Text size="sm" tone="muted" className={className}>
      {t("No plans available")}
    </Text>
  ) : (
    <section aria-label={t("Pricing plans")} className={clsx("limo-pricing-table", className)}>
      <div className="limo-commerce-actions" role="group" aria-label={t("Billing interval")}>
        {intervals.map(({ id, label }) => (
          <Button
            key={id}
            size="sm"
            variant={billing === id ? "secondary" : "ghost"}
            aria-pressed={billing === id}
            onClick={() => {
              if (billing === id) return
              if (interval === undefined) setLocal(id)
              onIntervalChange?.(id)
            }}
          >
            {t(label)}
          </Button>
        ))}
      </div>
      <div className="limo-pricing-plans">
        {plans.map((plan) => (
          <Card key={plan.id} className="limo-pricing-plan">
            <Heading level={3} size="sm">
              {plan.name}
            </Heading>
            {plan.description != null && (
              <Text tone="muted" size="sm">
                {plan.description}
              </Text>
            )}
            <div key={billing} className="limo-commerce-price">
              <Text as="span" size="lg" weight="semibold">
                {plan.price[billing]}
              </Text>
              <Text as="span" size="sm" tone="muted">
                {period && t(period)}
              </Text>
            </div>
            {plan.features.length > 0 && (
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <Text as="span" size="sm">
                      {feature}
                    </Text>
                  </li>
                ))}
              </ul>
            )}
            <div>
              {plan.id === currentPlanId ? (
                <Badge tone="accent">{t("Current plan")}</Badge>
              ) : (
                <Button
                  size="sm"
                  aria-label={`${t("Choose")} ${plan.name}`}
                  onClick={() => onChoose(plan.id, billing)}
                >
                  {t("Choose plan")}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </section>
  )
  return <AdaptiveHeight>{pricing}</AdaptiveHeight>
}

export interface ComparedPlan {
  id: string
  name: string
}

export interface PlanFeature {
  id: string
  label: string
  values: Readonly<Partial<Record<string, string | number | boolean | null>>>
}

export interface PlanComparisonProps {
  plans: readonly ComparedPlan[]
  features: readonly PlanFeature[]
  label?: string
  className?: string
}

function renderFeature(
  value: string | number | boolean | null | undefined,
  t: ReturnType<typeof usePlanCopy>["t"],
) {
  if (typeof value === "boolean") return value ? t("Included") : t("Not included")
  return value ?? "—"
}

export function PlanComparison({ plans, features, label, className }: PlanComparisonProps) {
  const { t } = usePlanCopy()
  const comparison =
    !plans.length || !features.length ? (
      <Text size="sm" tone="muted" className={className}>
        {t("No plan features to compare")}
      </Text>
    ) : (
      <div
        className={clsx("limo-commerce-table-scroll", className)}
        role="region"
        aria-label={label ?? t("Compare plans")}
        tabIndex={0}
      >
        <table className="limo-commerce-table" aria-label={label ?? t("Compare plans")}>
          <thead>
            <tr>
              <th scope="col">{t("Feature")}</th>
              {plans.map((plan) => (
                <th key={plan.id} scope="col">
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {features.map((feature) => (
              <tr key={feature.id}>
                <th scope="row">{feature.label}</th>
                {plans.map((plan) => (
                  <td key={plan.id}>
                    {renderFeature(
                      Object.hasOwn(feature.values, plan.id) ? feature.values[plan.id] : undefined,
                      t,
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  return <AdaptiveHeight>{comparison}</AdaptiveHeight>
}
