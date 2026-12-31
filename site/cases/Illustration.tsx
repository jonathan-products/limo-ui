import "./illustration.css"
import {
  ArrowUp,
  AudioWaveform,
  Command,
  NotebookTabs,
  PenTool,
  Presentation,
  CalendarClock,
  MessagesSquare,
  NotebookPen,
  ChartColumnDecreasing,
  TriangleAlert,
  Kanban,
  FileSearch,
  Globe,
  LockKeyhole,
  Search,
  Table2,
  Waves,
  Waypoints,
  Users,
  GitBranch,
  GitFork,
  CodeXml,
  Pin,
  Braces,
  Signpost,
  ShieldCheck,
  Truck,
  Zap,
  X,
  Activity,
  BookOpen,
  FileDiff,
  PanelsTopLeft,
  Check,
  ListChecks,
  Workflow,
  Palette as PaletteIcon,
  CircleDot,
  FileText,
  Layers,
  Plus,
  Sparkles,
  TextCursorInput,
} from "lucide-react"
import { Tide, Ride, Deck, Soundtrack, Minutes, Launcher } from "./CreativeArt"
import { Appointment, Brief, CoverThread } from "./TeamArt"
import { Incident, Conversion, Editorial } from "./WorkspaceArt"
import type { Project } from "./registry"

// Keep these thumbnail labels independent of the case's full issue history.
function Issues() {
  const rows = [
    ["RLY-128", "Refine the offline sync flow", "MC", "#d99622"],
    ["RLY-127", "Fix flicker in the command menu", "LP", "#d99622"],
    ["RLY-126", "Add cursor pagination to events", "AS", "#d99622"],
    ["RLY-125", "Polish onboarding transitions", "SC", "#7363d2"],
  ]
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <Layers x={32} y={36} width={13} height={13} />
      <text x="52" y="46" fontWeight="600">
        All issues
      </text>
      <rect x="262" y="32" width="28" height="20" rx="5" fill="currentColor" />
      <Plus x={270} y={36} width={12} height={12} color="var(--limo-bg)" />
      {rows.map(([id, label, owner, color], i) => (
        <g key={id} transform={`translate(32 ${73 + 28 * i})`}>
          {i === 0 && <rect x="-13" y="-14" width="282" height="28" fill="currentColor" opacity=".11" />}
          <path d="M-13 -14H269" stroke="var(--limo-border)" />
          <CircleDot width={11} height={11} y={-5.5} color={color} />
          <text x="18" y="3" className="secondary">
            {id}
          </text>
          <text x="62" y="3">
            {label}
          </text>
          <circle cx="248" r="9" fill={color} opacity=".19" />
          <text x="248" y="2.5" fontSize="7" textAnchor="middle" fontWeight="600">
            {owner}
          </text>
        </g>
      ))}
    </>
  )
}

