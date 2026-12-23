const ink = "#1c2031"

function Eyes() {
  return (
    <g fill={ink}>
      <ellipse cx="19" cy="23" rx="1.1" ry="1.6" />
      <ellipse cx="30" cy="23" rx="1.1" ry="1.6" />
      <path d="M24 23l-1.5 4H25" opacity=".5" fill="none" stroke={ink} strokeLinecap="round" />
    </g>
  )
}

function Mae() {
  return (
    <>
      <rect width="48" height="48" fill="#ffc97d" />
      <path fill={ink} d="M7 38Q10 32 9 20Q8 3 24 3T39 21Q39 34 42 38Q29 44 7 38" />
      <path fill="#e2553d" d="M2 48Q4 38 19 37H29Q44 38 46 48" />
      <path fill="#ffc1a0" d="M19 30H29V39Q24 42 19 39" />
      <path fill="#cf7463" d="M19 31H29V35L19 38" />
      <path fill="#ffccac" d="M13 15Q12 33 24 35Q36 34 35 15" />
      <path fill={ink} d="M12 20L11 11Q21-1 36 11V20L29 19L27 13L27 19L15 20" />
      <Eyes />
      <path fill="#b04236" d="M21 29Q24 30 28 28Q25 34 21 29" />
      <path d="M17 26h2m11 0h2" stroke="#f89a89" strokeWidth="2" strokeLinecap="round" />
      <path fill="#bf3c32" d="M17 36Q24 39 31 36V41Q23 44 17 41" />
      <g fill="#ffe39b">
        <circle cx="13" cy="29" r="1.5" />
        <circle cx="35" cy="29" r="1.5" />
      </g>
    </>
  )
}

function Idris() {
  return (
    <>
      <rect width="48" height="48" fill="#96d8c4" />
      <path fill="#155669" d="M3 48Q6 37 18 36H30Q44 37 46 48" />
      <path fill="#874731" d="M18 26H30V38L24 43L18 38" />
      <path fill="#fbebbe" d="M18 35L24 42L15 40L16 37ZM30 35L24 42L33 40L32 37Z" />
      <path fill="#ad6445" d="M12 12H36L35 21C41 17 39 28 35 27Q34 36 24 36Q15 36 13 27C8 27 8 17 13 21" />
      <path
        fill={ink}
        d="M13 23L10 17Q6 13 11 10Q10 6 15 6Q16 1 21 4Q24 0 28 3Q33 1 34 6Q40 6 38 11Q42 13 38 16L35 23L33 14Q30 16 27 14Q22 17 16 14Z"
      />
      <path fill="#392332" d="M13 23L17 29L21 28H28L32 29L35 23Q35 37 24 37Q13 37 13 23" />
      <path fill="#fff1d6" d="M20 30H29Q25 35 20 30" />
      <Eyes />
      <g stroke="#ffe59b" fill="none" strokeWidth="1.35">
        <circle cx="19" cy="22" r="4.5" />
        <circle cx="30" cy="22" r="4.5" />
        <path d="M23.5 22h2M12 20l3 1M34 21l3-1" />
      </g>
    </>
  )
}

function Jo() {
  return (
    <>
      <rect width="48" height="48" fill="#f3bac3" />
      <path
        fill="#89332e"
        d="M10 38Q1 36 7 27Q1 21 8 16Q6 8 14 8Q18 0 26 4Q32 1 35 8Q42 8 40 16Q47 20 41 27Q47 37 36 39"
      />
      <path fill="#5b4cb3" d="M2 48Q4 35 24 36Q43 35 46 48" />
      <path fill="#e99566" d="M19 31H29V38Q24 46 19 38" />
      <path fill="#ba5b44" d="M19 31H29L19 38" />
      <path fill="#f7ae77" d="M12 14Q12 34 24 35Q37 34 36 14" />
      <path fill="#ac4029" d="M10 21Q6 11 18 7Q36 1 38 21Q30 19 28 12Q22 20 10 21" />
      <path d="M17 20l4-1M28 19l4 1" stroke="#a43c21" strokeWidth="1.6" strokeLinecap="round" />
      <Eyes />
      <path fill="#a3372b" d="M20 29H29Q25 36 20 29" />
      <path d="M12 26v5M36 26v5" stroke="#ffd575" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M8 43h32M6 47h36" stroke="#eddfef" strokeWidth="1.8" />
    </>
  )
}

