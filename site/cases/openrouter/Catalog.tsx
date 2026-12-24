import { AdaptiveHeight, Button, CostBreakdown, Dialog, Input, SearchField, Select } from "@limo-ui/react"
import {
  Aperture,
  ArrowDownUp,
  Atom,
  Boxes,
  Check,
  ChevronRight,
  Cloud,
  Feather,
  Image,
  Braces,
  Orbit,
  Plus,
  SearchX,
  Triangle,
  Wrench,
} from "lucide-react"
import { abilities, flip, matching, presets, profile, type Preset, type Sort } from "./control"
import { excluded, money, price, type Model, type ModelId } from "./engine"
import type { Lab } from "./OpenRouterCase"

const marks = { slate: Boxes, swift: Feather, prism: Triangle, nova: Aperture, cove: Cloud, orbit: Orbit }
export function Mark({ id }: { id: ModelId }) {
  const Icon = marks[id]
  return (
    <span className="br-mark" data-icon={id}>
      <Icon aria-hidden size={19} strokeWidth={2.1} />
    </span>
  )
}
const sorts: Sort[] = ["default", "estimate", "latency", "size"]
function Sample({ lab }: { lab: Lab }) {
  const { t, config, changeTokens, busy } = lab
  const preset = presets.find((key) => {
    const sample = profile(config, key)
    return (
      sample.input === config.input &&
      sample.output === config.output &&
      sample.required.length === config.required.length &&
      sample.required.every((a) => config.required.includes(a))
    )
  })
  return (
    <div className="br-sample">
      <div>
        <span>{t.example}</span>
        <Select
          aria-label={t.example}
          disabled={busy}
          value={preset ?? null}
          placeholder={t.customSample}
          options={presets.map((value) => ({ value, label: t[value] }))}
          onValueChange={(key) => lab.replace(profile(config, key as Preset))}
        />
      </div>
      {(["input", "output"] as const).map((key) => (
        <label key={key}>
          <span>{t[key === "input" ? "inputLabel" : "outputLabel"]}</span>
          <Input
            disabled={busy}
            inputMode="numeric"
            value={lab[key]}
            onValueChange={(text) => changeTokens(key, text)}
            aria-invalid={!config[key]}
          />
        </label>
      ))}
      {!lab.valid && <p role="alert">{t.invalid}</p>}
    </div>
  )
}
function Filters({ lab }: { lab: Lab }) {
  const { t, config, busy, query, setQuery, sort, setSort, update } = lab
  const icons = { vision: Image, json: Braces, tools: Wrench, reason: Atom }
  return (
    <>
      <div className="br-search">
        <SearchField
          size="sm"
          aria-label={t.query}
          value={query}
          onValueChange={setQuery}
          clearLabel={t.clear}
          placeholder={t.find}
        />
        <Select
          size="sm"
          aria-label={t.sortLabel}
          options={sorts.map((value) => ({
            value,
            label: (
              <>
                <ArrowDownUp size={13} /> {t[value]}
              </>
            ),
          }))}
          value={sort}
          onValueChange={(s) => setSort(s as Sort)}
        />
      </div>
      <div className="br-filters" role="group" aria-label={t.ability}>
        <span>{t.ability}</span>
        {abilities.map((a) => {
          const Icon = icons[a]
          return (
            <button
              key={a}
              disabled={busy}
              aria-pressed={config.required.includes(a)}
              onClick={() => update({ required: flip(config.required, a) })}
            >
              <Icon size={14} />
              {t[a]}
            </button>
          )
        })}
      </div>
    </>
  )
}
const rate = (n: number) => "$" + n.toFixed(2)
function Details({ lab, m }: { lab: Lab; m: Model }) {
  const { t, config, valid } = lab
  return (
    <Dialog
      className="br-modal"
      title={m.name}
      description={m.provider + " · " + m.abilities.map((a) => t[a]).join(" / ")}
      trigger={
        <button className="br-name">
          <span className="limo-visually-hidden">{t.details} </span>
          <Mark id={m.id} />
          <span>
            <strong>
              {m.name}
              <ChevronRight size={13} />
            </strong>{" "}
            <small>{m.provider}</small>
          </span>
        </button>
      }
    >
      <p>
        {t.context} · {m.context.toLocaleString(lab.locale)} {t.tokens}　{t.delay} · {m.latency} ms
      </p>
      <p>
        {t.priceInfo} · {rate(m.input)} / {rate(m.output)}
      </p>
      {valid ? (
        <>
          <CostBreakdown
            format={money}
            label={t.compare}
            costs={(["input", "output"] as const).map((key) => ({
              id: key,
              label: t[key] + " × " + config[key].toLocaleString(lab.locale),
              amount: price(m.id, { ...config, [key === "input" ? "output" : "input"]: 0 }),
            }))}
          />
          <strong>
            {t.quotation} · {money(price(m.id, config))}
          </strong>
        </>
      ) : (
        <p>{t.badInput}</p>
      )}
      <p>{t.explain}</p>
    </Dialog>
  )
}
function Row({ lab, m }: { lab: Lab; m: Model }) {
  const { t, config, busy, update, valid } = lab
  const on = config.queue.includes(m.id)
  const reason = valid && excluded(m.id, config, lab.spent)
  const action = (on ? t.remove : t.add) + " " + m.name
  return (
    <li className="br-row">
      <Details lab={lab} m={m} />
      <span>
        <small>{t.context} </small>
        {m.context / 1024}K
      </span>
      <span>
        <small>{t.input} </small>
        {rate(m.input)}
      </span>
      <span>
        <small>{t.output} </small>
        {rate(m.output)}
      </span>
      <span>
        <small>{t.delay} </small>
        {m.latency} ms
      </span>
      <strong data-warning={!!reason}>
        <small>{reason === "budget" ? t.ceiling : t.total}</small>
        {!valid ? "—" : reason === "context" ? t.badSize : money(price(m.id, config))}
      </strong>
      <button
        className="br-toggle"
        disabled={busy}
        title={action}
        aria-label={action}
        data-in={on}
        onClick={() => update({ queue: flip(config.queue, m.id) })}
      >
        {on ? <Check size={16} /> : <Plus size={16} />}
      </button>
    </li>
  )
}
export function Catalog({ lab }: { lab: Lab }) {
  const { t, config, query, sort } = lab
  const matches = matching(config, query, sort)
  return (
    <section className="br-catalog" aria-label={t.catalog}>
      <Sample lab={lab} />
      <div className="br-catalog-title">
        <h3>
          {t.catalog} <span>{matches.length}</span>
        </h3>
        <small>{t.unit}</small>
      </div>
      <Filters lab={lab} />
      <AdaptiveHeight>
        {matches.length ? (
          <>
            <div className="br-row br-columns" aria-hidden="true">
              {(["model", "context", "input", "output", "delay", "total"] as const).map((k) => (
                <span key={k}>{t[k]}</span>
              ))}
            </div>
            <ul className="br-list">
              {matches.map((m) => (
                <Row lab={lab} key={m.id} m={m} />
              ))}
            </ul>
          </>
        ) : (
          <div className="br-empty">
            <SearchX size={25} />
            <h3>{t.noModels}</h3>
            <p>{t.empty}</p>
            <Button
              disabled={lab.busy}
              variant="secondary"
              onClick={() => {
                lab.setQuery("")
                lab.update({ required: [] })
              }}
            >
              {t.reset}
            </Button>
          </div>
        )}
      </AdaptiveHeight>
    </section>
  )
}
