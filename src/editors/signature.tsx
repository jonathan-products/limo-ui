"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useRef, useState, type PointerEvent } from "react"
import { Button } from "../controls/actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { Field, Input } from "../controls/fields.js"

const en = {
  label: "Signature pad",
  draw: "Draw signature",
  type: "Type signature",
  name: "Signature name",
  area: "Drawing area",
  undo: "Undo stroke",
  clear: "Clear signature",
}
const messages = {
  en,
  "zh-CN": {
    label: "签名板",
    draw: "手写签名",
    type: "输入签名",
    name: "签名姓名",
    area: "书写区域",
    undo: "撤销笔画",
    clear: "清除签名",
  },
} satisfies Record<LimoLocale, typeof en>

export interface SignaturePoint {
  x: number
  y: number
}

export type SignatureStroke = readonly SignaturePoint[]
export type SignatureValue =
  { mode: "drawn"; strokes: readonly SignatureStroke[] } | { mode: "typed"; name: string }

const empty: SignatureValue = { mode: "drawn", strokes: [] }

function point(event: PointerEvent<SVGSVGElement>): SignaturePoint | null {
  const box = event.currentTarget.getBoundingClientRect()
  if (!box.width || !box.height) return null
  const axis = (value: number, max: number) => Math.max(0, Math.min(max, value))
  return {
    x: axis(((event.clientX - box.x) / box.width) * 300, 300),
    y: axis(((event.clientY - box.y) / box.height) * 100, 100),
  }
}

export interface SignaturePadProps {
  label?: string
  value?: SignatureValue
  defaultValue?: SignatureValue
  onValueChange?: (value: SignatureValue) => void
  disabled?: boolean
}

export function SignaturePad({
  label,
  value,
  defaultValue = empty,
  onValueChange,
  disabled,
}: SignaturePadProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [local, setLocal] = useState(defaultValue)
  const [preview, setPreview] = useState<SignatureStroke>([])
  const active = useRef<{ pointerId: number; stroke: SignatureStroke } | null>(null)
  const signature = value ?? local

  function update(next: SignatureValue) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }

  function finish(event: PointerEvent<SVGSVGElement>, cancelled: boolean) {
    const recording = active.current
    if (!recording || recording.pointerId !== event.pointerId) return
    active.current = null
    setPreview([])
    if (!disabled && !cancelled && signature.mode === "drawn") {
      const last = point(event)
      const stroke = last ? [...recording.stroke, last] : recording.stroke
      update({ mode: "drawn", strokes: [...signature.strokes, stroke] })
    }
  }

  const filled = signature.mode === "drawn" ? Boolean(signature.strokes.length) : Boolean(signature.name)
  const editor = (
    <div className="limo-editor-stack" role="group" aria-label={label ?? copy.label}>
      <div className="limo-editor-actions">
        <Button
          size="sm"
          variant="secondary"
          disabled={disabled}
          aria-pressed={signature.mode === "drawn"}
          onClick={() => {
            if (signature.mode !== "drawn") update(empty)
          }}
        >
          {copy.draw}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={disabled}
          aria-pressed={signature.mode === "typed"}
          onClick={() => {
            if (signature.mode !== "typed") update({ mode: "typed", name: "" })
          }}
        >
          {copy.type}
        </Button>
      </div>
      {signature.mode === "typed" ? (
        <Field label={copy.name}>
          <Input
            value={signature.name}
            disabled={disabled}
            onValueChange={(name) => update({ mode: "typed", name })}
          />
        </Field>
      ) : (
        <svg
          role="img"
          aria-label={copy.area}
          className="limo-signature-surface"
          viewBox="0 0 300 100"
          preserveAspectRatio="none"
          onPointerDown={(event) => {
            const start = point(event)
            if (!start || disabled || event.button !== 0 || !event.isPrimary || active.current) return
            event.currentTarget.setPointerCapture(event.pointerId)
            active.current = { pointerId: event.pointerId, stroke: [start] }
            setPreview([start])
          }}
          onPointerMove={(event) => {
            const current = active.current
            const next = point(event)
            if (!current || current.pointerId !== event.pointerId || !next || disabled) return
            const stroke = [...current.stroke, next]
            active.current = { ...current, stroke }
            setPreview(stroke)
          }}
          onPointerUp={(event) => finish(event, false)}
          onPointerCancel={(event) => finish(event, true)}
          onLostPointerCapture={(event) => finish(event, true)}
        >
          {[...signature.strokes, preview].map((stroke, index) =>
            stroke.length ? (
              <g key={index} className="limo-signature-stroke">
                <circle cx={stroke[0].x} cy={stroke[0].y} r="1.1" />
                <polyline
                  points={stroke.map(({ x, y }) => x + "," + y).join(" ")}
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ) : null,
          )}
        </svg>
      )}
      <div className="limo-editor-actions">
        {signature.mode === "drawn" && (
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled || !filled}
            onClick={() => update({ mode: "drawn", strokes: signature.strokes.slice(0, -1) })}
          >
            {copy.undo}
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          disabled={disabled || !filled}
          onClick={() => update(signature.mode === "drawn" ? empty : { mode: "typed", name: "" })}
        >
          {copy.clear}
        </Button>
      </div>
    </div>
  )
  return <AdaptiveHeight>{editor}</AdaptiveHeight>
}
