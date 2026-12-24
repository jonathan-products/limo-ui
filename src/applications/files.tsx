"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { clsx } from "clsx"
import { File, Folder, RotateCcw, X } from "lucide-react"
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Badge, Progress, type Tone } from "../controls/status.js"

export * from "./files-edit.js"
export * from "./files-log.js"

const en = {
  emptyFolder: "This folder is empty.",
  file: "File",
  folder: "Folder",
  path: "Folder path",
  queued: "Queued",
  uploading: "Uploading",
  complete: "Complete",
  failed: "Failed",
  emptyQueue: "No files in the queue.",
  cancel: "Cancel ",
  retry: "Retry ",
  choose: "Choose a file to preview.",
  unavailable: "Preview unavailable.",
}
const messages = {
  en,
  "zh-CN": {
    emptyFolder: "此文件夹为空。",
    file: "文件",
    folder: "文件夹",
    path: "文件夹路径",
    queued: "排队中",
    uploading: "上传中",
    complete: "已完成",
    failed: "失败",
    emptyQueue: "队列中没有文件。",
    cancel: "取消 ",
    retry: "重试 ",
    choose: "选择文件进行预览。",
    unavailable: "无法预览。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface FileEntry {
  id: string
  name: string
  kind: "file"
  detail?: ReactNode
}

export interface FileFolder {
  id: string
  name: string
  kind: "folder"
  detail?: ReactNode
  children: readonly FileEntryItem[]
}

export type FileEntryItem = FileEntry | FileFolder

export interface FileBrowserProps {
  label: string
  items: readonly FileEntryItem[]
  onFileOpen?: (file: FileEntry) => void
  typeLabels?: Partial<Record<FileEntryItem["kind"], string>>
  emptyMessage?: ReactNode
  className?: string
}

function browseTo(items: readonly FileEntryItem[], path: readonly string[]) {
  const folders: FileFolder[] = []
  let current = items
  for (const id of path) {
    const folder = current.find((item) => item.id === id)
    if (folder?.kind !== "folder") break
    folders.push(folder)
    current = folder.children
  }
  return { folders, current }
}

export function FileBrowser({
  label,
  items,
  onFileOpen,
  typeLabels,
  emptyMessage,
  className,
}: FileBrowserProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [path, setPath] = useState<string[]>([])
  const { folders, current } = browseTo(items, path)
  const typeId = useId()
  const currentFolder = useRef<HTMLButtonElement>(null)
  const focusFolder = useRef(false)
  useLayoutEffect(() => {
    if (!focusFolder.current) return
    focusFolder.current = false
    currentFolder.current?.focus()
  }, [path])

  return (
    <section className={clsx("limo-file-browser", className)} aria-label={label}>
      <span hidden id={typeId + "-file"}>
        {typeLabels?.file ?? copy.file}
      </span>
      <span hidden id={typeId + "-folder"}>
        {typeLabels?.folder ?? copy.folder}
      </span>
      <AdaptiveHeight>
        <nav aria-label={copy.path} className="limo-file-path">
          <Button
            size="sm"
            variant="ghost"
            aria-current={folders.length === 0 ? "location" : undefined}
            onClick={() => setPath([])}
          >
            {label}
          </Button>
          {folders.map((folder, index) => (
            <Button
              key={folder.id}
              ref={index === folders.length - 1 ? currentFolder : undefined}
              size="sm"
              variant="ghost"
              aria-current={index === folders.length - 1 ? "location" : undefined}
              onClick={() => setPath(folders.slice(0, index + 1).map(({ id }) => id))}
            >
              {folder.name}
            </Button>
          ))}
        </nav>
        {current.length ? (
          <ul className="limo-file-browser-list" key={JSON.stringify(path)}>
            {current.map((item) => {
              const Icon = item.kind === "folder" ? Folder : File
              return (
                <li key={item.id}>
                  <Button
                    variant="ghost"
                    aria-label={item.name}
                    aria-describedby={typeId + "-" + item.kind}
                    onClick={(event) => {
                      if (item.kind === "file") {
                        onFileOpen?.(item)
                        return
                      }
                      focusFolder.current =
                        event.currentTarget === event.currentTarget.ownerDocument.activeElement
                      setPath([...folders.map(({ id }) => id), item.id])
                    }}
                  >
                    <Icon size={16} aria-hidden="true" /> <span>{item.name}</span>
                    {item.detail != null && <small>{item.detail}</small>}
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="limo-files-empty" role="status">
            {emptyMessage === undefined ? copy.emptyFolder : emptyMessage}
          </p>
        )}
      </AdaptiveHeight>
    </section>
  )
}

export type UploadStatus = "queued" | "uploading" | "complete" | "failed"

export interface UploadItem {
  id: string
  name: string
  status: UploadStatus
  progress?: number
  error?: string
}

export interface UploadQueueProps {
  label: string
  uploads: readonly UploadItem[]
  onCancel?: (id: string) => void
  onRetry?: (id: string) => void
  emptyMessage?: ReactNode
  className?: string
}

const uploadStatus = {
  queued: { label: "Queued", tone: "neutral" },
  uploading: { label: "Uploading", tone: "accent" },
  complete: { label: "Complete", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
} satisfies Record<UploadStatus, { label: string; tone: Tone }>

function uploadProgress(progress: number | undefined) {
  return progress !== undefined && Number.isFinite(progress) ? Math.max(0, Math.min(100, progress)) : null
}

export function UploadQueue({
  label,
  uploads,
  onCancel,
  onRetry,
  emptyMessage,
  className,
}: UploadQueueProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <section className={clsx("limo-upload-queue", className)} aria-label={label}>
      <AdaptiveHeight>
        {uploads.length ? (
          <ul>
            {uploads.map((item) => (
              <li key={item.id}>
                <div className="limo-upload-row">
                  <strong>{item.name}</strong>
                  <Badge tone={uploadStatus[item.status].tone}>{copy[item.status]}</Badge>
                  {(item.status === "queued" || item.status === "uploading") && onCancel && (
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      aria-label={copy.cancel + item.name}
                      onClick={() => onCancel(item.id)}
                    >
                      <X size={15} aria-hidden="true" />
                    </Button>
                  )}
                  {item.status === "failed" && onRetry && (
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      aria-label={copy.retry + item.name}
                      onClick={() => onRetry(item.id)}
                    >
                      <RotateCcw size={15} aria-hidden="true" />
                    </Button>
                  )}
                </div>
                {item.status === "uploading" && (
                  <Progress aria-label={item.name} value={uploadProgress(item.progress)} />
                )}
                {item.error && <small>{item.error}</small>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="limo-files-empty" role="status">
            {emptyMessage === undefined ? copy.emptyQueue : emptyMessage}
          </p>
        )}
      </AdaptiveHeight>
    </section>
  )
}

type MediaPreview = {
  type: "image" | "audio" | "video"
  name: string
  src: string
  alt?: string
}

export type PreviewFile = MediaPreview | { type: "text"; name: string; text: string }

export interface FilePreviewProps {
  file?: PreviewFile | null
  emptyMessage?: ReactNode
  unavailableMessage?: ReactNode
  className?: string
}

function previewSource(value: string) {
  try {
    const url = new URL(value, "https://limo.invalid")
    return value.trim() && ["http:", "https:", "blob:"].includes(url.protocol) ? value : undefined
  } catch {
    return undefined
  }
}

function filePreview(file: PreviewFile, unavailable: ReactNode) {
  if (file.type === "text")
    return (
      <pre tabIndex={0} aria-label={file.name}>
        {file.text}
      </pre>
    )
  const source = previewSource(file.src)
  if (!source)
    return (
      <p className="limo-files-empty" role="status">
        {unavailable}
      </p>
    )
  if (file.type === "image") return <img src={source} alt={file.alt ?? file.name} />
  if (file.type === "audio")
    return <audio src={source} aria-label={file.name} controls preload="metadata" />
  return <video src={source} aria-label={file.name} controls preload="metadata" />
}

export function FilePreview({ file, emptyMessage, unavailableMessage, className }: FilePreviewProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const preview = (
    <figure className={clsx("limo-file-preview", className)}>
      {file ? (
        <>
          <figcaption>{file.name}</figcaption>
          {filePreview(file, unavailableMessage === undefined ? copy.unavailable : unavailableMessage)}
        </>
      ) : (
        <p className="limo-files-empty" role="status">
          {emptyMessage === undefined ? copy.choose : emptyMessage}
        </p>
      )}
    </figure>
  )
  return <AdaptiveHeight>{preview}</AdaptiveHeight>
}
