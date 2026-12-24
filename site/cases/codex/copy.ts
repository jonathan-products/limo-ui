import { useLocale, type Locale } from "../../i18n"
import type { Issue, Job } from "./model"

export const en = {
  searchTasks: "Search tasks",
  clearSearch: "Clear search",
  tasks: "Tasks",
  noTasks: "No matching tasks",
  files: "Files",
  taskFiles: "Task files",
  file: "File",
  folder: "Folder",
  localSimulation: "Local simulation",
  inspired: "GitHub / Codex-inspired",
  showSidebar: "Show sidebar",
  hideSidebar: "Hide sidebar",
  workspace: "Workspace",
  openWorkspace: "Open workspace",
  localDemo: "Local demo",
  task: "Task",
  agent: "Agent",
  close: "Close",
  idle: "Not started",
  running: "Working",
  paused: "Paused",
  review: "Ready for review",
  rejected: "Changes requested",
  testing: "Checking files",
  failed: "Checks failed",
  passed: "Checks passed",
  inspect: "Inspect source and tests",
  reproduce: "Reproduce the issue",
  prepare: "Prepare a patch",
  history: "Run history",
  historyDescription: "Simulated tool events · Select an event to inspect its result.",
  toolCalls: "Tool calls",
  issueAndAgent: "Issue and agent",
  issue: "Issue",
  expected: "Expected behavior",
  plan: "Agent plan",
  reproduced: "Confirmed on the original files",
  revision: "Revision",
  applied: "Applied to working tree",
  patchRejected: "Patch rejected",
  patchPrepared: "Patch prepared",
  localWorkspace: "Local workspace",
  checksPassed: "All checks passed. Both files match the approved revision.",
  checking: "Checking both files against the approved revision…",
  unchanged: "Your files are unchanged. ",
  reviseImplementation: "Revise the implementation and add an edge case.",
  recheckRevision: "Recheck this revision to review it again.",
  rechecked: "Rechecked revision 2. No new edits.",
  revised: "Revised the implementation and added an edge case.",
  reviewBeforeApply: "Review the fix and regression test before applying them.",
  onlyYouApply: "The agent can prepare edits. Only you can apply them.",
  reviewPatch: "Review patch",
  reviewApply: "Review & apply",
  applyFiles: "Apply 2 files",
  approvalSummary:
    "Approve to update this simulated working tree and check both files. Reject to leave the tree unchanged.",
  checkingFiles: "Checking files…",
  resetQuestion: "Reset task?",
  resetDescription: "Restore the original files and remove all comments and events for this task.",
  reset: "Reset task",
  cancel: "Cancel",
  start: "Start agent",
  pause: "Pause",
  resume: "Resume",
  revisePatch: "Revise patch",
  recheckPatch: "Recheck patch",
  retry: "Retry tests",
  blankLine: "Blank line",
  reviewComments: "Review comments",
  noComments: "No comments yet. Select a line in Changes to leave a review note.",
  reopen: "Reopen",
  resolve: "Resolve",
  comment: "Comment",
  keyboardInstructions: "↑ ↓ navigate · Enter to comment",
  lineComment: "Line comment",
  commentPlaceholder: "Leave a local review note…",
  addComment: "Add comment",
  fileReview: "File review",
  fileView: "File view",
  changes: "Changes",
  workingTree: "Working tree",
  treeApplied: "Applied",
  original: "Original",
  noPatch: "No patch yet",
  startOrInspect: "Start the agent or inspect the working tree.",
  patchWhenReady: "Changes appear here when the plan is complete.",
  viewTree: "View working tree",
  readFiles: "Read files",
  reproduceIssue: "Reproduce issue",
  preparePatch: "Prepare patch",
  verifyFiles: "Verify files",
  runTests: "Run tests",
  rejectPatch: "Reject patch",
  applyPatch: "Apply patch",
  revisionUnchanged: "Revision 2 is unchanged. The same patch is ready for another review.",
  fixtureUnavailable: "Coupon fixture unavailable. Retry to reload the local fixture.",
  noFilesWritten: "No files were written.",
  couponTitle: "Trim coupon codes",
  couponContext: "Pasting a coupon from an email leaves trailing spaces, so checkout rejects a valid code.",
  couponExpected: "Strip whitespace from both ends and preserve the original characters inside the code.",
  cartTitle: "Preserve zero in cart totals",
  cartContext:
    "A fully discounted item shows its original price in the cart. Set the sale price to zero to reproduce.",
  cartExpected:
    "Keep zero as a valid price. Fall back to the list price only when the sale price is missing.",
  catalogTitle: "Exclude archived products",
  catalogContext:
    "The catalog badge still counts products moved to the archive. Archive the last product to see a count of one.",
  catalogExpected: "Count only active products, including older records without an archive flag.",
  exportTitle: "Keep order IDs in exports",
  exportContext:
    "Exporting an order with ID 0042 drops both leading zeros. The resulting file cannot be matched to the original order.",
  exportExpected: "Write the original string ID, preserving leading zeros and letters.",
} as const

