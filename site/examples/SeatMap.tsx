import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SeatMap, type SeatMapRow } from "@limo-ui/react"

const en = {
  "Studio seating": "Studio seating",
  reserved: "reserved",
  unavailable: "unavailable",
  selected: "selected",
}
const copy = {
  en,
  "zh-CN": {
    "Studio seating": "工作室座位",
    reserved: "已预订",
    unavailable: "不可用",
    selected: "已选",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const reserved = new Set(["A2", "A4", "B3", "C1"])
const rows: SeatMapRow[] = ["A", "B", "C"].map((row) => ({
  label: row,
  seats: Array.from({ length: 5 }, (_, index) => {
    const id = row + (index + 1)
    return { id, label: id, status: reserved.has(id) ? "reserved" : "available" }
  }),
}))

export default function SeatMapExample() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <SeatMap
      label={t("Studio seating")}
      rows={rows}
      maxSelected={2}
      formatSeatLabel={(seat) =>
        seat.status && seat.status !== "available"
          ? seat.label + (locale === "zh-CN" ? "，" + t(seat.status) : ", " + seat.status)
          : seat.label
      }
      formatSelection={(count, max) =>
        locale === "zh-CN"
          ? t("selected") + " " + count + (max === undefined ? "" : " / " + max)
          : max === undefined
            ? count + " selected"
            : count + " of " + max + " selected"
      }
    />
  )
}
