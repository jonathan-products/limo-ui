"use client"

import { clsx } from "clsx"
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type SVGProps,
} from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  missing: "No data",
  comparison: "Comparison",
  x: "X",
  noData: "No data available",
  view: "View values",
  item: "Item",
  value: "Value",
  plot: (label: string) => label + " plot",
  map: (label: string) => label + " map",
  table: (label: string) => label + " values",
  colon: ": ",
  comma: ", ",
}
const messages = {
  en,
  "zh-CN": {
    missing: "缺失",
    comparison: "对比值",
    x: "X",
    noData: "暂无数据",
    view: "查看数值",
    item: "项目",
    value: "数值",
    plot: (label: string) => label + "图表",
    map: (label: string) => label + "地图",
    table: (label: string) => label + "数值表",
    colon: "：",
    comma: "，",
  },
} satisfies Record<LimoLocale, typeof en>
const percentFormats = {
  en: new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 2 }),
  "zh-CN": new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 2 }),
}
const numberFormatZh = new Intl.NumberFormat("zh-CN", { maximumSignificantDigits: 21 })
function defaultFormat(locale: LimoLocale) {
  return locale === "en" ? String : (value: number) => numberFormatZh.format(value)
}

export interface ChartDatum {
  /** Unique, stable identifier to keep inspection active when a label changes. */
  id?: string
  label: string
  value: number
  x?: number
  comparison?: number
}
/** A null observation retains the interval and breaks the corresponding series. */
export interface CombinedChartDatum extends Omit<ChartDatum, "value" | "comparison"> {
  value: number | null
  comparison?: number | null
  /** Optional compact category label for the horizontal axis. */
  tick?: string
}
export interface ChartProps<T extends CombinedChartDatum = ChartDatum> {
  label: string
  data: readonly T[]
  labels?: {
    empty?: string
    missing?: string
    view?: string
    item?: string
    value?: string
    comparison?: string
    table?: (label: string) => string
    plot?: (label: string) => string
  }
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

function observationFormat(locale: LimoLocale, provided?: ChartProps["formatValue"], missing?: string) {
  const format = provided ?? defaultFormat(locale)
  return (n: number | null | undefined) =>
    typeof n === "number" && Number.isFinite(n) ? format(n) : (missing ?? messages[locale].missing)
}

function chartRows<T extends ChartDatum>(data: readonly T[], positive = false) {
  return data.flatMap((datum, index) =>
    Number.isFinite(datum.value) && (!positive || datum.value > 0) ? [{ datum, index }] : [],
  )
}

type Row = { datum: CombinedChartDatum; index: number }
const rowKey = ({ datum, index }: Row) =>
  datum.id === undefined ? index + ":" + datum.label : "id:" + datum.id
const renderKey = ({ datum, index }: Row) => (datum.id === undefined ? index : "id:" + datum.id)

function useInspection(rows: readonly Row[]) {
  const { locale } = useLimoLocale()
  const root = useRef<HTMLElement>(null)
  const id = useId()
  const [hover, setHover] = useState<string>()
  const [focus, setFocus] = useState<string>()
  const active = rows.find((row) => rowKey(row) === (hover ?? focus))
  if (hover && !active) setHover(undefined)
  if (focus && !rows.some((row) => rowKey(row) === focus)) setFocus(undefined)
  const inspecting = !!active
  useEffect(() => {
    const figure = root.current
    if (!figure || !inspecting) return
    const owner = figure.ownerDocument
    function clear() {
      setHover(undefined)
      setFocus(undefined)
    }
    function escape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return
      if (event.composedPath().includes(figure!)) event.stopPropagation()
      clear()
    }
    function outside(event: globalThis.PointerEvent) {
      if (!event.composedPath().includes(figure!)) clear()
    }
    owner.addEventListener("keydown", escape, true)
    owner.addEventListener("pointerdown", outside)
    return () => {
      owner.removeEventListener("keydown", escape, true)
      owner.removeEventListener("pointerdown", outside)
    }
  }, [inspecting])

  function preview(row: Row) {
    return {
      "data-active": active?.index === row.index ? "" : undefined,
      onPointerEnter: (event: PointerEvent) => {
        if (event.pointerType !== "touch") setHover(rowKey(row))
      },
      onPointerLeave: () => setHover(undefined),
    }
  }
  function focusRow(row: Row) {
    setFocus(rowKey(row))
    setHover(undefined)
  }
  return { locale, root, active, id, preview, focusRow, blur: () => setFocus(undefined) }
}

