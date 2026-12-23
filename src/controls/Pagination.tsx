"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { clsx } from "clsx"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { forwardRef, useRef, useState, type ComponentPropsWithoutRef } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useRowSelection } from "../useRowSelection.js"
import { Button, type ControlSize } from "./actions.js"

const en = {
  navigation: "Pagination",
  previous: "Previous page",
  next: "Next page",
  page: (number: number) => `Page ${number}`,
}
const copy = {
  en,
  "zh-CN": {
    navigation: "分页",
    previous: "上一页",
    next: "下一页",
    page: (number: number) => `第 ${number} 页`,
  },
} satisfies Record<LimoLocale, typeof en>

export interface PaginationProps extends Omit<ComponentPropsWithoutRef<"nav">, "children"> {
  /** Total number of pages. Zero hides the pagination. */
  pageCount: number
  /** Current page, starting at 1. */
  page?: number
  defaultPage?: number
  /** Called when the user requests a different page. */
  onPageChange?: (page: number) => void
  disabled?: boolean
  size?: ControlSize
  previousLabel?: string
  nextLabel?: string
  getPageLabel?: (page: number) => string
}

function pageRange(start: number, length: number) {
  return Array.from({ length }, (_, index) => start + index)
}

function visiblePages(page: number, count: number) {
  if (count <= 7) return pageRange(1, count)
  if (page <= 4) return [...pageRange(1, 5), "after", count]
  if (page >= count - 3) return [1, "before", ...pageRange(count - 4, 5)]
  return [1, "before", ...pageRange(page - 1, 3), "after", count]
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  {
    pageCount,
    page,
    defaultPage = 1,
    onPageChange,
    disabled = false,
    size = "md",
    previousLabel,
    nextLabel,
    getPageLabel,
    className,
    ...props
  },
  ref,
) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [localPage, setLocalPage] = useState(defaultPage)
  const count = Number.isSafeInteger(pageCount) && pageCount > 0 ? pageCount : 0
  const requestedPage = page ?? localPage
  const currentPage = Number.isFinite(requestedPage)
    ? Math.max(1, Math.min(Math.trunc(requestedPage), count))
    : 1

  const items = useRef<HTMLDivElement>(null)
  const pages = visiblePages(currentPage, count)
  useRowSelection(items, '[aria-current="page"]', String(currentPage), pages, "item")

  // Retain the clamped page when an uncontrolled result set grows again.
  if (page === undefined && count > 0 && localPage !== currentPage) setLocalPage(currentPage)
  if (count === 0) return null

  const atStart = currentPage === 1
  const atEnd = currentPage === count
  const changePage = (next: number) => {
    if (next === currentPage || next < 1 || next > count) return
    if (page === undefined) setLocalPage(next)
    onPageChange?.(next)
  }

  return (
    <nav aria-label={m.navigation} {...props} ref={ref} className={clsx("limo-pagination", className)}>
      <AdaptiveHeight>
        <div ref={items} className="limo-pagination-items">
          <Button
            aria-label={previousLabel ?? m.previous}
            aria-disabled={atStart || undefined}
            tabIndex={atStart ? -1 : undefined}
            variant="ghost"
            size={size}
            iconOnly
            disabled={disabled}
            onClick={() => changePage(currentPage - 1)}
          >
            <ChevronLeft aria-hidden="true" className="limo-pagination-arrow" size={16} />
          </Button>
          {pages.map((item) =>
            typeof item === "number" ? (
              <Button
                key={item}
                className="limo-pagination-page"
                size={size}
                variant={item === currentPage ? "secondary" : "ghost"}
                aria-current={item === currentPage ? "page" : undefined}
                aria-label={(getPageLabel ?? m.page)(item)}
                disabled={disabled}
                onClick={() => changePage(item)}
              >
                {item}
              </Button>
            ) : (
              <span key={item} aria-hidden="true" className="limo-pagination-gap">
                …
              </span>
            ),
          )}
          <Button
            aria-label={nextLabel ?? m.next}
            aria-disabled={atEnd || undefined}
            tabIndex={atEnd ? -1 : undefined}
            variant="ghost"
            size={size}
            iconOnly
            disabled={disabled}
            onClick={() => changePage(currentPage + 1)}
          >
            <ChevronRight aria-hidden="true" className="limo-pagination-arrow" size={16} />
          </Button>
        </div>
      </AdaptiveHeight>
    </nav>
  )
})
