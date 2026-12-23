import { useId } from "react"

const inks = {
  dusk: {
    zenith: "#0b1049",
    blue: "#3542ac",
    horizon: "#ff8b77",
    sun: "#ffaf70",
    white: "#fff0cb",
    glint: "#ff734d",
    haze: "#b08acb",
    rock: "#676ace",
    shadow: "#2c368d",
    hill: "#191e60",
    ink: "#0d1238",
  },
  tide: {
    zenith: "#041e28",
    blue: "#12636d",
    horizon: "#aadbb1",
    sun: "#ffe37c",
    white: "#fff9d8",
    glint: "#ff9a55",
    haze: "#84cfba",
    rock: "#3d9e95",
    shadow: "#18686e",
    hill: "#084449",
    ink: "#062630",
  },
  ember: {
    zenith: "#280f40",
    blue: "#763261",
    horizon: "#ff623a",
    sun: "#ff985e",
    white: "#fff2c2",
    glint: "#f74e35",
    haze: "#fb8f85",
    rock: "#c3485c",
    shadow: "#812f54",
    hill: "#4a2147",
    ink: "#221331",
  },
}
type Inks = (typeof inks)[keyof typeof inks]

// Group tiny marks into paths so thumbnail grids don't create one node per star.
const stars = Array.from({ length: 117 }, (_, i) => {
  const x = (i * 307 + i * i * 53) % 640
  const y = (i * 73 + i * i * 7) % 345
  return "M" + x + " " + y + "h.15"
}).join("")
const flecks = Array.from(
  { length: 71 },
  (_, i) => "M" + ((i * 37) % 53) + " " + ((i * 23 + i * i * 5) % 47) + "h.23",
).join("")

