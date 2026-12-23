import { LimoLocaleProvider } from "@limo-ui/react"
import { AdaptiveHeight } from "../src/AdaptiveHeight"
import type { Entry } from "./catalog"
import { useLocale } from "./i18n"
import inventory from "../docs/i18n-migration.json"

const migrated = new Set(
  [...inventory.migrationCandidates, ...inventory.fullyLocalizedExamples].map(({ id }) => id),
)

export function Preview({ item }: { item: Entry }) {
  const { locale } = useLocale()
  const previewLocale = migrated.has(item.id) ? locale : "en"
  return (
    <div lang={previewLocale} data-component={item.id} className="preview" data-ui="">
      <AdaptiveHeight contentClassName="preview-content">
        <LimoLocaleProvider locale={previewLocale}>
          <item.View />
        </LimoLocaleProvider>
      </AdaptiveHeight>
    </div>
  )
}
