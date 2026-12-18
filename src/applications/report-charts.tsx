"use client"

import { clsx } from "clsx"
import type { KeyboardEvent, ReactElement, SVGProps } from "react"

export interface ChartDatum {
  label: string
  value: number
  x?: number
  comparison?: number
}
export interface ChartProps<T extends ChartDatum = ChartDatum> {
  label: string
  data: readonly T[]
  formatValue?: (value: number) => string
  onSelect?: (datum: T, index: number) => void
  className?: string
}

type PlotMode = "spark" | "line" | "bar" | "area" | "combined" | "scatter" | "waterfall"
const WIDTH = 320
const HEIGHT = 156
const PAD = 14
const DIAMETER = HEIGHT - 2 * PAD
const PLOT_WIDTH = WIDTH - 2 * PAD
const ORIGIN = HEIGHT - PAD

function chartRows<T extends ChartDatum>(data: readonly T[], positive = false) {
  return data.flatMap((datum, index) =>
    Number.isFinite(datum.value) && (!positive || datum.value > 0) ? [{ datum, index }] : [],
  )
}

type ChartMarkProps = SVGProps<SVGGElement>
function markProps<T extends ChartDatum>(
  row: { datum: T; index: number },
  format: (value: number) => string,
  select: ChartProps<T>["onSelect"],
  combined = false,
): ChartMarkProps {
  const { datum, index } = row
  const comparison = combined && Number.isFinite(datum.comparison) ? ", " + format(datum.comparison!) : ""
  const label = `${datum.label}: ${format(datum.value)}${comparison}`
  function onKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key !== "Enter" && event.key !== " ") return
    event.preventDefault()
    select?.(datum, index)
  }
  return {
    role: select ? "button" : "img",
    tabIndex: 0,
    "aria-label": label,
    onClick: select ? () => select(datum, index) : undefined,
    onKeyDown: select ? onKeyDown : undefined,
    className: "limo-chart-mark",
  }
}

