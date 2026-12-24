import { useId, useState } from "react"
import { Button } from "@limo-ui/react"
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  Download,
  ListFilter,
  Orbit,
  ShoppingBag,
  Users,
  Wallet,
} from "lucide-react"
import { useV0 } from "./locale"
import type { Design } from "./model"
import "./dashboard.css"

const icons = { Revenue: Wallet, Orders: ShoppingBag, Visits: Users }
type Metric = keyof typeof icons
const metrics = Object.keys(icons) as Metric[]

// Fictional daily sales, Aug 2 through Sep 30. Each range compares adjacent periods.
const sales = [
  790, 940, 1310, 1018, 1130, 1550, 1304, 1500, 880, 1125, 1240, 1732, 1300, 1820, 1650, 1358, 1513, 1762,
  1494, 2064, 1510, 1430, 1820, 1470, 1250, 1950, 1850, 2090, 1990, 1523, 950, 1008, 1448, 1290, 1590, 1498,
  1226, 1790, 2074, 1558, 1680, 1524, 1968, 2304, 1895, 1804, 1408, 1656, 2224, 1834, 1950, 2508, 2310,
  1842, 2022, 1922, 2230, 2678, 2370, 2764,
].map((Revenue, i) => ({
  date: i < 30 ? "Aug " + (i + 2) : "Sep " + (i - 29),
  Revenue,
  Orders: Math.round(Revenue / (43 + (i % 6) * 4)),
  Visits: Math.round(Revenue / 2 + ((i * 187) % 460)),
}))
type Rows = typeof sales

function amount(value: number, metric: Metric) {
  return (metric === "Revenue" ? "$" : "") + value.toLocaleString("en-US")
}

function download(rows: Rows) {
  const csv = ["Date,Revenue USD,Orders,Visits", ...rows.map((row) => Object.values(row).join(","))].join(
    "\r\n",
  )
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = "northstar-" + rows.length + "-days.csv"
  link.click()
  URL.revokeObjectURL(url)
}

// A horizontal tangent at each observation prevents overshooting the measured values.
function curve(values: number[], max: number, min = 0) {
  const step = 900 / (values.length - 1)
  const y = (v: number) => (200 * (max - v)) / (max - min)
  return values
    .map((v, i) => {
      const mid = step * (i - 0.5)
      return i ? `C${mid} ${y(values[i - 1])} ${mid} ${y(v)} ${step * i} ${y(v)}` : "M0 " + y(v)
    })
    .join(" ")
}

function MetricCard({
  name,
  current,
  previous,
  active,
  select,
}: {
  name: Metric
  current: Rows
  previous: Rows
  active: boolean
  select: () => void
}) {
  const { t } = useV0()
  const Icon = icons[name]
  const total = (rows: Rows) => rows.reduce((sum, row) => sum + row[name], 0)
  const change = (total(current) / total(previous) - 1) * 100
  const Arrow = change < 0 ? ArrowDownRight : ArrowUpRight
  const values = current.map((row) => row[name])
  return (
    <button type="button" className="ns-metric" aria-pressed={active} onClick={select}>
      <span>
        <Icon size={15} />
        {t(name)} {active && <Check className="ns-active" size={13} strokeWidth={2.5} />}
      </span>
      <span>
        <strong>{amount(total(current), name)} </strong>
        <small data-down={change < 0}>
          <Arrow size={13} />
          {change.toFixed(1)}%
        </small>
      </span>
      <svg aria-hidden="true" viewBox="0 0 900 200" preserveAspectRatio="none">
        <path d={curve(values, Math.max(...values), Math.min(...values))} />
      </svg>
    </button>
  )
}

