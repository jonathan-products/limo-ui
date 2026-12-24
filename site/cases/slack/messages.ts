import type { Locale } from "../../i18n"
export type Text = string | Record<Locale, string>
export const bilingual = (en: string, zh: string) => ({ en, "zh-CN": zh })
export const team = ["Mae Sato", "Idris Bell", "Jo Marin", "Leo Yu", "Alex Reed"]
export const channels = [
  { id: "night-train", topic: bilingual("Issue 08 · The overnight edition", "第 08 期 · 夜车特辑") },
  { id: "art-desk", topic: bilingual("Illustration and photo selects", "插画与照片选稿") },
  { id: "field-notes", topic: bilingual("Dispatches from the road", "旅途中的报道") },
  { id: "print-check", topic: bilingual("Final proofs and print sign-off", "最终校样与印刷确认") },
  { id: "studio", topic: bilingual("Team news and studio days", "团队动态与工作室日程") },
  { id: "mae", person: 0, topic: bilingual("Editor in chief", "主编") },
  { id: "idris", person: 1, topic: bilingual("Art director", "美术总监") },
  { id: "jo", person: 2, topic: bilingual("Production editor", "制作编辑") },
]
export type Message = {
  id: string
  channel: string
  author: number
  time: string
  body: Text
  parent?: string
  task?: Text
  note?: Text
  reactions?: Record<string, number>
}
const t = bilingual
export const seed: Message[] = [
  {
    id: "opening",
    author: 0,
    time: "09:05",
    channel: "night-train",
    body: t(
      "Morning! The printer has a slot at 16:00. Can we lock the cover and the last two captions by noon?",
      "早上好！印厂给我们留了 16:00 的机位。中午前能定下封面和最后两条图注吗？",
    ),
    note: t("Cover and captions by noon. Print slot at 16:00.", "中午前定封面和图注，16:00 上机。"),
    reactions: { "👀": 3, "👍": 2 },
  },
  {
    id: "proof",
    author: 1,
    time: "09:12",
    channel: "night-train",
    body: t(
      "Here’s the dusk cover. I pulled the train out of the shadows and left more sky for the masthead.",
      "黄昏版封面来了。我把列车提亮了些，给刊头留出了更多天空。",
    ),
    note: t(
      "Dusk cover revised for a brighter train and extra sky.",
      "黄昏版已提亮列车，为刊头留出更多空间。",
    ),
    reactions: { "🔥": 4, "❤️": 3 },
  },
  {
    id: "red",
    author: 2,
    time: "09:14",
    channel: "night-train",
    parent: "proof",
    body: t(
      "The red windows look great. Can you give the spine 3 mm of bleed?",
      "车窗的红光很漂亮。书脊能再留出 3 毫米出血吗？",
    ),
    task: t("Allow 3 mm of bleed on the spine.", "书脊留出 3 毫米出血。"),
  },
  {
    id: "night",
    author: 0,
    time: "09:16",
    channel: "night-train",
    parent: "proof",
    body: t(
      "Let’s use this one. The pale title reads much better over the hills.",
      "就用这版吧。浅色标题放在山峦上清晰多了。",
    ),
    note: t("Dusk cover with the pale title approved.", "已确认采用浅色标题的黄昏封面。"),
    reactions: { "👍": 2 },
  },
  {
    id: "export",
    author: 1,
    time: "09:21",
    channel: "night-train",
    parent: "proof",
    body: t(
      "On it. I’ll send Jo the print PDF and a web crop by 11:30.",
      "收到。11:30 前我会把印刷版 PDF 和网页裁图发给 Jo。",
    ),
    task: t("Send Jo the print PDF and web crop by 11:30.", "11:30 前把印刷版 PDF 和网页裁图发给 Jo。"),
  },
  {
    id: "caption",
    author: 3,
    time: "09:26",
    channel: "night-train",
    body: t(
      "Checked the station name with our writer. It’s North Pier, not North Point. I’ll update page 18.",
      "刚和作者核对了站名，是北码头，不是北角。我来修改第 18 页。",
    ),
    task: t("Correct the station name on page 18 to North Pier.", "把第 18 页的站名改为北码头。"),
    reactions: { "✅": 2 },
  },
  {
    id: "delivery",
    author: 2,
    time: "09:32",
    channel: "night-train",
    body: t(
      "I’ve booked the bike courier for 15:15. Please drop approved files in #print-check.",
      "约好了 15:15 的骑行快递。请把通过的文件发到 #print-check。",
    ),
    note: t(
      "Courier booked for 15:15. Approved files go in #print-check.",
      "已约好 15:15 的快递，定稿发到 #print-check。",
    ),
  },
  {
    id: "art",
    channel: "art-desk",
    author: 1,
    time: "08:37",
    body: t(
      "The contact sheets from Salt Bay are in. I like the long exposure on frame 12.",
      "盐湾的样片到了，我喜欢第 12 帧的长曝光。",
    ),
    reactions: { "❤️": 2 },
  },
  {
    id: "frame",
    channel: "art-desk",
    author: 3,
    parent: "art",
    time: "08:51",
    body: t("I’ll check the credit line with the photographer.", "我来跟摄影师确认署名。"),
    task: t("Verify the photo credit.", "确认照片署名。"),
  },
  {
    id: "spread",
    channel: "art-desk",
    author: 0,
    time: "09:11",
    body: t(
      "Let’s keep frame 12 for the opening spread and the platform portrait for the back page.",
      "开篇跨页用第 12 帧，末页用月台人像。",
    ),
  },
  {
    id: "road",
    channel: "field-notes",
    author: 3,
    time: "07:32",
    body: t(
      "The ferry is running again. I’ll take the first crossing for the harbor story.",
      "渡轮复航了。我会搭首班船去做港口报道。",
    ),
    task: t("Take the first ferry for the harbor story.", "乘首班渡轮去做港口报道。"),
  },
  {
    id: "desk",
    channel: "studio",
    author: 2,
    time: "08:58",
    body: t(
      "New paper samples are by the south window. Please keep the labels with the swatches.",
      "新纸样放在南窗边，请保留样张上的标签。",
    ),
  },
  {
    id: "meeting",
    channel: "mae",
    author: 0,
    time: "08:14",
    body: t("Can we review the flatplan together after lunch?", "午饭后一起看一下版序表？"),
  },
  {
    id: "yes",
    channel: "mae",
    author: 4,
    time: "08:17",
    body: t("Yes, see you at the long table at 13:00.", "好，13:00 在长桌旁见。"),
  },
  {
    id: "type",
    channel: "idris",
    author: 1,
    time: "09:00",
    body: t("I’ve left a copy of the type specimen on your desk.", "我在你桌上放了一份字体样张。"),
  },
  {
    id: "bike",
    channel: "jo",
    author: 2,
    time: "09:33",
    body: t(
      "I’ll meet the courier downstairs. You can stay with the proofs.",
      "我下楼等快递，你继续看校样就好。",
    ),
  },
]
