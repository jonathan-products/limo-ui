import { SourcePreview } from "@limo-ui/react"

const source = {
  id: "trace",
  title: "Run Trace reference",
  publisher: "Limo UI",
  url: "#/components/RunTrace",
  excerpt: "Inspect nested spans and compare when each step began, how long it took and its outcome.",
}

export default function SourcePreviewExample() {
  return <SourcePreview source={source} />
}
