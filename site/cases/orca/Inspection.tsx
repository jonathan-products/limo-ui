import { AdaptiveHeight, Button, DiffViewer, FileTree, Input, Segmented, Switch } from "@limo-ui/react"
import { ArrowRight, Bike, FileDiff, Globe, Minus, Plus, Waves } from "lucide-react"
import { useState } from "react"
import { ticketCopy, type TicketCopy } from "./ticketCopy"
import "./inspection.css"

type Kind = "fare" | "route" | "boarding"
export type Sample = { version: string; passengers: number; bike: boolean; minutes: number; query: string }
export const initialSample: Sample = {
  version: "patch",
  passengers: 1,
  bike: true,
  minutes: 65,
  query: "pine",
}
type SampleProps = {
  copy: TicketCopy
  updated: boolean
  sample: Sample
  edit: (changes: Partial<Sample>) => void
}
type InspectionProps = {
  locale?: keyof typeof ticketCopy
  sample?: Sample
  onSample?: (sample: Sample) => void
  kind: Kind
  file: number
  onFile: (index: number) => void
  applied: boolean
  view: "diff" | "preview"
}

// Text fixtures only. The preview below computes its own sample values.
function patch(
  kind: Kind,
  signature: string,
  before: string,
  after: string,
  example: string,
  extra: string,
) {
  const edit = (body: string) => `export function ${signature} {\n${body}\n}`
  const test = `import { ${kind} } from "../src/${kind}"\n\n${example}`
  return [
    { path: "src/" + kind + ".ts", before: edit(before), after: edit(after) },
    { path: "tests/" + kind + ".test.ts", before: test, after: test + "\n\n" + extra },
  ]
}

export const patches = {
  fare: patch(
    "fare",
    "fare(people: number, bike: boolean)",
    "  return people * 18",
    "  const supplement = bike ? 4 : 0\n  return people * 18 + supplement",
    'it("charges per person", () => {\n  expect(fare(2, false)).toBe(36)\n})',
    'it("adds a single bike", () => {\n  expect(fare(1, true)).toBe(22)\n})',
  ),
  route: patch(
    "route",
    "route(ports: string[], query: string)",
    "  return ports",
    "  const term = query.trim().toLowerCase()\n  return ports.filter(port =>\n    port.toLowerCase().includes(term)\n  )",
    'it("keeps all ports", () => {\n  expect(route(["Bay"], "")).toEqual(["Bay"])\n})',
    'it("matches part of a port", () => {\n  const ports = ["Pine Cove", "Bay"]\n  expect(route(ports, " pine ")).toEqual(["Pine Cove"])\n})',
  ),
  boarding: patch(
    "boarding",
    "boarding(minutes: number)",
    '  return minutes + "m"',
    '  if (minutes < 60) return minutes + "m"\n  const hours = Math.floor(minutes / 60)\n  const rest = String(minutes % 60)\n  return hours + "h " + rest.padStart(2, "0") + "m"',
    'it("keeps short waits", () => {\n  expect(boarding(5)).toBe("5m")\n})',
    'it("pads remaining minutes", () => {\n  expect(boarding(65)).toBe("1h 05m")\n})',
  ),
}

type PanelProps = InspectionProps & { copy: TicketCopy }
function Changes({ kind, file, onFile, applied, copy }: PanelProps) {
  if (!applied) {
    return (
      <div className="oc-no-changes" role="status">
        <FileDiff size={24} />
        <strong>{copy.noChanges}</strong>
        <span>{copy.patchHint}</span>
      </div>
    )
  }
  const files = patches[kind]
  const current = files[file] ?? files[0]
  return (
    <div className="oc-patch">
      <strong>{copy.changedCount(files.length)}</strong>
      <FileTree
        label={copy.changedFiles}
        typeLabels={{ file: copy.file }}
        entries={files.map(({ path }) => ({ id: path, name: path, kind: "file" }))}
        selectedId={current.path}
        onSelectedChange={(id) => onFile(files.findIndex((item) => item.path === id))}
      />
      <div dir="ltr">
        <DiffViewer
          label={copy.changesIn(current.path)}
          emptyMessage={copy.noLines}
          before={current.before}
          after={current.after}
        />
      </div>
    </div>
  )
}

