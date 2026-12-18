import { UndoableAction } from "@limo-ui/react"

export default function Example() {
  return (
    <UndoableAction
      label="Archive draft"
      appliedMessage="Draft archived."
      onApply={() => undefined}
      onUndo={() => undefined}
    />
  )
}
