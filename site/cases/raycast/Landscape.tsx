export function Landscape() {
  return (
    <svg className="gl-art" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <circle cx="1275" cy="294" r="83" fill="var(--gl-sun)" />
      <path
        fill="var(--gl-range)"
        d="M0 460 131 405 175 409 295 348 347 372 436 331 553 384 662 386 866 335 885 338 1033 306 1188 407 1311 367 1353 378 1420 352 1462 355 1600 309V1000H0Z"
      />
      <path
        fill="var(--gl-hill)"
        d="M0 360 93 401 167 422 303 503 495 492 655 517 891 434 1156 511 1259 446 1294 451 1435 390 1520 394 1600 364V1000H0Z"
      />
      <path
        fill="var(--gl-bay)"
        d="M0 517 Q222 489 410 564 T890 608 Q1171 555 1415 530 L1600 454V1000H0Z"
      />
      <path
        fill="var(--gl-near)"
        d="M0 420Q142 482 215 504T450 596L800 774Q1026 713 1250 681T1600 580V1000H0Z"
      />
      <path
        fill="var(--gl-close)"
        d="M0 616Q130 656 194 699T480 820L690 910 845 966Q1110 835 1200 818T1600 632V1000H0Z"
      />
      <g fill="none" stroke="var(--gl-near)" strokeWidth="2.1" strokeLinecap="round">
        <path d="M236 259q7 -1 12 6 3-8 12-10M280 242q6 0 9 4 1-6 8-7M217 231q4 0 7 3 3-5 8-6" />
      </g>
    </svg>
  )
}