const zhCN = {
  searchTasks: "搜索任务",
  clearSearch: "清除搜索",
  tasks: "任务",
  noTasks: "未找到匹配的任务",
  files: "文件",
  taskFiles: "任务文件",
  file: "文件",
  folder: "文件夹",
  localSimulation: "本地模拟",
  inspired: "灵感源自 GitHub / Codex",
  showSidebar: "显示侧栏",
  hideSidebar: "隐藏侧栏",
  workspace: "工作区",
  openWorkspace: "打开工作区",
  localDemo: "本地演示",
  task: "任务",
  agent: "智能体",
  close: "关闭",
  idle: "未开始",
  running: "处理中",
  paused: "已暂停",
  review: "待审查",
  rejected: "待修改",
  testing: "正在检查文件",
  failed: "检查失败",
  passed: "检查通过",
  inspect: "检查源码和测试",
  reproduce: "复现问题",
  prepare: "准备补丁",
  history: "运行历史",
  historyDescription: "模拟工具事件 · 选择事件查看结果。",
  toolCalls: "工具调用",
  issueAndAgent: "问题与智能体",
  issue: "问题",
  expected: "预期行为",
  plan: "智能体计划",
  reproduced: "已在原始文件中确认问题",
  revision: "修订版本",
  applied: "已应用到工作树",
  patchRejected: "补丁已拒绝",
  patchPrepared: "补丁已准备就绪",
  localWorkspace: "本地工作区",
  checksPassed: "所有检查均已通过。两个文件均与批准的修订版本一致。",
  checking: "正在检查两个文件是否与批准的修订版本一致…",
  unchanged: "你的文件没有发生更改。",
  reviseImplementation: "修改实现并增加边界条件测试。",
  recheckRevision: "重新检查此修订版本以再次审查。",
  rechecked: "已重新检查修订版本 2，未进行新的修改。",
  revised: "已修改实现并增加边界条件测试。",
  reviewBeforeApply: "应用前请审查修复内容和回归测试。",
  onlyYouApply: "智能体可以准备修改，但只有你能应用修改。",
  reviewPatch: "审查补丁",
  reviewApply: "审查并应用",
  applyFiles: "应用 2 个文件",
  approvalSummary: "批准后会更新此模拟工作树并检查两个文件。拒绝则保留原工作树。",
  checkingFiles: "正在检查文件…",
  resetQuestion: "重置任务？",
  resetDescription: "恢复原始文件，并删除此任务的所有评论和事件。",
  reset: "重置任务",
  cancel: "取消",
  start: "启动智能体",
  pause: "暂停",
  resume: "继续",
  revisePatch: "修改补丁",
  recheckPatch: "重新检查补丁",
  retry: "重试测试",
  blankLine: "空行",
  reviewComments: "审查评论",
  noComments: "暂无评论。选择「变更」中的一行即可添加审查意见。",
  reopen: "重新打开",
  resolve: "标记为已解决",
  comment: "评论",
  keyboardInstructions: "↑ ↓ 移动 · Enter 添加评论",
  lineComment: "行内评论",
  commentPlaceholder: "添加本地审查意见…",
  addComment: "添加评论",
  fileReview: "文件审查",
  fileView: "文件视图",
  changes: "变更",
  workingTree: "工作树",
  treeApplied: "已应用",
  original: "原始版本",
  noPatch: "暂无补丁",
  startOrInspect: "启动智能体或查看工作树。",
  patchWhenReady: "计划完成后，变更将在此显示。",
  viewTree: "查看工作树",
  readFiles: "读取文件",
  reproduceIssue: "复现问题",
  preparePatch: "准备补丁",
  verifyFiles: "验证文件",
  runTests: "运行测试",
  rejectPatch: "拒绝补丁",
  applyPatch: "应用补丁",
  revisionUnchanged: "修订版本 2 未发生更改，同一补丁已准备好再次审查。",
  fixtureUnavailable: "优惠券测试数据不可用。重试以重新加载本地测试数据。",
  noFilesWritten: "未写入任何文件。",
  couponTitle: "去掉优惠码的首尾空格",
  couponContext: "从邮件粘贴优惠码时会残留尾部空格，导致结账时有效的优惠码被拒绝。",
  couponExpected: "去掉首尾空白，保留优惠码内部的原始字符。",
  cartTitle: "保留购物车总价中的零",
  cartContext: "全额优惠的商品在购物车中仍显示原价。将优惠价设为零即可复现。",
  cartExpected: "将零保留为有效价格，仅当优惠价缺失时才回退到标价。",
  catalogTitle: "排除已归档的商品",
  catalogContext: "目录徽标仍统计已归档的商品。归档最后一件商品即可看到计数为 1。",
  catalogExpected: "仅统计有效商品，包括没有归档标记的旧记录。",
  exportTitle: "在导出结果中保留订单 ID",
  exportContext: "导出 ID 为 0042 的订单时，两个前导零丢失，导致导出文件无法与原订单对应。",
  exportExpected: "写入原始字符串 ID，保留前导零和字母。",
} satisfies Record<keyof typeof en, string>

