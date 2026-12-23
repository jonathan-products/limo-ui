import { useLocale } from "../../i18n"

const zh = {
  Preview: "预览",
  Code: "代码",
  History: "历史",
  Chat: "对话",
  Generating: "生成中",
  Paused: "已暂停",
  "Check request": "检查请求",
  "Open chat": "打开对话",
  "UI builder": "界面构建器",
  "Workspace view": "工作区视图",
  "Desktop preview": "桌面预览",
  "Mobile preview": "移动端预览",
  "Exit expanded view": "退出全屏视图",
  "Expand workspace": "展开工作区",
  "Live preview": "实时预览",
  Open: "打开",
  days: "天",
  Bars: "柱状图",
  Line: "折线图",
  "Violet bars": "紫色柱状图",
  "Teal line": "青色折线图",
  "Show 30 days": "显示 30 天",
  "Show 7 days": "显示 7 天",
  "Hide orders": "隐藏订单",
  "Add orders": "添加订单",
  "Edit request": "编辑请求",
  Dismiss: "关闭",
  Continue: "继续",
  Discard: "丢弃",
  "Local design commands": "本地设计指令",
  "Prompt tips": "提示词技巧",
  "Start with “Create a store dashboard” or edit the selected version. Combine any of these changes in English or Chinese.":
    "从“创建店铺仪表盘”开始，或编辑所选版本。可以用中文或英文组合以下这些修改。",
  "Blue, teal, violet or orange": "蓝色、青色、紫色或橙色",
  "Line chart or bars": "折线图或柱状图",
  "7, 14 or 30 days": "7、14 或 30 天",
  "Show or hide recent orders": "显示或隐藏最近订单",
  "Compact or spacious": "紧凑或宽松",
  "Rename to “Daily report”": "改名为“日报”",
  "Only recognized changes are applied. This template runs locally.":
    "仅应用可识别的修改。本模板在本地运行。",
  "Design conversation": "设计对话",
  "Project conversation": "项目对话",
  "Describe a change": "描述修改",
  "v0 / Lovable-inspired · Local simulation": "灵感源自 v0 / Lovable · 本地模拟",
  "Edit design": "编辑设计",
  "Design JSON": "设计 JSON",
  "Choose blue, teal, orange or violet, line or bars, and 7, 14 or 30 days. Save as a new version.":
    "可选择蓝色、青色、橙色或紫色，折线图或柱状图，以及 7、14 或 30 天。保存为新版本。",
  Cancel: "取消",
  "Save version": "保存版本",
  "Change at least one field to create a version.": "至少修改一个字段才能创建新版本。",
  "Project files": "项目文件",
  "The preview passes design.json to Dashboard. Filters in the running app are temporary.":
    "预览将 design.json 传给 Dashboard。运行时的筛选为临时设置。",
  "Source files": "源文件",
  "File unavailable. Your versions are intact. Select design.json to keep editing.":
    "文件不可用，版本数据仍保留。选择 design.json 继续编辑。",
  "Initial design": "初始设计",
  to: "到",
  "Both versions have the same design.": "两个版本的设计相同。",
  "Filters are temporary.": "筛选为临时设置。",
  "Reset filters": "重置筛选",
  "Comparison preview": "对比预览",
  Before: "修改前",
  After: "修改后",
  Compare: "对比",
  "Version history": "版本历史",
  Current: "当前",
  "Finish or discard the request in chat to restore a version.": "先在对话中完成或丢弃请求，再恢复版本。",
  "Compare from": "对比起始版本",
  Inspect: "查看",
  Revenue: "营收",
  Orders: "订单",
  Visits: "访问",
  trend: "趋势",
  "Previous period": "上一周期",
  "Recent orders": "最近订单",
  "Filter orders": "筛选订单",
  "All statuses": "全部状态",
  Paid: "已付款",
  Pending: "待处理",
  Refunded: "已退款",
  Order: "订单",
  Customer: "客户",
  Product: "产品",
  Status: "状态",
  Amount: "金额",
  "Studio tote": "工作室托特包",
  "Travel case": "旅行收纳包",
  "Canvas sling": "帆布斜挎包",
  "Field pouch": "户外小包",
  Daypack: "日用背包",
  "Northstar store": "Northstar 商店",
  "Reporting period": "报告周期",
  "Export CSV": "导出 CSV",
  Title: "标题",
  Accent: "主题色",
  Chart: "图表",
  Density: "密度",
  "Date range": "日期范围",
  Blue: "蓝色",
  Violet: "紫色",
  Teal: "青色",
  Orange: "橙色",
  Shown: "显示",
  Hidden: "隐藏",
  Compact: "紧凑",
  Spacious: "宽松",
  "Reading request": "读取请求",
  "Updating design": "更新设计",
  "Checking preview": "检查预览",
  "Choose a date range of 7, 14 or 30 days.": "请选择 7、14 或 30 天的日期范围。",
  "Try a shorter request of up to 1,000 characters.": "请缩短请求至 1,000 字符以内。",
  "Use plain text to describe your edits.": "请使用纯文本描述修改。",
  'Use a quoted title of 1–60 characters, like Rename to "North coast".':
    "请用引号包裹 1–60 字符的标题，如改名为“北岸”。",
  "Try “Use violet bars”, “Hide recent orders” or “Show the last 7 days”.":
    "试试“使用紫色柱状图”“隐藏最近订单”或“显示过去 7 天”。",
  "This version already has those settings. Try a different chart or date range.":
    "当前版本已有这些设置，请尝试其他图表或日期范围。",
  "Keep the design under 2,048 characters.": "请将设计保持在 2,048 字符以内。",
  "Check your JSON syntax, including quotes and commas.": "检查 JSON 语法，包括引号和逗号。",
  "Only the six design fields are supported.": "仅支持六个设计字段。",
  "Use a plain title of 1–60 characters.": "请使用 1–60 字符的纯文本标题。",
  "Choose blue, violet, orange or teal.": "请选择 blue、violet、orange 或 teal。",
  "Choose bars or line.": "请选择 bars 或 line。",
  "Use 7, 14 or 30 days.": "请选择 7、14 或 30 天。",
  "Set orders and compact to true or false.": "将 orders 和 compact 设置为 true 或 false。",
  "Store overview": "店铺概览",
  "Build a sales dashboard for Northstar, my online store. Show me the last 14 days.":
    "为我的在线店铺 Northstar 构建销售仪表盘，显示过去 14 天。",
  "Show the last 30 days and add recent orders below the chart.":
    "显示过去 30 天，并在图表下方添加最近订单。",
  "I built a two-week overview with a line chart you can explore by day.":
    "已构建两周概览，可按日查看折线图。",
  "I expanded the chart to 30 days and added a recent orders table.":
    "已将图表扩展为 30 天，并添加最近订单表格。",
} as const
type Key = keyof typeof zh
const en = Object.fromEntries(Object.keys(zh).map((key) => [key, key])) as Record<Key, string>
export const v0Messages = { en, "zh-CN": zh } as const satisfies Record<string, Record<Key, string>>