type Inspection = ReturnType<typeof useInspection>
type ChartMarkProps = SVGProps<SVGGElement>
function markProps<T extends CombinedChartDatum>(
  row: { datum: T; index: number },
  format: (value: number | null | undefined) => string,
  select: ChartProps<T>["onSelect"],
  inspection: Inspection,
  combined = false,
): ChartMarkProps {
  const { datum, index } = row
  const copy = messages[inspection.locale]
  const comparison = combined ? copy.comma + format(datum.comparison) : ""
  const label = datum.label + copy.colon + format(datum.value) + comparison
  function onKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key !== "Enter" && event.key !== " ") return
    event.preventDefault()
    inspection.focusRow(row)
    select?.(datum, index)
  }
  return {
    role: select ? "button" : "img",
    tabIndex: 0,
    "aria-label": label,
    ...inspection.preview(row),
    "aria-describedby": inspection.active?.index === index ? inspection.id : undefined,
    onFocus: () => inspection.focusRow(row),
    onBlur: inspection.blur,
    onMouseDown: (event) => {
      if (event.button !== 0) return
      // Keep reverse Tab anchored to the group, even when WebKit hits a child shape.
      event.preventDefault()
      event.currentTarget.focus({ preventScroll: true })
    },
    onClick: (event) => {
      event.currentTarget.focus({ preventScroll: true })
      inspection.focusRow(row)
      select?.(datum, index)
    },
    onKeyDown: select ? onKeyDown : undefined,
    className: "limo-chart-mark",
  }
}

