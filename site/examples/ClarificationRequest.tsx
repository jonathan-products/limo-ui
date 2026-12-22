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

export default function Example() {
  const [answers, setAnswers] = useState<ClarificationBatchAnswers>()
  const [skipped, setSkipped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failNext, setFailNext] = useState(false)
  const [error, setError] = useState<string>()
  const [revision, setRevision] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <Stack style={{ width: "100%" }} align="start">
      <ClarificationRequest
        key={revision}
        questions={questions}
        onSubmitAnswers={(next) => {
          setBusy(true)
          setError(undefined)
          timer.current = setTimeout(() => {
            setBusy(false)
            if (failNext) {
              setError("The sample submission failed. Try again.")
              setFailNext(false)
            } else setAnswers(next)
          }, 400)
        }}
        onSkip={() => setSkipped(true)}
        onReset={() => setError(undefined)}
        busy={busy}
        answered={Boolean(answers)}
        skipped={skipped}
        error={error}
      />
      {answers && (
        <dl style={{ margin: 0 }}>
          {questions.map(({ id, question, options }) => {
            const answer = answers[id]
            if (!answer) return null
            const labels =
              options?.filter((option) => answer.optionIds.includes(option.id)).map(({ label }) => label) ??
              []
            return (
              <div key={id}>
                <dt className="limo-text" data-size="sm" data-weight="semibold">
                  {question}
                </dt>
                <dd style={{ marginInlineStart: 0 }}>
                  {[...labels, answer.custom].filter(Boolean).join(", ")}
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
            setError(undefined)
            setRevision((previous) => previous + 1)
          }}
        >
          New clarification
        </Button>
      ) : (
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          aria-pressed={failNext}
          onClick={() => setFailNext((selected) => !selected)}
        >
          Simulate failure
        </Button>
      )}
    </Stack>
  )
}
