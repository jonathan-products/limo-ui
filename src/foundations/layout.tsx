import { clsx } from "clsx"
import type { ComponentPropsWithoutRef, CSSProperties } from "react"

type Tone = "default" | "muted" | "accent" | "danger"
type Gap = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface TextProps extends ComponentPropsWithoutRef<"p"> {
  as?: "p" | "span" | "div"
  size?: "xs" | "sm" | "md" | "lg"
  weight?: "regular" | "medium" | "semibold"
  tone?: Tone
}

export function Text({ as: Tag = "p", size = "md", weight = "regular", tone = "default", className, ...props }: TextProps) {
  return <Tag {...props} className={clsx("limo-text", className)} data-size={size} data-weight={weight} data-tone={tone} />
}

export interface HeadingProps extends ComponentPropsWithoutRef<"h2"> {
  level?: 1 | 2 | 3 | 4 | 5 | 6
  size?: "sm" | "md" | "lg" | "xl"
}

export function Heading({ level = 2, size, className, ...props }: HeadingProps) {
  const Tag = `h${level}` as const
  const headingSize = size ?? (level === 1 ? "xl" : level === 2 ? "lg" : level === 3 ? "md" : "sm")
  return <Tag {...props} className={clsx("limo-heading", className)} data-size={headingSize} />
}

export interface LinkProps extends ComponentPropsWithoutRef<"a"> {
  href: string
  tone?: "accent" | "inherit"
}

export function Link({ tone = "accent", className, ...props }: LinkProps) {
  return <a {...props} className={clsx("limo-link", className)} data-tone={tone} />
}

export interface StackProps extends ComponentPropsWithoutRef<"div"> {
  direction?: "row" | "column"
  gap?: Gap
  align?: CSSProperties["alignItems"]
  justify?: CSSProperties["justifyContent"]
  wrap?: boolean
}

function gapStyle(gap: Gap) {
  return gap === 0 ? "0px" : `var(--limo-space-${gap})`
}

export function Stack({ direction = "column", gap = 3, align, justify, wrap, className, style, ...props }: StackProps) {
  return (
    <div
      {...props}
      className={clsx("limo-stack", className)}
      data-direction={direction}
      data-wrap={wrap ? "" : undefined}
      style={{ "--limo-layout-gap": gapStyle(gap), alignItems: align, justifyContent: justify, ...style } as CSSProperties}
    />
  )
}

export interface GridProps extends ComponentPropsWithoutRef<"div"> {
  columns?: number
  minColumnWidth?: string
  gap?: Gap
}

export function Grid({ columns, minColumnWidth = "12rem", gap = 3, className, style, ...props }: GridProps) {
  const template = columns !== undefined && Number.isInteger(columns) && columns > 0
    ? `repeat(${columns}, minmax(0, 1fr))`
    : `repeat(auto-fit, minmax(min(100%, ${minColumnWidth}), 1fr))`
  return (
    <div
      {...props}
      className={clsx("limo-grid", className)}
      style={{ "--limo-layout-gap": gapStyle(gap), "--limo-grid-columns": template, ...style } as CSSProperties}
    />
  )
}

export interface ContainerProps extends ComponentPropsWithoutRef<"div"> {
  size?: "sm" | "md" | "lg" | "full"
}

export function Container({ size = "md", className, ...props }: ContainerProps) {
  return <div {...props} className={clsx("limo-container", className)} data-size={size} />
}

export interface ScrollAreaProps extends ComponentPropsWithoutRef<"div"> {
  orientation?: "vertical" | "horizontal" | "both"
  maxHeight?: CSSProperties["maxBlockSize"]
}

export function ScrollArea({ orientation = "vertical", maxHeight, className, tabIndex = 0, role, style, ...props }: ScrollAreaProps) {
  const named = props["aria-label"] || props["aria-labelledby"]
  return (
    <div
      {...props}
      role={role ?? (named ? "region" : undefined)}
      tabIndex={tabIndex}
      className={clsx("limo-scroll-area", className)}
      data-orientation={orientation}
      style={{ maxBlockSize: maxHeight, ...style }}
    />
  )
}

export interface AspectRatioProps extends ComponentPropsWithoutRef<"div"> {
  ratio?: number
}

export function AspectRatio({ ratio = 1, className, style, ...props }: AspectRatioProps) {
  return (
    <div
      {...props}
      className={clsx("limo-aspect-ratio", className)}
      style={{ aspectRatio: Number.isFinite(ratio) && ratio > 0 ? ratio : 1, ...style }}
    />
  )
}
