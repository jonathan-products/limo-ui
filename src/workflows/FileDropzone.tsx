"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { forwardRef, useId, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react"
import { File as FileIcon, CloudUpload, X } from "lucide-react"
import { clsx } from "clsx"

export interface FileDropzoneProps {
  /** Filter picker and dropped files using MIME types and extensions. Verify uploads on your server. */
  accept?: string
  maxFiles?: number
  /** Maximum bytes per file, inclusive. */
  maxSize?: number
  disabled?: boolean
  value?: readonly File[]
  defaultValue?: readonly File[]
  onValueChange?: (files: File[]) => void
  description?: ReactNode
  className?: string
}

const en = {
  unsupported: "Unsupported file type.",
  duplicate: "Already added.",
  drop: "Drop files here or ",
  browse: "choose files",
  selected: "Selected files",
  remove: (name: string) => `Remove ${name}`,
  larger: (limit: string) => `Larger than ${limit}.`,
  limit: (max: number) => `File limit reached (${max}).`,
  hint: (size: string) => `Up to ${size} each`,
}
const copy = {
  en,
  "zh-CN": {
    unsupported: "不支持的文件类型。",
    duplicate: "已添加。",
    drop: "拖放文件到此处或",
    browse: "选择文件",
    selected: "所选文件",
    remove: (name: string) => `移除 ${name}`,
    larger: (limit: string) => `文件大于 ${limit}。`,
    limit: (max: number) => `已达到文件数量上限（${max}）。`,
    hint: (size: string) => `单个文件最大 ${size}`,
  },
} satisfies Record<LimoLocale, typeof en>

type FileErrorReason =
  { kind: "unsupported" | "duplicate" } | { kind: "larger"; bytes: number } | { kind: "limit"; max: number }
