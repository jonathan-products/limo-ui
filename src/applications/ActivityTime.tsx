"use client"

import { useEffect, useState } from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { Popover } from "../overlays/anchored.js"
import { CopyButton } from "../foundations/content.js"
import type { ActivityItem } from "./planning-collaboration.js"

function instant(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return NaN
  const date = value.slice(0, 10)
  const ms = Date.parse(value)
  return Number.isFinite(ms) && new Date(date).toISOString().startsWith(date) ? ms : NaN
}

// One clock per timeline, independent of item count or the identity of the host array.
export function useActivityClock(items: readonly ActivityItem[]) {
  const [now, setNow] = useState<number>()
  const running = items.some(
    (item) => item.timeMode && !item.completedAt && Number.isFinite(instant(item.dateTime)),
  )
  useEffect(() => {
    if (!running) return
    let wake: ReturnType<typeof setTimeout>
    function sync() {
      clearTimeout(wake)
      if (document.visibilityState === "hidden") return
      const tick = Date.now()
      setNow(tick)
      wake = setTimeout(sync, 1000 - (tick % 1000))
    }
    sync()
    document.addEventListener("visibilitychange", sync)
    window.addEventListener("pageshow", sync)
    return () => {
      clearTimeout(wake)
      document.removeEventListener("visibilitychange", sync)
      window.removeEventListener("pageshow", sync)
    }
  }, [running])
  return now
}

function elapsed(seconds: number) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":")
}

function relative(seconds: number, locale: LimoLocale) {
  const duration = Math.abs(seconds)
  const scale = duration < 60 ? 1 : duration < 3600 ? 60 : duration < 86400 ? 3600 : 86400
  const unit = scale === 1 ? "second" : scale === 60 ? "minute" : scale === 3600 ? "hour" : "day"
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(Math.trunc(seconds / scale), unit)
}

function ClockDetails({ start, dateTime }: { start: number; dateTime: string }) {
  const { locale } = useLimoLocale()
  const clock = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "long" })
  return (
    <div className="limo-activity-instant">
      <span>{clock.format(start)}</span>
      <bdi dir="ltr">{dateTime}</bdi>
      <CopyButton size="sm" text={dateTime}>
        {locale === "en" ? "Copy timestamp" : "复制时间戳"}
      </CopyButton>
    </div>
  )
}

export function ActivityTime({ item, now }: { item: ActivityItem; now?: number }) {
  const { locale } = useLimoLocale()
  const start = item.timeMode ? instant(item.dateTime) : NaN
  const finish = item.completedAt === undefined ? now : instant(item.completedAt)
  const exact = <time dateTime={item.dateTime}>{item.timeLabel}</time>
  if (!Number.isFinite(start) || finish === undefined || !Number.isFinite(finish)) return exact
  const seconds = Math.floor((finish - start) / 1000)
  if (item.timeMode === "relative") {
    return (
      <Popover
        title={locale === "en" ? "Event time" : "事件时间"}
        trigger={
          <button type="button" className="limo-activity-relative">
            <time aria-live="off" dateTime={item.dateTime}>
              {relative(-seconds, locale)}
            </time>
          </button>
        }
      >
        <ClockDetails start={start} dateTime={item.dateTime} />
      </Popover>
    )
  }
  const active = item.completedAt === undefined
  // A new run can arrive just after this timeline's shared one-second tick.
  if (seconds < 0 && (!active || seconds < -1)) return exact
  return (
    <span className="limo-activity-clock">
      {exact}
      <span
        role="timer"
        aria-live="off"
        aria-label={locale === "en" ? "Elapsed time" : "已用时间"}
        data-running={active || undefined}
        dir="ltr"
      >
        {elapsed(Math.max(0, seconds))}
      </span>
    </span>
  )
}
