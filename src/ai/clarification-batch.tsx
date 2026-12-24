"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { clsx } from "clsx"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Text } from "../foundations/layout.js"
import type { ClarificationOption } from "./execution-editor.js"

const en = {
  optional: " (optional)",
  other: "Other…",
  answer: "Answer",
  customAnswer: "Custom answer",
  skip: "Skip & use defaults",
  questions: "Clarification questions",
  empty: "No questions to answer.",
  submitted: "Answers submitted",
  skipped: "Clarification skipped",
  submit: "Submit answers",
  reset: "Reset answers",
}
const messages = {
  en,
  "zh-CN": {
    optional: "（选填）",
    other: "其他…",
    answer: "回答",
    customAnswer: "自定义回答",
    skip: "跳过并使用默认值",
    questions: "澄清问题",
    empty: "暂无需要回答的问题。",
    submitted: "回答已提交",
    skipped: "已跳过澄清",
    submit: "提交回答",
    reset: "重置回答",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface ClarificationQuestion {
  /** Unique within the batch. Reusing the ID with new question text starts a fresh answer. */
  id: string
  question: string
  /** Translated presentation of the canonical question; changing only this leaves its answer intact. */
  displayQuestion?: ReactNode
  description?: ReactNode
  options?: readonly ClarificationOption[]
  multiple?: boolean
  /** Defaults to true. */
  required?: boolean
  /** Allow an Other choice when presets are present. Optionless questions use a text field. */
  allowCustom?: boolean
}

export interface ClarificationBatchAnswer {
  /** Selected presets, in question option order. Empty for a custom-only answer. */
  optionIds: readonly string[]
  custom?: string
}

/** A prototype-free record, with unanswered question IDs omitted. */
export type ClarificationBatchAnswers = Readonly<Partial<Record<string, ClarificationBatchAnswer>>>

export interface ClarificationBatchProps {
  /** Give the component a new key to clear the same set of prompts for a new request. */
  questions: readonly ClarificationQuestion[]
  onSubmitAnswers: (answers: ClarificationBatchAnswers) => void
  onSkip?: () => void
  skipLabel?: string
  onReset?: () => void
  busy?: boolean
  answered?: boolean
  /** Set to control the skipped state. Omit for local skip feedback. */
  skipped?: boolean
  error?: string
  className?: string
}

const answerLimit = 2000

interface AnswerDraft {
  prompt: string
  freeText: boolean
  optionIds: readonly string[]
  other: boolean
  custom: string
}

function emptyDraft(question: ClarificationQuestion): AnswerDraft {
  return {
    prompt: question.question,
    freeText: !question.options?.length,
    optionIds: [],
    other: false,
    custom: "",
  }
}

function normalizeDraft(question: ClarificationQuestion, draft: AnswerDraft): AnswerDraft {
  const freeText = !question.options?.length
  const custom = draft.freeText === freeText && (freeText || question.allowCustom) ? draft.custom : ""
  const selected = (question.options ?? [])
    .filter((option) => !option.disabled && draft.optionIds.includes(option.id))
    .map(({ id }) => id)
  const other = Boolean(
    !freeText &&
    question.allowCustom &&
    draft.other &&
    (question.multiple || selected.length === 0 || custom.trim()),
  )
  const optionIds = question.multiple ? selected : other ? [] : selected.slice(0, 1)
  if (
    freeText === draft.freeText &&
    other === draft.other &&
    custom === draft.custom &&
    optionIds.length === draft.optionIds.length &&
    optionIds.every((id, index) => id === draft.optionIds[index])
  ) {
    return draft
  }
  return { ...draft, freeText, optionIds, other, custom }
}

function answerFor(draft: AnswerDraft | undefined) {
  if (!draft) return undefined
  const { optionIds } = draft
  const custom = draft.freeText || draft.other ? draft.custom.trim() : ""
  if (!optionIds.length && !custom) return undefined
  return custom ? { optionIds, custom } : { optionIds }
}

function BatchQuestion({
  question,
  draft,
  locked,
  update,
}: {
  question: ClarificationQuestion
  draft: AnswerDraft
  locked: boolean
  update: (next: AnswerDraft) => void
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const name = useId()
  const customId = useId()
  const descriptionId = useId()
  const customInput = useRef<HTMLInputElement>(null)
  const moveFocus = useRef(false)
  const options = question.options ?? []
  const freeText = options.length === 0
  const showingOther = Boolean(question.allowCustom && draft.other)
  const kind = question.multiple ? "checkbox" : "radio"

  useEffect(() => {
    if (showingOther && moveFocus.current && !locked) customInput.current?.focus()
    moveFocus.current = false
  }, [showingOther, locked])

  return (
    <fieldset disabled={locked} aria-describedby={question.description != null ? descriptionId : undefined}>
      <legend>
        {question.displayQuestion ?? question.question}
        {question.required === false && (
          <span className="limo-clarification-optional">{copy.optional}</span>
        )}
      </legend>
      {question.description != null && (
        <div id={descriptionId} className="limo-clarification-detail">
          {question.description}
        </div>
      )}
      {options.map((option) => (
        <label key={option.id} className="limo-clarification-option">
          <input
            type={kind}
            name={name}
            checked={draft.optionIds.includes(option.id)}
            disabled={option.disabled}
            onChange={(event) => {
              if (!question.multiple) {
                update({ ...draft, optionIds: [option.id], other: false })
                return
              }
              const optionIds = event.currentTarget.checked
                ? [...draft.optionIds, option.id]
                : draft.optionIds.filter((id) => id !== option.id)
              update({ ...draft, optionIds })
            }}
          />
          <span>{option.label}</span>
        </label>
      ))}
      {!freeText && question.allowCustom && (
        <label className="limo-clarification-option">
          <input
            type={kind}
            name={name}
            checked={showingOther}
            onChange={(event) => {
              const other = event.currentTarget.checked
              moveFocus.current = other
              update({ ...draft, other, optionIds: question.multiple ? draft.optionIds : [] })
            }}
          />
          <span>{copy.other}</span>
        </label>
      )}
      {(freeText || showingOther) && (
        <div className="limo-clarification-custom">
          <label htmlFor={customId}>{freeText ? copy.answer : copy.customAnswer}</label>
          <Input
            id={customId}
            ref={customInput}
            value={draft.custom}
            maxLength={answerLimit}
            onChange={(event) =>
              update({ ...draft, custom: event.currentTarget.value.slice(0, answerLimit) })
            }
          />
        </div>
      )}
    </fieldset>
  )
}

export function ClarificationBatch({
  questions,
  onSubmitAnswers,
  onSkip,
  skipLabel,
  onReset,
  busy,
  answered,
  skipped,
  error,
  className,
}: ClarificationBatchProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [drafts, setDrafts] = useState<ReadonlyMap<string, AnswerDraft>>(() => new Map())
  const [skippedScope, setSkippedScope] = useState<string>()
  const headingId = useId()
  const form = useRef<HTMLFormElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const status = useRef<HTMLParagraphElement>(null)
  const submit = useRef<HTMLButtonElement>(null)
  const focusStatus = useRef(false)
  const restoreSubmit = useRef(false)

  const byId = new Map(questions.map((question) => [question.id, question]))
  const scope = JSON.stringify(
    questions.map(({ id, question }) => [id, question]).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  )
  if (skippedScope !== undefined && skippedScope !== scope) setSkippedScope(undefined)
  const normalized = new Map<string, AnswerDraft>()
  for (const [id, draft] of drafts) {
    const question = byId.get(id)
    if (question?.question === draft.prompt) normalized.set(id, normalizeDraft(question, draft))
  }
  if (normalized.size !== drafts.size || [...normalized].some(([id, draft]) => drafts.get(id) !== draft)) {
    setDrafts(normalized)
  }

  const isSkipped = skipped ?? skippedScope === scope
  const finished = Boolean(answered || isSkipped)
  const locked = Boolean(busy || finished)
  const resolved = questions.map((question) => ({
    question,
    answer: answerFor(normalized.get(question.id)),
  }))
  const entries = resolved.flatMap(({ question, answer }) =>
    answer ? [[question.id, answer] as const] : [],
  )
  const ready =
    questions.length > 0 && resolved.every(({ question, answer }) => question.required === false || answer)
  const hasDraft = [...normalized.values()].some(
    ({ optionIds, other, custom }) => optionIds.length || other || custom,
  )

  useEffect(() => {
    const doc = form.current?.ownerDocument
    const active = doc?.activeElement
    const lostFocus = !active || active === doc?.body
    if (finished && focusStatus.current) {
      focusStatus.current = false
      restoreSubmit.current = false
      if (lostFocus || form.current?.contains(active)) status.current?.focus()
    } else if (!busy && error) {
      if (restoreSubmit.current && lostFocus) submit.current?.focus()
      restoreSubmit.current = false
      focusStatus.current = false
    }
  }, [busy, error, finished])

  return (
    <form
      ref={form}
      className={clsx(
        "limo-execution-form",
        "limo-clarification-request",
        "limo-clarification-batch",
        className,
      )}
      aria-labelledby={headingId}
      aria-busy={busy || undefined}
      onSubmit={(event) => {
        event.preventDefault()
        if (!ready || locked) return
        focusStatus.current = true
        restoreSubmit.current = event.currentTarget.contains(
          event.currentTarget.ownerDocument.activeElement,
        )
        const payload: Record<string, ClarificationBatchAnswer> = Object.create(null)
        for (const [id, answer] of entries) {
          payload[id] = { ...answer, optionIds: [...answer.optionIds] }
        }
        onSubmitAnswers(payload)
      }}
    >
      <h2 className="limo-heading" data-size="sm" id={headingId} ref={heading} tabIndex={-1}>
        {copy.questions}
      </h2>
      {questions.length > 1 && (
        <Text size="sm" tone="muted" role="status">
          {locale === "zh-CN"
            ? `已回答 ${entries.length} / ${questions.length} 个问题`
            : `${entries.length} of ${questions.length} answered`}
        </Text>
      )}
      {questions.map((question) => {
        const draft = normalized.get(question.id)
        return (
          <BatchQuestion
            key={question.id}
            question={question}
            draft={draft ?? emptyDraft(question)}
            locked={locked}
            update={(next) => setDrafts((current) => new Map(current).set(question.id, next))}
          />
        )
      })}
      {questions.length === 0 && (
        <Text size="sm" tone="muted">
          {copy.empty}
        </Text>
      )}
      {error && (
        <Text size="sm" tone="danger" role="alert">
          {error}
        </Text>
      )}
      <p ref={status} tabIndex={-1} role="status" className="limo-clarification-outcome">
        {answered ? copy.submitted : isSkipped ? copy.skipped : null}
      </p>
      {!finished && questions.length > 0 && (
        <div className="limo-execution-actions">
          <Button ref={submit} type="submit" size="sm" disabled={!ready} loading={busy}>
            {copy.submit}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={locked || !hasDraft}
            onClick={() => {
              setDrafts(new Map())
              heading.current?.focus()
              onReset?.()
            }}
          >
            {copy.reset}
          </Button>
          {onSkip && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={locked}
              onClick={() => {
                focusStatus.current = true
                setSkippedScope(scope)
                onSkip()
              }}
            >
              {skipLabel ?? copy.skip}
            </Button>
          )}
        </div>
      )}
    </form>
  )
}