function Flow() {
  return (
    <>
      <g fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M75 57C106 57 85 100 116 100M75 143C106 143 85 100 116 100M204 100H240" />
      </g>
      {(
        [
          [18, 57, 57, TextCursorInput, "Notes"],
          [18, 143, 57, FileText, "Report"],
          [116, 100, 88, Sparkles, "Analyze"],
          [240, 100, 62, Check, "Brief"],
        ] as const
      ).map(([x, y, width, Icon, name], i) => (
        <g key={name} transform={`translate(${x} ${y})`}>
          <rect className="sheet" y="-27" width={width} height="54" rx="9" />
          {i === 2 && (
            <rect
              y="-27"
              width={width}
              height="54"
              rx="9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          )}
          <Icon x={width / 2 - 8} y={-17} width={16} height={16} />
          <text x={width / 2} y="15" textAnchor="middle" fontWeight="560">
            {name}
          </text>
          {i > 1 && <circle r="3.5" fill="currentColor" />}
          {i < 3 && <circle cx={width} r="3.5" fill="currentColor" />}
        </g>
      ))}
    </>
  )
}

function Palette() {
  return (
    <>
      <rect className="sheet" x="28" y="20" width="264" height="160" rx="11" />
      <rect x="125" y="34" width="150" height="25" rx="12" fill="currentColor" opacity=".12" />
      <text x="200" y="50" textAnchor="middle">
        Create a coastal palette
      </text>
      <Sparkles width={13} height={13} x={45} y={69} />
      <text x="64" y="79" fontWeight={560}>
        Coastal · 5 colors
      </text>
      {["#193b4e", "#408493", "#a4cec9", "#f4e8cf", "#ea8059"].map((fill, i) => (
        <rect key={fill} x={45 + i * 47} y="89" width="42" height="36" rx="5" fill={fill} />
      ))}
      <rect x="44" y="137" width="232" height="30" rx="12" stroke="var(--limo-border)" fill="none" />
      <Plus width={13} height={13} x={54} y={145} />
      <text x="76" y="155" className="secondary">
        Describe a palette…
      </text>
      <circle cx="260" cy="152" r="10" fill="currentColor" />
      <ArrowUp x={254} y={146} width={12} height={12} color="var(--limo-bg)" />
    </>
  )
}

function Research() {
  return (
    <>
      <rect className="sheet" x="26" y="20" width="268" height="160" rx="11" />
      <BookOpen width={14} height={14} x={42} y={36} />
      <text x="64" y="47" fontWeight="600">
        Which tool fits our team?
      </text>
      <text x="42" y="68" className="secondary">
        Time saved each week
      </text>
      {[
        ["Nori", 86],
        ["Moss", 54],
        ["Kite", 71],
      ].map(([label, value], i) => (
        <g key={label} transform={`translate(42 ${91 + 27 * i})`}>
          <text y="3">{label}</text>
          <rect
            y="-5"
            x="40"
            width={Number(value) * 1.35}
            height="10"
            rx="3"
            fill="currentColor"
            opacity={i === 0 ? 1 : 0.45}
          />
          <text x="169" y="3">
            {value} min
          </text>
          <circle cx="227" r="8" fill="currentColor" opacity=".13" />
          <text x="227" y="3" textAnchor="middle" fontSize="8">
            {i + 1}
          </text>
        </g>
      ))}
    </>
  )
}

function Builder() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <path d="M18 52H302M109 52V176" stroke="var(--limo-border)" />
      <PanelsTopLeft x={32} y={32} width={12} height={12} />
      <text x="50" y="41" fontWeight="600">
        Northstar
      </text>
      <text x="244" y="41" className="secondary">
        Preview
      </text>
      <rect x="29" y="65" width="69" height="30" rx="7" fill="currentColor" opacity=".14" />
      <text x="36" y="83" fontSize="9">
        Show orders
      </text>
      <Check x={30} y={106} width={12} height={12} />
      <text x="46" y="115" className="secondary">
        Version 2
      </text>
      <rect x="28" y="144" width="71" height="22" rx="6" fill="none" stroke="var(--limo-border)" />
      <Plus x={34} y={149} width={12} height={12} />
      <ArrowUp x={82} y={149} width={12} height={12} />
      <text x="124" y="74" fontWeight="600">
        Store overview
      </text>
      <path d="M124 87H288M124 111H288M124 136H288" stroke="var(--limo-border)" />
      <path
        d="M124 122L141 115L152 119L174 102L189 107L214 92L230 100L254 90L265 94L288 82V136H124Z"
        fill="currentColor"
        opacity=".12"
      />
      <path
        d="M124 122L141 115L152 119L174 102L189 107L214 92L230 100L254 90L265 94L288 82"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <text x="124" y="158" className="secondary">
        Recent orders
      </text>
    </>
  )
}

function Patch() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <FileDiff width={14} height={14} x={32} y={36} />
      <text x="53" y="47" fontWeight="600">
        src/totals.ts
      </text>
      <path d="M18 60H302" stroke="var(--limo-border)" />
      {[
        "  function total(item) {",
        "−   return item.sale || item.price",
        "+   return item.sale ?? item.price",
        "  }",
      ].map((line, i) => (
        <g key={line} transform={`translate(32 ${79 + i * 22})`}>
          {(i === 1 || i === 2) && (
            <rect
              x="-13"
              y="-14"
              width="282"
              height="22"
              fill={i === 1 ? "#e75d60" : "#21ac78"}
              opacity=".18"
            />
          )}
          <text style={{ whiteSpace: "pre" }} y="1" fontFamily="Geist Mono Variable, monospace">
            {line}
          </text>
        </g>
      ))}
    </>
  )
}

