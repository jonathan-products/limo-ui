import { VirtualList } from "@limo-ui/react"

const topics = ["Document review", "Accessibility", "Design tokens", "Desktop prototype"]
const items = Array.from({ length: 1200 }, (_, index) => ({
  id: index + 1,
  title: topics[index % topics.length],
}))

export default function VirtualListExample() {
  return (
    <VirtualList
      label="Activity history"
      items={items}
      height={176}
      itemHeight={35}
      getKey={(item) => item.id}
      renderItem={(item) => "#" + item.id + " · " + item.title}
    />
  )
}
