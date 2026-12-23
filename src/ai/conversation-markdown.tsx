"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { createElement, useMemo, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"

const labels = { en: "Markdown response", "zh-CN": "Markdown 回复" } satisfies Record<LimoLocale, string>

const inlineToken = /(\x60[^\x60\n]+\x60)|\[([^\]\n]+)\]\(([^)\n]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g
const fenceStart = /^ {0,3}(\x60{3,}|~{3,})\s*([\w-]*)\s*$/
const headingStart = /^ {0,3}(#{1,6})\s+(.*)$/
const quoteStart = /^ {0,3}>\s?(.*)$/
const listStart = /^ {0,3}([-+*]|\d+\.)\s+(.*)$/
const divider = /^ {0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/

function safeMarkdownUrl(href: string) {
  const target = href.trim()
  try {
    const url = new URL(target, "https://links.invalid/")
    if (url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:") return target
  } catch {
    return undefined
  }
  return undefined
}

function inline(text: string): ReactNode[] {
  let end = 0
  const children: ReactNode[] = []
  for (const match of text.matchAll(inlineToken)) {
    const [token, code, label, href, strong, emphasis] = match
    const start = match.index ?? 0
    const before = text.slice(end, start)
    if (before) children.push(before)
    if (code) {
      children.push(<code key={start}>{code.slice(1, -1)}</code>)
    } else if (label && href) {
      const target = safeMarkdownUrl(href)
      children.push(
        target ? (
          <a key={start} href={target}>
            {label}
          </a>
        ) : (
          label
        ),
      )
    } else if (strong) {
      children.push(<strong key={start}>{strong}</strong>)
    } else if (emphasis) {
      children.push(<em key={start}>{emphasis}</em>)
    }
    end = start + token.length
  }
  if (end < text.length) children.push(text.slice(end))
  return children
}

function markdownBlocks(markdown: string): ReactNode[] {
  const lines = markdown.split(/\r\n?|\n/)
  const blocks: ReactNode[] = []
  let index = 0
  while (index < lines.length) {
    const key = index
    const line = lines[index++]
    if (!line.trim()) continue
    const fence = line.match(fenceStart)
    if (fence) {
      const code: string[] = []
      while (index < lines.length) {
        const next = lines[index++]
        if (next.trim().startsWith(fence[1]) && [...next.trim()].every((char) => char === fence[1][0]))
          break
        code.push(next)
      }
      blocks.push(
        <pre key={key}>
          <code data-language={fence[2] || undefined}>{code.join("\n")}</code>
        </pre>,
      )
      continue
    }

    const heading = line.match(headingStart)
    if (heading) {
      blocks.push(createElement("h" + heading[1].length, { key }, inline(heading[2])))
      continue
    }

    const quote = line.match(quoteStart)
    if (quote) {
      const quotes = [quote[1]]
      while (index < lines.length) {
        const continuation = lines[index].match(quoteStart)
        if (!continuation) break
        quotes.push(continuation[1])
        index++
      }
      blocks.push(<blockquote key={key}>{inline(quotes.join(" "))}</blockquote>)
      continue
    }

    if (divider.test(line)) {
      blocks.push(<hr key={key} />)
      continue
    }

    const list = line.match(listStart)
    if (list) {
      const ordered = list[1].endsWith(".")
      const items = [list[2]]
      while (index < lines.length) {
        const continuation = lines[index].match(listStart)
        if (!continuation || continuation[1].endsWith(".") !== ordered) break
        items.push(continuation[2])
        index++
      }
      const List = ordered ? "ol" : "ul"
      blocks.push(
        <List key={key} start={ordered ? Number.parseInt(list[1], 10) : undefined}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{inline(item)}</li>
          ))}
        </List>,
      )
      continue
    }

    const paragraph = [line]
    while (index < lines.length) {
      const next = lines[index]
      if (
        !next.trim() ||
        [fenceStart, headingStart, quoteStart, listStart, divider].some((rule) => rule.test(next))
      )
        break
      paragraph.push(next)
      index++
    }
    blocks.push(<p key={key}>{inline(paragraph.join(" "))}</p>)
  }
  return blocks
}

export interface StreamingMarkdownProps {
  markdown: string
  streaming?: boolean
  label?: string
}

export function StreamingMarkdown({ markdown, streaming = false, label }: StreamingMarkdownProps) {
  const { locale } = useLimoLocale()
  const blocks = useMemo(() => markdownBlocks(markdown), [markdown])
  return (
    <article
      className="limo-streaming-markdown"
      aria-label={label === undefined ? labels[locale] : label}
      aria-busy={streaming}
    >
      <AdaptiveHeight contentClassName="limo-markdown-blocks">{blocks}</AdaptiveHeight>
    </article>
  )
}
