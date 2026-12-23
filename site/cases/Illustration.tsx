import { ArrowUp, Check, CircleDashed, CircleDot, GitBranch, Play, Text, Zap } from "lucide-react"
import type { Project } from "./registry"

function Board() {
  return (
    <>
      {[CircleDashed, CircleDot, Check].map((Icon, i) => (
        <g key={i} transform={`translate(${24 + i * 94} 32)`}>
          <Icon width={13} height={13} strokeWidth={2.5} />
          <path d="M21 7h32" className="case-line" />
          {(i === 1 ? [22, 70] : [22]).map((y) => (
            <g key={y} transform={`translate(0 ${y})`}>
              <rect width="84" height="41" rx="7" />
              <path d="M11 12h52M11 21h29" className="case-line" />
              <circle cx="72" cy="30" r="5" fill="currentColor" />
            </g>
          ))}
        </g>
      ))}
    </>
  )
}

function Flow() {
  return (
    <>
      <path
        d="M59 80H130M176 80C208 80 195 44 229 44M176 80C208 80 195 116 229 116"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      {[Zap, GitBranch, Text, Play].map((Icon, i) => (
        <g
          key={i}
          transform={["translate(29 58)", "translate(132 58)", "translate(235 22)", "translate(235 94)"][i]}
        >
          <rect width="54" height="44" rx="11" />
          <Icon x="17" y="12" width="20" height="20" />
          {i !== 0 && <circle cy="22" r="5" fill="currentColor" />}
          {i < 2 && <circle cx="54" cy="22" r="5" fill="currentColor" />}
        </g>
      ))}
    </>
  )
}

function Conversation() {
  return (
    <>
      <rect x="161" y="23" width="108" height="30" rx="15" />
      <path d="M179 38h70M78 72h129M78 83h86" className="case-line" />
      <circle cx="59" cy="73" r="8" fill="currentColor" />
      <rect x="47" y="103" width="222" height="38" rx="19" />
      <path d="M65 122h11M70.5 116.5v11" stroke="currentColor" strokeWidth="2" />
      <circle cx="249" cy="122" r="13" fill="currentColor" />
      <ArrowUp x="241" y="114" width="16" height="16" color="var(--limo-surface)" />
    </>
  )
}

const art = { linear: Board, "stack-ai": Flow, chatgpt: Conversation }

export function Illustration({ id }: { id: Project["id"] }) {
  const Graphic = art[id]
  return (
    <div className="case-art" data-project={id} aria-hidden>
      <svg viewBox="0 0 320 160">
        <Graphic />
      </svg>
    </div>
  )
}
