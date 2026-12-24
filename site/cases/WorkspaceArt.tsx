import {
  AudioLines,
  CalendarDays,
  CirclePlay,
  Headphones,
  Kanban,
  Mic,
  TriangleAlert,
  UserPlus,
} from "lucide-react"

// Small snapshots of the local examples. Home does not import any workspace fixtures.
export function Incident() {
  const events = [2, 0, 0, 0, 0, 0, 3, 8, 14, 11, 23, 16]
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <TriangleAlert x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        BOX-184
      </text>
      <text x="286" y="45" fontWeight="600" textAnchor="end">
        TypeError
      </text>
      <path d="M18 57H302M32 117H288" stroke="var(--limo-border)" />
      <path d="M160 64V117" stroke="currentColor" strokeDasharray="3 3" />
      <text x="152" y="73" className="secondary" textAnchor="end">
        4.8.0
      </text>
      {events.map((n, i) => (
        <rect
          key={i}
          x={35 + i * 21}
          y={117 - 2 * n}
          width="18"
          height={2 * n}
          rx="2"
          fill="currentColor"
        />
      ))}
      <text x="34" y="92" fontSize="17" fontWeight="600">
        {events.reduce((sum, n) => sum + n, 0)}
      </text>
      <text x="34" y="137" className="secondary">
        checkout/hold.ts
      </text>
      <rect x="32" y="143" width="256" height="21" rx="4" fill="currentColor" opacity=".12" />
      <path d="M34 145V162" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <text x="43" y="157" fontFamily="Geist Mono Variable, monospace">
        48　seat: hold.seatId,
      </text>
    </>
  )
}

export function Conversion() {
  const counts = [1047, 826, 587, 442]
  const heights = counts.map((n) => (n / counts[0]) * 68)
  const icons = [UserPlus, Mic, AudioLines, CirclePlay]
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <Headphones x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        Inlet
      </text>
      <text x="286" y="46" textAnchor="end" fontWeight="650" fontSize="15">
        {((100 * counts[3]) / counts[0]).toFixed(1)}%
      </text>
      <path d="M18 57H302M32 144H288" stroke="var(--limo-border)" />
      {icons.map((Icon, i) => (
        <g key={i} transform={`translate(${37 + i * 65} 144)`}>
          {i < 3 && (
            <path d={`M51 0V-${heights[i]}L65 -${heights[i + 1]}V0Z`} fill="currentColor" opacity=".17" />
          )}
          <rect
            width="51"
            y={-heights[i]}
            height={heights[i]}
            rx="3"
            fill="currentColor"
            opacity={i === 3 ? 1 : 0.65}
          />
          <text x="25.5" y={-heights[i] - 5} textAnchor="middle" fontWeight="600">
            {counts[i].toLocaleString("en-US")}
          </text>
          <Icon x={19} y={8} width={13} height={13} />
        </g>
      ))}
    </>
  )
}

function Cover({ index }: { index: number }) {
  const sky = ["#f3c599", "#a1d6df", "#b6b6f2"][index]
  const land = ["#ba6246", "#346576", "#59569b"][index]
  return (
    <g>
      <rect width="69" height="43" rx="4" fill={sky} />
      <circle cx={index === 2 ? 49 : 18} cy="14" r="7" fill="#fff4ce" />
      <path
        d={
          [
            "M0 26Q23 19 42 28T69 24V39H0Z",
            "M0 32L25 23L37 26L69 15V39H0Z",
            "M0 28L23 11L43 30L56 24L69 31V39H0Z",
          ][index]
        }
        fill={land}
        opacity=".52"
      />
      {index === 1 && (
        <g fill="#fff7dc">
          <path d="M42 30L44 12H50L52 30Z" />
          <path d="M42 12L47 7L52 12Z" fill={land} />
          <rect x="46" y="15" width="2" height="3" fill={land} />
        </g>
      )}
      <path
        d={
          ["M0 30Q21 36 38 29T69 27", "M0 37L31 31L52 28L69 23", "M0 29L20 33L38 24L61 34L69 31"][index] +
          "V39Q69 43 65 43H4Q0 43 0 39Z"
        }
        fill={land}
      />
    </g>
  )
}

export function Editorial() {
  return (
    <>
      <rect className="sheet" x="18" y="24" width="284" height="152" rx="10" />
      <Kanban x={32} y={34} width={15} height={15} />
      <text x="54" y="45" fontWeight="600">
        Atlas
      </text>
      <CalendarDays x={224} y={34} width={14} height={14} />
      <text x="286" y="45" className="secondary" textAnchor="end">
        2027-04
      </text>
      <path d="M18 57H302" stroke="var(--limo-border)" />
      {["Yuna", "Nia", "Theo"].map((owner, i) => (
        <g key={owner} transform={`translate(${30 + i * 89} 68)`}>
          <circle cx="6" cy="4" r="4" fill={["#d4823b", "#7b59bc", "#208879"][i]} />
          <rect x="16" y="1" width="37" height="6" rx="3" fill="currentColor" opacity=".25" />
          <rect
            y="15"
            width="81"
            height="81"
            rx="6"
            fill="none"
            stroke={i === 1 ? "currentColor" : "var(--limo-border)"}
          />
          <g transform="translate(6 21)">
            <Cover index={i} />
          </g>
          <rect x="7" y="71" width={57 - i * 5} height="4" rx="2" fill="var(--limo-fg)" opacity=".55" />
          <circle cx="11" cy="85" r="4.5" fill="currentColor" opacity=".5" />
          <text x="20" y="88" className="secondary">
            {owner}
          </text>
        </g>
      ))}
    </>
  )
}