function Leo() {
  return (
    <>
      <rect width="48" height="48" fill="#bdbafd" />
      <path fill="#f99d37" d="M2 48Q3 34 18 36H31Q45 35 46 48" />
      <path fill="#ec996d" d="M19 29H29V39L24 42L19 39" />
      <path
        fill="#fcbb8b"
        d="M12 13H36L35 21C40 18 40 27 35 27Q34 34 26 35H22Q14 33 13 27C8 27 8 18 13 21"
      />
      <path
        fill={ink}
        d="M13 23L10 19V12L8 10L15 9L13 5L20 6L25 2L26 5Q37 1 39 14L37 20L35 23L32 13L27 17L28 13Q24 17 15 17"
      />
      <Eyes />
      <path
        d="M14 21H23V24Q19 28 15 24ZM26 21H35L34 24Q30 28 26 24ZM23 22H26M22 30Q25 31 28 29"
        fill="none"
        stroke={ink}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path fill="#fff2cb" d="M18 35L24 41L30 35L34 37L30 43L24 41L19 43L14 37Z" />
    </>
  )
}

function Viewer() {
  return (
    <>
      <rect width="48" height="48" fill="#afdaec" />
      <path fill="#226351" d="M3 48Q5 37 18 36H30Q43 37 46 48" />
      <path fill="#f2af89" d="M18 28H30V38Q24 45 18 38" />
      <path fill="#ce785d" d="M18 30H30L18 38" />
      <path fill="#ffca9e" d="M12 13H36L35 21C40 18 40 27 35 27Q34 34 24 35Q14 34 13 27C8 27 8 18 13 21" />
      <path
        fill="#653632"
        d="M13 23Q7 19 10 14Q6 9 13 8Q13 2 21 5Q29-2 34 6Q41 6 38 14Q41 18 35 22L32 14Q25 20 23 14Q18 18 15 15"
      />
      <path
        d="M16 20Q18 18 21 19M28 19Q30 18 32 20"
        fill="none"
        stroke="#653632"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <Eyes />
      <path fill="#a74536" d="M20 29Q25 31 29 28Q25 35 20 29" />
      <path d="M16 37Q24 47 32 37" stroke="#d3eebd" strokeWidth="2" fill="none" />
    </>
  )
}

const portraits = [Mae, Idris, Jo, Leo, Viewer]

export function Portrait({ id }: { id: number }) {
  const Face = portraits[id] ?? Viewer
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 48 48" style={{ display: "block" }}>
      <Face />
    </svg>
  )
}

function Viaduct() {
  return (
    <g fill="#192c44">
      {[34, 66, 98, 130, 162, 194].map((x) => (
        <g key={x} transform={`translate(${x} 68)`}>
          <path d="M0 0H32V42H29V22C29 1 3 1 3 22V42H0Z" />
          <path d="M0 42V22Q0 5 16 5C9 5 3 12 3 22V42" fill="#48607a" />
          <path d="M0 1H32" stroke="#ef995e" />
        </g>
      ))}
      <path d="M30 66H226V68H30Z" />
      <path d="M30 65H226" stroke="#192c44" strokeWidth="2" strokeDasharray="1 4" />
    </g>
  )
}

