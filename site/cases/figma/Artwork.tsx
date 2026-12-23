import {
  ArrowRight,
  ArrowUpRight,
  BatteryFull,
  Bike,
  Mountain,
  Navigation,
  Signal,
  Wifi,
} from "lucide-react"
import type { Frame, Layer } from "./model"
import type { Words } from "./words"

function Pass() {
  return (
    <svg viewBox="0 0 300 258" aria-hidden="true">
      <circle cx="209" cy="66" r="41" fill="#fff3b5" />
      <path fill="#f9cb99" d="M0 94 62 70l50 18 57-31 58 38 49-22 24 17v93H0Z" />
      <path fill="#e16546" d="M0 98 59 54 100 95l22-11 76 30 61-19 41-32v117H0Z" />
      <path fill="#9c3f33" d="M0 65 71 101 125 119 157 134 217 117 265 100 300 108v80H0Z" />
      <path fill="#542f38" d="M0 99 51 112 101 139l59 5 61-25 79-12v151H0Z" />
      <path fill="#263a34" d="M0 120 58 147 99 159l90-7 39-15 72-7v128H0Z" />
      <path fill="#cfcdaf" d="M200 133Q29 155 198 167T45 258H300v-31q-32-46-106-52-154-18 6-42" />
      <path fill="#676658" d="M202 133Q44 155 199 166T89 258h211v-12q-36-54-115-68-119-22 17-45" />
      <path
        stroke="#f3dbad"
        strokeWidth="2"
        strokeDasharray="14 13"
        fill="none"
        d="M239 258q45-55-46-81t-14-39"
      />
      <path fill="#162922" d="M0 147 42 185l98 19 28 19-132 35H0Zm300 78-83-37-8-18 91-36Z" />
      <ellipse cx="144" cy="229" rx="65" ry="3.4" fill="#101d19" opacity=".42" />
      <g stroke="#fff1c6" fill="none" opacity=".65">
        {[110, 180].map((x) => (
          <g key={x}>
            <circle cx={x} cy="207" r="23" />
            {Array.from({ length: 6 }, (_, i) => (
              <path
                key={i}
                transform={"rotate(" + i * 30 + " " + x + " 207)"}
                d={"M" + x + " 187v40"}
                strokeWidth=".55"
              />
            ))}
          </g>
        ))}
      </g>
      <g stroke="#18252a" strokeWidth="3.3" fill="none">
        <circle cx="110" cy="207" r="21" />
        <circle cx="180" cy="207" r="21" />
      </g>
      <g stroke="#ed7546" strokeWidth="3.3" strokeLinejoin="round" fill="none">
        <path d="M110 207 132 172l14 35H110l24-32 36-3-24 35m17-47 17 47" />
      </g>
      <path d="M122 171h16m24-11h15l-3 8" stroke="#171e23" strokeWidth="4" fill="none" />
      <path
        stroke="#1d2427"
        strokeWidth="8"
        strokeLinecap="round"
        fill="none"
        d="M140 167 115 188l23 13m-2-36 24 16-15 25"
      />
      <path fill="#21282d" d="M126 164q-4 11 16 16l14-10-17-15Z" />
      <path fill="#dafa52" d="m126 164 18-26 18-3 5 9-21 22Z" />
      <path stroke="#ffad76" strokeWidth="5.5" strokeLinecap="round" fill="none" d="m156 146 2 12 16 3" />
      <circle cx="167" cy="133" r="8" fill="#ffa46e" />
      <path d="M157 135q-1-17 18-11l5 7-14 1-3 4Z" fill="#182b2a" />
      <g stroke="#fff1c5" strokeWidth="1.2" fill="none" opacity=".8">
        <path d="M0 20h67m-35 6h65M220 25h80M22 119l51 17m-61-6 36 11M290 119l-35 7" />
      </g>
    </svg>
  )
}
function Trail() {
  return (
    <svg viewBox="0 0 300 237" aria-hidden="true" fill="none">
      <g stroke="#fbffda" opacity=".19" strokeWidth=".8">
        {Array.from({ length: 24 }, (_, i) => (
          <path
            key={i}
            transform={"translate(0 " + (i * 11 - 58) + ")"}
            d="M-10 62C47-21 98 122 155 40S240 2 314 38"
          />
        ))}
      </g>
      <path d="M-10 188Q74 175 80 141T119 104 180 35 228-8" stroke="#79c2d0" strokeWidth="7" opacity=".7" />
      <path
        d="M-5 204 75 162 109 176 150 149 183 161 250 103 306 90M262-3 242 48 243 88 220 130 238 155 229 184 288 249"
        stroke="#ebdcb3"
        strokeWidth="2"
        opacity=".55"
      />
      <path
        stroke="#d5fa63"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
        d="M79 169 51 155l18-17 8-28 25-10 19-24 5-22 21-6 10 8 20-6 13 29 32 5 9 18-24 21 8 16-38 25-11-13-28 18-18-10-18 1Z"
      />
      <circle cx="79" cy="169" r="10" fill="white" stroke="#d5fa63" strokeWidth="2" />
      <circle cx="79" cy="169" r="5" fill="#20352b" />
      <circle cx="190" cy="79" r="7" fill="#ff795a" stroke="#fff" strokeWidth="2" />
      <path fill="#f0f4e8" d="m249 51 9-23 8 23-8-6Z" />
    </svg>
  )
}
function Chart({ bars }: { bars: boolean }) {
  return (
    <svg viewBox={bars ? "0 0 300 142" : "0 0 300 69"} aria-hidden="true">
      {bars ? (
        Array.from({ length: 35 }, (_, i) => {
          const h = 25 + Math.abs(Math.sin(i * 0.42) * 48) + (i % 4) * 5
          return (
            <rect
              key={i}
              x={12 + 8 * i}
              y={123 - h}
              width="5.8"
              height={h}
              rx="2.9"
              fill={h > 70 ? "#ff8e6b" : "#d5fa63"}
            />
          )
        })
      ) : (
        <>
          <path
            d="M0 61 12 51 19 57 46 38 72 48 89 37 98 43 134 18 148 25 158 12 175 28 191 25 203 37 215 33 240 53 271 45 300 60V70H0Z"
            fill="#9cb575"
          />
          <path
            d="M0 67 63 48 77 54 96 46 119 58 147 39 158 43 176 32 208 53 225 48 247 62 281 58 300 64V70H0Z"
            fill="#416452"
          />
          <path d="M158 6v62" stroke="#253d2b" strokeDasharray="2 2" />
          <circle cx="158" cy="12" r="4" fill="#fc7456" stroke="#263927" />
        </>
      )}
    </svg>
  )
}
export function foreground(fill: string) {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(fill.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.22 ? "#151d16" : "#ffffff"
}
export function Artwork({ layer, frame, w }: { layer: Layer; frame: Frame; w: Words }) {
  const live = frame === "ride"
  switch (layer.id) {
    case "canvas":
      return (
        <>
          <span className="fg-status">
            9:41
            <Signal size={13} />
            <Wifi size={14} />
            <BatteryFull size={18} />
          </span>
          <span className="fg-brand">
            <Bike size={19} />
            Switchline <span>{live ? w.now : w[frame]}</span>
          </span>
          {frame === "explore" && <strong className="fg-discover">{w.discover}</strong>}
        </>
      )
    case "poster":
      return (
        <>
          <Pass />
          <span className="fg-tag">{w.spotlight}</span>
        </>
      )
    case "map":
      return (
        <>
          <Trail />
          <span className="fg-map-tag">
            <Mountain size={14} /> 872 m
          </span>
        </>
      )
    case "route":
    case "feature":
      return (
        <span className="fg-title">
          <strong>{w.route}</strong>
          <span>
            {w.region} · {w.loop}
          </span>
          <ArrowUpRight size={21} />
        </span>
      )
    case "stats":
      return (
        <span className="fg-stats">
          {(live
            ? [
                [w.power, "228 W"],
                [w.pace, "84 rpm"],
                [w.elapsed, "1:08:42"],
              ]
            : [
                [w.distance, "38.4 km"],
                [w.gain, "642 m"],
                [w.time, "2:15 h"],
              ]
          ).map(([label, value]) => (
            <span key={label}>
              {label}
              <strong>{value}</strong>
            </span>
          ))}
        </span>
      )
    case "intervals":
      return (
        <>
          <Chart bars />
          <span className="fg-chart-label">{w.intervals}</span>
        </>
      )
    case "climb":
      return (
        <>
          <Chart bars={false} />
          <span className="fg-chart-label">{w.climb}</span>
        </>
      )
    case "speed":
      return (
        <span className="fg-speed">
          {w.speed}
          <strong>26.8</strong>km/h
        </span>
      )
    default:
      return (
        <span className="fg-cta">
          {w[layer.id]}
          {layer.id === "start" ? <Navigation size={18} /> : <ArrowRight size={18} />}
        </span>
      )
  }
}
