import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useEffect, useRef, useState } from "react"
import {
  Button,
  ClarificationRequest,
  Stack,
  type ClarificationBatchAnswers,
  type ClarificationQuestion,
} from "@limo-ui/react"

const questions = [
  {
    id: "store",
    question: "Which session store should we use?",
    options: [
      { id: "redis", label: "Redis" },
      { id: "postgres", label: "PostgreSQL" },
    ],
    allowCustom: true,
  },
  {
    id: "environments",
    question: "Which environments should receive the rollout?",
    options: [
      { id: "dev", label: "Development" },
      { id: "prod", label: "Production" },
    ],
    multiple: true,
    allowCustom: true,
  },
  { id: "notes", question: "Any rollout notes?", required: false },
] satisfies readonly ClarificationQuestion[]

const en = {
  store: "Which session store should we use?",
  environments: "Which environments should receive the rollout?",
  dev: "Development",
  prod: "Production",
  notes: "Any rollout notes?",
  failure: "The sample submission failed. Try again.",
  new: "New clarification",
  simulate: "Simulate failure",
  separator: ", ",
}
const messages = {
  en,
  "zh-CN": {
    store: "应使用哪种会话存储？",
    environments: "应在哪些环境中发布？",
    dev: "开发环境",
    prod: "生产环境",
    notes: "有其他发布说明吗？",
    failure: "示例提交失败，请重试。",
    new: "新建澄清请求",
    simulate: "模拟失败",
    separator: "，",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  // The batch currently uses raw prompt text as draft identity. Keep it stable
  // across locales; show the translation as a description rather than losing answers.
  function translatedQuestion(question: ClarificationQuestion) {
    return question.id === "store"
      ? copy.store
      : question.id === "environments"
        ? copy.environments
        : copy.notes
  }
  const localized: readonly ClarificationQuestion[] = questions.map((question) => ({
    ...question,
    description: locale === "zh-CN" ? translatedQuestion(question) : undefined,
    options: question.options?.map((option) => ({
      ...option,
      label: option.id === "dev" ? copy.dev : option.id === "prod" ? copy.prod : option.label,
    })),
  }))
  const [answers, setAnswers] = useState<ClarificationBatchAnswers>()
  const [skipped, setSkipped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failNext, setFailNext] = useState(false)
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <Stack style={{ width: "100%" }} align="start">
      <ClarificationRequest
        key={revision}
        questions={localized}
        onSubmitAnswers={(next) => {
          setBusy(true)
          setError(false)
          timer.current = setTimeout(() => {
            setBusy(false)
            if (failNext) {
              setError(true)
              setFailNext(false)
            } else setAnswers(next)
          }, 400)
        }}
        onSkip={() => setSkipped(true)}
        onReset={() => setError(false)}
        busy={busy}
        answered={Boolean(answers)}
        skipped={skipped}
        error={error ? copy.failure : undefined}
      />
      {answers && (
        <dl style={{ margin: 0 }}>
          {localized.map(({ id, question, options }) => {
            const answer = answers[id]
            if (!answer) return null
            const labels =
              options?.filter((option) => answer.optionIds.includes(option.id)).map(({ label }) => label) ??
              []
            return (
              <div key={id}>
                <dt className="limo-text" data-size="sm" data-weight="semibold">
                  {translatedQuestion({ id, question })}
                </dt>
                <dd style={{ marginInlineStart: 0 }}>
                  {[...labels, answer.custom].filter(Boolean).join(copy.separator)}
                </dd>
              </div>
            )
          })}
        </dl>
      )}
      {answers || skipped ? (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setAnswers(undefined)
            setSkipped(false)
            setFailNext(false)
            setError(false)
            setRevision((previous) => previous + 1)
          }}
        >
          {copy.new}
        </Button>
      ) : (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          aria-pressed={failNext}
          onClick={() => setFailNext((selected) => !selected)}
        >
          {copy.simulate}
        </Button>
      )}
    </Stack>
  )
}
