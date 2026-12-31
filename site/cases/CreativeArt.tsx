import { useId } from "react"
import {
  AudioWaveform,
  ClipboardList,
  CornerDownLeft,
  ListChecks,
  NotebookPen,
  Play,
  Presentation,
  Search,
  Sparkles,
  Waves,
} from "lucide-react"

// Static sketches only. Home and the directory never need the workspace modules.
export function Tide() {
  const id = useId()
  return (
    <>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#040923" />
          <stop offset=".65" stopColor="#163ea6" />
          <stop offset="1" stopColor="#061035" />
        </linearGradient>
        <linearGradient id={id + "-crest"} x2="0" y2="1">
          <stop stopColor="#97efff" />
          <stop offset=".35" stopColor="#2455e3" />
          <stop offset="1" stopColor="#061643" />
        </linearGradient>
      </defs>
      <rect x="18" y="19" width="284" height="162" rx="11" fill={`url(#${id})`} />
      <text x="34" y="77" fontSize="56" fontWeight="530" letterSpacing="-5" style={{ fill: "white" }}>
        Tide
      </text>
      <path d="M140 39h12m-6-6v12m-4-10 8 8m0-8-8 8" stroke="white" />
      {["M18 121C103 137 166 7 302 104", "M18 86C118 64 152 180 302 84"].map((wave) => (
        <g key={wave}>
          <path d={wave + "V167H18Z"} fill={`url(#${id}-crest)`} />
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              d={wave}
              transform={`translate(0 ${i * 1.5})`}
              fill="none"
              stroke="#b6f5ff"
              strokeOpacity={0.72 / (i + 1)}
            />
          ))}
        </g>
      ))}
      <rect className="sheet" x="58" y="132" width="204" height="35" rx="10" />
      <Waves x={70} y={142} width={16} height={16} />
      <path d="M98 150h107" stroke="var(--limo-border)" strokeWidth="4" strokeLinecap="round" />
      <path d="M98 150h83" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="181" cy="150" r="6" className="sheet" />
      <text x="218" y="154" fontSize="12" fontWeight="600">
        78%
      </text>
    </>
  )
}

export function Ride() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <rect x="30" y="36" width="120" height="98" rx="5" fill="#ff9269" />
      <circle cx="111" cy="63" r="19" fill="#fff2bb" />
      <path fill="#ce5436" d="M30 61L62 79L76 70L116 89L150 62V110H30Z" />
      <path fill="#263d32" d="M30 75L106 102L150 78V129Q150 134 145 134H35Q30 134 30 129Z" />
      <path fill="#ac9373" d="M95 134Q140 115 89 95Q153 114 126 134Z" />
      <g stroke="#ffdb84" strokeWidth="2" fill="none">
        <circle cx="63" cy="113" r="11" />
        <circle cx="97" cy="113" r="11" />
        <path d="M63 113L73 97L81 113H63M81 113L91 96H73M97 113L89 91H95" />
      </g>
      <text x="30" y="155" fontSize="13" fontWeight="700">
        Juniper Pass
      </text>
      <rect x="166" y="36" width="124" height="79" rx="5" fill="#203a34" />
      <path
        d="M166 104C235 104 208 36 256 38M251 115C251 90 270 60 290 60"
        stroke="#52837b"
        strokeWidth="4"
        fill="none"
      />
      <path
        d="M191 94L199 72L214 70L220 55L240 49L249 63L265 65L270 80L253 92L227 86L209 97Z"
        stroke="#d5fa50"
        strokeWidth="2.5"
        fill="none"
      />
      <circle cx="191" cy="94" r="4" stroke="white" fill="#203a34" />
      <circle cx="249" cy="63" r="3.5" stroke="white" fill="#f77553" />
      <rect x="166" y="125" width="124" height="21" rx="11" fill="#d5fa50" />
      <path d="M225 131L233 135L225 140Z" fill="#203a34" />
      <rect x="166" y="125" width="124" height="21" stroke="currentColor" fill="none" />
      <path
        d="M164 123h4v4h-4ZM288 123h4v4h-4ZM164 144h4v4h-4ZM288 144h4v4h-4Z"
        stroke="currentColor"
        fill="var(--limo-bg)"
      />
      <text x="228" y="162" textAnchor="middle" style={{ fill: "currentColor" }}>
        300 × 54
      </text>
    </>
  )
}