function ChartFigure<T extends CombinedChartDatum>({
  label,
  labels,
  rows,
  format,
  className,
  children,
  combined = false,
  scatter = false,
  share,
  inspection,
}: {
  label: string
  labels?: ChartProps["labels"]
  rows: readonly { datum: T; index: number }[]
  format: (value: number | null | undefined) => string
  className?: string
  children: ReactElement
  combined?: boolean
  scatter?: boolean
  share?: (row: Row) => number
  inspection: Inspection
}) {
  const { active, root, id, locale } = inspection
  const copy = messages[locale]
  const datum = active?.datum
  return (
    <figure ref={root} className={clsx("limo-report-chart", className)}>
      <figcaption>
        <span>{label}</span>
        {active && datum && (
          <span role="tooltip" id={id}>
            {datum.label}
            {copy.colon}
            {format(datum.value)}
            {combined &&
              " · " + (labels?.comparison ?? copy.comparison) + copy.colon + format(datum.comparison)}
            {scatter && Number.isFinite(datum.x) && " · " + copy.x + copy.colon + format(datum.x!)}
            {share && " · " + percentFormats[locale].format(share(active))}
          </span>
        )}
      </figcaption>
      <AdaptiveHeight contentClassName="limo-report-body">
        {rows.length === 0 ? (
          <p>{labels?.empty ?? copy.noData}</p>
        ) : (
          <>
            {combined && (
              <div className="limo-combined-key">
                <span>{labels?.value ?? copy.value}</span>
                <span>{labels?.comparison ?? copy.comparison}</span>
              </div>
            )}
            {children}
            <details>
              <summary>{labels?.view ?? copy.view}</summary>
              <table aria-label={labels?.table?.(label) ?? copy.table(label)}>
                <thead>
                  <tr>
                    <th scope="col">{labels?.item ?? copy.item}</th>
                    {scatter && <th scope="col">{copy.x}</th>}
                    <th scope="col">{labels?.value ?? copy.value}</th>
                    {combined && <th scope="col">{labels?.comparison ?? copy.comparison}</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ datum, index }) => (
                    <tr key={renderKey({ datum, index })} {...inspection.preview({ datum, index })}>
                      <th scope="row">{datum.label}</th>
                      {scatter && <td>{Number.isFinite(datum.x) ? format(datum.x!) : "—"}</td>}
                      <td>{format(datum.value)}</td>
                      {combined && <td>{format(datum.comparison)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </AdaptiveHeight>
    </figure>
  )
}

function Cartesian<T extends CombinedChartDatum>({
  label,
  labels,
  data,
  mode,
  className,
  formatValue: providedFormat,
  onSelect,
}: ChartProps<T> & { mode: PlotMode }) {
  const rows = data.flatMap((datum, index) =>
    mode === "combined" || Number.isFinite(datum.value) ? [{ datum, index }] : [],
  )
  const inspection = useInspection(rows)
  const copy = messages[inspection.locale]
  const formatValue = observationFormat(inspection.locale, providedFormat, labels?.missing)
  const magnitude = rows.reduce(
    (max, { datum }) =>
      Math.max(
        max,
        Number.isFinite(datum.value) ? Math.abs(datum.value!) : 0,
        mode === "combined" && Number.isFinite(datum.comparison) ? Math.abs(datum.comparison!) : 0,
      ),
    1,
  )
  let running = 0
  const coordinates = rows.map((row, i) => {
    const value = Number.isFinite(row.datum.value) ? row.datum.value! / magnitude : 0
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
  const ticks = mode === "combined" && points.length <= 8 && points.every(({ row }) => row.datum.tick)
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
      labels={labels}
      inspection={inspection}
      label={label}
      rows={rows}
      format={formatValue}
      className={className}
      combined={mode === "combined"}
      scatter={mode === "scatter"}
    >
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT + (ticks ? 14 : 0)}`}
        role="group"
        aria-label={labels?.plot?.(label) ?? copy.plot(label)}
        data-mode={mode}
      >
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
        {mode === "combined" &&
          points.map(
            ({ row, cx, start, end }) =>
              Number.isFinite(row.datum.value) && (
                <rect
                  key={renderKey(row)}
                  aria-hidden="true"
                  className="limo-combined-bar"
                  x={cx - barWidth / 2}
                  y={Math.min(y(end), y(start))}
                  width={barWidth}
                  height={Math.max(1, Math.abs(y(end) - y(start)))}
                  rx={3}
                  data-negative={end < start || undefined}
                  data-active={inspection.active?.index === row.index || undefined}
                />
              ),
          )}
        {mode === "combined" && (
          <path d={comparisonPath} className="limo-chart-line limo-chart-comparison" aria-hidden="true" />
        )}
        {points.map(({ row, cx, start, end, comparison }) => (
          <g
            key={renderKey(row)}
            {...markProps(row, formatValue, onSelect, inspection, mode === "combined")}
          >
            {isLine || mode === "scatter" ? (
              <circle cx={cx} cy={y(end)} r={5} className="limo-chart-dot" />
            ) : mode !== "combined" ? (
              <rect
                x={cx - barWidth / 2}
                y={Math.min(y(end), y(start))}
                width={barWidth}
                height={Math.max(1, Math.abs(y(end) - y(start)))}
                rx={3}
                className="limo-chart-bar"
                data-negative={end < start || undefined}
              />
            ) : (
              !Number.isFinite(row.datum.value) && (
                <path className="limo-chart-gap" d={`M${cx - 5} ${baseline}h10`} />
              )
            )}
            {ticks && (
              <text
                x={cx}
                y={HEIGHT + 5}
                className="limo-chart-tick"
                textAnchor="middle"
                aria-hidden="true"
              >
                {row.datum.tick}
              </text>
            )}
            {mode === "combined" && (
              <rect
                x={cx - step / 2}
                y={PAD}
                width={step}
                height={DIAMETER + (ticks ? 24 : 0)}
                fill="transparent"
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
export function CombinedChart<T extends CombinedChartDatum>(props: ChartProps<T>) {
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
  labels,
  data,
  className,
  formatValue: providedFormat,
  onSelect,
  mode,
}: ChartProps & { mode: "donut" | "radial" | "radar" | "funnel" }) {
  const rows = chartRows(data, true)
  const inspection = useInspection(rows)
  const copy = messages[inspection.locale]
  const formatValue = observationFormat(inspection.locale, providedFormat, labels?.missing)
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
    <ChartFigure
      labels={labels}
      inspection={inspection}
      share={mode === "donut" ? ({ datum }) => datum.value! / max / total : undefined}
      label={label}
      rows={rows}
      format={formatValue}
      className={className}
    >
      <svg viewBox="0 0 320 156" role="group" aria-label={labels?.plot?.(label) ?? copy.plot(label)}>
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
            <g
              key={renderKey(row)}
              {...markProps(row, formatValue, onSelect, inspection)}
              data-palette={i % 4}
            >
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
  labels,
  regions,
  viewBox,
  className,
  formatValue: providedFormat,
  onSelect,
}: RegionMapProps) {
  const rows = chartRows(regions)
  const inspection = useInspection(rows)
  const copy = messages[inspection.locale]
  const formatValue = observationFormat(inspection.locale, providedFormat, labels?.missing)
  return (
    <ChartFigure
      labels={labels}
      inspection={inspection}
      label={label}
      rows={rows}
      format={formatValue}
      className={className}
    >
      <svg viewBox={viewBox} role="group" aria-label={labels?.plot?.(label) ?? copy.map(label)}>
        {rows.map((row, index) => (
          <g
            key={renderKey(row)}
            {...markProps(row, formatValue, onSelect, inspection)}
            data-palette={index % 4}
          >
            <path className="limo-chart-region" d={row.datum.path} />
          </g>
        ))}
      </svg>
    </ChartFigure>
  )
}
