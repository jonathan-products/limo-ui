"use client"

import { useId, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Checkbox, Select } from "../controls/choices.js"
import { Field, Input } from "../controls/fields.js"
import { Fieldset } from "../foundations/form.js"
import { SearchField } from "../foundations/inputs.js"

export interface ModelOption {
  id: string
  label: string
  provider?: string
  disabled?: boolean
}

export interface ModelPickerProps {
  models: readonly ModelOption[]
  value?: string | null
  defaultValue?: string | null
  label?: ReactNode
  onValueChange?: (modelId: string) => void
}

export function ModelPicker({ models, label = "Model", ...props }: ModelPickerProps) {
  return (
    <Field label={label}>
      <Select
        {...props}
        placeholder="Select a model"
        options={models.map(({ id, label: name, provider, disabled }) => ({
          value: id,
          label: provider ? name + " · " + provider : name,
          disabled,
        }))}
      />
    </Field>
  )
}

export interface PromptSuggestion {
  id: string
  label: string
  prompt: string
  disabled?: boolean
}

export interface PromptSuggestionsProps {
  suggestions: readonly PromptSuggestion[]
  label?: string
  onSelect: (prompt: string, id: string) => void
}

export function PromptSuggestions({
  suggestions,
  label = "Prompt suggestions",
  onSelect,
}: PromptSuggestionsProps) {
  if (!suggestions.length) return null
  return (
    <AdaptiveHeight>
      <div role="group" aria-label={label} className="limo-prompt-actions">
        {suggestions.map((item) => (
          <Button
            key={item.id}
            size="sm"
            variant="secondary"
            disabled={item.disabled}
            onClick={() => onSelect(item.prompt, item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>
    </AdaptiveHeight>
  )
}

export interface SavedPrompt {
  id: string
  title: string
  prompt: string
  category?: string
}

export interface PromptLibraryProps {
  prompts: readonly SavedPrompt[]
  onUse: (prompt: string, id: string) => void
  defaultSelection?: string
}

export function PromptLibrary({ prompts, onUse, defaultSelection }: PromptLibraryProps) {
  const [query, setQuery] = useState("")
  const [selection, setSelection] = useState(defaultSelection)
  const search = query.trim().toLowerCase()
  const visible = prompts.filter(({ title, prompt, category }) =>
    [title, prompt, category].some((value) => value?.toLowerCase().includes(search)),
  )
  const active = visible.find((item) => item.id === selection) ?? visible[0]
  return (
    <div className="limo-prompt-stack">
      <Field label="Search prompts">
        <SearchField value={query} onValueChange={setQuery} placeholder="Title, topic or text" />
      </Field>
      <AdaptiveHeight className="limo-prompt-results" contentClassName="limo-prompt-stack">
        {active ? (
          <>
            <AdaptiveHeight>
              <ul className="limo-prompt-list">
                {visible.map((item) => (
                  <li key={item.id} className="limo-prompt-choice">
                    <Button
                      size="sm"
                      variant={item.id === active.id ? "secondary" : "ghost"}
                      aria-pressed={item.id === active.id}
                      onClick={() => setSelection(item.id)}
                    >
                      {item.title}
                    </Button>
                    {item.category && <span>{item.category}</span>}
                  </li>
                ))}
              </ul>
            </AdaptiveHeight>
            <AdaptiveHeight className="limo-prompt-preview-frame">
              <pre className="limo-prompt-preview">{active.prompt}</pre>
            </AdaptiveHeight>
            <Button size="sm" onClick={() => onUse(active.prompt, active.id)}>
              Use prompt
            </Button>
          </>
        ) : (
          <div role="status">{query.trim() ? "No prompts match." : "No saved prompts."}</div>
        )}
      </AdaptiveHeight>
    </div>
  )
}

type VariableValues = Readonly<Record<string, string>>
const variablePattern = /\{\{\s*([A-Za-z_][\w-]*)\s*\}\}/g

function fillTemplate(template: string, values: VariableValues) {
  return template.replace(variablePattern, (token: string, key: string) =>
    Object.hasOwn(values, key) && values[key] ? values[key] : token,
  )
}

export interface PromptVariablesProps {
  template: string
  labels?: VariableValues
  value?: VariableValues
  defaultValue?: VariableValues
  onChange?: (values: VariableValues, preview: string) => void
}

export function PromptVariables({
  template,
  labels,
  value,
  defaultValue = {},
  onChange,
}: PromptVariablesProps) {
  const [local, setLocal] = useState(defaultValue)
  const values = value ?? local
  const keys = [...new Set(Array.from(template.matchAll(variablePattern), (match) => match[1]))]
  function change(key: string, next: string) {
    const result = { ...values, [key]: next }
    if (value === undefined) setLocal(result)
    onChange?.(result, fillTemplate(template, result))
  }

  return (
    <div className="limo-prompt-stack">
      {keys.map((key) => (
        <Field key={key} label={labels && Object.hasOwn(labels, key) ? labels[key] : key}>
          <Input
            value={Object.hasOwn(values, key) ? values[key] : ""}
            onValueChange={(next) => change(key, next)}
          />
        </Field>
      ))}
      <AdaptiveHeight className="limo-prompt-preview-frame">
        <pre className="limo-prompt-preview" aria-label="Prompt preview">
          {fillTemplate(template, values)}
        </pre>
      </AdaptiveHeight>
    </div>
  )
}

export interface SelectableSource {
  id: string
  label: string
  detail?: ReactNode
  disabled?: boolean
}

interface SourceSelectionProps {
  options: readonly SelectableSource[]
  value: readonly string[]
  onValueChange: (ids: string[]) => void
  label?: string
}

function SourceSelection({ options, value, onValueChange, label }: SourceSelectionProps) {
  const baseId = useId()
  return (
    <Fieldset legend={label} className="limo-source-picker">
      <AdaptiveHeight>
        {options.length > 0 ? (
          <ul className="limo-prompt-list">
            {options.map((option, index) => {
              const descriptionId = option.detail ? baseId + "-" + index : undefined
              return (
                <li key={option.id}>
                  <Checkbox
                    label={option.label}
                    checked={value.includes(option.id)}
                    disabled={option.disabled}
                    aria-describedby={descriptionId}
                    onCheckedChange={(checked) =>
                      onValueChange(
                        checked ? [...value, option.id] : value.filter((id) => id !== option.id),
                      )
                    }
                  />
                  {descriptionId && (
                    <div className="limo-source-detail" id={descriptionId}>
                      {option.detail}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          <div role="status">No options available.</div>
        )}
      </AdaptiveHeight>
    </Fieldset>
  )
}

export type ContextPickerProps = SourceSelectionProps
export function ContextPicker({ label = "Context sources", ...props }: ContextPickerProps) {
  return <SourceSelection {...props} label={label} />
}

export interface ToolSelectorProps extends Omit<SourceSelectionProps, "options"> {
  tools: readonly SelectableSource[]
}

export function ToolSelector({ tools, label = "Tools", ...props }: ToolSelectorProps) {
  return <SourceSelection {...props} label={label} options={tools} />
}
