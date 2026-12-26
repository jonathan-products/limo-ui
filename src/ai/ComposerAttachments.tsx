"use client"

import { FileText, Paperclip, TextSelect, X } from "lucide-react"
import { useMemo, useRef, useState, type ClipboardEvent, type DragEvent, type RefObject } from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { Dialog } from "../overlays/surfaces.js"
import { Button } from "../controls/actions.js"
import { Textarea } from "../controls/fields.js"

const en = {
  add: "Attach text",
  edit: "Edit ",
  remove: "Remove ",
  text: "Attached text",
  save: "Save text",
  cancel: "Cancel",
  error: "Some file types aren’t supported.",
  chars: (n: number) => n + (n === 1 ? " character" : " characters"),
}
const labels = {
  en,
  "zh-CN": {
    add: "附加文本",
    edit: "编辑 ",
    remove: "移除 ",
    text: "附加的文本",
    save: "保存文本",
    cancel: "取消",
    error: "部分文件类型不受支持。",
    chars: (n: number) => n + " 个字符",
  },
} satisfies Record<LimoLocale, typeof en>

interface Attachment {
  file: File
  text?: string
  id: number
}
interface Intake {
  input: RefObject<HTMLTextAreaElement | null>
  disabled?: boolean
  allowAttachments?: boolean
  accept?: string
  pasteTextThreshold?: number
  onPaste?: (event: ClipboardEvent<HTMLTextAreaElement>) => void
}

function accepts(file: Pick<File, "name" | "type">, accept?: string) {
  const terms = accept
    ?.toLowerCase()
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
  if (!terms?.length) return true
  return terms.some((term) => {
    if (term.startsWith(".")) return file.name.toLowerCase().endsWith(term)
    if (term === "*/*") return true
    return term.endsWith("/*")
      ? file.type.toLowerCase().startsWith(term.slice(0, -1))
      : file.type.toLowerCase() === term
  })
}

function characterCount(value: string) {
  let count = 0
  for (const _point of value) count += 1
  return count
}

export function useComposerAttachments({
  input,
  disabled,
  allowAttachments,
  accept,
  pasteTextThreshold,
  onPaste,
}: Intake) {
  const [items, setItems] = useState<readonly Attachment[]>([])
  const [error, setError] = useState(false)
  const group = useRef<HTMLDivElement>(null)
  const seq = useRef(0)
  const { locale } = useLimoLocale()
  const t = labels[locale]
  const enabled = Boolean(allowAttachments && !disabled)
  const clips = Boolean(
    allowAttachments &&
    Number.isSafeInteger(pasteTextThreshold) &&
    (pasteTextThreshold ?? 0) > 0 &&
    accepts({ name: "note.txt", type: "text/plain" }, accept),
  )
  function add(files: FileList | readonly File[]) {
    if (!enabled) return
    const accepted = Array.from(files)
      .filter((file) => accepts(file, accept))
      .map((file) => ({ file, id: ++seq.current }))
    setError(accepted.length !== files.length)
    setItems((current) => [...current, ...accepted])
  }
  function attach(text: string, id?: number) {
    if (!enabled || !text.trim()) return
    const key = id ?? ++seq.current
    const file = new File([text], "note-" + key + ".txt", { type: "text/plain" })
    const next = { file, id: key, text }
    setItems((current) =>
      id === undefined ? [...current, next] : current.map((item) => (item.id === id ? next : item)),
    )
    setError(false)
  }
  function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    if (disabled) return
    onPaste?.(event)
    if (event.defaultPrevented || !enabled) return
    const { files } = event.clipboardData
    if (files?.length) {
      event.preventDefault()
      add(files)
      return
    }
    const text = event.clipboardData.getData("text/plain")
    if (!clips || characterCount(text) < (pasteTextThreshold ?? 0) || !text.trim()) return
    event.preventDefault()
    attach(text)
  }
  function drop(event: DragEvent<HTMLDivElement>) {
    if (!allowAttachments || !event.dataTransfer.files.length) return
    event.preventDefault()
    add(event.dataTransfer.files)
  }
  function remove(index: number) {
    const buttons = group.current?.querySelectorAll<HTMLButtonElement>("[data-remove]")
    const next = buttons?.[index + 1] ?? buttons?.[index - 1] ?? input.current
    next?.focus()
    setItems((current) => current.filter((_, i) => i !== index))
  }
  const pending = allowAttachments ? items : []
  const blocked = pending.filter(({ file }) => !accepts(file, accept))
  return {
    blocked: blocked.length > 0,
    files: pending.map((item) => item.file),
    add,
    paste,
    drop,
    clear: () => {
      setItems([])
      setError(false)
    },
    control: clips && <ClipEditor disabled={disabled} save={attach} />,
    attachments: (
      <>
        {pending.length > 0 && (
          <div ref={group} className="limo-files">
            {pending.map(({ file, text, id }, index) => (
              <div key={id} className="limo-draft-file">
                {text !== undefined ? (
                  <ClipEditor
                    text={text}
                    name={file.name}
                    disabled={disabled}
                    save={(value) => attach(value, id)}
                  />
                ) : (
                  <span className="limo-draft-name">
                    <Paperclip size={14} aria-hidden />
                    <span>{file.name}</span>
                  </span>
                )}
                <button
                  type="button"
                  data-remove=""
                  disabled={disabled}
                  aria-label={t.remove + file.name}
                  onClick={() => remove(index)}
                >
                  <X size={14} aria-hidden />
                </button>
              </div>
            ))}
          </div>
        )}
        {allowAttachments && (error || blocked.length > 0) && (
          <span role="alert" className="limo-draft-file-error">
            {t.error} {blocked.map(({ file }) => file.name).join(", ")}
          </span>
        )}
      </>
    ),
  }
}

function ClipEditor({
  text = "",
  name,
  disabled,
  save,
}: {
  text?: string
  name?: string
  disabled?: boolean
  save: (text: string) => void
}) {
  const { locale } = useLimoLocale()
  const t = labels[locale]
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState(text)
  const count = useMemo(() => characterCount(text), [text])
  const editor = useRef<HTMLTextAreaElement>(null)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setValue(text)
        setOpen(next)
      }}
      title={name ? t.edit + name : t.add}
      initialFocus={editor}
      trigger={
        name ? (
          <button type="button" disabled={disabled} aria-label={t.edit + name} className="limo-draft-clip">
            <FileText size={18} aria-hidden />
            <span>
              <strong>{text.trimStart().slice(0, 180).split("\n", 1)[0]}</strong>
              <small>{t.chars(count)}</small>
            </span>
          </button>
        ) : (
          <Button variant="ghost" size="sm" disabled={disabled}>
            <TextSelect size={16} aria-hidden />
            {t.add}
          </Button>
        )
      }
      footer={
        <>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t.cancel}
          </Button>
          <Button
            disabled={disabled || !value.trim()}
            onClick={() => {
              save(value)
              setOpen(false)
            }}
          >
            {t.save}
          </Button>
        </>
      }
    >
      <Textarea
        aria-label={t.text}
        ref={editor}
        value={value}
        rows={7}
        disabled={disabled}
        onChange={(event) => setValue(event.currentTarget.value)}
      />
    </Dialog>
  )
}
