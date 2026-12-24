"use client"

import type { CSSProperties, ReactNode } from "react"
import { Badge } from "../controls/status.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  cohort: "Cohort",
  period: "Period",
  size: "Size",
  unavailable: "Unavailable",
  empty: "No data available",
}
const messages = {
  en,
  "zh-CN": { cohort: "同期群", period: "时段", size: "人数", unavailable: "不可用", empty: "暂无数据" },
} satisfies Record<LimoLocale, typeof en>
const numbersZh = new Intl.NumberFormat("zh-CN", { maximumSignificantDigits: 21 })
const percentagesZh = new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 0 })

export * from "./report-charts.js"

export interface MetricCardProps {
  label: ReactNode
  value: ReactNode
  change?: ReactNode
  trend?: "up" | "down" | "neutral"
  children?: ReactNode
}
export function MetricCard({ label, value, change, trend = "neutral", children }: MetricCardProps) {
  return (
    <div className="limo-card limo-metric-card">
      <div>{label}</div>
      <strong>{value}</strong>
      {change != null && (
        <Badge tone={trend === "up" ? "success" : trend === "down" ? "danger" : "neutral"}>{change}</Badge>
      )}
      {children}
    </div>
  )
}

export interface HeatmapRow {
  label: string
  values: readonly (number | null)[]
}
export interface HeatmapProps {
  label: string
  columns: readonly string[]
  rows: readonly HeatmapRow[]
  formatValue?: (value: number) => string
}
function heatStyle(value: number | null | undefined, max: number) {
  if (value == null || !Number.isFinite(value)) return
  return { "--limo-heat": Math.min(32, (Math.abs(value) / max) * 32) + "%" } as CSSProperties
}
function Matrix({
  label,
  columns,
  rows,
  value,
  size,
}: Pick<HeatmapProps, "label" | "columns" | "rows"> & {
  value: (row: HeatmapRow, index: number) => { text: string; amount?: number | null }
  size?: (index: number) => number
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const content = rows.map((row) => ({ row, values: columns.map((_, column) => value(row, column)) }))
  const max = content.reduce(
    (largest, { values }) =>
      values.reduce((result, { amount }) => Math.max(result, Math.abs(amount ?? 0)), largest),
    1,
  )
  return (
    <div className="limo-report-matrix">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{size ? copy.cohort : copy.period}</th>
            {size && <th scope="col">{copy.size}</th>}
            {columns.map((column, index) => (
              <th scope="col" key={index}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {content.map(({ row, values }, i) => (
            <tr key={i}>
              <th scope="row">{row.label}</th>
              {size && <td>{locale === "en" ? size(i) : numbersZh.format(size(i))}</td>}
              {values.map(({ text, amount }, column) => (
                <td key={column} tabIndex={amount == null ? undefined : 0} style={heatStyle(amount, max)}>
                  {amount == null ? <span aria-label={copy.unavailable}>—</span> : text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p>{copy.empty}</p>}
    </div>
  )
}
export function Heatmap({ formatValue: providedFormat, ...props }: HeatmapProps) {
  const { locale } = useLimoLocale()
  const formatValue =
    providedFormat ?? (locale === "en" ? String : (value: number) => numbersZh.format(value))
  return (
    <Matrix
      {...props}
      value={(row, column) => {
        const amount = row.values[column]
        return amount != null && Number.isFinite(amount)
          ? { amount, text: formatValue(amount) }
          : { text: "" }
      }}
    />
  )
}
export interface RetentionCohort extends HeatmapRow {
  size: number
}
export interface RetentionCohortTableProps extends Omit<HeatmapProps, "rows" | "formatValue"> {
  cohorts: readonly RetentionCohort[]
  formatPercent?: (percentage: number) => string
}
export function RetentionCohortTable({
  cohorts,
  formatPercent: providedFormat,
  ...props
}: RetentionCohortTableProps) {
  const { locale } = useLimoLocale()
  const formatPercent =
    providedFormat ??
    (locale === "en"
      ? (percentage: number) => Math.round(percentage) + "%"
      : (percentage: number) => percentagesZh.format(percentage / 100))
  const normalized = cohorts.map((cohort) => ({
    ...cohort,
    values: cohort.values.map((count) =>
      count == null || !Number.isFinite(count) || !Number.isFinite(cohort.size) || cohort.size <= 0
        ? null
        : Math.min(1, Math.max(0, count / cohort.size)) * 100,
    ),
  }))
  return (
    <Matrix
      {...props}
      rows={normalized}
      size={(index) => cohorts[index].size}
      value={(row, column) => {
        const amount = row.values[column]
        return amount == null ? { text: "" } : { amount, text: formatPercent(amount) }
      }}
    />
  )
}
