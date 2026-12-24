"use client"

import { clsx } from "clsx"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import qrcode from "qrcode-generator"
import { useMemo, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { Button, type ButtonProps, type ControlSize } from "../controls/actions.js"
import { Avatar, type Tone } from "../controls/status.js"

export interface GroupAvatar {
  name: string
  fallback: ReactNode
  src?: string
}
export interface AvatarGroupProps extends ComponentPropsWithoutRef<"div"> {
  avatars: readonly GroupAvatar[]
  max?: number
  size?: ControlSize
  label?: string
}
const avatarGroupMessages = {
  en: { people: "People", more: (names: string[]) => `${names.length} more: ${names.join(", ")}` },
  "zh-CN": { people: "人员", more: (names: string[]) => `另有 ${names.length} 人：${names.join("、")}` },
} satisfies Record<LimoLocale, { people: string; more: (names: string[]) => string }>

export function AvatarGroup({
  avatars,
  max = 4,
  size = "md",
  label,
  className,
  ...props
}: AvatarGroupProps) {
  const { locale } = useLimoLocale()
  const limit = Number.isFinite(max) ? Math.max(0, Math.trunc(max)) : 4
  const overflow = avatars.slice(limit)
  return (
    <div
      {...props}
      role="group"
      aria-label={label ?? avatarGroupMessages[locale].people}
      className={clsx("limo-avatar-group", className)}
    >
      {avatars.slice(0, limit).map(({ name, fallback, src }, index) => (
        <Avatar key={index} src={src} fallback={fallback} alt={name} size={size} />
      ))}
      {overflow.length > 0 && (
        <Avatar
          size={size}
          fallback={`+${overflow.length}`}
          alt={avatarGroupMessages[locale].more(overflow.map(({ name }) => name))}
        />
      )}
    </div>
  )
}

export interface KeyboardShortcutProps extends ComponentPropsWithoutRef<"span"> {
  keys: readonly string[]
}
export function KeyboardShortcut({ keys, className, ...props }: KeyboardShortcutProps) {
  return (
    <span
      role="group"
      {...props}
      aria-label={keys.join(" + ")}
      className={clsx("limo-shortcut", className)}
    >
      {keys.map((key, index) => (
        <kbd aria-hidden="true" key={index}>
          {key}
        </kbd>
      ))}
    </span>
  )
}

export function InlineCode({ className, ...props }: ComponentPropsWithoutRef<"code">) {
  return <code {...props} className={clsx("limo-inline-code", className)} />
}

const copyButtonLabels = {
  en: { copy: "Copy", copied: "Copied", failed: "Copy failed" },
  "zh-CN": { copy: "复制", copied: "已复制", failed: "复制失败" },
} satisfies Record<LimoLocale, { copy: string; copied: string; failed: string }>

export interface CopyButtonProps extends Omit<ButtonProps, "onClick" | "loading"> {
  text: string
  copy?: (text: string) => Promise<void>
  copiedLabel?: string
  errorLabel?: string
}
export function CopyButton({
  text,
  copy,
  children,
  copiedLabel,
  errorLabel,
  variant = "secondary",
  ...props
}: CopyButtonProps) {
  const { locale } = useLimoLocale()
  const labels = copyButtonLabels[locale]
  const busy = useRef(false)
  const [state, setState] = useState<"idle" | "pending" | "copied" | "error">("idle")
  async function write() {
    if (busy.current) return
    busy.current = true
    setState("pending")
    try {
      await (copy ? copy(text) : navigator.clipboard.writeText(text))
      setState("copied")
    } catch {
      setState("error")
    } finally {
      busy.current = false
    }
  }
  return (
    <span className="limo-copy-action">
      <Button {...props} variant={variant} loading={state === "pending"} onClick={write}>
        {children === undefined ? labels.copy : children}
      </Button>
      <LiveRegion>
        {state === "copied"
          ? copiedLabel === undefined
            ? labels.copied
            : copiedLabel
          : state === "error"
            ? errorLabel === undefined
              ? labels.failed
              : errorLabel
            : ""}
      </LiveRegion>
    </span>
  )
}

export function StatusIndicator({
  tone = "neutral",
  className,
  children,
  ...props
}: ComponentPropsWithoutRef<"span"> & { tone?: Tone }) {
  return (
    <span {...props} className={clsx("limo-status-indicator", className)} data-tone={tone}>
      <span aria-hidden="true" className="limo-status-dot" />
      {children}
    </span>
  )
}

export interface MeterProps extends ComponentPropsWithoutRef<"meter"> {
  label: ReactNode
  value: number
  min?: number
  max?: number
}
export function Meter({ label, value, min = 0, max = 100, className, ...props }: MeterProps) {
  const lower = Number.isFinite(min) ? min : 0
  const upper = Number.isFinite(max) ? Math.max(lower, max) : lower
  const bounded = Number.isFinite(value) ? Math.min(upper, Math.max(lower, value)) : lower
  return (
    <label className={clsx("limo-value-meter", className)}>
      <span>{label}</span>
      <meter {...props} min={lower} max={upper} value={bounded}>
        {bounded}
      </meter>
    </label>
  )
}

export interface ContentStateProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  title: ReactNode
  icon?: ReactNode
  action?: ReactNode
}
function ContentState({ title, icon, action, children, className, ...props }: ContentStateProps) {
  return (
    <div {...props} className={clsx("limo-content-state", className)}>
      {icon && (
        <span className="limo-content-state-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div>
        <strong>{title}</strong>
        {children && <div className="limo-content-state-body">{children}</div>}
      </div>
      {action}
    </div>
  )
}
export { EmptyState } from "../controls/EmptyState.js"

export function ErrorState(props: ContentStateProps) {
  return <ContentState role="alert" {...props} />
}

export interface LiveRegionProps extends ComponentPropsWithoutRef<"span"> {
  priority?: "polite" | "assertive"
  visuallyHidden?: boolean
}
export function LiveRegion({ priority = "polite", visuallyHidden, className, ...props }: LiveRegionProps) {
  return (
    <span
      {...props}
      aria-live={priority}
      aria-atomic="true"
      className={clsx(visuallyHidden && "limo-live-hidden", className)}
    />
  )
}

export { NumericTicker, type NumericTickerProps } from "./NumericTicker.js"

const qrCopy = {
  en: { label: "QR code", unavailable: "QR code unavailable" },
  "zh-CN": { label: "二维码", unavailable: "二维码不可用" },
} satisfies Record<LimoLocale, { label: string; unavailable: string }>

export interface QRCodeProps extends ComponentPropsWithoutRef<"figure"> {
  value: string
  label?: string
  size?: number
  correction?: "L" | "M" | "Q" | "H"
  unavailableLabel?: string
}
function encode(value: string, correction: NonNullable<QRCodeProps["correction"]>) {
  if (!value || value.length > 2953) return
  try {
    const matrix = qrcode(0, correction)
    // UTF-8 when the host provides Unicode. Keep the encoder's global settings untouched.
    const bytes = new TextEncoder().encode(value)
    matrix.addData(String.fromCharCode(...bytes), "Byte")
    matrix.make()
    const count = matrix.getModuleCount()
    const modules: string[] = []
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        if (matrix.isDark(y, x)) modules.push(`M${x} ${y}h1v1h-1z`)
      }
    }
    return { path: modules.join(""), extent: count + 8 }
  } catch {
    return
  }
}

export function QRCode({
  value,
  label,
  size = 144,
  correction = "M",
  unavailableLabel,
  className,
  ...props
}: QRCodeProps) {
  const { locale } = useLimoLocale()
  const copy = qrCopy[locale]
  const code = useMemo(() => encode(value, correction), [value, correction])
  return (
    <figure {...props} className={clsx("limo-qr-code", className)}>
      {code ? (
        <svg
          role="img"
          aria-label={label ?? copy.label}
          width={size}
          height={size}
          viewBox={`-4 -4 ${code.extent} ${code.extent}`}
          shapeRendering="crispEdges"
        >
          <path d={code.path} />
        </svg>
      ) : (
        <span>{unavailableLabel ?? copy.unavailable}</span>
      )}
      {value && <figcaption>{value}</figcaption>}
    </figure>
  )
}