export function useV0() {
  const { locale } = useLocale()
  const t = (key: Key): string => v0Messages[locale][key]
  const display = (text: string) => (Object.hasOwn(zh, text) ? t(text as Key) : text)
  const date = (text: string) =>
    locale === "zh-CN"
      ? text.replace(/^(Aug|Sep) (\d+)$/, (_, month, day) => `${month === "Aug" ? 8 : 9}月${day}日`)
      : text
  const diffValue = (label: string, value: string) =>
    label === "Title"
      ? display(value)
      : label === "Date range" && locale === "zh-CN"
        ? value.replace(" days", " 天")
        : display(value)
  const summary = (text: string) => {
    if (locale === "en") return text
    if (text.includes(" → "))
      return text
        .split(" · ")
        .map((part) => {
          const [label, value] = part.split(" → ")
          return value ? `${display(label)} → ${diffValue(label, value)}` : part
        })
        .join(" · ")
    return text
      .replace(
        /^I restored the design from (v\d+) and kept the later versions in history\.$/,
        (_, id) => `已恢复 ${id} 的设计，并在历史记录中保留后续版本。`,
      )
      .replace(/^Restore (v\d+)$/, (_, id) => `恢复 ${id}`)
      .replace(/^Edit design\.json from (v\d+)$/, (_, id) => `基于 ${id} 编辑 design.json`)
      .replace(/^.*$/, (value) => display(value))
  }
  return { t, display, summary, diffValue, date, locale }
}
