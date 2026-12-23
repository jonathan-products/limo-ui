export type Frame = { file: string; fn: string; line: number; lines: string[] }
function frame(file: string, fn: string, line: number, ...lines: string[]): Frame {
  return { file, fn, line, lines }
}
export const issues = [
  {
    id: "BOX-184",
    type: "TypeError",
    message: "Cannot read properties of null (reading 'seatId')",
    route: "/checkout",
    cause: "expired",
    request: "GET /api/hold · 410",
    context: "hold = null",
    frames: [
      frame(
        "checkout/hold.ts",
        "confirmHold",
        48,
        "const hold = await getHold(key)",
        "const order = {",
        "  seat: hold.seatId,",
        "  price: offer.total",
        "}",
      ),
      frame(
        "checkout/Payment.tsx",
        "onContinue",
        112,
        "const key = cart.holdKey",
        "const offer = cart.offer",
        "await confirmHold(key, offer)",
        "navigate('/payment')",
      ),
      frame(
        "ui/Action.tsx",
        "handleClick",
        32,
        "event.preventDefault()",
        "setBusy(true)",
        "await onContinue()",
        "setBusy(false)",
      ),
    ],
    counts: [2, 0, 0, 0, 0, 0, 3, 8, 14, 11, 23, 16],
  },
  {
    id: "BOX-156",
    type: "NetworkError",
    message: "Seat inventory request timed out",
    route: "/seats",
    cause: "timeout",
    request: "GET /api/seats · 504",
    context: "duration = 8000 ms",
    frames: [
      frame(
        "seats/inventory.ts",
        "fetchSeats",
        71,
        "const res = await query(show)",
        "if (!res.ok) {",
        "  throw new NetworkError(res)",
        "}",
        "return res.json()",
      ),
      frame(
        "seats/Map.tsx",
        "refreshMap",
        98,
        "const show = currentShow()",
        "setLoading(true)",
        "const rows = await fetchSeats(show)",
        "draw(rows)",
      ),
    ],
    counts: [2, 5, 3, 2, 4, 3, 6, 0, 2, 5, 1, 3],
  },
  {
    id: "BOX-137",
    type: "RangeError",
    message: "Invalid time value",
    route: "/shows",
    cause: "date",
    request: "GET /api/calendar · 200",
    context: "startsAt = ''",
    frames: [
      frame(
        "shows/calendar.ts",
        "formatShow",
        29,
        "const date = new Date(startsAt)",
        "const locale = settings.locale",
        "return formatter(locale).format(date)",
      ),
      frame(
        "shows/Card.tsx",
        "showLabel",
        14,
        "const data = show.details",
        "const start = data.startsAt",
        "return formatShow(start)",
      ),
    ],
    counts: [0, 2, 0, 1, 2, 0, 0, 1, 4, 1, 3, 1],
  },
  {
    id: "BOX-162",
    type: "TypeError",
    message: "Cannot read properties of null (reading 'seatId')",
    route: "/tickets",
    cause: "deleted",
    request: "GET /api/transfers · 200",
    context: "transfer = null",
    frames: [
      frame(
        "wallet/transfer.ts",
        "shareTicket",
        93,
        "const user = session.viewer",
        "const transfer = user.transfer",
        "return share(transfer.seatId)",
      ),
      frame(
        "wallet/Share.tsx",
        "onShare",
        64,
        "const ready = await load()",
        "if (ready) {",
        "  await shareTicket()",
        "}",
      ),
    ],
    counts: [1, 0, 1, 2, 0, 0, 3, 0, 0, 0, 2, 1],
  },
  {
    id: "BOX-118",
    type: "SyntaxError",
    message: "Unexpected token '<' in JSON",
    route: "/search",
    cause: "payload",
    request: "GET /api/search · 502",
    context: "type = text/html",
    frames: [
      frame(
        "search/client.ts",
        "readResults",
        23,
        "const body = await res.text()",
        "const elapsed = clock() - start",
        "return JSON.parse(body)",
      ),
      frame(
        "search/Query.tsx",
        "submitQuery",
        41,
        "const q = input.trim()",
        "const res = await lookup(q)",
        "setHits(await readResults(res))",
      ),
    ],
    counts: [1, 2, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0],
  },
  {
    id: "BOX-103",
    type: "QuotaExceededError",
    message: "Draft storage limit reached",
    route: "/profile",
    cause: "quota",
    request: "GET /api/profile · 200",
    context: "remaining = 0 B",
    frames: [
      frame(
        "profile/drafts.ts",
        "saveDraft",
        56,
        "const store = localStorage",
        "const body = serialize(draft)",
        "store.setItem(key, body)",
      ),
      frame(
        "profile/Edit.tsx",
        "onBlur",
        21,
        "const next = form.values",
        "if (dirty) {",
        "  saveDraft(next)",
        "}",
      ),
    ],
    counts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
] as const
export type Issue = (typeof issues)[number]
export const versions = ["4.8.0", "4.7.2", "4.7.1"] as const
export type Release = (typeof versions)[number]
export type Sample = {
  id: string
  issue: Issue
  visitor: string
  time: number
  release: Release
  browser: string
}
export const now = Date.UTC(2026, 5, 18, 20, 0, 0)
const hour = 3600000
export function sample(issue: Issue, number: number, time: number, release: Release): Sample {
  const actors = ["Safari · iOS", "Chrome · Android", "Chrome · macOS", "Firefox · Windows"]
  return {
    issue,
    time,
    release,
    id: "evt_" + (812000 + number).toString(16),
    visitor: "v-" + (101 + (number % 37)),
    browser: actors[number % actors.length],
  }
}
export function fixtures() {
  return issues
    .flatMap((issue, i) => {
      const recent = issue.counts.flatMap((count, j) =>
        Array.from({ length: count }, (_, k) => {
          const time =
            now - ((11 - j) * 2 * hour + Math.round(((k + 1) * 2 * hour) / (count + 1))) - i * 1000
          const version = j >= 6 ? versions[0] : j >= 2 ? versions[1] : versions[2]
          return sample(issue, i * 1000 + j * 30 + k, time, version)
        }),
      )
      const past = Array.from({ length: 5 + i }, (_, k) =>
        sample(issue, 7000 + i * 100 + k, now - (35 + k * 10 + i) * hour, "4.7.1"),
      )
      return [...recent, ...past]
    })
    .sort((a, b) => b.time - a.time)
}
