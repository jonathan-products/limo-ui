"use client"

import { Autocomplete } from "@base-ui/react/autocomplete"
import { Dialog } from "@base-ui/react/dialog"
import { clsx } from "clsx"
import { Search, X } from "lucide-react"
import { forwardRef, useMemo, useRef, type ReactNode, type RefObject } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { ActionLabel, rootProps, type ActionItem, type OverlayProps } from "./shared.js"

export interface CommandItem extends ActionItem {
  group?: string
  /** Additional search terms that don't appear in the list. */
  keywords?: readonly string[]
}

export interface CommandPaletteProps extends OverlayProps {
  items: readonly CommandItem[]
  onSelect?: (id: string) => void
  title?: string
  placeholder?: string
  empty?: ReactNode
  closeLabel?: string
}

type CommandGroup = { label: string; items: CommandItem[] }

function groupCommands(items: readonly CommandItem[]): CommandGroup[] {
  const names = new Set(items.map((item) => item.group ?? ""))
  return Array.from(names, (label) => ({
    label,
    items: items.filter((item) => (item.group ?? "") === label),
  }))
}

function matchesCommand(item: CommandItem, query: string) {
  const text = [item.label, item.group, ...(item.keywords ?? [])].join(" ").toLowerCase()
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((term) => text.includes(term))
}

function CommandResults({ select }: { select: (item: CommandItem) => void }) {
  return (
    <Autocomplete.List className="limo-command-list">
      {(group: CommandGroup) => (
        <Autocomplete.Group key={group.label} items={group.items}>
          {group.label && (
            <Autocomplete.GroupLabel className="limo-command-label">{group.label}</Autocomplete.GroupLabel>
          )}
          <Autocomplete.Collection>
            {(item: CommandItem) => (
              <Autocomplete.Item
                key={item.id}
                className="limo-action-item"
                value={item}
                disabled={item.disabled}
                onClick={() => select(item)}
              >
                <ActionLabel item={item} />
              </Autocomplete.Item>
            )}
          </Autocomplete.Collection>
        </Autocomplete.Group>
      )}
    </Autocomplete.List>
  )
}

interface SearchProps extends CommandPaletteProps {
  input: RefObject<HTMLInputElement | null>
  select: (item: CommandItem) => void
}

function CommandSearch({
  items,
  input,
  select,
  placeholder = "Search commands…",
  empty = "No matching commands",
  closeLabel = "Close",
}: SearchProps) {
  const groups = useMemo(() => groupCommands(items), [items])
  return (
    <Autocomplete.Root
      inline
      open
      autoHighlight="always"
      keepHighlight
      items={groups}
      filter={matchesCommand}
      itemToStringValue={(item) => item.label}
    >
      <div className="limo-command-search">
        <Search size={18} aria-hidden />
        <Autocomplete.Input
          ref={input}
          className="limo-command-input"
          aria-label={placeholder}
          placeholder={placeholder}
        />
        <Dialog.Close className="limo-overlay-close" aria-label={closeLabel}>
          <X size={16} aria-hidden />
        </Dialog.Close>
      </div>
      <Autocomplete.Empty className="limo-command-empty">{empty}</Autocomplete.Empty>
      <CommandResults select={select} />
    </Autocomplete.Root>
  )
}

/** A searchable dialog. Bind global shortcuts to your own controlled open state. */
export const CommandPalette = forwardRef<HTMLDivElement, CommandPaletteProps>(
  function CommandPalette(props, ref) {
    const { trigger, onSelect, title = "Commands", className, style } = props
    const actions = useRef<Dialog.Root.Actions>(null)
    const input = useRef<HTMLInputElement>(null)

    function select(item: CommandItem) {
      if (item.disabled) return
      actions.current?.close()
      item.onSelect?.()
      onSelect?.(item.id)
    }

    return (
      <Dialog.Root {...rootProps(props)} actionsRef={actions}>
        {trigger && <Dialog.Trigger render={trigger} />}
        <Dialog.Portal>
          <Dialog.Backdrop className="limo-backdrop limo-command-backdrop" />
          <Dialog.Popup
            ref={ref}
            aria-label={title}
            initialFocus={input}
            className={clsx("limo-overlay limo-dialog limo-command", className)}
            style={style}
          >
            <AdaptiveHeight className="limo-surface-size" contentClassName="limo-command-layout">
              <CommandSearch {...props} input={input} select={select} />
            </AdaptiveHeight>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    )
  },
)
