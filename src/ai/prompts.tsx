"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { useId, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Checkbox, Select } from "../controls/choices.js"
import { Field, Input } from "../controls/fields.js"
import { Fieldset } from "../foundations/form.js"
import { SearchField } from "../foundations/inputs.js"

const en = {
  model: "Model",
  selectModel: "Select a model",
  suggestions: "Prompt suggestions",
  search: "Search prompts",
  searchPlaceholder: "Title, topic or text",
  clearSearch: "Clear search",
  usePrompt: "Use prompt",
  noMatch: "No prompts match.",
  noSaved: "No saved prompts.",
  preview: "Prompt preview",
  noOptions: "No options available.",
  context: "Context sources",
  tools: "Tools",
}
const messages = {
  en,
  "zh-CN": {
    model: "模型",
    selectModel: "选择模型",
    suggestions: "提示词建议",
    search: "搜索提示词",
    searchPlaceholder: "标题、主题或文本",
    clearSearch: "清除搜索",
    usePrompt: "使用提示词",
    noMatch: "未找到匹配提示词。",
    noSaved: "暂无已保存提示词。",
    preview: "提示词预览",
    noOptions: "暂无可用选项。",
    context: "上下文来源",
    tools: "工具",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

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

export function ModelPicker({ models, label, ...props }: ModelPickerProps) {
  const { locale } = useLimoLocale()
  const m = messages[locale]
  return (
    <Field label={label ?? m.model}>
      <Select
        {...props}
        placeholder={m.selectModel}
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

export function PromptSuggestions({ suggestions, label, onSelect }: PromptSuggestionsProps) {
  const { locale } = useLimoLocale()
  const m = messages[locale]
  if (!suggestions.length) return null
  return (
    <AdaptiveHeight>
      <div role="group" aria-label={label ?? m.suggestions} className="limo-prompt-actions">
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
  const { locale } = useLimoLocale()
  const m = messages[locale]
  const [query, setQuery] = useState("")
  const [selection, setSelection] = useState(defaultSelection)
  const search = query.trim().toLowerCase()
  const visible = prompts.filter(({ title, prompt, category }) =>
    [title, prompt, category].some((value) => value?.toLowerCase().includes(search)),
  )
  const active = visible.find((item) => item.id === selection) ?? visible[0]
  return (
    <div className="limo-prompt-stack">
      <Field label={m.search}>
        <SearchField
          value={query}
          onValueChange={setQuery}
          placeholder={m.searchPlaceholder}
          clearLabel={m.clearSearch}
        />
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
              {m.usePrompt}
            </Button>
          </>
        ) : (
          <div role="status">{query.trim() ? m.noMatch : m.noSaved}</div>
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
  const { locale } = useLimoLocale()
  const m = messages[locale]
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
        <pre className="limo-prompt-preview" aria-label={m.preview}>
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
  const { locale } = useLimoLocale()
  const m = messages[locale]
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
          <div role="status">{m.noOptions}</div>
        )}
      </AdaptiveHeight>
    </Fieldset>
  )
}

export type ContextPickerProps = SourceSelectionProps
export function ContextPicker({ label, ...props }: ContextPickerProps) {
  const { locale } = useLimoLocale()
  return <SourceSelection {...props} label={label ?? messages[locale].context} />
}

export interface ToolSelectorProps extends Omit<SourceSelectionProps, "options"> {
  tools: readonly SelectableSource[]
}

export function ToolSelector({ tools, label, ...props }: ToolSelectorProps) {
  const { locale } = useLimoLocale()
  return <SourceSelection {...props} label={label ?? messages[locale].tools} options={tools} />
}
