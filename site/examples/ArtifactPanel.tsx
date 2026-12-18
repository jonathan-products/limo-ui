import { ArtifactPanel, type ArtifactRecord } from "@limo-ui/react"

const artifacts: ArtifactRecord[] = [
  {
    id: "summary",
    title: "Research summary",
    kind: "text",
    content:
      "Three themes passed the first review. Focus rings stayed visible across the light and dark samples.",
  },
  {
    id: "tokens",
    title: "Token values",
    kind: "code",
    filename: "tokens.css",
    language: "CSS",
    content: "--limo-unit: 4px;\n--limo-rounding: 1.25;",
  },
]

export default function ArtifactPanelExample() {
  return <ArtifactPanel label="Research artifacts" artifacts={artifacts} />
}
