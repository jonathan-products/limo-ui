"use client"

import { createContext, useContext, type ReactNode } from "react"

export type LimoLocale = "en" | "zh-CN"
const defaultLocale: LimoLocale = "en"
const LocaleContext = createContext<LimoLocale>(defaultLocale)

/** Opt in to translated built-in labels without translating caller-provided content. */
export function LimoLocaleProvider({ locale, children }: { locale: LimoLocale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useLimoLocale() {
  return { locale: useContext(LocaleContext) }
}
