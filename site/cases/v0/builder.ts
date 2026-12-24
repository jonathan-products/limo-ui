import { useEffect, useState } from "react"
import { changes, generate, restore, seed, type Revision, type Design } from "./model"

export const stages = ["Reading request", "Updating design", "Checking preview"]
type Build = {
  prompt: string
  base: Revision
  phase: number
  paused?: boolean
  error?: string
}
type Project = { versions: Revision[]; selected: string; build?: Build }

function tick(project: Project, build: Build): Project {
  if (project.build !== build) return project
  const { versions, selected } = project
  const result = generate(build.base, build.prompt, "v" + (versions.length + 1))
  if (typeof result === "string") return { ...project, build: { ...build, error: result } }
  if (build.phase < stages.length - 1) return { ...project, build: { ...build, phase: build.phase + 1 } }
  return {
    versions: [...versions, result],
    // Browsing history while generating must not steal the reader's selection.
    selected: selected === build.base.id ? result.id : selected,
  }
}

export function useBuilder() {
  const [project, update] = useState<Project>({ versions: seed, selected: seed[1].id })
  const { versions, build, selected } = project
  const shown = versions.find((item) => item.id === selected)!
  const latest = versions[versions.length - 1]
  const running = !!build && !build.error && !build.paused
  useEffect(() => {
    if (!build || !running) return
    const timer = setTimeout(() => update((state) => tick(state, build)), 620)
    return () => clearTimeout(timer)
  }, [build, running])
  function send(prompt: string) {
    if (!build || build.error) update({ ...project, build: { base: shown, prompt, phase: 0 } })
  }
  function pause(paused: boolean) {
    if (build) update({ ...project, build: { ...build, paused } })
  }
  function discard() {
    update({ versions, selected })
  }
  function select(id: string) {
    update((state) => ({ ...state, selected: id }))
  }
  function save(design: Design) {
    const summary = changes(shown.design, design)
      .map((d) => d.label + " → " + d.after)
      .join(" · ")
    const next = {
      id: "v" + (versions.length + 1),
      base: shown.id,
      design,
      prompt: "Edit design.json from " + shown.id,
      summary,
    }
    update({ versions: [...versions, next], selected: next.id })
  }
  function rollBack() {
    const copy = restore(shown, "v" + (versions.length + 1))
    update({ versions: [...versions, copy], selected: copy.id })
  }
  return { shown, latest, versions, build, running, send, pause, discard, select, save, rollBack }
}

export type Builder = ReturnType<typeof useBuilder>
