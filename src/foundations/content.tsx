"use client"

import { clsx } from "clsx"
import qrcode from "qrcode-generator"
import { useEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react"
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
export function AvatarGroup({
  avatars,
  max = 4,
  size = "md",
  label = "People",
  className,
  ...props
}: AvatarGroupProps) {
  const limit = Number.isFinite(max) ? Math.max(0, Math.trunc(max)) : 4
  const overflow = avatars.slice(limit)
  return (
    <div {...props} role="group" aria-label={label} className={clsx("limo-avatar-group", className)}>
      {avatars.slice(0, limit).map(({ name, fallback, src }, index) => (
        <Avatar key={index} src={src} fallback={fallback} alt={name} size={size} />
      ))}
      {overflow.length > 0 && (
        <Avatar
          size={size}
          fallback={`+${overflow.length}`}
          alt={`${overflow.length} more: ${overflow.map(({ name }) => name).join(", ")}`}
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

export interface CopyButtonProps extends Omit<ButtonProps, "onClick" | "loading"> {
  text: string
  copy?: (text: string) => Promise<void>
  copiedLabel?: string
  errorLabel?: string
}
export function CopyButton({
  text,
  copy,
  children = "Copy",
  copiedLabel = "Copied",
  errorLabel = "Copy failed",
  variant = "secondary",
  ...props
}: CopyButtonProps) {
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
        {children}
      </Button>
      <LiveRegion>{state === "copied" ? copiedLabel : state === "error" ? errorLabel : ""}</LiveRegion>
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

export interface NumericTickerProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  value: number
  format?: (value: number) => string
}
export function NumericTicker({ value, format, className, ...props }: NumericTickerProps) {
  const previous = useRef(value)
  const changed = !Object.is(previous.current, value)
  useEffect(() => {
    previous.current = value
  }, [value])
  return (
    <span {...props} className={clsx("limo-numeric-ticker", className)}>
      <span key={String(value)} data-changed={changed || undefined}>
        {format ? format(value) : Number.isFinite(value) ? String(value) : "—"}
      </span>
    </span>
  )
}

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
  label = "QR code",
  size = 144,
  correction = "M",
  unavailableLabel = "QR code unavailable",
  className,
  ...props
}: QRCodeProps) {
  const code = useMemo(() => encode(value, correction), [value, correction])
  return (
    <figure {...props} className={clsx("limo-qr-code", className)}>
      {code ? (
        <svg
          role="img"
          aria-label={label}
          width={size}
          height={size}
          viewBox={`-4 -4 ${code.extent} ${code.extent}`}
          shapeRendering="crispEdges"
        >
          <path d={code.path} />
        </svg>
      ) : (
        <span>{unavailableLabel}</span>
      )}
      {value && <figcaption>{value}</figcaption>}
    </figure>
  )
}
