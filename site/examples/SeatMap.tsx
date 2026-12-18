import { SeatMap, type SeatMapRow } from "@limo-ui/react"

const reserved = new Set(["A2", "A4", "B3", "C1"])
const rows: SeatMapRow[] = ["A", "B", "C"].map((row) => ({
  label: row,
  seats: Array.from({ length: 5 }, (_, index) => {
    const id = row + (index + 1)
    return { id, label: id, status: reserved.has(id) ? "reserved" : "available" }
  }),
}))

export default function SeatMapExample() {
  return <SeatMap label="Studio seating" rows={rows} maxSelected={2} />
}