function Dispatch() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="11" />
      <Users x={32} y={34} width={14} height={14} />
      <text x="52" y="45" fontWeight="600">
        Tandem
      </text>
      <path d="M18 57H302M112 57V176M207 57V176" stroke="var(--limo-border)" />
      {["Mica", "Echo", "Nova"].map((name, i) => (
        <g key={name} transform={`translate(${28 + i * 94} 72)`}>
          <circle r="4" cx="4" cy="-3" fill={["#1eaf84", "#e29a36", "#7273dd"][i]} />
          <text x="14" fontWeight={550}>
            {name}
          </text>
          {[0, 1].map((row) =>
            i === 1 && row ? null : (
              <g key={row} transform={`translate(0 ${8 + row * 45})`}>
                <rect
                  width="76"
                  height="40"
                  rx="5"
                  stroke="var(--limo-border)"
                  fill="currentColor"
                  fillOpacity={i === 1 ? ".16" : ".04"}
                />
                <text x="7" y="15" className="secondary">
                  TD-{214 - i * 2 - row}
                </text>
                <rect
                  x="7"
                  y="24"
                  rx="2"
                  width={56 - 8 * i + row * 6}
                  height="4"
                  fill="currentColor"
                  opacity=".52"
                />
              </g>
            ),
          )}
        </g>
      ))}
    </>
  )
}
function Worktrees() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="11" />
      <path d="M18 55H302M122 55V176" stroke="var(--limo-border)" />
      <GitBranch x={31} y={33} width={14} height={14} />
      <text x="51" y="44" fontWeight="600">
        Harbor
      </text>
      {["feat/fare", "fix/route-2", "main"].map((name, i) => (
        <g key={name} transform={`translate(29 ${75 + i * 31})`}>
          {i === 0 && (
            <rect x="-5" y="-13" width="92" height="25" rx="5" fill="currentColor" opacity=".15" />
          )}
          <circle r="3.4" cx="6" cy="-2" fill={["#1aab77", "#e49c4c", "#8e94a0"][i]} />
          <text x="17" y="2">
            {name}
          </text>
        </g>
      ))}
      <text x="137" y="76" fontWeight="600">
        fare.ts
      </text>
      <rect x="133" y="86" width="159" height="22" fill="#cb4c56" opacity=".15" />
      <rect x="133" y="108" width="159" height="22" fill="#209869" opacity=".16" />
      <text x="140" y="100">
        − return fare
      </text>
      <text x="140" y="122">
        + return fare + bike
      </text>
      <Check x={136} y={142} width={14} height={14} />
      <text x="154" y="153">
        tests/fare.test.ts
      </text>
    </>
  )
}
function Traces() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="11" />
      <Activity x={31} y={33} width={14} height={14} />
      <text x="51" y="44" fontWeight="600">
        tr_8e4c
      </text>
      <text x="281" textAnchor="end" y="44" className="secondary">
        5,000 ms
      </text>
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${37 + i * 82} 59v101`} stroke="var(--limo-border)" strokeDasharray="3 3" />
      ))}
      {(
        [
          [35, 249, "atlas-core"],
          [42, 69, "search"],
          [113, 153, "ferry.lookup"],
          [120, 45, "JSON"],
          [269, 16, ""],
        ] as const
      ).map(([x, w, label], i) => (
        <g key={x} transform={`translate(${x} ${61 + [0, 1, 1, 2, 1][i] * 33})`}>
          <rect
            width={w}
            height="26"
            rx="5"
            fill={i === 2 ? "#e85d48" : "currentColor"}
            opacity={i === 2 ? ".34" : ".18"}
          />
          <rect x="1" y="4" width="3" height="18" rx="1.5" fill={i === 2 ? "#e85d48" : "currentColor"} />
          <text x="10" y="16">
            {label}
          </text>
        </g>
      ))}
    </>
  )
}

function Sessions() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <GitFork x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        src/rank.ts
      </text>
      <path d="M18 57H302" stroke="var(--limo-border)" />
      <path d="M40 78V138Q40 143 45 143H59M40 90H59" stroke="currentColor" strokeWidth="2" fill="none" />
      <circle cx="40" cy="78" r="4" fill="currentColor" />
      {(
        [
          ["Swift", "b.score - a.score", X, "var(--limo-danger)"],
          ["Atlas", "a.sku.localeCompare(b.sku)", Check, "var(--limo-success)"],
        ] as const
      ).map(([model, code, Icon, color], i) => (
        <g key={model} transform={`translate(59 ${69 + 53 * i})`}>
          <rect
            width="228"
            height="42"
            rx="6"
            fill="currentColor"
            fillOpacity={i ? 0.12 : 0.025}
            stroke={i ? "currentColor" : "var(--limo-border)"}
          />
          <circle cy="21" r="3" fill="currentColor" />
          <text x="12" y="16" fontWeight="600">
            {model}
          </text>
          <text x="12" y="32" fontFamily="Geist Mono Variable, monospace">
            {code}
          </text>
          <circle cx="208" cy="21" r="10" fill={color} opacity=".13" />
          <Icon x={201} y={14} width={14} height={14} color={color} strokeWidth={2.5} />
        </g>
      ))}
    </>
  )
}

function InlineEdit() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <CodeXml x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        estimate.ts
      </text>
      <path d="M18 57H302M53 57V176" stroke="var(--limo-border)" />
      <rect x="54" y="90" width="247" height="46" fill="currentColor" opacity=".12" />
      <rect x="51" y="90" width="3" height="46" rx="1" fill="currentColor" />
      {[
        "const days = transit[service]",
        "",
        "for (let n = 0; n < days; n++) {",
        "  date = nextDay(date)",
        "}",
      ].map((line, i) => (
        <g key={line} transform={`translate(32 ${69 + 15 * i})`}>
          <text y="1" className="secondary">
            {17 + i}
          </text>
          <text x="33" y="1" fontFamily="Geist Mono Variable, monospace" style={{ whiteSpace: "pre" }}>
            {line}
          </text>
        </g>
      ))}
      <rect
        x="64"
        y="141"
        width="222"
        height="25"
        rx="6"
        stroke="currentColor"
        fill="var(--limo-surface)"
      />
      <Pin x={74} y={147} width={13} height={13} />
      <text x="92" y="157" fontWeight="550">
        calendar.ts
      </text>
      <path d="M162 148V159" stroke="currentColor" strokeWidth="1.5" />
      <Sparkles x={262} y={146} width={15} height={15} />
    </>
  )
}

const routeSteps = [
  [51, 116, Braces],
  [113, 116, ShieldCheck],
  [175, 116, Signpost],
  [248, 90, Truck, 9],
  [248, 142, Zap, 3],
] as const

function Routing() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <Signpost x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        shipping.zip
      </text>
      <text x="284" y="45" textAnchor="end" className="secondary">
        v4
      </text>
      <path d="M18 57H302" stroke="var(--limo-border)" />
      <path
        d="M51 116H186C210 116 208 90 230 90M186 116C210 116 208 142 230 142"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      {routeSteps.map(([x, y, Icon, orders]) => (
        <g key={y + "-" + x} transform={`translate(${x} ${y})`}>
          <rect
            x="-18"
            y="-18"
            width="36"
            height="36"
            rx="8"
            fill={Icon === Signpost ? "currentColor" : "var(--limo-surface)"}
            stroke="currentColor"
          />
          <Icon
            width={20}
            height={20}
            x={-10}
            y={-10}
            color={Icon === Signpost ? "var(--limo-bg)" : "currentColor"}
          />
          {orders === undefined ? (
            <circle cx="18" r="3" fill="currentColor" />
          ) : (
            <text x="28" y="4" fontWeight="600" fontSize="12">
              {orders}
            </text>
          )}
        </g>
      ))}
    </>
  )
}

function Retrieval() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <Search x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        return · gift · without · receipt
      </text>
      <path d="M18 57H302" stroke="var(--limo-border)" />
      <path
        d="M42 71H92L110 89V154H42Z"
        stroke="currentColor"
        fill="currentColor"
        fillOpacity=".06"
        strokeLinejoin="round"
      />
      <path d="M92 71V89H110" fill="none" stroke="currentColor" />
      <path
        d="M52 86h28M52 94h38M52 123h48M52 131h39M52 139h28"
        stroke="currentColor"
        strokeOpacity=".45"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="50" y="101" width="50" height="15" rx="3" fill="currentColor" opacity=".17" />
      <text x="56" y="112" fontWeight="550">
        present
      </text>
      {[50, 65].map((score, i) => (
        <g key={score} transform={`translate(132 ${78 + i * 42})`}>
          <FileText width={13} height={13} />
          <text x="19" y="11" className="secondary">
            #{i + 1} · orders
          </text>
          <text x="150" y="11" textAnchor="end" fontWeight="600" fontSize="12">
            {score}%
          </text>
          <rect y="19" width="150" height="8" rx="4" fill="currentColor" opacity=".1" />
          <rect y="19" width={score * 1.5} height="8" rx="4" fill="currentColor" opacity={i ? 1 : 0.45} />
        </g>
      ))}
    </>
  )
}

function Fallback() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <Waypoints x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        Boreal
      </text>
      <path d="M18 57H302" stroke="var(--limo-border)" />
      <path
        d="M51 79H44Q36 79 36 87V108Q36 116 44 116H53M48 111L53 116L48 121"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {["Slate 3.1", "Swift Mini", "Prism XL"].map((model, i) => (
        <g key={model} transform={`translate(60 ${65 + i * 37})`} opacity={i === 2 ? 0.65 : 1}>
          <rect
            width="228"
            height="29"
            rx="6"
            fill="currentColor"
            fillOpacity={i === 1 ? 0.1 : 0}
            stroke={i === 1 ? "currentColor" : "var(--limo-border)"}
          />
          <text x="13" y="18" className="secondary">
            {i + 1}
          </text>
          <circle cx="36" cy="14.5" r="5.5" fill={["#7855d8", "#0d9179", "#387fe9"][i]} />
          <text x="50" y="18" fontWeight="550">
            {model}
          </text>
          <text x="192" y="18" textAnchor="end" fontWeight="600">
            {["429", "$0.003", "—"][i]}
          </text>
          {i === 0 && <X x={200} y={7} width={15} height={15} color="var(--limo-danger)" />}
          {i === 1 && <Check x={200} y={7} width={15} height={15} color="var(--limo-success)" />}
        </g>
      ))}
    </>
  )
}

function Policies() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <Table2 x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        public.issues
      </text>
      <ShieldCheck x={249} y={33} width={16} height={16} />
      <text x="269" y="45" fontWeight="600">
        RLS
      </text>
      <rect x="19" y="57" width="282" height="24" fill="currentColor" opacity=".07" />
      <rect x="19" y="81" width="282" height="31" fill="currentColor" opacity=".1" />
      <path
        d="M18 57H302M18 81H302M18 112H302M18 143H302M93 57V176M185 57V176"
        stroke="var(--limo-border)"
      />
      <rect x="19" y="81" width="3" height="31" fill="currentColor" />
      <text x="35" y="73" className="secondary">
        id
      </text>
      <text x="109" y="73" className="secondary">
        owner
      </text>
      <text x="200" y="73" className="secondary">
        scope
      </text>
      {(
        [
          ["mira", "private", LockKeyhole],
          ["sol", "team", Users],
          ["rui", "public", Globe],
        ] as const
      ).map(([name, scope, Icon], i) => (
        <g key={name} transform={`translate(35 ${100 + i * 31})`}>
          <text fontFamily="Geist Mono Variable, monospace">{1042 - i}</text>
          <text x="74">{name}</text>
          <Icon x={165} y={-10} width={13} height={13} />
          <text x="184">{scope}</text>
        </g>
      ))}
    </>
  )
}

const art = {
  tide: Tide,
  figma: Ride,
  gamma: Deck,
  elevenlabs: Soundtrack,
  granola: Minutes,
  raycast: Launcher,
  notion: Brief,
  slack: CoverThread,
  calendly: Appointment,
  sentry: Incident,
  posthog: Conversion,
  airtable: Editorial,
  dify: Retrieval,
  openrouter: Fallback,
  supabase: Policies,
  opencode: Sessions,
  cursor: InlineEdit,
  n8n: Routing,
  multica: Dispatch,
  orca: Worktrees,
  langfuse: Traces,
  linear: Issues,
  "stack-ai": Flow,
  chatgpt: Palette,
  perplexity: Research,
  v0: Builder,
  codex: Patch,
}
const compact = {
  tide: Waves,
  figma: PenTool,
  gamma: Presentation,
  elevenlabs: AudioWaveform,
  granola: NotebookTabs,
  raycast: Command,
  notion: NotebookPen,
  slack: MessagesSquare,
  calendly: CalendarClock,
  sentry: TriangleAlert,
  posthog: ChartColumnDecreasing,
  airtable: Kanban,
  dify: FileSearch,
  openrouter: Waypoints,
  supabase: Table2,
  opencode: GitFork,
  cursor: CodeXml,
  n8n: Signpost,
  multica: Users,
  orca: GitBranch,
  langfuse: Activity,
  linear: ListChecks,
  "stack-ai": Workflow,
  chatgpt: PaletteIcon,
  perplexity: BookOpen,
  v0: PanelsTopLeft,
  codex: FileDiff,
}
export function Illustration({ id }: { id: Project["id"] }) {
  const Graphic = art[id]
  const Icon = compact[id]
  return (
    <div className="case-art" data-project={id} aria-hidden>
      <svg viewBox="0 0 320 200">
        <Graphic />
      </svg>
      <Icon size={21} />
    </div>
  )
}