type FileError = { name: string } & FileErrorReason

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${+(bytes / 1024).toFixed(1)} KB`
  return `${+(bytes / 1024 ** 2).toFixed(1)} MB`
}

function accepts(file: File, accept = "") {
  const rules = accept
    .toLowerCase()
    .split(",")
    .map((token) => token.trim())
    .filter(Boolean)
  return (
    rules.length === 0 ||
    rules.some((rule) => {
      if (rule.startsWith(".")) return file.name.toLowerCase().endsWith(rule)
      if (rule.endsWith("/*")) return file.type.startsWith(rule.slice(0, -1))
      return file.type === rule
    })
  )
}

const sameFile = (a: File, b: File) =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified

function filterFiles(
  files: readonly File[],
  incoming: FileList,
  accept: string | undefined,
  maxSize: number,
  maxFiles: number,
) {
  return Array.from(incoming).reduce(
    (result, file) => {
      const reject = (reason: FileErrorReason) => ({
        ...result,
        errors: [...result.errors, { name: file.name, ...reason }],
      })
      if (!accepts(file, accept)) return reject({ kind: "unsupported" })
      if (file.size > maxSize) return reject({ kind: "larger", bytes: maxSize })
      if (result.next.some((existing) => sameFile(existing, file))) return reject({ kind: "duplicate" })
      if (result.next.length >= maxFiles) return reject({ kind: "limit", max: maxFiles })
      return { ...result, next: [...result.next, file] }
    },
    { next: [...files], errors: [] as FileError[] },
  )
}

function useFileSelection({
  accept,
  maxFiles = 1,
  maxSize = Infinity,
  disabled,
  value,
  defaultValue = [],
  onValueChange,
}: FileDropzoneProps) {
  if (!Number.isSafeInteger(maxFiles) || maxFiles < 1 || !(maxSize >= 0)) {
    throw new RangeError("Use a positive integer for maxFiles and a non-negative maxSize.")
  }
  const [localFiles, setLocalFiles] = useState(defaultValue)
  const [errors, setErrors] = useState<FileError[]>([])
  const files = value ?? localFiles

  function update(next: File[]) {
    if (value === undefined) setLocalFiles(next)
    onValueChange?.(next)
  }

  function add(incoming: FileList) {
    if (disabled) return
    const selection = filterFiles(files, incoming, accept, maxSize, maxFiles)
    setErrors(selection.errors)
    if (selection.next.length !== files.length) update(selection.next)
  }

  function remove(index: number) {
    setErrors([])
    update(files.filter((_, i) => i !== index))
  }

  return { files, errors, add, remove }
}

interface TargetProps {
  trigger: Ref<HTMLButtonElement>
  disabled?: boolean
  description?: ReactNode
  browse: () => void
  add: (files: FileList) => void
}

function DropTarget({ trigger, disabled, description, browse, add }: TargetProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [dragging, setDragging] = useState(false)
  const hintId = useId()
  return (
    <div
      className="limo-drop-area"
      onDragOver={(event) => {
        event.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        add(event.dataTransfer.files)
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="limo-drop-target"
        aria-describedby={hintId}
        disabled={disabled}
        data-dragging={dragging || undefined}
        onClick={browse}
      >
        <CloudUpload size={25} strokeWidth={1.6} aria-hidden="true" />
        <span>
          {m.drop}
          <span className="limo-drop-browse">{m.browse}</span>
        </span>
      </button>
      <span className="limo-drop-hint" id={hintId}>
        {description}
      </span>
    </div>
  )
}

interface ListProps {
  files: readonly File[]
  disabled?: boolean
  remove: (index: number) => void
}

function SelectedFiles({ files, disabled, remove }: ListProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <ul aria-live="polite" aria-label={m.selected} className="limo-file-list">
      {files.map((file, index) => (
        <li key={`${file.name}-${file.size}-${file.lastModified}`}>
          <FileIcon size={16} aria-hidden="true" />
          <span>{file.name}</span>
          <span className="limo-file-size">{formatSize(file.size)}</span>
          <button
            type="button"
            disabled={disabled}
            aria-label={m.remove(file.name)}
            onClick={() => remove(index)}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  )
}

export const FileDropzone = forwardRef<HTMLButtonElement, FileDropzoneProps>(
  function FileDropzone(props, ref) {
    const { locale } = useLimoLocale()
    const m = copy[locale]
    const { accept, maxFiles = 1, maxSize = Infinity, disabled, description, className } = props
    const { files, errors, add, remove } = useFileSelection(props)
    const input = useRef<HTMLInputElement>(null)
    const target = useRef<HTMLButtonElement>(null)
    useImperativeHandle(ref, () => target.current!, [])
    const hint = [accept, Number.isFinite(maxSize) && m.hint(formatSize(maxSize))]
      .filter(Boolean)
      .join(" · ")

    function removeAndFocus(index: number) {
      target.current?.focus()
      remove(index)
    }

    return (
      <div className={clsx("limo-dropzone", className)}>
        <AdaptiveHeight contentClassName="limo-file-content">
          <input
            type="file"
            ref={input}
            hidden
            disabled={disabled}
            multiple={maxFiles > 1}
            accept={accept}
            onChange={(event) => {
              if (event.target.files) add(event.target.files)
              event.target.value = ""
            }}
          />
          <DropTarget
            trigger={target}
            disabled={disabled}
            description={description ?? hint}
            browse={() => input.current?.click()}
            add={add}
          />
          <SelectedFiles files={files} disabled={disabled} remove={removeAndFocus} />
          {errors.length > 0 && (
            <div role="alert" className="limo-workflow-error">
              {errors.map((error, index) => {
                const reason =
                  error.kind === "larger"
                    ? m.larger(formatSize(error.bytes))
                    : error.kind === "limit"
                      ? m.limit(error.max)
                      : m[error.kind]
                return (
                  <div key={index}>
                    {error.name}
                    {locale === "zh-CN" ? "：" : ": "}
                    {reason}
                  </div>
                )
              })}
            </div>
          )}
        </AdaptiveHeight>
      </div>
    )
  },
)
