import { DiffViewer } from "@limo-ui/react"
import type { Issue, Run } from "./dispatch"
import { brief, issueTitle, say, statement, type Locale } from "./words"

// Translate the two recorded snapshots independently, leaving user titles intact.
export function Delivery({ run, locale, issue }: { run: Run; locale: Locale; issue: Issue }) {
  function snapshot(text: string, revision: number) {
    if (locale === "en") return text
    return text
      .split("\n")
      .map((line, i) => {
        if (i === 0) return issueTitle(locale, issue)
        if (i === 1) return brief(locale, issue)
        if (i === 4) return statement(locale, "revision", revision)
        return say(locale, line)
      })
      .join("\n")
  }
  return (
    <DiffViewer
      label={say(locale, "Acceptance plan") + " v" + run.revision}
      before={snapshot(run.before, run.revision - 1)}
      after={snapshot(run.output!, run.revision)}
    />
  )
}
