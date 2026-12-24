import { createContext, useContext, type ReactNode } from "react"
import { type Locale, useLocale } from "../../i18n"
import type { Graph, Step } from "./workflow"

const zh = {
  "Provide sample text or notes": "提供示例文本或笔记",
  "Summarize connected inputs": "总结已连接的输入",
  "Collect a brief or checklist": "汇总简报或待办清单",
  "Add a node": "添加节点",
  "Add node": "添加节点",
  "Search nodes": "搜索节点",
  "Node types": "节点类型",
  "No matching nodes. Try “text” or “AI”.": "没有匹配的节点。试试“文本”或“AI”。",
  "Running · ": "运行中 · ",
  "Run failed · ": "运行失败 · ",
  "Run stopped": "运行已停止",
  "Run complete": "运行已完成",
  "Ready to run": "准备就绪",
  "Workflow builder": "工作流构建器",
  "Feedback digest": "反馈摘要",
  Sandbox: "模拟环境",
  "Stop run": "停止运行",
  Retry: "重试",
  "Run workflow": "运行工作流",
  "Stack AI-inspired · Local simulation": "灵感源于 Stack AI · 本地模拟",
  "Show inspector": "显示检查器",
  Inspector: "检查器",
  "Text input": "文本输入",
  "AI step": "AI 步骤",
  Output: "输出",
  Untitled: "未命名",
  "Customer notes": "客户反馈",
  "Usage report": "使用报告",
  "Analyze feedback": "分析反馈",
  "Weekly brief": "每周简报",
  "Review queue": "待审队列",
  "Teams want a shared inbox. They lose track of replies across channels.":
    "团队希望使用共享收件箱。 他们难以追踪不同渠道的回复。",
  "42% of teams export their feedback each week. Exports peaked on Friday.":
    "42% 的团队每周导出反馈。 导出量在周五达到峰值。",
  "Key findings from this week:\n{{input}}": "本周主要发现：\n{{input}}",
  "Product insights": "产品洞察",
  "For the next team review": "供下次团队评审参考",
  "Choose a different node.": "请选择其他节点。",
  "Text inputs cannot receive connections.": "文本输入节点不能接收连接。",
  "Already connected.": "已连接。",
  "That connection would create a cycle.": "此连接将导致循环。",
  "Highlights:\n{{input}}": "重点摘要：\n{{input}}",
  "Enter a new observation.": "输入一条新的观察记录。",
  "Team report": "团队报告",
  "Enter a name and content for this node.": "请为此节点填写名称和内容。",
  "Connect an input before running this node.": "运行此节点前请连接输入。",
  "The local simulation timed out. Retry to resume here.": "本地模拟超时。重试以从此处继续。",
  Configure: "配置",
  "Test data": "测试数据",
  Results: "结果",
  Inputs: "输入",
  "Choose a source port, then select this node.": "选择来源节点的端口，再选中此节点。",
  "Edit ": "编辑 ",
  "Disconnect ": "断开 ",
  "Input text": "输入文本",
  Prompt: "提示词",
  Heading: "标题",
  "Output format": "输出格式",
  Brief: "简报",
  Checklist: "待办清单",
  "Fail next attempt": "下次运行失败",
  "Simulate one timeout to test retry.": "模拟一次超时以测试重试。",
  "Delete node": "删除节点",
  "Node name": "节点名称",
  "Test step": "测试步骤",
  "Workflow inputs": "工作流输入",
  "Changes apply to the input nodes and clear the last run.": "更改将应用到输入节点并清除上次运行记录。",
  "Add a text input on the canvas to provide sample data.": "在画布上添加文本输入节点以提供示例数据。",
  Copied: "已复制",
  "Copy unavailable. Select the text to copy it.": "无法复制。请选中文本后手动复制。",
  "Copy ": "复制 ",
  "Copy output": "复制输出",
  "No runs yet": "尚无运行记录",
  "Review your inputs, then run the workflow or test one step.": "检查输入，然后运行工作流或测试单个步骤。",
  "Review test data": "检查测试数据",
  "Show on canvas": "在画布上显示",
  "Step test": "单步测试",
  "Workflow run": "工作流运行",
  "Stopped before completing ": "停止于未完成的步骤：",
  "Running ": "运行中：",
  "Edit node": "编辑节点",
  Locate: "定位",
  "Output preview": "输出预览",
  "Add an output node to collect a preview.": "添加输出节点以查看预览。",
  "Run trace": "运行轨迹",
  "Inspector view": "检查器视图",
  "Back to canvas": "返回画布",
  Canvas: "画布",
  "Select nodes": "选择节点",
  "Pan canvas": "平移画布",
  "Box select": "框选",
  "Arrange in row": "横向排列",
  "Arrange in column": "纵向排列",
  "Clear selection": "清除选择",
  "Node actions": "节点操作",
  "Configure node": "配置节点",
  "Duplicate node": "复制节点",
  "Cancel connection": "取消连接",
  "Choose a destination for ": "为此节点选择目标：",
  "Workflow canvas": "工作流画布",
  ". Arrow keys move this node. Shift+Enter toggles group selection.":
    "。方向键移动节点，Shift+Enter 切换分组选择。",
  " In group.": " 已加入分组。",
  "Zoom out": "缩小",
  "Zoom in": "放大",
  "Reset zoom": "重置缩放",
  "Fit workflow": "适应工作流",
  "Canvas controls": "画布操作",
  "Drag the background to pan. Move a node with arrow keys. Drag from a port to a card, or select the port and then the destination. Escape cancels. Use Box select or Shift+Enter to group nodes for alignment.":
    "拖动背景以平移画布。使用方向键移动节点。将端口拖到卡片上，或先选择端口再选择目标。按 Escape 取消。使用框选或 Shift+Enter 将多个节点分组排列。",
  idle: "待运行",
  pending: "等待中",
  complete: "已完成",
  error: "错误",
  running: "运行中",
  " words": " 个词",
  " inputs": " 个输入",
  " selected": " 项已选",
  " copy": " 副本",
  "The simulator places the first sentence of each input at ": "模拟器将每条输入的第一句话放在 ",
  " or appends them.": " 处，若无占位符则追加到末尾。",
} as const
type Key = keyof typeof zh
const en = Object.fromEntries(Object.keys(zh).map((key) => [key, key])) as Record<Key, string>
export const stackMessages = { en, "zh-CN": zh } satisfies Record<Locale, Record<Key, string>>

