import {
  ArrowUp,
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
import type { Project } from "./registry"
import { initialIssues, owner } from "./linear/issues"

function Issues() {
  const rows = initialIssues()
    .slice(0, 4)
    .map(
      (issue) =>
        [
          issue.id,
          issue.title,
          owner(issue.assignee)?.initials,
          issue.status === "In progress" ? "#d99622" : "#7363d2",
        ] as const,
    )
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

const art = { linear: Issues, "stack-ai": Flow, chatgpt: Palette }
const compact = { linear: ListChecks, "stack-ai": Workflow, chatgpt: PaletteIcon }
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