function ChartFigure<T extends ChartDatum>({
  label,
  rows,
  format,
  className,
  children,
  combined = false,
  scatter = false,
}: {
  label: string
  rows: readonly { datum: T; index: number }[]
  format: (value: number) => string
  className?: string
  children: ReactElement
  combined?: boolean
  scatter?: boolean
}) {
  return (
    <figure className={clsx("limo-report-chart", className)}>
      <figcaption>{label}</figcaption>
      {rows.length === 0 ? (
        <p>No data available</p>
      ) : (
        <>
          {children}
          <details>
            <summary>View values</summary>
            <table aria-label={label + " values"}>
              <thead>
                <tr>
                  <th scope="col">Item</th>
                  {scatter && <th scope="col">X</th>}
                  <th scope="col">Value</th>
                  {combined && <th scope="col">Comparison</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ datum, index }) => (
                  <tr key={index}>
                    <th scope="row">{datum.label}</th>
                    {scatter && <td>{Number.isFinite(datum.x) ? format(datum.x!) : "—"}</td>}
                    <td>{format(datum.value)}</td>
                    {combined && (
                      <td>{Number.isFinite(datum.comparison) ? format(datum.comparison!) : "—"}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </figure>
  )
}

function Cartesian({
  label,
  data,
  mode,
  className,
  formatValue = String,
  onSelect,
}: ChartProps & { mode: PlotMode }) {
  const rows = chartRows(data)
  const magnitude = rows.reduce(
    (max, { datum }) =>
      Math.max(
        max,
        Math.abs(datum.value),
        mode === "combined" && Number.isFinite(datum.comparison) ? Math.abs(datum.comparison!) : 0,
      ),
    1,
  )
  let running = 0
  const coordinates = rows.map((row, i) => {
    const value = row.datum.value / magnitude
    const start = mode === "waterfall" ? running : 0
    const end = start + value
    running = end
    return {
      row,
      start,
      end,
      x: Number.isFinite(row.datum.x) ? row.datum.x! : i,
      comparison: row.datum.comparison,
    }
  })
  const yBounds = coordinates.flatMap(({ start, end, comparison }) => [
    start,
    end,
    mode === "combined" && Number.isFinite(comparison) ? comparison! / magnitude : 0,
  ])
  const min = yBounds.reduce((result, value) => Math.min(result, value), 0)
  const max = yBounds.reduce((result, value) => Math.max(result, value), 0)
  const xScale = coordinates.reduce((result, point) => Math.max(result, Math.abs(point.x)), 1)
  const xs = coordinates.map((point) => point.x / xScale)
  const left = xs.reduce((result, value) => Math.min(result, value), Infinity)
  const right = xs.reduce((result, value) => Math.max(result, value), -Infinity)
  const step = PLOT_WIDTH / Math.max(rows.length, 1)
  const points = coordinates.map((point, i) => ({
    ...point,
    cx:
      mode === "scatter"
        ? right === left
          ? WIDTH / 2
          : PAD + ((xs[i] - left) / (right - left)) * PLOT_WIDTH
        : PAD + (i + 0.5) * step,
  }))
  const y = (value: number) => ORIGIN - ((value - min) / (max - min || 1)) * DIAMETER
  const baseline = y(0)
  const trace = points.map(({ cx, end }) => `${cx},${y(end)}`).join(" ")
  const isLine = mode === "line" || mode === "area" || mode === "spark"
  const barWidth = Math.min(step * 0.65, 36)
  const comparisonPath = points.reduce(
    ({ path, connected }, point) =>
      Number.isFinite(point.comparison)
        ? {
            path: path + `${connected ? "L" : "M"}${point.cx},${y(point.comparison! / magnitude)}`,
            connected: true,
          }
        : { path, connected: false },
    { path: "", connected: false },
  ).path
  return (
    <ChartFigure
      label={label}
      rows={rows}
      format={formatValue}
      className={className}
      combined={mode === "combined"}
      scatter={mode === "scatter"}
    >
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label={label + " plot"} data-mode={mode}>
        <line
          x1={PAD}
          x2={WIDTH - PAD}
          y1={baseline}
          y2={baseline}
          className="limo-chart-guide"
          aria-hidden="true"
        />
        {mode === "area" && points.length > 1 && (
          <polygon
            points={`${points[0].cx},${baseline} ${trace} ${points.at(-1)!.cx},${baseline}`}
            className="limo-chart-shade"
            aria-hidden="true"
          />
        )}
        {isLine && <polyline points={trace} className="limo-chart-line" aria-hidden="true" />}
        {mode === "combined" && (
          <path d={comparisonPath} className="limo-chart-line limo-chart-comparison" aria-hidden="true" />
        )}
        {points.map(({ row, cx, start, end, comparison }) => (
          <g key={row.index} {...markProps(row, formatValue, onSelect, mode === "combined")}>
            <title>
              {row.datum.label}: {formatValue(row.datum.value)}
            </title>
            {isLine || mode === "scatter" ? (
              <circle cx={cx} cy={y(end)} r={5} className="limo-chart-dot" />
            ) : (
              <rect
                x={cx - barWidth / 2}
                y={Math.min(y(end), y(start))}
                width={barWidth}
                height={Math.max(1, Math.abs(y(end) - y(start)))}
                rx={3}
                className="limo-chart-bar"
                data-negative={end < start || undefined}
              />
            )}
            {mode === "combined" && Number.isFinite(comparison) && (
              <circle
                cx={cx}
                cy={y(comparison! / magnitude)}
                r={4}
                className="limo-chart-dot limo-chart-comparison"
              />
            )}
          </g>
        ))}
      </svg>
    </ChartFigure>
  )
}

export function Sparkline(props: ChartProps) {
  return <Cartesian {...props} mode="spark" />
}
export function LineChart(props: ChartProps) {
  return <Cartesian {...props} mode="line" />
}
export function BarChart(props: ChartProps) {
  return <Cartesian {...props} mode="bar" />
}
export function AreaChart(props: ChartProps) {
  return <Cartesian {...props} mode="area" />
}
export function CombinedChart(props: ChartProps) {
  return <Cartesian {...props} mode="combined" />
}
export function ScatterChart(props: ChartProps) {
  return <Cartesian {...props} mode="scatter" />
}
export function WaterfallChart(props: ChartProps) {
  return <Cartesian {...props} mode="waterfall" />
}

function Proportions({
  label,
  data,
  className,
  formatValue = String,
  onSelect,
  mode,
}: ChartProps & { mode: "donut" | "radial" | "radar" | "funnel" }) {
  const rows = chartRows(data, true)
  const max = rows.reduce((result, { datum }) => Math.max(result, datum.value), 0)
  const values = rows.map(({ datum }) => datum.value / max)
  const total = values.reduce((sum, value) => sum + value, 0)
  let offset = 0
  const step = DIAMETER / Math.max(1, rows.length)
  const polar = (index: number, radius: number) => {
    const angle = (index * Math.PI * 2) / rows.length - Math.PI / 2
    return [160 + radius * Math.cos(angle), 78 + radius * Math.sin(angle)] as const
  }
  return (
    <ChartFigure label={label} rows={rows} format={formatValue} className={className}>
      <svg viewBox="0 0 320 156" role="group" aria-label={label + " plot"}>
        {mode === "radar" && (
          <>
            <polygon
              points={rows.map((_, i) => polar(i, 63).join(",")).join(" ")}
              className="limo-chart-guide"
              aria-hidden="true"
            />
            <polygon
              points={values.map((value, i) => polar(i, value * 63).join(",")).join(" ")}
              className="limo-chart-shade"
              aria-hidden="true"
            />
          </>
        )}
        {rows.map((row, i) => {
          const ratio = values[i] / total
          const start = offset
          offset += ratio * 100
          const radius = mode === "radial" ? Math.max(9, 62 - (i * 52) / rows.length) : 54
          const width = values[i] * PLOT_WIDTH
          const next = (values[i + 1] ?? values[i]) * PLOT_WIDTH
          const top = PAD + i * step
          const [cx, cy] = polar(i, values[i] * 63)
          return (
            <g key={row.index} {...markProps(row, formatValue, onSelect)} data-palette={i % 4}>
              <title>
                {row.datum.label}: {formatValue(row.datum.value)}
              </title>
              {(mode === "donut" || mode === "radial") && (
                <circle
                  cx="160"
                  cy="78"
                  r={radius}
                  pathLength="100"
                  transform="rotate(-90 160 78)"
                  className="limo-chart-arc"
                  strokeWidth={mode === "donut" ? 23 : Math.min(9, 38 / rows.length)}
                  strokeDasharray={`${mode === "donut" ? ratio * 100 : values[i] * 100} 100`}
                  strokeDashoffset={mode === "donut" ? -start : undefined}
                />
              )}
              {mode === "funnel" && (
                <polygon
                  className="limo-chart-bar"
                  points={`${160 - width / 2},${top} ${160 + width / 2},${top} ${160 + next / 2},${Math.max(top + step - 2, top)} ${160 - next / 2},${Math.max(top + step - 2, top)}`}
                />
              )}
              {mode === "radar" && <circle cx={cx} cy={cy} r={5} className="limo-chart-dot" />}
            </g>
          )
        })}
      </svg>
    </ChartFigure>
  )
}
export function DonutChart(props: ChartProps) {
  return <Proportions {...props} mode="donut" />
}
export function RadialChart(props: ChartProps) {
  return <Proportions {...props} mode="radial" />
}
export function RadarChart(props: ChartProps) {
  return <Proportions {...props} mode="radar" />
}
export function FunnelChart(props: ChartProps) {
  return <Proportions {...props} mode="funnel" />
}

export interface MapRegion extends ChartDatum {
  path: string
}
export interface RegionMapProps extends Omit<ChartProps<MapRegion>, "data"> {
  regions: readonly MapRegion[]
  viewBox: string
}
export function RegionMap({
  label,
  regions,
  viewBox,
  className,
  formatValue = String,
  onSelect,
}: RegionMapProps) {
  const rows = chartRows(regions)
  return (
    <ChartFigure label={label} rows={rows} format={formatValue} className={className}>
      <svg viewBox={viewBox} role="group" aria-label={label + " map"}>
        {rows.map((row, index) => (
          <g key={row.index} {...markProps(row, formatValue, onSelect)} data-palette={index % 4}>
            <title>
              {row.datum.label}: {formatValue(row.datum.value)}
            </title>
            <path className="limo-chart-region" d={row.datum.path} />
          </g>
        ))}
      </svg>
    </ChartFigure>
  )
}