const StackContext = createContext<Locale>("en")
export function StackLocale({ locale, children }: { locale?: Locale; children: ReactNode }) {
  const site = useLocale()
  return <StackContext.Provider value={locale ?? site.locale}>{children}</StackContext.Provider>
}
export function stackText(locale: Locale, value: string): string {
  return Object.hasOwn(stackMessages[locale], value) ? stackMessages[locale][value as Key] : value
}
export function useStackLocale() {
  const locale = useContext(StackContext)
  const t = (key: Key) => stackMessages[locale][key]
  return {
    locale,
    t,
    text: (value: string) => stackText(locale, value),
    step: (node: Step) => translatedStep(node, locale),
  }
}

/** Only unedited, library-supplied fixtures and generated names are translated. */
export function translatedStep(node: Step, locale: Locale): Step {
  let label = node.label
  if (!node.labelEdited) {
    const generated = /^(Text input|AI step|Output) (\d+)$/.exec(label)
    label = generated ? stackText(locale, generated[1]) + " " + generated[2] : stackText(locale, label)
  }
  return { ...node, label, text: node.textEdited ? node.text : stackText(locale, node.text) }
}
export function translatedGraph(graph: Graph, locale: Locale): Graph {
  return { ...graph, nodes: graph.nodes.map((node) => translatedStep(node, locale)) }
}
