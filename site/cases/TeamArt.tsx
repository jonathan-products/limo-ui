import { CalendarClock, Check, Globe, Hash, Heart, MessageSquareText, NotebookPen } from "lucide-react"

// These small, inert previews keep the editors, conversation history and calendar off Home.
function Harbor() {
  return (
    <g transform="translate(32 56)">
      <rect width="256" height="44" rx="4" fill="#bad6ce" />
      <circle cx="156" cy="21" r="13" fill="#ffebb6" />
      <path fill="#739997" d="M0 10L30 19L53 15L94 33H0ZM256 5L238 14L214 17L167 33H256Z" />
      <path fill="#4e8886" d="M0 28H256V40Q256 44 252 44H4Q0 44 0 40Z" />
      <path stroke="#ffdfa0" strokeWidth="2" d="M138 30h34m-28 4h16m-14 4h20" />
      <path fill="#255853" d="M0 17L35 26L65 31L89 44H4Q0 44 0 40ZM256 22L219 26L180 38H256Z" />
      <path fill="#fff0ce" d="M204 30L206 12H213L215 30Z" />
      <path fill="#c4543b" d="M205 20H214V24H205ZM203 12L209 6L216 12Z" />
      <path stroke="#284a4c" d="M204 13h11M79 12q4 0 6 4q2-4 6-4m7-4q3 0 5 3q2-3 5-3" fill="none" />
    </g>
  )
}

export function Brief() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <NotebookPen x={32} y={33} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        Seabird Studio
      </text>
      <Harbor />
      <path d="M36 112H136" stroke="var(--limo-fg)" strokeWidth="6" strokeLinecap="round" />
      <rect x="32" y="122" width="137" height="13" rx="2" fill="#edb532" opacity=".35" />
      <path
        d="M36 128H162M174 128H244M36 140H197"
        stroke="var(--limo-muted)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".74"
      />
      <path d="M169 120V136" stroke="currentColor" strokeWidth="1.5" />
      <MessageSquareText x={270} y={120} width={15} height={15} />
      <rect x="33" y="150" width="12" height="12" rx="3" fill="currentColor" />
      <Check x={34} y={151} width={10} height={10} strokeWidth={3} color="var(--limo-bg)" />
      <path
        d="M53 156H152"
        stroke="var(--limo-muted)"
        opacity=".54"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  )
}

function NightTrain() {
  return (
    <g transform="translate(62 89)">
      <rect width="140" height="54" rx="5" fill="#44437b" />
      <circle cx="105" cy="15" r="10" fill="#ffe6a8" />
      <path d="M0 9L30 25L62 18L83 30L108 27L140 14V46H0Z" fill="#987197" />
      <path d="M0 21L40 32L65 27L96 34L140 23V49Q140 54 135 54H5Q0 54 0 49Z" fill="#212844" />
      <path d="M0 42L140 34" stroke="#ffd2a1" opacity=".65" />
      <g transform="translate(0 1) rotate(-3 68 35)">
        <path d="M0 27H108L120 35V37H0Z" fill="#f8dda8" />
        <path d="M0 33H115L120 36H0Z" fill="#dd6046" />
        {Array.from({ length: 10 }, (_, i) => (
          <rect key={i} x={i * 10 + 5} y="29" width="6" height="3" rx=".6" fill="#75364f" />
        ))}
      </g>
    </g>
  )
}

function ChannelRail() {
  return (
    <>
      <path d="M28 24H48V176H28Q18 176 18 166V34Q18 24 28 24Z" fill="#143c38" />
      {[42, 67, 92, 117].map((y, i) => (
        <rect
          key={y}
          x="26"
          y={y - 7}
          width="14"
          height="14"
          rx="4"
          fill="#b8f1dd"
          opacity={i === 0 ? 1 : 0.27}
        />
      ))}
    </>
  )
}

export function CoverThread() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <ChannelRail />
      <Hash width={14} height={14} x={62} y={33} />
      <text x="80" y="44" fontWeight="620">
        night-train
      </text>
      <path d="M48 53H302" stroke="var(--limo-border)" />
      <rect x="62" y="61" width="21" height="21" rx="5" fill="#96d8c4" />
      <circle cx="72.5" cy="70" r="5.5" fill="#ac6140" />
      <path d="M67 70Q65 62 73 63T78 70L76 67H69Z" fill="#292841" />
      <path d="M65 81Q72 70 80 81Z" fill="#155669" />
      <text x="90" y="69" fontWeight="600">
        Idris Bell
      </text>
      <text x="140" y="69" className="secondary">
        09:12
      </text>
      <path d="M92 78H246" stroke="var(--limo-muted)" opacity=".55" strokeWidth="3" strokeLinecap="round" />
      <NightTrain />
      <path d="M212 104V111Q212 116 217 116H224" stroke="currentColor" fill="none" />
      {[101, 122].map((y, i) => (
        <g key={y} transform={`translate(230 ${y})`}>
          <circle cx="6" cy="6" r="6" fill={i ? "#e5a348" : "#9785ca"} />
          <path
            d="M19 5H55M19 10H42"
            stroke="var(--limo-muted)"
            opacity=".56"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </g>
      ))}
      <rect x="62" y="149" width="38" height="17" rx="8.5" fill="currentColor" opacity=".1" />
      <Heart x={69} y={152} width={11} height={11} color="#db5569" fill="#db5569" />
      <text x="86" y="161">
        3
      </text>
    </>
  )
}

function March() {
  return (
    <g transform="translate(39 73)">
      {Array.from({ length: 31 }, (_, i) => {
        const day = i + 1
        const open = day >= 8 && day <= 26 && i % 7 < 5
        return (
          <g key={day} transform={`translate(${(i % 7) * 19} ${Math.floor(i / 7) * 21})`}>
            {open && <circle r="9" fill="currentColor" opacity={day === 10 ? 1 : 0.1} />}
            <text
              textAnchor="middle"
              y="3"
              fontWeight={open ? 600 : 400}
              opacity={open ? 1 : 0.55}
              style={{ fill: day === 10 ? "var(--limo-bg)" : "var(--limo-fg)" }}
            >
              {day}
            </text>
          </g>
        )
      })}
    </g>
  )
}

export function Appointment() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <CalendarClock x={32} y={33} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        2027-03
      </text>
      <path d="M18 56H302M174 56V176" stroke="var(--limo-border)" />
      <March />
      <Globe x={188} y={33} width={14} height={14} />
      <text x="209" y="44" fontWeight="600">
        Meridian
      </text>
      {["09:00", "14:00"].map((time, i) => (
        <g key={time} transform={`translate(188 ${64 + i * 58})`}>
          <rect
            width="99"
            height="45"
            rx="6"
            stroke="currentColor"
            fill="currentColor"
            fillOpacity={i ? 0.1 : 0}
            strokeOpacity={i ? 1 : 0.32}
          />
          <text x="49.5" y="15" className="secondary" textAnchor="middle">
            {i ? "UTC" : "UTC−05"}
          </text>
          <text x="49.5" y="34" fontSize="16" fontWeight="600" textAnchor="middle">
            {time}
          </text>
        </g>
      ))}
      <path d="M238 109V121M234 117L238 121L242 117" stroke="currentColor" fill="none" />
    </>
  )
}
