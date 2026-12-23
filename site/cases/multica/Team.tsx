import { useLayoutEffect, useRef, useState } from "react"
import {
  ActivityTimeline,
  AdaptiveHeight,
  AgentNetwork,
  Button,
  Collapsible,
  EmptyState,
  SearchField,
  Segmented,
  Tabs,
  useRowSelection,
  type AgentNetworkAgent,
} from "@limo-ui/react"
import { Face, State, type Workspace } from "./Board"
import { Delivery } from "./Inspector"
import { current, keyOf, team, type Desk, type Run } from "./dispatch"
import { issueTitle, say } from "./words"
import { teamWords } from "./teamWords"
import "./team.css"

function issueFor(desk: Desk, run: Run) {
  return desk.issues.find((i) => i.id === run.issue)!
}

// A retained query can still match the name of a fixture in the previous language.
function matches(desk: Desk, run: Run, query: string) {
  const issue = issueFor(desk, run)
  const terms = [
    run.agent,
    keyOf(run.issue),
    run.state,
    say("zh-CN", run.state),
    issue.title,
    issueTitle("zh-CN", issue),
    "Run " + run.id,
    say("zh-CN", "Run") + " " + run.id,
    teamWords.en.plan + " v" + run.revision,
    teamWords["zh-CN"].plan + " v" + run.revision,
  ]
  return terms.some((term) => term.toLowerCase().includes(query.trim().toLowerCase()))
}

function agentCard(
  { desk, send, inspect, locale }: Workspace,
  { name, host, role }: (typeof team)[number],
): AgentNetworkAgent {
  const jobs = desk.runs.filter(
    (r) => r.agent === name && current(desk, r.issue) === r && r.state !== "Approved",
  )
  const offline = desk.offline.includes(name)
  const status = offline
    ? "waiting"
    : jobs.some((j) => j.state === "Running")
      ? "running"
      : jobs.length
        ? "waiting"
        : "idle"
  return {
    id: name,
    name: offline ? name + " · " + say(locale, "Offline") : name,
    status,
    details: (
      <div className="td-detail">
        <div className="td-line">
          <strong className="td-run">
            <Face name={name} />
            {say(locale, role)} · {host} · {say(locale, offline ? "Offline" : "Online")}
          </strong>
          <Button variant="secondary" onClick={() => send({ type: "power", agent: name })}>
            {say(locale, offline ? "Connect" : "Disconnect")} {host}
          </Button>
        </div>
        {jobs.map((r) => (
          <button className="td-row" type="button" key={r.id} onClick={() => inspect(r.issue)}>
            {keyOf(r.issue)}
            <span>{issueTitle(locale, issueFor(desk, r))}</span>
            <State locale={locale} run={r} />
          </button>
        ))}
      </div>
    ),
  }
}

export function Agents(space: Workspace) {
  const { desk, inspect, locale } = space
  const [selected, select] = useState<string>(team[0].name)
  const words = teamWords[locale]
  const handoffs = desk.runs.flatMap((run) => {
    const parent = desk.runs.find((r) => r.id === run.parent)
    if (!parent || parent.agent === run.agent) return []
    return [
      {
        id: String(run.id),
        elapsed: parent.ticks,
        from: parent.agent,
        to: run.agent,
        label: keyOf(run.issue) + " · " + say(locale, "Run") + " " + parent.id + " → " + run.id,
        details: (
          <Button variant="secondary" size="sm" onClick={() => inspect(run.issue, run.id)}>
            {words.inspect} {run.id}
          </Button>
        ),
      },
    ]
  })
  const agents = team.map((a) => agentCard(space, a))
  if (locale === "en")
    return (
      <AgentNetwork
        title={words.agents}
        agents={agents}
        handoffs={handoffs}
        activeAgentId={selected}
        onActiveAgentChange={select}
      />
    )
  // The network's built-in status and direction strings are English. Reuse the
  // same controlled actor, assignment rows and edges with localizable primitives.
  return (
    <div className="td-handoffs td-detail">
      <strong>{words.agents}</strong>
      <Tabs
        aria-label={words.agents}
        value={selected}
        onValueChange={select}
        items={agents.map((a) => ({
          value: a.id,
          label: (
            <span>
              <Face name={a.id} />
              {a.id}
              <small>
                {desk.offline.includes(a.id)
                  ? say(locale, "Offline")
                  : a.status === "running"
                    ? words.running
                    : a.status === "idle"
                      ? words.idle
                      : words.waiting}
              </small>
            </span>
          ),
          content: (
            <div className="td-detail">
              {a.details}
              <strong>{words.handoffs}</strong>
              <ActivityTimeline
                label={words.handoffs}
                emptyLabel={words.noHandoffs}
                items={handoffs
                  .filter((h) => h.from === a.id || h.to === a.id)
                  .map((h) => ({
                    id: h.id,
                    title: h.from + " → " + h.to + " · " + h.label,
                    details: h.details,
                    dateTime: "PT" + h.elapsed + "S",
                    timeLabel: words.duration(h.elapsed),
                  }))}
              />
            </div>
          ),
        }))}
      />
    </div>
  )
}

