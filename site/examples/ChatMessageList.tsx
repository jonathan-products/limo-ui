import { useMemo, useRef, useState } from "react"
import { ArrowUpFromLine, Compass, MessageSquarePlus, Quote, Sparkles } from "lucide-react"
import {
  Button,
  ChatMessageList,
  useLimoLocale,
  type ChatMessage,
  type ChatMessageListHandle,
  type LimoLocale,
} from "@limo-ui/react"

const en = {
  title: "Kyoto field notes",
  count: (n: number) => n + " messages",
  history: "Load earlier",
  reference: "View brief",
  incoming: "New reply",
  brief:
    "I have one morning in Kyoto. Can we walk along the canal, stop for coffee and finish before lunch?",
  response: "Let’s keep the walk to three stops, with a little time for photos along the water.",
  lastPhoto: "Where can I photograph the temple gate?",
  question: "Can you put our final walk in order?",
  plan: "Start at the north end and follow the water south.",
  route: ["Silver Pavilion", "Philosopher’s Path", "Coffee by the canal"],
  ask: (place: string, n: number) => "For photo " + n + " near " + place + ", where should I stand?",
  places: ["the bridge", "the temple", "the café", "the canal", "the garden", "the gate"],
  tips: [
    "Try the shaded bank. Leave some room above the branches for the sky.",
    "Step back to include the whole path and the lanterns.",
    "From the opposite side, you can frame the entrance between the trees. Wait for the path to clear.",
    "Look for a reflection in the water.",
  ],
  updates: [
    "I added a ten-minute photo stop beside the footbridge.",
    "The café has a courtyard. I marked the entrance on the walk.",
    "There’s a covered arcade nearby if it rains. I saved that detour too.",
  ],
}
const messagesByLocale = {
  en,
  "zh-CN": {
    title: "京都漫步手记",
    count: (n: number) => n + " 条消息",
    history: "加载更早消息",
    reference: "查看原文",
    incoming: "接收回复",
    brief: "我在京都只有一个上午。能沿着运河散步，喝杯咖啡，午饭前结束吗？",
    response: "安排三站就好，沿途还可以留点时间在水边拍照。",
    lastPhoto: "在哪拍山门比较好？",
    question: "把最后定下来的路线按顺序列一下吧。",
    plan: "从北端出发，沿着水边一路向南。",
    route: ["银阁寺", "哲学之道", "运河边的咖啡馆"],
    ask: (place: string, n: number) => "第 " + n + " 张照片想在" + place + "附近拍，站在哪里好？",
    places: ["小桥", "寺院", "咖啡馆", "运河", "庭园", "山门"],
    tips: [
      "试试站在背阴的岸边，树梢上方留出一小片天空。",
      "后退几步，把小路和灯笼都拍进去。",
      "站到对面，让两棵树框住入口。等路上的行人走过再拍。",
      "可以找找水里的倒影。",
    ],
    updates: [
      "我在小桥旁留了十分钟拍照。",
      "咖啡馆有个小院，我把入口标在路线上了。",
      "附近还有一条带顶棚的商店街。下雨可以绕过去，我也记下来了。",
    ],
  },
} satisfies Record<LimoLocale, typeof en>

function Walk({ copy }: { copy: typeof en }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 10, alignItems: "start" }}>
      <Sparkles aria-hidden size={17} style={{ marginTop: 2, color: "var(--limo-accent)" }} />
      <div>
        {copy.plan}
        <ol style={{ padding: 0, color: "var(--limo-fg)", margin: "12px 0 0", listStyle: "none" }}>
          {copy.route.map((place, index) => (
            <li key={index} style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <time
                style={{ color: "var(--limo-muted)", fontSize: 12, fontVariantNumeric: "tabular-nums" }}
              >
                {["08:30", "09:15", "10:30"][index]}
              </time>
              <span style={{ position: "relative", alignSelf: "stretch" }}>
                <span
                  style={{
                    display: "block",
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    marginTop: 8,
                    background: "var(--limo-accent)",
                  }}
                />
                {index < 2 && (
                  <span
                    style={{
                      position: "absolute",
                      insetInlineStart: "50%",
                      top: 16,
                      bottom: -6,
                      borderInlineStart: "1px solid var(--limo-border)",
                    }}
                  />
                )}
              </span>
              <span style={{ paddingBlockEnd: 8 }}>{place}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messagesByLocale[locale]
  const list = useRef<ChatMessageListHandle>(null)
  const [start, setStart] = useState(60)
  const [replies, setReplies] = useState(0)
  const messages = useMemo(() => {
    const items: ChatMessage[] = []
    for (let i = start; i < 150; i++) {
      const place = copy.places[i % copy.places.length]
      items.push(
        {
          id: "q-" + i,
          role: "user",
          content: i === 72 ? copy.brief : i === 149 ? copy.lastPhoto : copy.ask(place, i + 1),
        },
        {
          id: "a-" + i,
          role: "assistant",
          content: i === 72 ? copy.response : copy.tips[i % copy.tips.length],
        },
      )
    }
    items.push(
      { id: "question", role: "user", content: copy.question },
      { id: "plan", role: "assistant", content: <Walk copy={copy} /> },
    )
    for (let i = 0; i < replies; i++) {
      items.push({ id: "update-" + i, role: "assistant", content: copy.updates[i % copy.updates.length] })
    }
    return items
  }, [copy, start, replies])

  return (
    <div
      style={{
        boxSizing: "border-box",
        width: "100%",
        maxWidth: 480,
        minWidth: 0,
        textAlign: "start",
        font: "400 14px/1.5 var(--limo-font)",
        color: "var(--limo-fg)",
        background: "var(--limo-surface)",
        border: "1px solid var(--limo-border)",
        borderRadius: "var(--limo-radius-xl)",
        boxShadow: "var(--limo-shadow-sm)",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 8,
          alignItems: "center",
          flexWrap: "wrap",
          padding: "14px 16px",
          borderBottom: "1px solid var(--limo-border)",
        }}
      >
        <Compass size={18} aria-hidden style={{ color: "var(--limo-accent)" }} />
        <strong style={{ fontWeight: 550 }}>{copy.title}</strong>
        <span style={{ marginInlineStart: "auto", fontSize: 12, color: "var(--limo-muted)" }}>
          {copy.count(messages.length)}
        </span>
      </div>
      <div style={{ padding: "0 4px" }}>
        <ChatMessageList ref={list} messages={messages} conversationLabel={copy.title} />
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 4,
          padding: 8,
          borderTop: "1px solid var(--limo-border)",
        }}
      >
        <Button size="sm" variant="ghost" disabled={!start} onClick={() => setStart((n) => n - 20)}>
          <ArrowUpFromLine size={14} aria-hidden />
          {copy.history}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => list.current?.scrollToMessage("q-72")}>
          <Quote size={14} aria-hidden />
          {copy.reference}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => setReplies((n) => n + 1)}>
          <MessageSquarePlus size={14} aria-hidden />
          {copy.incoming}
        </Button>
      </div>
    </div>
  )
}
