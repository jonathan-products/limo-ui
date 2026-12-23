import { useEffect, useMemo, useRef, useState } from "react"
import { Button, Dialog, Drawer } from "@limo-ui/react"
import { AudioLines, ChevronRight, CircleHelp, Database, Menu, SearchX } from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import { analyze, initial, type Query } from "./engine"
import { copy } from "./copy"
import {
  compare,
  defaults,
  filters,
  nameOf,
  range,
  samples,
  snapshot,
  type Settings,
  type View,
} from "./insights"
import { SaveView, Sidebar } from "./Views"
import { Filters } from "./Filters"
import { Funnel } from "./Funnel"
import { People, type Selection } from "./People"
import { Retention } from "./Retention"
import "./inlet.css"

function useReport(locale: Locale) {
  const [s, set] = useState<Settings>(defaults)
  const [views, store] = useState<View[]>(samples)
  const nextId = useRef(samples.length + 1)
  const [saved, announce] = useState<View | null>(null)
  useEffect(() => {
    if (!saved) return
    const timer = window.setTimeout(() => announce(null), 3600)
    return () => window.clearTimeout(timer)
  }, [saved])
  const [nav, openNav] = useState(false)
  const [selection, show] = useState<Selection | null>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const dates = useRef<HTMLButtonElement>(null)
  const devices = useRef<HTMLButtonElement>(null)
  const toggleFilters = useRef<HTMLButtonElement>(null)
  function resetFilters() {
    filter(initial)
    const target = devices.current?.getClientRects().length ? devices.current : toggleFilters.current
    target?.focus()
  }
  const origin = useRef<HTMLElement | null>(null)
  const update = (patch: Partial<Settings>) => set((old) => ({ ...old, ...patch }))
  const filter = (patch: Partial<Query>) => set((old) => ({ ...old, query: { ...old.query, ...patch } }))
  const navigate = (patch: Partial<Settings>) => {
    update(patch)
    openNav(false)
    if (scroll.current) scroll.current.scrollTop = 0
  }
  const inspect = (ids: string[], title: string, trigger: HTMLButtonElement) => {
    origin.current = trigger
    show({ ids, title })
  }
  const t = copy[locale]
  const current = useMemo(() => analyze(s.query), [s.query])
  const other = useMemo(() => compare(s, s.reference), [s.query, s.mode, s.reference])
  const baseline = useMemo(() => (other ? analyze(other) : null), [other])
  const label = s.reference ? nameOf(s.reference, t) : s.mode === "previous-period" ? t.period : t.year
  const pin = (v: View) => navigate({ reference: snapshot(v) })
  return {
    locale,
    t,
    s,
    views,
    store,
    nextId,
    saved,
    announce,
    nav,
    openNav,
    scroll,
    dates,
    devices,
    toggleFilters,
    resetFilters,
    origin,
    selection,
    show,
    update,
    filter,
    navigate,
    inspect,
    current,
    other,
    baseline,
    label,
    pin,
  }
}
export type Lab = ReturnType<typeof useReport>
function Head({ lab }: { lab: Lab }) {
  const { t, s, nav, openNav } = lab
  return (
    <header className="it-head">
      <Drawer
        className="it-nav-drawer it-overlay"
        side="left"
        open={nav}
        onOpenChange={openNav}
        title={t.navigation}
        trigger={
          <button className="it-nav-trigger" aria-label={t.open}>
            <Menu size={18} />
          </button>
        }
      >
        <Sidebar lab={lab} />
      </Drawer>
      <div className="it-brand">
        <span>
          <AudioLines size={20} />
        </span>
        Inlet
      </div>
      <div className="it-breadcrumb">
        {t.workspace}
        <ChevronRight size={14} />
        {t.insights}
        <ChevronRight size={14} />
        <strong>{t[s.tab]}</strong>
      </div>
      <span className="it-fixture">
        <Database size={14} />
        {t.fixture}
      </span>
      <Dialog
        title={t.about}
        description={t.brand}
        className="it-overlay"
        trigger={
          <button aria-label={t.about} className="it-help">
            <CircleHelp size={17} />
          </button>
        }
      >
        {[t.rules, t.rules2, t.rules3, t.updated].map((text) => (
          <p key={text}>{text}</p>
        ))}
      </Dialog>
    </header>
  )
}
function Comparison({ lab }: { lab: Lab }) {
  const { t, s, other, baseline, locale, update, label } = lab
  if (!other) return null
  return (
    <div className="it-reference">
      <span className="it-marker" />
      <strong>{label}</strong>
      <span>{range(other, locale)}</span>
      {s.reference && <span>{filters(other, t)}</span>}
      {!baseline?.counts[0] && <span>{t.noBase}</span>}
      <button
        onClick={() => {
          update({ reference: null, mode: "off" })
          lab.dates.current?.focus()
        }}
        aria-label={t.unpin}
        title={t.unpin}
      >
        ×
      </button>
    </div>
  )
}
function Report({ lab }: { lab: Lab }) {
  const { t, s, current, baseline, label, locale, inspect, resetFilters } = lab
  if (!current.counts[0])
    return (
      <div className="it-empty" role="status">
        <SearchX size={29} />
        <h3>{t.noData}</h3>
        <p>{t.empty}</p>
        <Button variant="secondary" onClick={resetFilters}>
          {t.reset}
        </Button>
      </div>
    )
  return (
    <div className="it-analysis">
      {s.tab === "activation" ? (
        <Funnel lab={lab} />
      ) : (
        <Retention
          locale={locale}
          current={current}
          baseline={baseline}
          comparisonLabel={label}
          inspect={inspect}
          value={s.cohort}
          onChange={(cohort) => lab.update({ cohort })}
        />
      )}
    </div>
  )
}
export function PostHogCase({ locale }: { locale?: Locale } = {}) {
  const site = useLocale()
  const lab = useReport(locale ?? site.locale)
  const { t, s, scroll } = lab
  return (
    <div className="it-app" lang={lab.locale}>
      <Head lab={lab} />
      <div className="it-work">
        <aside className="it-sidebar">
          <Sidebar lab={lab} />
        </aside>
        <div ref={scroll} className="it-scroll">
          <div className="it-main">
            <div className="it-title">
              <h2>{s.tab === "activation" ? t.subject : t.returning}</h2>
              <SaveView lab={lab} />
            </div>
            <div className="it-mobile-tabs">
              {(["activation", "retention"] as const).map((tab) => (
                <button key={tab} aria-pressed={s.tab === tab} onClick={() => lab.navigate({ tab })}>
                  {t[tab]}
                </button>
              ))}
            </div>
            <Filters lab={lab} />
            <Comparison lab={lab} />
            <Report lab={lab} />
            <footer>
              {t.brand} · {t.updated}
            </footer>
          </div>
        </div>
      </div>
      <div role="status" className="it-notice">
        {lab.saved && lab.views.includes(lab.saved) && (
          <span>
            {t.confirmed} · {lab.saved.name}
          </span>
        )}
      </div>
      <People lab={lab} />
    </div>
  )
}
