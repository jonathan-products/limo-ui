import type { RunTraceProps } from "@limo-ui/react"

export type Locale = "en" | "zh-CN"

const en = {
  tickets: {
    fare: {
      title: "Bike fares",
      prompt: "Add the bike fee to the total. Keep passenger fares unchanged and test both.",
      finding: "The receipt lists a bike, but the total skips its fee.",
      solution: "Added $4 once per booking. A rider with a bike now pays $22 instead of $18.",
      sample: "$18 + $4 → $22",
    },
    route: {
      title: "Port search",
      prompt:
        "Filter departures as I type a destination. Match ports regardless of case and cover it with a test.",
      finding: "The port list ignores the destination query.",
      solution: "Filtered departures by port name. Searching for “pine” now finds Pine Cove.",
      sample: "pine → Pine Cove",
    },
    boarding: {
      title: "Boarding time",
      prompt:
        "Show hours and minutes for boarding times over an hour. Check that short waits are still readable.",
      finding: "Long waits appear as a single count of minutes.",
      solution: "Split the remaining time into hours and minutes. A 65 minute wait now reads 1h 05m.",
      sample: "65 min → 1h 05m",
    },
  },
  stages: ["Read source", "Locate issue", "Write patch", "Run checks"],
  phase: {
    Running: "Running",
    Paused: "Paused",
    Complete: "Complete",
    Failed: "Failed",
    Offline: "Offline",
  },
  seconds: "s",
  local: "Local Mac",
  failure: "Test runner timed out. Retry checks with a fresh runner.",
  passed: "Checks passed",
  pending: "Checks pending",
  created: "Created worktree",
  started: " started",
  newRun: "New run",
  retrying: "Retrying checks",
  empty: "No changes yet",
  help: "Local reports only",
  unsupported: "Unsupported command. Try help. Nothing was executed.",
  tooLong: "Keep your question under 500 characters.",
  guidance: "I can report on this worktree. Ask about changes, checks or progress.",
  user: "You",
}

const zh = {
  tickets: {
    fare: {
      title: "自行车票价",
      prompt: "将自行车附加费计入总价。保持乘客票价不变，并为两种情况编写测试。",
      finding: "收据列出了自行车，但总价漏算了附加费。",
      solution: "每笔订单只加收一次 4 美元的自行车附加费。单人带车的总价从 18 美元变为 22 美元。",
      sample: "$18 + $4 → $22",
    },
    route: {
      title: "港口搜索",
      prompt: "输入目的地时实时筛选班次。匹配港口名时忽略大小写，并添加测试。",
      finding: "港口列表没有根据输入的目的地进行筛选。",
      solution: "已按港口名筛选班次。现在输入“pine”就能找到 Pine Cove。",
      sample: "pine → Pine Cove",
    },
    boarding: {
      title: "登船时间",
      prompt: "超过一小时的候船时间按小时和分钟显示。确认较短的候船时间仍然易读。",
      finding: "即使等候时间很长，界面也只显示总分钟数。",
      solution: "已将候船时间拆分为小时和分钟。65 分钟现在显示为 1 小时 05 分钟。",
      sample: "65 分钟 → 1 小时 05 分钟",
    },
  },
  stages: ["读取源码", "定位问题", "写入补丁", "运行检查"],
  phase: { Running: "运行中", Paused: "已暂停", Complete: "已完成", Failed: "失败", Offline: "离线" },
  seconds: "秒",
  local: "本地 Mac",
  failure: "测试运行器超时。请使用新的运行器重试检查。",
  passed: "检查通过",
  pending: "等待检查",
  created: "已创建工作树",
  started: " 已启动",
  newRun: "重新运行",
  retrying: "正在重试检查",
  empty: "暂无改动",
  help: "仅支持本地报告",
  unsupported: "不支持此命令。输入 help 查看可用命令。未执行任何操作。",
  tooLong: "请将问题控制在 500 个字符以内。",
  guidance: "可以询问当前工作树的文件改动、检查结果或任务进度。",
  user: "你",
} satisfies typeof en

export type RuntimeCopy = typeof en
const copies = { en, "zh-CN": zh }
export const runtimeCopy = (locale: Locale = "en"): RuntimeCopy => copies[locale]

export const traceLabels = {
  status: {
    pending: "待执行",
    running: zh.phase.Running,
    complete: zh.phase.Complete,
    error: zh.phase.Failed,
  },
  count: (total, visible) => {
    if (!total) return "尚未记录步骤"
    if (!visible) return "没有匹配的步骤"
    return (visible === total ? total : visible + " / " + total) + " 个步骤"
  },
  filter: "筛选步骤",
  elapsed: "用时",
  spans: "运行步骤",
  details: "步骤详情",
  start: "开始",
  duration: "耗时",
  timing: (start, duration) => "开始于 " + start + "，耗时 " + duration,
} satisfies RunTraceProps["labels"]