function Dome() {
  return (
    <g transform="translate(173 56)">
      <path fill="#252d78" d="M0 0H109Q115 0 115 6V102Q115 108 109 108H0Z" />
      <circle cx="47" cy="51" r="32" fill="#ffb574" />
      <path stroke="#ffefda" d="M9 14h6m-3-3v6M89 19h9m-4-4v8M68 9h2M26 12h2M103 30h3" />
      <path fill="#b986ac" d="M0 44L33 59L71 51L94 63L115 45V95H0Z" />
      <path fill="#5454aa" d="M0 52L36 74L72 62L89 72L115 56V95H0Z" />
      <path fill="#101337" d="M0 91L32 72H98L115 66V102Q115 108 109 108H0Z" />
      <path fill="#ff865a" d="M69 72L82 78L56 87L79 95L48 108H66L88 94L64 87L86 78L72 72Z" />
      <path fill="#fce1ad" d="M42 58H91V72H42Z" />
      <path fill="#101337" d="M36 58H95V62H36ZM53 72V65H59V72ZM70 72V65H86V72ZM59 55L34 39L39 31L66 48Z" />
      <path fill="#7874d4" d="M55 58A18 18 0 0 1 91 58Z" />
      <path fill="#151844" d="M73 40Q79 47 79 58H91A18 18 0 0 0 73 40" />
    </g>
  )
}

export function Deck() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <Presentation x={32} y={33} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        Prism
      </text>
      <text x="288" y="45" textAnchor="end">
        01 / 05
      </text>
      <rect x="32" y="56" width="252" height="108" rx="6" fill="currentColor" opacity=".1" />
      <Dome />
      <path d="M47 74H70M47 147H65" stroke="currentColor" strokeWidth="2" />
      <path d="M50 95H144" stroke="var(--limo-fg)" strokeWidth="9" strokeLinecap="round" />
      <path d="M48 114H150M48 122H126" stroke="var(--limo-muted)" strokeWidth="3" strokeLinecap="round" />
    </>
  )
}
export function Soundtrack() {
  const peaks = [
    4, 7, 12, 8, 5, 8, 13, 18, 14, 11, 8, 11, 6, 5, 11, 17, 22, 17, 12, 14, 9, 11, 6, 5, 7, 4, 10, 14, 12,
    7, 5, 8, 16, 20, 15, 11, 10, 7, 5, 9, 11, 6, 13, 18, 13, 10, 7, 4, 5, 7, 4, 3,
  ]
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <rect x="31" y="37" width="91" height="61" rx="5" fill="#c18c77" />
      <circle cx="91" cy="56" r="12" fill="#ffdfa7" />
      <path d="M31 54L77 70L122 55V93Q122 98 117 98H36Q31 98 31 93Z" fill="#243a4a" />
      <path d="M74 74H107M81 79H99M76 84H102M87 90H95" stroke="#edbe89" />
      <path d="M42 78H80L74 84H48ZM49 76V70H70V76Z" fill="#101a2a" />
      <path d="M52 74H69" stroke="#ffe3a7" strokeWidth="2" strokeDasharray="2 2" />
      <AudioWaveform x={138} y={38} width={16} height={16} />
      <text x="161" y="51" fontSize="13" fontWeight="600">
        Sonora
      </text>
      {["#297e6b", "#7970dd", "#ef9846"].map((fill, i) => (
        <g key={fill}>
          <circle cx="144" cy={65 + i * 14} r="4" fill={fill} />
          <rect x="156" y={63 + i * 14} width={116 - i * 18} height="4" rx="2" fill={fill} opacity=".58" />
        </g>
      ))}
      <circle cx="46" cy="136" r="14" fill="var(--limo-fg)" />
      <Play x={40} y={129} width={14} height={14} fill="var(--limo-bg)" color="var(--limo-bg)" />
      {peaks.map((h, i) => (
        <rect
          key={i}
          x={72 + i * 3.4}
          y={136 - h}
          width="2.3"
          height={2 * h}
          rx="1"
          fill="currentColor"
          opacity={i < 21 ? 1 : 0.52}
        />
      ))}
      <text x="287" y="140" textAnchor="end">
        6.73
      </text>
    </>
  )
}