export function Reviews({ desk, send, locale }: Workspace) {
  const words = teamWords[locale]
  const [filter, setFilter] = useState("pending")
  const [query, setQuery] = useState("")
  const search = useRef<HTMLInputElement>(null)
  const rows = useRef<HTMLDivElement>(null)
  const returnFocus = useRef(false)
  const requests = desk.runs
    .filter((r) => ["Review", "Approved", "Rejected"].includes(r.state))
    .filter((r) => filter === "all" || (r.state === "Review") === (filter === "pending"))
    .filter((r) => matches(desk, r, query))
    .reverse()
  const [chosen, select] = useState<number | undefined>(requests[0]?.id)
  const active = requests.find((r) => r.id === chosen) ?? requests[0]
  useRowSelection(rows, '[aria-pressed="true"]', active?.id.toString(), requests)
  useLayoutEffect(() => {
    if (active?.id !== chosen) select(active?.id)
    if (!returnFocus.current) return
    returnFocus.current = false
    const row = rows.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    const target = row ?? search.current
    target?.focus()
  }, [active?.id, active?.state, chosen])
  const decide = (type: "reject" | "approve") => {
    returnFocus.current = true
    send({ type, run: active.id })
  }
  const filters = ["pending", "reviewed", "all"] as const
  return (
    <section aria-label={words.plans} className="td-inbox">
      <p className="td-note">{words.description}</p>
      <div className="td-inbox-body">
        <div className="td-inbox-queue">
          <Segmented
            aria-label={words.status}
            options={filters.map((value) => ({ value, label: words[value] }))}
            value={filter}
            onValueChange={setFilter}
          />
          <SearchField
            ref={search}
            aria-label={words.search}
            placeholder={words.search}
            value={query}
            onValueChange={setQuery}
            clearLabel={say(locale, "Clear search")}
          />
          <span role="status">
            {requests.length
              ? words.count(requests.length)
              : query.trim()
                ? words.noMatches
                : filter === "pending"
                  ? words.noRequests
                  : words.noReviewed}
          </span>
          <div ref={rows} className="td-inbox-rows">
            {requests.map((r) => (
              <button
                type="button"
                key={r.id}
                className="td-row"
                onClick={() => select(r.id)}
                aria-pressed={active.id === r.id}
              >
                <span className="td-key">{keyOf(r.issue)}</span>
                <span className="td-run">
                  <Face name={r.agent} />
                  {r.agent}
                </span>
                <State locale={locale} run={r} />
                <strong>{issueTitle(locale, issueFor(desk, r))}</strong>
              </button>
            ))}
          </div>
        </div>
        <AdaptiveHeight>
          {active && (
            <div className="td-detail td-inbox-plan" key={active.id}>
              <div className="td-line">
                <strong>
                  {keyOf(active.issue)} · {words.plan} v{active.revision}
                </strong>
                <State locale={locale} run={active} />
              </div>
              <span>{issueTitle(locale, issueFor(desk, active))}</span>
              <Collapsible label={words.details}>
                <Delivery run={active} locale={locale} desk={desk} issue={issueFor(desk, active)} />
              </Collapsible>
              {active.state === "Review" && (
                <div className="td-line">
                  <Button variant="secondary" onClick={() => decide("reject")}>
                    {say(locale, "Reject")}
                  </Button>
                  <Button onClick={() => decide("approve")}>{say(locale, "Approve")}</Button>
                </div>
              )}
            </div>
          )}
        </AdaptiveHeight>
      </div>
    </section>
  )
}

export function Log({ desk, inspect, locale }: Workspace) {
  const words = teamWords[locale]
  const [query, setQuery] = useState("")
  const runs = desk.runs.filter((r) => matches(desk, r, query)).reverse()
  return (
    <div className="td-detail">
      <SearchField
        aria-label={words.log}
        value={query}
        onValueChange={setQuery}
        placeholder={words.find}
        clearLabel={say(locale, "Clear search")}
      />
      {!runs.length && (
        <EmptyState
          title={words.none}
          action={<Button onClick={() => setQuery("")}>{words.reset}</Button>}
        />
      )}
      {runs.map((r) => {
        const title = issueTitle(locale, issueFor(desk, r))
        return (
          <button
            type="button"
            className="td-row"
            key={r.id}
            aria-label={[
              say(locale, "Run"),
              r.id,
              r.agent,
              keyOf(r.issue),
              title,
              say(locale, r.state),
            ].join(" ")}
            onClick={() => inspect(r.issue, r.id)}
          >
            <span className="td-key">
              {say(locale, "Run")} {r.id}
            </span>
            <strong className="td-run">
              <Face name={r.agent} />
              {r.agent}
            </strong>
            <span className="td-key">{keyOf(r.issue)}</span>
            <span>{title}</span>
            <State locale={locale} run={r} />
          </button>
        )
      })}
    </div>
  )
}
