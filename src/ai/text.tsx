"use client"

import { clsx } from "clsx"

export interface AnimatedTextProps {
  text: string
  alternate?: string
  effect?: "highlight" | "blur" | "roll"
  highlight?: readonly string[]
  className?: string
}
export function AnimatedText({
  text,
  alternate = text,
  effect = "highlight",
  highlight = [],
  className,
}: AnimatedTextProps) {
  if (effect === "roll")
    return (
      <span className={clsx("limo-roll", className)}>
        <span>{text}</span>
        <span aria-hidden>{alternate}</span>
      </span>
    )
  return (
    <span className={clsx("limo-words", className)} data-effect={effect}>
      <span className="limo-visually-hidden">{text}</span>
      <span aria-hidden>
        {text.split(/(\s+)/).map((word, i) => {
          if (i % 2) return word
          const Part = effect === "highlight" && highlight.includes(word) ? "mark" : "span"
          return (
            <Part
              key={i}
              style={{ animationDelay: "calc(" + Math.min(i * 42, 1500) + "ms * var(--limo-speed))" }}
            >
              {word}
            </Part>
          )
        })}
      </span>
    </span>
  )
}
