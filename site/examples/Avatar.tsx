import { Avatar } from "@limo-ui/react"

export default function Example() {
  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}
    >
      <Avatar size="lg" fallback="SC" src="./photos/1494790108377-be9c29b29330.jpg" alt="Sofia" />
      <Avatar size="lg" fallback="JW" src="./photos/1500648767791-00dcc994a43e.jpg" alt="James" />
      <Avatar size="lg" fallback="SM" />
    </div>
  )
}
