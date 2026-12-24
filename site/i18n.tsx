import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { Globe } from "lucide-react"
import { LimoLocaleProvider } from "@limo-ui/react"
import { messages, type MessageKey } from "./messages"

export const locales = ["en", "zh-CN"] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = "en"
const preferenceKey = "limo-site-language"

export function supportedLocale(value?: string | null): Locale | undefined {
  if (!value) return undefined
  if (/^en(?:-|$)/i.test(value)) return "en"
  if (/^zh(?:-Hans|-CN|-SG)?$/i.test(value)) return "zh-CN"
  return undefined
}

export function resolveLocale(
  query: string,
  preference: string | null,
  languages: readonly string[],
): Locale {
  const urlLocale = supportedLocale(new URLSearchParams(query).get("lang"))
  return (
    urlLocale ??
    supportedLocale(preference) ??
    languages.map(supportedLocale).find(Boolean) ??
    defaultLocale
  )
}

export function translate(locale: Locale, key: MessageKey): string {
  return messages[locale][key]
}

type LocaleValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: MessageKey) => string
  /** Preserve untranslated API identifiers and explicitly migrate legacy metadata. */
  text: (value: string) => string
  href: (hash: string) => string
}

function valueFor(locale: Locale, setLocale: LocaleValue["setLocale"]): LocaleValue {
  return {
    locale,
    setLocale,
    t: (key) => translate(locale, key),
    text: (value) =>
      Object.hasOwn(messages[locale], value) ? translate(locale, value as MessageKey) : value,
    href: (hash) => {
      if (typeof window === "undefined" || !hash.startsWith("#")) return hash
      const url = new URL(window.location.href)
      if (locale === defaultLocale && !url.searchParams.has("lang")) return hash
      url.searchParams.set("lang", locale)
      url.hash = hash
      return url.protocol === "file:" ? url.href : url.search + url.hash
    },
  }
}

const LocaleContext = createContext<LocaleValue>(valueFor(defaultLocale, () => {}))

function preference() {
  try {
    return localStorage.getItem(preferenceKey)
  } catch {
    return null
  }
}
function currentLocale() {
  return resolveLocale(location.search, preference(), navigator.languages ?? [navigator.language])
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, update] = useState(currentLocale)
  const search = useRef(location.search)
  const setLocale = (next: Locale) => {
    try {
      localStorage.setItem(preferenceKey, next)
    } catch {
      // Language remains usable with blocked storage, including local file previews.
    }
    const url = new URL(location.href)
    url.searchParams.set("lang", next)
    try {
      history.replaceState(history.state, "", url)
    } catch {
      // File URLs and restricted contexts may prohibit query changes.
      // Keep the current document and its interaction state usable.
    }
    search.current = location.search
    update(next)
  }
  useEffect(() => {
    const sync = () => {
      // Hash-only navigation does not override a manual language selection, especially
      // when a file URL could not persist its language query.
      if (location.search === search.current) return
      search.current = location.search
      update(currentLocale())
    }
    window.addEventListener("popstate", sync)
    return () => window.removeEventListener("popstate", sync)
  }, [])
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  return (
    <LocaleContext.Provider value={valueFor(locale, setLocale)}>
      <LimoLocaleProvider locale={locale}>{children}</LimoLocaleProvider>
    </LocaleContext.Provider>
  )
}

export function useLocale() {
  return useContext(LocaleContext)
}

export function LanguageControl() {
  const { locale, setLocale, t } = useLocale()
  return (
    <label className="site-language">
      <Globe size={16} aria-hidden />
      <select
        aria-label={t("Website language")}
        value={locale}
        onChange={(event) => setLocale(event.currentTarget.value as Locale)}
      >
        <option lang="en" value="en">
          English
        </option>
        <option lang="zh-CN" value="zh-CN">
          简体中文
        </option>
      </select>
    </label>
  )
}
