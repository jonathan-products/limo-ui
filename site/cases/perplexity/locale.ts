import { useLocale } from "../../i18n"
import type { Document } from "./desk"

const zh = {
  "New research": "新建研究",
  "Research history": "研究历史",
  "Search history": "搜索历史",
  "Recent research": "最近研究",
  Paused: "已暂停",
  Running: "进行中",
  "No matching threads": "没有匹配的研究",
  "Local simulation": "本地模拟",
  "Perplexity-inspired": "灵感源自 Perplexity",
  "Ask a follow-up": "继续提问",
  "Start research": "开始研究",
  "Research question": "研究问题",
  "Draft your next question…": "起草你的下一个问题…",
  "Search scope": "搜索范围",
  "Open history": "打开历史",
  Research: "研究",
  "Show sources": "查看来源",
  Sources: "来源",
  "Research answers": "研究结果",
  "What would you like to explore?": "你想探索什么？",
  "Search five fictional records from an eight-person design team’s AI pilot.":
    "搜索一个八人设计团队 AI 试点的五份虚构记录。",
  "Local simulation · Fictional sources only": "本地模拟 · 仅使用虚构来源",
  "Source library": "来源库",
  "All sources": "全部来源",
  "Pilot logs": "试点日志",
  "Team notes": "团队笔记",
  "Which AI tool fits our design team?": "哪款 AI 工具适合我们的设计团队？",
  "What will eight seats cost?": "八个席位需要多少钱？",
  "Can we use client files?": "可以使用客户文件吗？",
  "Which tool saves the most time?": "哪款工具节省的时间最多？",
  "Search the collection": "搜索资料库",
  "Check the passages": "核对原文",
  "Write the brief": "撰写简报",
  "AI tools for design": "设计团队的 AI 工具",
  "Eight-seat budget": "八个席位的预算",
  "Data handling rules": "数据处理规则",
  "Time saved in the pilot": "试点节省的时间",
  "Tool comparison": "工具对比",
  Tool: "工具",
  "Cost / mo": "每月费用",
  "Time saved": "节省时间",
  "/ wk": "/ 周",
  Votes: "票数",
  min: "分钟",
  "Pilot comparison": "试点对比",
  "Monthly cost basis": "每月费用计算方式",
  "8 seats": "8 席位",
  "Per seat": "单席位",
  "Monthly cost per seat.": "每席位每月费用。",
  "Monthly cost for eight seats.": "八个席位每月费用。",
  "Weekly savings are medians per designer.": "每周节省时间为每位设计师的中位数。",
  "Budget & rollout": "预算与推广",
  "Data handling": "数据处理",
  "Research paused": "研究已暂停",
  "Researching…": "研究中…",
  "Search details": "搜索详情",
  "Research complete": "研究完成",
  source: "个来源",
  sources: "个来源",
  "Resume research": "继续研究",
  "Stop research": "停止研究",
  "Research steps": "研究步骤",
  From: "来自",
  "Outside this scope": "超出当前范围",
  "No matching evidence": "无匹配证据",
  "The matching records are in another collection.": "匹配的记录位于其他资料库。",
  "This fictional library covers AI tool pilots, costs and client data.":
    "此虚构资料库涵盖 AI 工具试点、费用与客户数据。",
  "Search all sources": "搜索全部来源",
  "Return to draft": "返回草稿",
  "Edit question": "编辑问题",
  "Related questions": "相关问题",
  "Source details": "来源详情",
  "Close sources": "关闭来源",
  "Fictional records · Local simulation": "虚构记录 · 本地模拟",
  "Selected passage": "选中片段",
  Source: "来源",
  "Back to question": "返回问题",
  "Back to claim": "返回论点",
  "Excerpts will appear here as you research.": "研究时，原文摘录会显示在这里。",
  "Waiting for matching records…": "正在等待匹配记录…",
  "No records matched this question and scope.": "没有记录与此问题及范围匹配。",
  "Example sources": "示例来源",
  "Selected · ": "已选 · ",
  "Design Ops": "设计运营",
  "Studio Finance": "工作室财务",
  "Trust team": "信任与安全团队",
  "Research synthesis": "研究综合分析",
  "Meeting notes": "会议记录",
  "Prototype reviews": "原型评审",
  "Pilot budget & rollout": "试点预算与推广",
  "Decision 03 · §2": "决议 03 · §2",
  "Playbook · §4": "操作手册 · §4",
  "Set a ceiling of $160 per month for all eight design seats. Review adoption after four weeks before adding more seats.":
    "为全部八个设计席位设定每月 160 美元的上限。四周后评估采用效果，再决定是否增加席位。",
  "Only synthetic briefs and public assets are approved for the pilot. Do not upload client files or identifiable interview transcripts.":
    "试点仅允许使用合成简报和公开素材。请勿上传客户文件或可识别个人身份的采访记录。",
} as const

type Key = keyof typeof zh
const en = Object.fromEntries(Object.keys(zh).map((k) => [k, k])) as Record<Key, string>
export const quarryMessages = { en, "zh-CN": zh } as const satisfies Record<string, Record<Key, string>>

export function useQuarry() {
  const { locale } = useLocale()
  const t = (key: Key): string => quarryMessages[locale][key]
  const display = (text: string) => (Object.hasOwn(zh, text) ? t(text as Key) : text)
  const document = (doc: Document): Document => {
    if (locale === "en") return doc
    const tool = doc.tool
    return {
      ...doc,
      title: tool ? `${tool.name} 试点结果` : display(doc.title),
      publisher: display(doc.publisher),
      collection: doc.collection,
      location: tool ? doc.location.replace("Week 4 · Sheet ", "第 4 周 · 表 ") : display(doc.location),
      excerpt: tool
        ? `我们测试了 ${tool.name} 在${display(tool.use)}方面的表现。每席位每月 ${tool.fee} 美元，八位设计师每周节省时间的中位数为 ${tool.minutes} 分钟，其中 ${tool.votes} 人将其列为首选。`
        : display(doc.excerpt),
    }
  }
  return { t, display, document, locale }
}
