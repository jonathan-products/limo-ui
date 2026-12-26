const markElements = { bold: "strong", italic: "em", underline: "u" } as const
export type RichTextMark = keyof typeof markElements

export interface RichTextRun {
  text: string
  marks?: readonly RichTextMark[]
  /** Only absolute HTTP(S) addresses without credentials are actionable. */
  href?: string
}

export const marks: readonly RichTextMark[] = ["bold", "italic", "underline"]
const blocks = new Set(["DIV", "P", "LI", "BLOCKQUOTE"])

function marksFor(element: HTMLElement, inherited: readonly RichTextMark[]) {
  const tag = element.tagName.toLowerCase()
  return marks.filter((mark) => {
    return (
      inherited.includes(mark) ||
      tag === markElements[mark] ||
      (mark === "bold" && tag === "b") ||
      (mark === "italic" && tag === "i")
    )
  })
}

export function readRuns(root: HTMLElement | DocumentFragment) {
  const runs: RichTextRun[] = []
  function append(text: string, active: readonly RichTextMark[], href?: string) {
    if (text) runs.push({ text, ...(active.length ? { marks: active } : {}), ...(href ? { href } : {}) })
  }

  function read(node: Node, inherited: readonly RichTextMark[], href?: string) {
    if (node.nodeType === 3) {
      append(node.textContent ?? "", inherited, href)
      return
    }
    if (node.nodeType !== 1) return
    const element = node as HTMLElement
    if (blocks.has(element.tagName) && runs.length && !runs.at(-1)?.text.endsWith("\n")) append("\n", [])
    if (element.tagName === "BR") {
      if (element.parentNode !== root || root.childNodes.length > 1) append("\n", inherited)
      return
    }
    const active = marksFor(element, inherited)
    const address = element.tagName === "A" ? safeAddress(element.getAttribute("href")) : href
    element.childNodes.forEach((child) => read(child, active, address))
  }
  root.childNodes.forEach((child) => read(child, []))
  return runs
}

/** Host arrays can be recreated on each render. Compare the document the DOM can represent. */
export function sameDocument(current: readonly RichTextRun[], expected: readonly RichTextRun[]) {
  const runs = expected.filter((run) => run.text)
  return (
    current.length === runs.length &&
    current.every((run, index) => {
      const other = runs[index]
      return (
        run.text === other.text &&
        run.href === safeAddress(other.href) &&
        marks.every((mark) => Boolean(run.marks?.includes(mark)) === Boolean(other.marks?.includes(mark)))
      )
    })
  )
}

export function writeRuns(root: HTMLElement, runs: readonly RichTextRun[]) {
  const fragment = root.ownerDocument.createDocumentFragment()
  let anchor: HTMLAnchorElement | undefined
  for (const run of runs) {
    let node: Node = root.ownerDocument.createTextNode(run.text)
    for (const mark of run.marks ?? []) {
      if (!Object.hasOwn(markElements, mark)) continue
      const wrapper = root.ownerDocument.createElement(markElements[mark])
      wrapper.append(node)
      node = wrapper
    }
    const href = safeAddress(run.href)
    if (!href) {
      fragment.append(node)
      anchor = undefined
      continue
    }
    if (anchor?.getAttribute("href") !== href) {
      anchor = root.ownerDocument.createElement("a")
      anchor.setAttribute("href", href)
      fragment.append(anchor)
    }
    anchor.append(node)
  }
  root.replaceChildren(fragment)
}

export function currentRange(root: HTMLElement) {
  const selection = root.ownerDocument.getSelection()
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null
  return range && root.contains(range.startContainer) && root.contains(range.endContainer) ? range : null
}

export function afterInsertion(root: HTMLElement, range: Range) {
  const selection = root.ownerDocument.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}

export function safeAddress(source?: string | null) {
  if (typeof source !== "string" || /[\u0000-\u001f\u007f]/.test(source)) return
  const href = source.trim()
  if (!/^https?:\/\/[^\s/\\]/i.test(href) || href.includes("\\")) return
  try {
    const url = new URL(href)
    if (!url.username && !url.password) return href
  } catch {
    return undefined
  }
}

export interface TextSpan {
  start: number
  end: number
  href?: string
}

function lengthOf(node: DocumentFragment) {
  return readRuns(node).reduce((length, run) => length + run.text.length, 0)
}

export function describeRange(root: HTMLElement, range: Range): TextSpan {
  const prefix = root.ownerDocument.createRange()
  prefix.selectNodeContents(root)
  prefix.setEnd(range.startContainer, range.startOffset)
  const start = lengthOf(prefix.cloneContents())
  prefix.setEnd(range.endContainer, range.endOffset)
  const end = lengthOf(prefix.cloneContents())
  const parts = readRuns(range.cloneContents())
  const node = range.commonAncestorContainer
  const enclosing = (node.nodeType === 1 ? (node as Element) : node.parentElement)?.closest("a")
  const href = enclosing
    ? safeAddress(enclosing.getAttribute("href"))
    : parts.every((run) => run.href === parts[0]?.href)
      ? parts[0]?.href
      : undefined
  return { start, end, href }
}

export function transformRuns(
  runs: readonly RichTextRun[],
  span: TextSpan,
  action: { mark: RichTextMark } | { href?: string },
) {
  let offset = 0
  const slices = runs.flatMap((run) => {
    const from = Math.max(0, span.start - offset)
    const to = Math.min(run.text.length, span.end - offset)
    offset += run.text.length
    if (from >= to) return [{ run, selected: false }]
    return [
      { run: { ...run, text: run.text.slice(0, from) }, selected: false },
      { run: { ...run, text: run.text.slice(from, to) }, selected: true },
      { run: { ...run, text: run.text.slice(to) }, selected: false },
    ].filter(({ run }) => run.text.length)
  })
  const remove =
    "mark" in action && slices.every(({ run, selected }) => !selected || run.marks?.includes(action.mark))
  return slices.map(({ run, selected }): RichTextRun => {
    if (!selected) return run
    const href = "mark" in action ? run.href : action.href
    const active =
      "mark" in action
        ? marks.filter((mark) => (mark === action.mark ? !remove : run.marks?.includes(mark)))
        : run.marks
    return { text: run.text, ...(active?.length ? { marks: active } : {}), ...(href ? { href } : {}) }
  })
}

export function restoreRange(root: HTMLElement, span: TextSpan) {
  const doc = root.ownerDocument
  root.focus({ preventScroll: true })
  const walk = doc.createTreeWalker(root, 4)
  const range = doc.createRange()
  let offset = 0
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const end = offset + (node.textContent?.length ?? 0)
    if (offset <= span.start && span.start < end) range.setStart(node, span.start - offset)
    if (span.end <= end) {
      range.setEnd(node, span.end - offset)
      afterInsertion(root, range)
      return
    }
    offset = end
  }
}
