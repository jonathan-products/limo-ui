"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useEffect, useState } from "react"
import { Button } from "../controls/actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { Field, Textarea } from "../controls/fields.js"
import { Alert } from "../controls/status.js"

const en = {
  edit: "Edit ",
  array: "Array",
  object: "Object",
  value: "JSON value",
  invalid: "Enter valid JSON before applying changes.",
  apply: "Apply value",
  remove: "Remove selected value",
  structure: "JSON structure",
  root: "Root",
}
const messages = {
  en,
  "zh-CN": {
    edit: "编辑 ",
    array: "数组",
    object: "对象",
    value: "JSON 值",
    invalid: "请先输入有效的 JSON 再应用更改。",
    apply: "应用值",
    remove: "移除所选值",
    structure: "JSON 结构",
    root: "根节点",
  },
} satisfies Record<LimoLocale, typeof en>

export type JsonValue =
  null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue }
type Path = readonly string[]
const empty: JsonValue = {}

function entries(value: JsonValue): Array<[string, JsonValue]> {
  return value && typeof value === "object" ? Object.entries(value) : []
}

function find(value: JsonValue, path: Path): JsonValue | undefined {
  let child: JsonValue | undefined = value
  for (const key of path) {
    child = child === undefined ? undefined : entries(child).find(([name]) => name === key)?.[1]
  }
  return child
}

function changeAt(node: JsonValue, path: Path, value: JsonValue | undefined): JsonValue {
  const [part, ...remaining] = path
  const next = entries(node).flatMap<[string, JsonValue]>(([key, child]) => {
    if (key !== part) return [[key, child]]
    if (remaining.length) return [[key, changeAt(child, remaining, value)]]
    return value === undefined ? [] : [[key, value]]
  })
  return Array.isArray(node) ? next.map(([, child]) => child) : Object.fromEntries(next)
}

interface JsonNodeProps {
  name: string
  value: JsonValue
  path: Path
  selected: string
  choose: (path: Path) => void
}

function JsonNode({ name, value, path, selected, choose }: JsonNodeProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const key = JSON.stringify(path)
  const nested = entries(value)
  const control = (
    <Button
      size="sm"
      variant={key === selected ? "secondary" : "ghost"}
      aria-label={copy.edit + name}
      aria-pressed={key === selected}
      onClick={() => choose(path)}
    >
      {name}
    </Button>
  )
  if (!nested.length) {
    return (
      <li className="limo-json-leaf">
        {control}
        <code>{JSON.stringify(value)}</code>
      </li>
    )
  }
  return (
    <li>
      <details open>
        <summary>
          {name} <span>{Array.isArray(value) ? copy.array : copy.object}</span>
        </summary>
        {control}
        <ul>
          {nested.map(([child, item]) => (
            <JsonNode
              key={child}
              name={child}
              value={item}
              path={[...path, child]}
              selected={selected}
              choose={choose}
            />
          ))}
        </ul>
      </details>
    </li>
  )
}

function JsonValueEditor({
  value,
  apply,
  remove,
}: {
  value: JsonValue
  apply: (value: JsonValue) => void
  remove?: () => void
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const source = JSON.stringify(value, null, 2)
  const [draft, setDraft] = useState(source)
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    setDraft(source)
    setInvalid(false)
  }, [source])

  function save() {
    let parsed: JsonValue
    try {
      parsed = JSON.parse(draft, (_, item: JsonValue) => {
        if (typeof item === "number" && !Number.isFinite(item)) throw new RangeError("Non-finite number")
        return item
      })
    } catch {
      setInvalid(true)
      return
    }
    setInvalid(false)
    apply(parsed)
  }

  return (
    <div className="limo-editor-stack">
      <Field label={copy.value}>
        <Textarea
          rows={4}
          value={draft}
          onValueChange={(value) => {
            setDraft(value)
            setInvalid(false)
          }}
          spellCheck={false}
        />
      </Field>
      {invalid && <Alert tone="danger">{copy.invalid}</Alert>}
      <div className="limo-editor-actions">
        <Button size="sm" onClick={save}>
          {copy.apply}
        </Button>
        {remove && (
          <Button size="sm" variant="secondary" onClick={remove}>
            {copy.remove}
          </Button>
        )}
      </div>
    </div>
  )
}

export interface JsonTreeEditorProps {
  value?: JsonValue
  defaultValue?: JsonValue
  onValueChange?: (value: JsonValue) => void
}

export function JsonTreeEditor({ value, defaultValue = empty, onValueChange }: JsonTreeEditorProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [local, setLocal] = useState(defaultValue)
  const [selected, setSelected] = useState<Path>([])
  const document = value === undefined ? local : value
  const selectedValue = find(document, selected)
  const path = selectedValue === undefined ? [] : selected
  const active = selectedValue === undefined ? document : selectedValue
  const selectionKey = JSON.stringify(path)
  function update(next: JsonValue) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  const editor = (
    <div className="limo-editor-stack">
      <ul className="limo-json-tree" aria-label={copy.structure}>
        <JsonNode
          name={copy.root}
          value={document}
          path={[]}
          selected={selectionKey}
          choose={setSelected}
        />
      </ul>
      <JsonValueEditor
        key={selectionKey}
        value={active}
        apply={(next) => update(path.length ? changeAt(document, path, next) : next)}
        remove={
          path.length
            ? () => {
                update(changeAt(document, path, undefined))
                setSelected(path.slice(0, -1))
              }
            : undefined
        }
      />
    </div>
  )
  return <AdaptiveHeight>{editor}</AdaptiveHeight>
}
