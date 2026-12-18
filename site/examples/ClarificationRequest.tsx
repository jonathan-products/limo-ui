import { useState } from "react"
import { Button, ClarificationRequest, Stack, Text, type ClarificationAnswer } from "@limo-ui/react"

const options = [
  { id: "internal", label: "Product team" },
  { id: "public", label: "Public readers" },
]

export default function Example() {
  const [answer, setAnswer] = useState<ClarificationAnswer>()
  const [revision, setRevision] = useState(0)
  return (
    <Stack style={{ width: "100%" }} align="start">
      <ClarificationRequest
        key={revision}
        question="Who will read the summary?"
        options={options}
        allowNote
        onAnswer={setAnswer}
        answered={!!answer}
      />
      {answer && (
        <>
          <Text size="sm" role="status">
            Audience: {options.find(({ id }) => id === answer.optionId)?.label}
          </Text>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setAnswer(undefined)
              setRevision((previous) => previous + 1)
            }}
          >
            Reset sample
          </Button>
        </>
      )}
    </Stack>
  )
}
