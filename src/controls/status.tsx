"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"

import { Avatar as BaseAvatar } from "@base-ui/react/avatar"
import { Progress as BaseProgress } from "@base-ui/react/progress"
import { Separator as BaseSeparator } from "@base-ui/react/separator"
import { clsx } from "clsx"
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import type { ControlSize } from "./actions.js"

export type Tone = "neutral" | "success" | "warning" | "danger" | "accent"

export interface BadgeProps extends ComponentPropsWithoutRef<"span"> {
  tone?: Tone
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { tone = "neutral", className, ...props },
  ref,
) {
  return <span {...props} ref={ref} data-tone={tone} className={clsx("limo-badge", className)} />
})

export interface AvatarProps extends ComponentPropsWithoutRef<"span"> {
  size?: ControlSize
  src?: string
  alt?: string
  fallback: ReactNode
}

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { src, alt, size = "md", fallback, className, ...props },
  ref,
) {
  return (
    <BaseAvatar.Root
      role={alt ? "img" : undefined}
      aria-label={alt}
      {...props}
      ref={ref}
      data-size={size}
      className={clsx("limo-avatar", className)}
    >
      {src && <BaseAvatar.Image className="limo-avatar-image" src={src} alt="" />}
      <BaseAvatar.Fallback>{fallback}</BaseAvatar.Fallback>
    </BaseAvatar.Root>
  )
})

const spinnerLabels = { en: "Loading", "zh-CN": "加载中" } satisfies Record<LimoLocale, string>

export interface SpinnerProps extends ComponentPropsWithoutRef<"span"> {
  size?: number
}

export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { size = 16, className, style, ...props },
  ref,
) {
  const { locale } = useLimoLocale()
  return (
    <span
      role="status"
      aria-label={spinnerLabels[locale]}
      {...props}
      style={{ width: size, height: size, ...style }}
      ref={ref}
      className={clsx("limo-spinner", className)}
    />
  )
})

export interface ProgressProps extends Omit<BaseProgress.Root.Props, "className" | "render" | "children"> {
  label?: ReactNode
  className?: string
}

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  { label, className, ...props },
  ref,
) {
  return (
    <BaseProgress.Root {...props} ref={ref} className={clsx("limo-progress", className)}>
      {label != null && <BaseProgress.Label>{label}</BaseProgress.Label>}
      <BaseProgress.Track className="limo-progress-track">
        <BaseProgress.Indicator className="limo-progress-indicator" />
      </BaseProgress.Track>
    </BaseProgress.Root>
  )
})

export type SeparatorProps = ComponentPropsWithoutRef<"div"> & { orientation?: "horizontal" | "vertical" }

export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  { className, ...props },
  ref,
) {
  return <BaseSeparator {...props} ref={ref} className={clsx("limo-separator", className)} />
})

export type SkeletonProps = ComponentPropsWithoutRef<"span">

export const Skeleton = forwardRef<HTMLSpanElement, SkeletonProps>(function Skeleton(
  { className, ...props },
  ref,
) {
  return <span aria-hidden="true" {...props} ref={ref} className={clsx("limo-skeleton", className)} />
})

export type CardProps = ComponentPropsWithoutRef<"div">

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card({ className, ...props }, ref) {
  return <div {...props} ref={ref} className={clsx("limo-card", className)} />
})

export interface AlertProps extends Omit<ComponentPropsWithoutRef<"div">, "title"> {
  tone?: Tone
  title?: ReactNode
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  { tone = "neutral", title, className, children, ...props },
  ref,
) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      {...props}
      ref={ref}
      data-tone={tone}
      className={clsx("limo-alert", className)}
    >
      <AdaptiveHeight>
        {title != null && <strong>{title}</strong>}
        {children}
      </AdaptiveHeight>
    </div>
  )
})
