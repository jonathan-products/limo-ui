import { lazy, Suspense } from "react"
import { Button } from "@limo-ui/react"
import type { DirectoryProps } from "./Directory"
import { CaseWorkspace } from "./Cases"
import type { Project } from "./registry"
import { featuredCopy, type CaseLocale } from "./projects"

export type CaseRouteProps =
  | DirectoryProps
  | {
      project: Project
      enter?: boolean
      locale?: CaseLocale
      theme: { dark: boolean; toggle: () => void }
    }

// Leave the workspace toolbar available even on a cold deep link.
const Page = lazy(() =>
  import("./Directory").catch(() => ({
    default: ({ locale = "en" }: DirectoryProps) => (
      <main className="page">
        <h1>{featuredCopy[locale].cases}</h1>
        <p role="alert">{featuredCopy[locale].failed}</p>
        <Button onClick={() => location.reload()}>{featuredCopy[locale].reload}</Button>
      </main>
    ),
  })),
)

export function CaseRoute(props: CaseRouteProps) {
  if ("project" in props)
    return (
      <CaseWorkspace
        key={props.project.id}
        entry={props.project}
        enter={props.enter}
        theme={props.theme}
        locale={props.locale}
      />
    )
  return (
    <Suspense
      fallback={
        <main className="page case-loading" aria-busy="true">
          <p role="status">{featuredCopy[props.locale ?? "en"].loading}</p>
        </main>
      }
    >
      <Page {...props} />
    </Suspense>
  )
}
