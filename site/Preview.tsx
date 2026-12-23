import { AdaptiveHeight } from "../src/AdaptiveHeight"
import type { Entry } from "./catalog"

export function Preview({ item }: { item: Entry }) {
  return (
    <div lang="en" data-component={item.id} className="preview" data-ui="">
      <AdaptiveHeight contentClassName="preview-content">
        <item.View />
      </AdaptiveHeight>
    </div>
  )
}