function Plot({
  metric,
  current,
  previous,
  chart,
}: {
  metric: Metric
  current: Rows
  previous: Rows
  chart: Design["chart"]
}) {
  const { t, date, locale } = useV0()
  const [compare, setCompare] = useState(true)
  const [selected, setSelected] = useState(current.length - 1)
  const [hovered, setHovered] = useState<number>()
  const index = hovered ?? selected
  const [visible, show] = useState(false)
  const values = current.map((row) => row[metric])
  const prior = previous.map((row) => row[metric])
  const unit = metric === "Orders" ? 5 : 100
  const max = 4 * unit * Math.ceil(Math.max(...values, ...prior) / (4 * unit))
  const gradient = useId()
  const bars = chart === "bars"
  const priorPath = curve(prior, max)
  const inset = bars ? 50 / values.length : 0
  const position = (i: number) => inset + (i * (100 - 2 * inset)) / (values.length - 1)
  const x = position(index)
  const describe = (i: number) => date(current[i].date) + " · " + amount(values[i], metric)
  const comparison = (i: number) => date(previous[i].date) + " · " + amount(prior[i], metric)
  function dismiss() {
    show(false)
    setHovered(undefined)
  }
  const ticks = [0, 1, 2, 3, 4].map((t) => Math.round((t * (values.length - 1)) / 4))
  return (
    <div className="ns-trend">
      <div className="ns-toolbar">
        <h4>
          {t(metric)} {t("trend")}
        </h4>
        <button type="button" aria-pressed={compare} onClick={() => setCompare(!compare)}>
          <svg width="20" height="8" viewBox="0 0 20 8" aria-hidden="true">
            <path className="ns-prior" d="M1 4H19" />
          </svg>
          {t("Previous period")}
        </button>
      </div>
      <div className="ns-chart" dir="ltr">
        <div className="ns-axis">
          {[4, 3, 2, 1, 0].map((tick) => (
            <span key={tick}>{amount((max * tick) / 4, metric)}</span>
          ))}
        </div>
        <div className="ns-plot">
          <svg aria-hidden="true" viewBox="0 0 900 200" preserveAspectRatio="none">
            <defs>
              <linearGradient id={gradient} x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".28" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".015" />
              </linearGradient>
            </defs>
            {bars ? (
              values.map((v, i) => (
                <rect
                  key={i}
                  rx="3"
                  x={((i + 0.15) * 900) / values.length}
                  y={200 - (v * 200) / max}
                  width={630 / values.length}
                  height={(v * 200) / max}
                  fill="currentColor"
                />
              ))
            ) : (
              <path fill={`url(#${gradient})`} d={curve(values, max) + " L900 200 H0 Z"} />
            )}
            {compare && (
              <g transform={`translate(${inset * 9} 0) scale(${1 - inset / 50} 1)`}>
                {bars && <path className="ns-prior-halo" d={priorPath} />}
                <path className="ns-prior" d={priorPath} />
              </g>
            )}
            {!bars && <path className="ns-line" d={curve(values, max)} />}
          </svg>
          <div className="ns-labels">
            {ticks.map((i) => (
              <span key={i} style={{ left: position(i) + "%" }}>
                {date(current[i].date)}
              </span>
            ))}
          </div>
          <input
            aria-label={locale === "zh-CN" ? "查看每日" + t(metric) : "Inspect daily " + metric}
            type="range"
            min={0}
            max={values.length - 1}
            value={selected}
            aria-valuetext={
              describe(selected) +
              (compare ? (locale === "zh-CN" ? "，对比 " : ", compared to ") + comparison(selected) : "")
            }
            onChange={(e) => {
              setSelected(+e.target.value)
              setHovered(undefined)
              show(true)
            }}
            onFocus={() => show(true)}
            onBlur={dismiss}
            onKeyDown={(e) => {
              if (e.key === "Escape") dismiss()
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse" || e.buttons) return
              const r = e.currentTarget.getBoundingClientRect()
              const fraction = (e.clientX - r.left) / (r.width || 1)
              const hit = bars
                ? Math.floor(fraction * values.length)
                : Math.round(fraction * (values.length - 1))
              setHovered(Math.max(0, Math.min(values.length - 1, hit)))
            }}
            onPointerDown={() => {
              setHovered(undefined)
              show(true)
            }}
            onPointerLeave={() => setHovered(undefined)}
          />
          {(visible || hovered !== undefined) && (
            <div className="ns-guide" style={{ left: x + "%" }}>
              <i style={{ top: 100 - (values[index] * 100) / max + "%" }} />
              <span
                role="tooltip"
                data-low={values[index] > max * 0.55}
                data-side={x > 50 ? "left" : "right"}
              >
                {describe(index)}
                {compare && <small>{comparison(index)}</small>}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const orders = [
  ["NS-1084", "Mina Lee", "Studio tote", "Paid", 84],
  ["NS-1083", "Elliott Dean", "Travel case", "Pending", 128],
  ["NS-1082", "Eden Bell", "Canvas sling", "Paid", 92],
  ["NS-1081", "Bo Rivers", "Field pouch", "Refunded", 48],
  ["NS-1080", "Arlo Park", "Daypack", "Paid", 169],
] as const

function Orders() {
  const { t, display } = useV0()
  const [filter, setFilter] = useState("All statuses")
  return (
    <div className="ns-orders">
      <div className="ns-toolbar">
        <h4>{t("Recent orders")}</h4>
        <label className="ns-control">
          <ListFilter size={14} />
          <select
            aria-label={t("Filter orders")}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["All statuses", "Paid", "Pending", "Refunded"].map((s) => (
              <option key={s} value={s}>
                {display(s)}
              </option>
            ))}
          </select>
          <ChevronDown size={13} />
        </label>
      </div>
      <table aria-label={t("Recent orders")}>
        <thead>
          <tr>
            {["Order", "Customer", "Product", "Status", "Amount"].map((title) => (
              <th key={title}>{display(title)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders
            .filter((order) => filter === "All statuses" || order[3] === filter)
            .map(([id, name, product, status, value]) => (
              <tr key={id}>
                <td>
                  #{id}
                  <small className="ns-details">
                    <span>{name} · </span>
                    {display(product)}
                  </small>
                </td>
                <td>{name}</td>
                <td>{display(product)}</td>
                <td>
                  <span className="ns-state" data-status={status}>
                    {display(status)}
                  </span>
                </td>
                <td>${value}.00</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}

export function Dashboard({ design }: { design: Design }) {
  return <Report key={design.days} design={design} />
}

function Report({ design }: { design: Design }) {
  const { t, display, locale } = useV0()
  const [period, setPeriod] = useState<number>(design.days)
  const [metric, select] = useState<Metric>("Revenue")
  const current = sales.slice(-period)
  const previous = sales.slice(-period * 2, -period)
  return (
    <section
      className="ns-dashboard"
      data-accent={design.accent}
      data-compact={design.compact}
      aria-label={t("Northstar store")}
    >
      <div className="ns-content">
        <div className="ns-toolbar ns-header">
          <div>
            <div className="ns-brand">
              <Orbit size={16} />
              Northstar
            </div>
            <h3>{display(design.title)}</h3>
          </div>
          <div className="ns-actions">
            <label className="ns-control">
              <CalendarDays size={15} />
              <select
                aria-label={t("Reporting period")}
                value={period}
                onChange={(e) => setPeriod(+e.target.value)}
              >
                {[7, 14, 30].map((n) => (
                  <option key={n} value={n}>
                    {locale === "zh-CN" ? `过去 ${n} 天` : `Last ${n} days`}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
            <Button
              variant="primary"
              size="sm"
              aria-label={t("Export CSV")}
              onClick={() => download(current)}
            >
              <Download size={14} />
              {t("Export CSV")}
            </Button>
          </div>
        </div>
        <div className="ns-metrics">
          {metrics.map((name) => (
            <MetricCard
              key={name}
              name={name}
              current={current}
              previous={previous}
              active={metric === name}
              select={() => select(name)}
            />
          ))}
        </div>
        <Plot key={period} metric={metric} current={current} previous={previous} chart={design.chart} />
        {design.orders && <Orders />}
      </div>
    </section>
  )
}
