import { AspectRatio } from "@limo-ui/react"

export default function Example() {
  return (
    <AspectRatio ratio={16 / 9} style={{ maxWidth: "24rem", borderRadius: "var(--limo-radius-lg)" }}>
      <img src="./photos/lake.jpg" alt="Mountain lake surrounded by trees" />
    </AspectRatio>
  )
}