function Sky({ c, id, scene }: { c: Inks; id: string; scene: number }) {
  const [x, y, r] = [
    [275, 265, 148],
    [409, 316, 67],
    [243, 227, 84],
    [433, 240, 106],
    [331, 251, 106],
  ][scene]
  return (
    <>
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor={c.zenith} />
          <stop offset=".35" stopColor={c.blue} />
          <stop offset=".63" stopColor={c.horizon} />
        </linearGradient>
        <linearGradient id={id + "sun"} x2=".25" y2="1">
          <stop stopColor={c.white} />
          <stop offset=".56" stopColor={c.sun} />
          <stop offset="1" stopColor={c.glint} />
        </linearGradient>
        <pattern id={id + "grain"} width="53" height="47" patternUnits="userSpaceOnUse">
          <path d={flecks} stroke={c.white} strokeLinecap="round" strokeWidth="1.2" />
        </pattern>
      </defs>
      <path fill={"url(#" + id + "sky)"} d="M0 0H640V640H0z" />
      <g fill="none" stroke={c.white}>
        <path d={stars} strokeWidth="2" strokeLinecap="round" opacity=".68" />
        <path d="M-50 364Q182 49 609 119M35 27Q242 95 318 345" opacity=".24" strokeWidth=".8" />
        <circle cx={x} cy={y} r={r + 18} opacity=".45" strokeWidth=".65" />
        <circle cx={x} cy={y} r={r + 33} opacity=".35" strokeDasharray="2 6" />
      </g>
      <circle cx={x} cy={y} r={r} fill={"url(#" + id + "sun)"} />
      <g fill={c.white}>
        <path d="M134 101l2 11 9 2-9 2-2 11-2-11-9-2 9-2zm364 61 2 15 12 2-12 2-2 15-2-15-12-2 12-2zM400 74l1 6 6 1-6 1-1 6-1-6-6-1 6-1z" />
        <circle cx="79" cy="233" r="3" />
        <circle cx="547" cy="98" r="2.5" />
        <circle cx="215" cy="85" r="1.8" />
        <circle cx="365" cy="157" r="2" />
      </g>
      <path
        fill={c.white}
        opacity=".38"
        d="M0 265l113 3 57 7H0zm640-34-75 4-66 6h141zm0 13-99 2 99 3zM52 314l108-6 98 6z"
      />
    </>
  )
}
function Ranges({ c }: { c: Inks }) {
  return (
    <>
      <path
        fill={c.haze}
        d="M0 294l37-7 26 14 12-1 61 32 55-12 37 19 28-8 77 29 91-37 31 6 49-26 24 7 57-49 25 1 30-26V640H0z"
      />
      <path
        fill={c.rock}
        d="M0 279l55 36 44 11 88 47 59-17 54 31 78 15 62-41 72-9 88-54 12 2 28-17V640H0z"
      />
      <path
        fill={c.sun}
        d="m0 279 55 36 44 11 88 47-76-32-42-8-6-8-38-16zm440 82 72-9 88-54-32 31-30 10-23 18z"
      />
      <path
        fill={c.shadow}
        d="M0 328l69 17 58 44 11-5 119 41 41-10 25 12 46-25 55-2 95-32 34-1 87-55V640H0z"
      />
      <path
        fill={c.hill}
        d="M0 367l99 31 24-1 107 50 26 34 18 7 23 52H0zm640 1-51 10-58 37-49 5-87 39-33 108h278z"
      />
    </>
  )
}
function Dome({ c }: { c: Inks }) {
  return (
    <>
      <path fill={c.ink} d="M292 344a98 98 0 0 1 196 0v78H292z" />
      <path fill={c.white} d="M292 344a98 98 0 0 1 98-98c-36 0-58 56-58 98z" />
      <path fill={c.rock} d="M390 246a98 98 0 0 1 98 98H369c0-50 5-98 21-98" />
      <path fill={c.shadow} d="M390 246c57 1 98 44 98 98h-36c0-49-30-92-62-98" />
      <path
        fill="none"
        stroke={c.white}
        strokeWidth="1.7"
        opacity=".6"
        d="M390 246q35 26 35 98m-35-98q-3 40-2 98"
      />
      <path fill="none" stroke={c.ink} strokeWidth="5" d="M316 279h51m-64 24h60" />
      <g transform="rotate(32 350 311)">
        <path fill={c.ink} d="M222 293h136v37H222z" />
        <path fill={c.rock} d="M226 297h115v10H226z" />
        <path fill={c.white} d="M226 296h115v4H226z" />
        <path fill={c.ink} d="M211 287h21v49h-21zm35 3h6v43h-6zm66 0h8v43h-8z" />
        <path stroke={c.glint} strokeWidth="3" d="M215 290v42" />
      </g>
      <path fill={c.ink} d="M282 342h216v10H282zm-49 46h64v34h-64zm248-20h47v54h-47z" />
      <path fill={c.white} d="M286 342h85v3h-85zm6 11h63v69h-63zm-55 39h41v30h-41z" />
      <path fill={c.sun} d="M326 353h29v69h-29zm38 0h42v5h-42z" />
      <path fill={c.shadow} d="M355 353h133v69H355zm144 20h18v49h-18z" />
      <path fill={c.ink} d="M295 363h189v17H295zm20 32h18v27h-18zm51-5h16v32h-16zm23 0h13v32h-13z" />
      <path fill={c.glint} d="M316 403h10v19h-10zm54-9h8v28h-8z" />
      <path stroke={c.sun} strokeWidth="8" strokeDasharray="10 5" d="M301 371h155" />
      <path stroke={c.ink} strokeWidth="2" d="M237 388v-50m-4 10h9m-5 11 18 29m252-20v-40" />
      <circle fill={c.glint} cx="237" cy="337" r="3" />
    </>
  )
}
function Crag({ c }: { c: Inks }) {
  return (
    <>
      <path fill={c.hill} d="M0 563l94-30 21-21 70-17 24-41 26-35 300 1 26 21 42 4 37 29v166H0z" />
      <path fill={c.ink} d="M0 589l101-21 73-69 99-31 24-34 83-14 158 1 69 19 33 35v165H0z" />
      <path fill={c.rock} d="M235 419h146l-82 15-33 32-54 7 18-28-18 7zm-27 43-17 37-24 3 20-12z" />
      <path
        fill={c.glint}
        d="M252 640l70-37 150-49-2-9-113-58-8-14 12-13 90-19-42-20h13l50 18-6 9-89 23 9 11 133 57 12 16-31 19-116 66z"
      />
      <path fill={c.white} d="M480 522l39 17 12 16-31 19-116 66h-16l129-70 25-15-7-12z" />
    </>
  )
}
function Canyon({ c }: { c: Inks }) {
  return (
    <>
      <path fill={c.white} d="M598 13 244 272l-22 4 9-13z" />
      <path stroke={c.sun} strokeWidth="2" d="m501 67-189 130m8 31 107-84" />
      <circle cx="229" cy="270" r="11" fill={c.white} />
      <path
        fill={c.hill}
        d="M0 260h130l8 79 40 21 17 83 105 75-16 41 155-72 47-95 32-5 3-81 119-37v371H0z"
      />
      <path
        fill={c.glint}
        d="M75 260h55l8 79 40 21 17 83 105 75-100-43-67-72-7-40-27-11zM640 269l-119 37-3 81-32 5-47 95 64-64 45-26 24-84z"
      />
      <path
        fill={c.sun}
        d="M338 640q-79-62 19-93t-48-69q-56-17 40-42-53 21-19 32 184 40 61 90-51 21 73 82z"
      />
      <path
        fill={c.ink}
        d="M0 342l85 55 16 81 125 22 32 70 85 70H0zm640 42-79 68-24 73-87 32 22 40 85 43h83z"
      />
    </>
  )
}
function Tripod({ c }: { c: Inks }) {
  return (
    <>
      <ellipse
        cx="243"
        cy="227"
        rx="132"
        ry="20"
        fill="none"
        stroke={c.white}
        strokeWidth="7"
        transform="rotate(-21 243 227)"
      />
      <path d="M0 459l182-15 93-20 195-4 170 57v163H0z" fill={c.ink} />
      <path d="M18 460l163-16 94-20 195-4-132 11-23 10-117 8z" fill={c.glint} />
      <path stroke={c.ink} strokeWidth="13" d="m326 447 60-137 63 140m-63-140v137" />
      <path stroke={c.sun} strokeWidth="3" d="m319 447 60-137m0 0v137" />
      <g transform="rotate(30 386 305)">
        <path d="M282 284h168v42H282z" fill={c.white} />
        <path d="M282 296h168v30H282z" fill={c.hill} />
        <path
          fill={c.ink}
          d="M269 276h26v58h-26zm72 3h11v52h-11zm49 0h11v52h-11zm43 1h23v50h-23zm20 16h40v17h-40z"
        />
        <path fill={c.glint} d="M301 296h10v30h-10zm114 0h11v30h-11z" />
      </g>
      <circle cx="386" cy="328" r="20" fill={c.ink} />
      <circle cx="386" cy="328" r="8" fill={c.rock} />
    </>
  )
}
function Dish({ c }: { c: Inks }) {
  return (
    <>
      <path fill={c.ink} d="M-30 0-9-92H9L30 0H17L0-48-17 0z" />
      <g transform="translate(0 -91) rotate(28)">
        <path d="M-83-49Q0 74 83-49z" fill={c.ink} />
        <path d="M-83-49Q0 62 83-49z" fill={c.white} />
        <path d="M-12-49Q0-6 55-49z" fill={c.sun} />
        <path fill="none" stroke={c.ink} strokeWidth="3" d="m-76-49 76-51 76 51H-76M0-100v56" />
        <path d="M-8-111H8v16H-8z" fill={c.ink} />
      </g>
    </>
  )
}
function ArrayField({ c }: { c: Inks }) {
  return (
    <>
      <path fill={c.hill} d="M0 402l191-16 449 62v192H0z" />
      <g transform="translate(177 398) scale(.55)">
        <Dish c={c} />
      </g>
      <g transform="translate(531 440) scale(.75)">
        <Dish c={c} />
      </g>
      <path fill={c.ink} d="M0 459l333-43 307 25v199H0z" />
      <g transform="translate(338 425) scale(1.19)">
        <Dish c={c} />
      </g>
      <path
        stroke={c.white}
        fill="none"
        strokeWidth="2"
        d="M371 201q23 2 36 18m-36-33q36-2 49 25m-49-40q43-3 62 33"
      />
    </>
  )
}
function Visitors({ c }: { c: Inks }) {
  return (
    <>
      <g transform="translate(145 151) scale(.48)">
        <Dome c={c} />
      </g>
      <path fill={c.hill} d="M0 507l161-86 65-23 31-47h153l60 61 170 39v189H0z" />
      <path fill={c.ink} d="M0 472l143 30 105-50 197-14 195 41v161H0z" />
      <path fill={c.sun} d="m261 452 113-60-58-40h15l71 39-99 58z" />
      <g fill={c.ink}>
        <circle cx="298" cy="374" r="11" />
        <circle cx="344" cy="396" r="9" />
        <path d="M286 389q10-10 24-1l6 35-11 43-7-34-13 35-1-48zm48 20q9-9 22-1l6 29-9 23-8-20-10 20-2-23z" />
      </g>
      <path fill="none" stroke={c.ink} strokeWidth="7" d="m295 394-23 3-23-20m55 20 32 21" />
    </>
  )
}
const motifs = [Dome, Canyon, Tripod, ArrayField, Visitors]
export function Observatory({ scene, palette }: { scene: number; palette: keyof typeof inks }) {
  const id = useId()
  const c = inks[palette]
  const index = Math.abs(Math.trunc(scene)) % motifs.length
  const Motif = motifs[index]
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 640 640"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      style={{ display: "block" }}
    >
      <Sky c={c} id={id} scene={index} />
      <Ranges c={c} />
      <Motif c={c} />
      {index === 0 && <Crag c={c} />}
      <path d="M0 0H640V640H0z" opacity=".15" fill={"url(#" + id + "grain)"} />
    </svg>
  )
}