export function Minutes() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <text x="32" y="53" fontSize="17" fontFamily="serif" fontWeight="600">
        Daymark
      </text>
      <path d="M32 73H156M32 86H156M32 99H156M170 24V176" stroke="var(--limo-border)" />
      <path d="M34 67H127M34 80H102" stroke="var(--limo-muted)" strokeWidth="3" strokeLinecap="round" />
      <Sparkles x={32} y={108} width={14} height={14} />
      <rect x="32" y="130" width="122" height="32" rx="3" fill="currentColor" opacity=".12" />
      <path d="M32 130V162" stroke="currentColor" strokeWidth="2" />
      <path
        d="M53 115H122M42 142H133M42 150H107"
        stroke="var(--limo-fg)"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".75"
      />
      {["Nora Lin", "Jo Tan", "Ivo Reed"].map((name, i) => (
        <g key={name} transform={"translate(182 " + (46 + 43 * i) + ")"}>
          <circle cy="-4" cx="6" r="6" fill={["#8cb596", "#a39de1", "#e3a462"][i]} />
          <text x="17" fontWeight="600">
            {name}
          </text>
          <text x="108" textAnchor="end" className="secondary">
            {["00:08", "00:32", "00:54"][i]}
          </text>
          <path
            d="M18 11H104M18 19H83"
            stroke="var(--limo-muted)"
            strokeWidth="3"
            strokeLinecap="round"
            opacity=".66"
          />
        </g>
      ))}
    </>
  )
}
export function Launcher() {
  return (
    <>
      <path fill="#ecad98" d="M0 0H320V200H0Z" />
      <circle cx="267" cy="61" r="30" fill="#ffefc0" />
      <path d="M0 71L126 117L320 66V200H0Z" fill="#af7189" />
      <path d="M0 94L134 147L320 91V200H0Z" fill="#655577" />
      <path d="M0 133L180 199L320 129V200H0Z" fill="#36364f" />
      <rect className="sheet" x="45" y="30" width="230" height="140" rx="9" />
      <Search x={58} y={41} width={14} height={14} />
      <text x="80" y="52" fontWeight="600">
        Glint
      </text>
      <path d="M45 63H275" stroke="var(--limo-border)" />
      <rect x="51" y="69" width="218" height="24" rx="4" fill="currentColor" opacity=".13" />
      {[Sparkles, ListChecks, NotebookPen, ClipboardList].map((Icon, i) => (
        <g key={i} transform={"translate(58 " + (81 + i * 23) + ")"}>
          <rect
            y="-8"
            width="16"
            height="16"
            rx="4"
            fill={["#8456d9", "#3168bf", "#bc7624", "#188471"][i]}
          />
          <Icon x={2} y={-6} width={12} height={12} color="white" />
          <rect
            x="24"
            y="-2"
            width={[63, 49, 55, 77][i]}
            height="4"
            rx="2"
            fill="var(--limo-fg)"
            opacity=".8"
          />
          {i < 2 ? (
            <text x="201" y="3" textAnchor="end">
              Alt {i + 1}
            </text>
          ) : (
            <CornerDownLeft x={189} y={-6} width={12} height={12} />
          )}
        </g>
      ))}
    </>
  )
}
