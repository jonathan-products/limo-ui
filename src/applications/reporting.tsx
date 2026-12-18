"use client"

import type { CSSProperties, ReactNode } from "react"
import { Badge } from "../controls/status.js"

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
            <th scope="col">{size ? "Cohort" : "Period"}</th>
            {size && <th scope="col">Size</th>}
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
              {size && <td>{size(i)}</td>}
              {values.map(({ text, amount }, column) => (
                <td key={column} tabIndex={amount == null ? undefined : 0} style={heatStyle(amount, max)}>
                  {amount == null ? <span aria-label="Unavailable">—</span> : text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p>No data available</p>}
    </div>
  )
}
export function Heatmap({ formatValue = String, ...props }: HeatmapProps) {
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
  formatPercent = (percentage) => Math.round(percentage) + "%",
  ...props
}: RetentionCohortTableProps) {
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
