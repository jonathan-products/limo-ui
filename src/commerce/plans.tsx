"use client"

import { clsx } from "clsx"
import { useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Badge, Card } from "../controls/status.js"
import { Heading, Text } from "../foundations/layout.js"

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

const intervals: readonly { id: BillingInterval; label: string; period: string }[] = [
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
  const [local, setLocal] = useState(defaultInterval)
  const billing = interval ?? local
  const period = intervals.find(({ id }) => id === billing)?.period
  const pricing = !plans.length ? (
    <Text size="sm" tone="muted" className={className}>
      No plans available
    </Text>
  ) : (
    <section aria-label="Pricing plans" className={clsx("limo-pricing-table", className)}>
      <div className="limo-commerce-actions" role="group" aria-label="Billing interval">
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
            {label}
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
                {period}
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
                <Badge tone="accent">Current plan</Badge>
              ) : (
                <Button
                  size="sm"
                  aria-label={`Choose ${plan.name}`}
                  onClick={() => onChoose(plan.id, billing)}
                >
                  Choose plan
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

function renderFeature(value: string | number | boolean | null | undefined) {
  if (typeof value === "boolean") return value ? "Included" : "Not included"
  return value ?? "—"
}

export function PlanComparison({
  plans,
  features,
  label = "Compare plans",
  className,
}: PlanComparisonProps) {
  const comparison =
    !plans.length || !features.length ? (
      <Text size="sm" tone="muted" className={className}>
        No plan features to compare
      </Text>
    ) : (
      <div
        className={clsx("limo-commerce-table-scroll", className)}
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        <table className="limo-commerce-table" aria-label={label}>
          <thead>
            <tr>
              <th scope="col">Feature</th>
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