export const messages = { en, "zh-CN": zhCN } satisfies Record<Locale, Record<keyof typeof en, string>>

const issueKeys = {
  "142": ["cartTitle", "cartContext", "cartExpected"],
  "139": ["couponTitle", "couponContext", "couponExpected"],
  "137": ["catalogTitle", "catalogContext", "catalogExpected"],
  "131": ["exportTitle", "exportContext", "exportExpected"],
} as const

const eventKeys = [
  "readFiles",
  "reproduceIssue",
  "preparePatch",
  "verifyFiles",
  "runTests",
  "rejectPatch",
  "applyPatch",
  "revisionUnchanged",
  "fixtureUnavailable",
  "noFilesWritten",
] as const

export function issueCopy(issue: Issue, locale: Locale) {
  const keys = issueKeys[issue.id as keyof typeof issueKeys]
  if (!keys || locale === "en") return issue
  const [title, context, expected] = keys
  return {
    ...issue,
    title: messages[locale][title],
    context: messages[locale][context],
    expected: messages[locale][expected],
  }
}

// Keep canonical state and patch fixtures unchanged. Translate at the point of display:
// a language change never replays a job or mutates history.
export function eventCopy(event: Job["history"][number], issue: Issue, locale: Locale) {
  if (locale === "en") return event
  const m = messages[locale]
  const display = issueCopy(issue, locale)
  const name = eventKeys.find((key) => en[key] === event.name)
  const detail = eventKeys.find((key) => en[key] === event.detail)
  let description = event.detail
  if (detail) description = m[detail]
  else if (event.detail === issue.context) description = display.context
  else if (event.detail === issue.expected) description = display.expected
  else {
    const revision = /^Applied revision (\d+) to both local files\.$/.exec(event.detail)
    const changed = /^Changed the implementation and added another edge case in (.+)\.$/.exec(event.detail)
    const mismatch = /^(.+) differs from the approved patch\.$/.exec(event.detail)
    const checks = /^(.+) · Source and regression checks match the approved revision\.$/.exec(event.detail)
    if (revision) description = `已将修订版本 ${revision[1]} 应用到两个本地文件。`
    else if (changed) description = `已修改实现，并在 ${changed[1]} 中增加边界条件测试。`
    else if (mismatch) description = `${mismatch[1]} 与批准的补丁不一致。`
    else if (checks) description = `${checks[1]} · 源码及回归检查与批准的修订版本一致。`
  }
  return { ...event, name: name ? m[name] : event.name, detail: description }
}

export function useCaseCopy() {
  const { locale } = useLocale()
  return { locale, m: messages[locale] }
}