function Coast() {
  return (
    <svg className="oc-coast" viewBox="0 0 360 124" aria-hidden="true">
      <rect width="360" height="124" fill="#f5e4c3" />
      <circle cx="246" cy="55" r="31" fill="#f17c48" />
      <path fill="#bfccc0" d="M0 15 45 24 93 55 117 45 134 50 184 76 212 67 248 75 325 41 360 30V109H0Z" />
      <path fill="#80aba4" d="m0 34 32-4 55 25 26 1 39 15 17 9 65-2 62-20 16 2 48-20v50H0Z" />
      <path fill="#367772" d="m0 42 55 14 36 19 52 8 74 4 48-9 32-10 20 2 43-9v36H0Z" />
      <path fill="#123e46" d="M0 60 22 64 42 75 68 79 89 91H0ZM253 91l13-9 46-6 48-11v26Z" />
      <path fill="#2b9192" d="M0 89h360v35H0z" />
      <path fill="#123e46" d="M0 99l104-3 13 4-117 4Zm360 2-89-4-17 3 106 6ZM289 53v-6l5-4 5 4v6Z" />
      <path fill="#fff7de" d="M290 53h8l3 26h-14Z" />
      <path fill="#db5730" d="M289 59h10l1 6h-12Z" />
      <path
        stroke="#fff7de"
        d="M292 49h4M226 94h31m-41 4h33m-21 4h39m-57 4h28m-6 5h28m-101 6h71M50 111h38m82-3h19"
      />
      <path
        stroke="#173f44"
        strokeWidth="1.8"
        fill="none"
        d="M130 23q6 0 9 5 2-6 9-7m-35 14q4-2 7 3 2-5 7-5m35-16q5 0 7 4 3-5 8-5"
      />
      <path stroke="#faedd4" strokeWidth="3" d="m50 107 106-5" />
      <path fill="#11343d" d="M104 90h105l-12 13h-79Z" />
      <path fill="#fef7df" d="M115 90V77h24V63h45l6 14h7l4 13Z" />
      <path fill="#e46032" d="M121 77V65h10v12Zm15-11v-5h53v5ZM107 93h99l-3 3h-93Z" />
      <path stroke="#123e46" strokeWidth="5" strokeDasharray="6 3" d="M121 83h72m-48-11h39" />
      <path stroke="#123e46" strokeWidth="2" d="M162 61V46m-7 6h14" />
    </svg>
  )
}

function Sailing({ copy }: { copy: TicketCopy }) {
  return (
    <div className="oc-sailing">
      <span>
        Stone Pier<strong>09:10</strong>
      </span>
      <span>
        {copy.sailing}
        <ArrowRight size={19} />
      </span>
      <span>
        Pine Cove<strong>09:55</strong>
      </span>
    </div>
  )
}

function Fare({ updated, sample, edit, copy }: SampleProps) {
  const { passengers: people, bike } = sample
  const total = 18 * people + (bike && updated ? 4 : 0)
  return (
    <>
      <Sailing copy={copy} />
      <div className="oc-ticket-row">
        <span>
          {copy.passengers}
          <small>{copy.price}</small>
        </span>
        <div className="oc-stepper">
          <Button
            variant="secondary"
            iconOnly
            disabled={people === 1}
            aria-label={copy.fewer}
            onClick={() => edit({ passengers: people - 1 })}
          >
            <Minus size={15} />
          </Button>
          <output aria-label={copy.passengers}>{people}</output>
          <Button
            variant="secondary"
            iconOnly
            disabled={people === 6}
            aria-label={copy.more}
            onClick={() => edit({ passengers: people + 1 })}
          >
            <Plus size={15} />
          </Button>
        </div>
      </div>
      <div className="oc-ticket-row">
        <span>
          <Bike size={17} /> {copy.bike} <small>+$4</small>
        </span>
        <Switch aria-label={copy.bike} checked={bike} onCheckedChange={(bike) => edit({ bike })} />
      </div>
      <div className="oc-ticket-row oc-ticket-total">
        {copy.total}
        <output aria-label={copy.total}>${total}.00</output>
      </div>
    </>
  )
}

