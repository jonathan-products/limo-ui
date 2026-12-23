import { useId } from "react"

export function Cover() {
  const id = useId()
  return (
    <svg
      className="fn-cover"
      aria-hidden="true"
      viewBox="0 0 1060 202"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#9bbfb9" />
          <stop offset=".74" stopColor="#f8ddaf" />
        </linearGradient>
      </defs>
      <rect width="1060" height="202" fill={"url(#" + id + ")"} />
      <circle cx="630" cy="92" r="47" fill="#fff1bf" />
      <path
        fill="#fcf0cc"
        opacity=".66"
        d="M80 57h177l-34-5-8-4-24-2-6-6-27-1-16 4-15 7-31 3ZM700 78h224l-20-12-56-6-51 5-15 6Z"
      />
      <path
        fill="#8eaba1"
        d="M0 53 54 71 143 68 234 100 336 95 435 124 604 137H0Zm682 83 81-29 146-35 151-8v72Z"
      />
      <path
        fill="#597e78"
        d="M0 48 121 80 159 98 247 111 267 122 327 134H0Zm754 87 114-45 60-5 47-23 85-15v88Z"
      />
      <path fill="#659997" d="M0 133h1060v69H0z" />
      <path
        fill="#f4d699"
        d="M565 133h127l-33 5 49 2-71 3 23 3-81 3 59-7-92-2 54-4Zm20 24 82-5-32 5 21 1-106 5Zm-32 18 119-6-70 7-68 2Zm32 12 85-5-20 4-109 6Z"
      />
      <path
        fill="#264e4d"
        d="M0 76 46 87 57 105 93 109 120 128 243 142 278 157 363 166 419 187 514 202H0Zm733 79 37-22 41-2 13-19 76-7 31-12 129-10v78Z"
      />
      <path fill="#efe0b9" d="M777 129 782 73h11l6 56Z" />
      <path fill="#bf6649" d="m778 110 2-12h16l1 12ZM781 87l1-10h11l1 10Z" />
      <path fill="#243d3a" d="m776 62 11-8 12 8h-3v10h4v4h-25v-4h4V62Zm9 58h5v9h-5Z" />
      <path fill="#ffe3a5" d="M782 63h11v8h-11z" />
      <path
        fill="#193b3d"
        d="M734 151 769 130 814 124 845 109 904 111 962 90 1060 77v125H696l60-28 91-10Z"
      />
      <path fill="#305f59" d="m1059 134-89-9-42 6-99 5 65-23 50-6 116-29Z" />
      <path
        fill="none"
        stroke="#294742"
        strokeWidth="2"
        strokeLinecap="round"
        d="M396 63q8-1 13 5 4-8 10-8m-57-15q8-4 14 3 3-6 9-7m53 4q5-2 9 3 4-6 9-6"
      />
      <path
        stroke="#e3dbb9"
        fill="none"
        d="M282 142h79m82-2h37m-72 10h104m-62 7h18m-120 2h60m264 4h75m-26 19h-38m-253-8h78m-27 9h47"
      />
      <path fill="#fdf2cc" d="M481 134h18v-30Zm20 0h9l-9-20Z" />
      <path fill="#244746" d="M477 135h37l-4 4h-28Z" />
    </svg>
  )
}