function NightTrain() {
  return (
    <g transform="translate(45 54)">
      <rect y="8" width="151" height="3" fill="#12233d" />
      {[0, 31, 62, 93].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <rect width="30" height="10" rx="1.5" fill="#c73f36" />
          <path d="M1 1H29M0 7H30" stroke="#ffd287" />
          <path d="M3 4H29" stroke="#ffe9a5" strokeWidth="3" strokeDasharray="3 1.5" />
        </g>
      ))}
      <path fill="#e6593a" d="M124 10V0H143Q149 0 154 9L153 10Z" />
      <path fill="#ffe9a5" d="M126 2h9v3h-9ZM140 2h6l3 3h-9ZM124 7H153V8H124Z" />
      <path fill="#fff0ae" opacity=".55" d="M152 6L188 3V11L152 8" />
    </g>
  )
}

export function Cover() {
  return (
    <svg
      aria-hidden="true"
      width="100%"
      viewBox="0 0 340 108"
      preserveAspectRatio="xMidYMid slice"
      style={{ display: "block" }}
    >
      <rect width="340" height="108" fill="#1b3d60" />
      <path fill="#375d7d" d="M0 15L85 23L174 20L223 24L340 16V74H0" />
      <path fill="#897896" d="M0 24L108 33L199 31L239 33L340 24V80H0" />
      <path fill="#e49888" d="M0 34L152 44L251 39L340 35V80H0" />
      <circle cx="225" cy="29" r="18" fill="#ffe6ae" />
      <path fill="#ffbd87" d="M0 51L150 48L231 51L340 40V80H0M179 40L234 37L254 39Z" />
      <path
        stroke="#ffe7be"
        strokeLinecap="round"
        d="M62 7h.5M110 12h1M145 5h.5M176 15h.5M214 6h.5M261 11h1M314 6h.5M197 25h1M88 17h1M283 16h.5"
      />
      <path
        fill="#ffebc5"
        d="M153 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1ZM274 3l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z"
      />
      <path fill="#a46977" d="M0 55L102 39L151 47L179 33L209 53L230 49L272 33L340 49V70H0" />
      <path
        fill="#635979"
        d="M0 26L38 32L70 19L109 41L134 36L164 50L184 48L213 59L251 47L277 25L340 28V72H0"
      />
      <path
        fill="#eaa283"
        d="M70 19L96 34L85 31L92 39L75 27L69 29L62 23ZM277 25L257 49L275 38L270 46L291 26"
      />
      <path
        fill="#3c5372"
        d="M0 18L43 33L59 32L95 52L111 47L146 53L177 63L199 66L241 60L285 42L340 32V75H0"
      />
      <path fill="#46748a" d="M0 67H340V108H0" />
      <path
        fill="#ffa979"
        d="M162 67H264L209 70H242L193 73H233L218 76H241L203 77L214 73H180L200 70H166ZM204 80H230L219 83H197ZM191 88H211L201 90H190Z"
      />
      <path d="M52 73h28m67 4h28M95 85h29m16 6h12m15 8h20m-60-17h6m-47 14h18" stroke="#9bb1af" />
      <path fill="#233c56" d="M0 20L47 47L81 58L143 67H0ZM340 10L306 28L285 33L248 60L217 66H340Z" />
      <path
        d="M101 61h6m3 1h2m4 1h6m5 2h4m123-9h5m-16 5h4m4-2h2m8-6h4m5-2h2"
        stroke="#ffcf7f"
        strokeWidth="2"
        strokeDasharray="2 2"
      />
      <Viaduct />
      <NightTrain />
      <path
        fill="#1e4754"
        d="M214 65L266 56L340 23V108H146L181 96L222 89L234 75ZM0 40L47 64L62 96L115 108H0"
      />
      <path fill="#112b3b" d="M0 49L34 70L56 96L95 108H0ZM179 108L262 79L340 43V108Z" />
      {[
        [4, 16],
        [20, 39],
        [34, 50],
        [47, 71],
        [256, 59],
        [273, 48],
        [286, 37],
        [314, 30],
        [330, 7],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={`translate(${x} ${y})`}
          fill="#112b3b"
          d="M0 0L-6 18L-3 17L-11 31L-6 29L-16 48L-2 45V60H2V45L15 48L6 29L11 31L4 17L7 18Z"
        />
      ))}
    </svg>
  )
}
