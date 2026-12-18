import { ImageCompare } from "@limo-ui/react"

export default function Example() {
  return (
    <ImageCompare
      before="./photos/lake.jpg"
      after="./photos/lake.jpg"
      alt="Boathouse on a mountain lake"
      monochromeBefore
      defaultValue={41}
    />
  )
}
