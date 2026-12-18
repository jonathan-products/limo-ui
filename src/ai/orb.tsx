"use client"
import { useId } from "react"

export function AIOrb({ size = 64, active = false }: { size?: number; active?: boolean }) {
  const id = useId().replace(/:/g, "")
  const ref = (name: string) => "url(#" + id + name + ")"
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="limo-orb"
      data-active={active}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={id + "base"} cx=".38" cy=".18" r=".87">
          <stop stopColor="#efffff" />
          <stop offset=".36" stopColor="#9ae4ff" />
          <stop offset=".71" stopColor="#598bff" />
          <stop offset="1" stopColor="#c0cfff" />
        </radialGradient>
        <linearGradient id={id + "wave"} x1="0" y1=".6" x2="1" y2=".3">
          <stop stopColor="#0260ff" />
          <stop offset=".46" stopColor="#353ffd" />
          <stop offset=".79" stopColor="#589dff" />
          <stop offset="1" stopColor="#f4feff" />
        </linearGradient>
        <filter id={id + "soft"}>
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <clipPath id={id + "clip"}>
          <circle cx="50" cy="50" r="49" />
        </clipPath>
      </defs>
      <g clipPath={ref("clip")}>
        <circle cx="50" cy="50" r="49" fill={ref("base")} />
        <g filter={ref("soft")}>
          <path d="M-5 4C9 75 41 43 72 55S91 84 111 68V107H-5Z" fill={ref("wave")} />
          <path d="M-5 70C50 82 52 25 106 15V95H75Q28 103 -5 70Z" fill={ref("wave")} opacity=".82" />
          <path
            d="M-5 48C21 86 51 64 70 80S114 83 109 43"
            stroke="#defbff"
            strokeWidth="7"
            fill="none"
            opacity=".87"
          />
          <path d="M27 100Q0 62 34 55T78 3Q85 50 44 62T32 99" fill="#b5fbff" opacity=".96" />
        </g>
        <circle cx="50" cy="50" r="48.5" fill="none" stroke="#fff" opacity=".55" />
      </g>
    </svg>
  )
}