const ports = ["Pine Cove", "Alder Point", "West Quay"]

function Route({ updated, sample, edit, copy }: SampleProps) {
  const { query } = sample
  const results = ports.filter(
    (port) => !updated || port.toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <>
      <label className="oc-port-search">
        {copy.search}
        <Input
          type="search"
          value={query}
          maxLength={40}
          onChange={(e) => edit({ query: e.target.value })}
        />
      </label>
      <AdaptiveHeight>
        <ul aria-live="polite">
          {results.map((port) => (
            <li key={port}>
              Stone Pier <ArrowRight size={16} /> {port}
            </li>
          ))}
        </ul>
        {!results.length && <p role="status">{copy.noPorts}</p>}
      </AdaptiveHeight>
    </>
  )
}

function Boarding({ updated, sample, edit, copy }: SampleProps) {
  const { minutes } = sample
  const formatted =
    updated && minutes >= 60
      ? Math.floor(minutes / 60) + copy.hours + String(minutes % 60).padStart(2, "0") + copy.minutes
      : minutes + copy.minutes
  return (
    <>
      <Sailing copy={copy} />
      <div className="oc-ticket-row oc-ticket-total">
        {copy.boardsIn}
        <output aria-label={copy.boardsIn}>{formatted}</output>
      </div>
      <label className="oc-boarding">
        {copy.minutesToBoard}
        <input
          type="range"
          aria-valuetext={copy.remaining(minutes)}
          min={1}
          max={180}
          value={minutes}
          onChange={(e) => edit({ minutes: e.target.valueAsNumber })}
        />
      </label>
    </>
  )
}

const samples = { fare: Fare, route: Route, boarding: Boarding }
function Ticket({ kind, applied, sample: controlled, onSample, copy }: PanelProps) {
  const versions = [
    { value: "base", label: copy.base },
    { value: "patch", label: copy.patch },
  ]
  const [local, setLocal] = useState(initialSample)
  const sample = controlled ?? local
  const Example = samples[kind]
  function edit(changes: Partial<Sample>) {
    const next = { ...sample, ...changes }
    if (!controlled) setLocal(next)
    onSample?.(next)
  }
  return (
    <>
      <div className="oc-preview-bar">
        <span>
          <Globe size={14} /> /{kind}
        </span>
        {applied ? (
          <Segmented
            aria-label={copy.previewVersion}
            value={sample.version}
            options={versions}
            onValueChange={(version) => edit({ version })}
          />
        ) : (
          <span>{copy.baseOnly}</span>
        )}
      </div>
      <div className="oc-ticket">
        <div className="oc-ticket-brand">
          <Waves size={22} />
          <strong>Harbor</strong>
          <span>{copy.date}</span>
        </div>
        <Coast />
        <div className="oc-ticket-body">
          <Example
            copy={copy}
            updated={applied && sample.version === "patch"}
            sample={sample}
            edit={edit}
          />
        </div>
      </div>
    </>
  )
}

export function Inspection({ locale = "en", ...props }: InspectionProps) {
  const copy = ticketCopy[locale]
  return (
    <section
      className="oc-inspection"
      lang={locale}
      aria-label={props.view === "diff" ? copy.changes : copy.preview}
    >
      {props.view === "preview" ? (
        <Ticket key={props.kind} copy={copy} {...props} />
      ) : (
        <Changes copy={copy} {...props} />
      )}
    </section>
  )
}
