import { createContext, useContext } from "react"
import type { Locale } from "../../i18n"
import type { Issue } from "./issues"

export const LinearLocale = createContext<Locale>("en")
const zh = {
  "All issues": "全部问题",
  "My issues": "我的问题",
  Unassigned: "未分配",
  "Atlas mobile": "Atlas 移动端",
  "Studio web": "Studio 网页端",
  "Relay API": "Relay API",
  "In progress": "进行中",
  "In review": "审核中",
  Todo: "待办",
  Backlog: "待规划",
  Done: "已完成",
  Urgent: "紧急",
  High: "高",
  Medium: "中",
  Low: "低",
  Status: "状态",
  Priority: "优先级",
  Updated: "最近更新",
  Newest: "最新创建",
  Assignee: "负责人",
  Bug: "缺陷",
  Feature: "功能",
  Improvement: "改进",
  "Issue views": "问题视图",
  Workspace: "工作区",
  Projects: "项目",
  Favorites: "收藏",
  "Star an issue to keep it here.": "收藏问题即可在此处查看。",
  "Linear-inspired demo": "Linear 风格示例",
  "Issue view": "问题视图",
  "Issue count": "问题数量",
  Commands: "命令",
  "Commands (⌘ K / Ctrl K)": "命令（⌘ K / Ctrl K）",
  "New issue": "新建问题",
  "Search issues": "搜索问题",
  "Search issues…": "搜索问题…",
  "Clear search": "清除搜索",
  "Select issues": "选择问题",
  "Select issues (X)": "选择问题（X）",
  "Sort by": "排序方式",
  "Filter issues": "筛选问题",
  Filter: "筛选",
  "Filter by status": "按状态筛选",
  "Filter by priority": "按优先级筛选",
  "Filter by assignee": "按负责人筛选",
  "Any status": "所有状态",
  "Any priority": "所有优先级",
  "Any assignee": "所有负责人",
  "Reset filters": "重置筛选",
  "No matching issues": "未找到匹配的问题",
  "No issues in this view": "此视图暂无问题",
  "Try a different search or clear your filters.": "请尝试不同的搜索词或清除筛选条件。",
  "Open all issues to find more work.": "打开全部问题，查看更多工作。",
  "Clear filters": "清除筛选",
  "Show all issues": "查看全部问题",
  Issues: "问题",
  Clear: "清除",
  "Select all": "全选",
  "Assign selected to me": "将所选问题分配给我",
  "Assign to me": "分配给我",
  "Complete selected": "完成所选问题",
  Complete: "完成",
  "Exit selection": "退出多选",
  Undo: "撤销",
  "Dismiss update": "关闭更新通知",
  "Issue details": "问题详情",
  "Remove from favorites": "取消收藏",
  "Add to favorites": "添加到收藏",
  "Edit issue": "编辑问题",
  "Edit issue (E)": "编辑问题（E）",
  "Previous issue": "上一个问题",
  "Next issue": "下一个问题",
  "Close details": "关闭详情",
  "Reopen issue": "重新打开问题",
  "Mark done": "标记完成",
  Checklist: "检查清单",
  "This issue is outside the current view.": "此问题不在当前视图中。",
  Activity: "动态",
  Comment: "评论",
  "Add a comment…": "添加评论…",
  "Post comment": "发表评论",
  "Issue title": "问题标题",
  Description: "描述",
  "What needs to happen?": "需要完成什么？",
  "Add context…": "补充相关背景…",
  Project: "项目",
  Cancel: "取消",
  "Create issue": "创建问题",
  "Enter an issue title": "请输入问题标题",
  "Save changes": "保存更改",
  Close: "关闭",
  "Clear search and filters": "清除搜索和筛选",
  "Issue browser": "问题浏览器",
  "Find an issue or run a command…": "查找问题或执行命令…",
  "Issue actions": "问题操作",
  "Go to": "前往",
  "No matching commands": "未找到匹配的命令",
  "Skip to content": "跳至内容",
  "You created the issue": "你创建了此问题",
  "You commented": "你发表了评论",
  "You edited the issue": "你编辑了此问题",
  "You reopened a checklist item": "你重新打开了检查清单中的一项",
  "You completed a checklist item": "你完成了检查清单中的一项",
  "You removed the assignee": "你移除了负责人",
  "Ada Stone created the issue": "Ada Stone 创建了此问题",
  "Refine the offline sync flow": "优化离线同步流程",
  "Keep a local copy of edits while the device is offline. When the connection returns, sync pending changes in order and surface any conflicts.":
    "设备离线时在本地保存编辑内容。恢复连接后，按顺序同步待处理的更改，并提示任何冲突。",
  "Queue edits on the device": "在设备上将编辑加入队列",
  "Replay changes after reconnecting": "重新连接后重放更改",
  "Let users resolve conflicting edits": "允许用户解决编辑冲突",
  "Fix flicker in the command menu": "修复命令菜单闪烁",
  "Preserve the menu position when recent searches finish loading.": "最近搜索加载完毕后，保持菜单的位置。",
  "Reproduce on a slow connection": "在较慢网络下复现",
  "Reserve space for recent searches": "为最近搜索预留空间",
  "Add cursor pagination to events": "为事件添加游标分页",
  "Return a next cursor with each page, including pages with filtered events.":
    "每一页都返回下一页的游标，包括经过筛选的事件页面。",
  "Polish onboarding transitions": "优化新用户引导过渡效果",
  "Keep the illustration anchored between steps and respect reduced motion.":
    "在各步骤间保持插图位置稳定，并遵循减少动态效果的系统偏好。",
  "Update workspace invitations": "更新工作区邀请",
  "Show the workspace name and the invite expiry before joining.": "加入前显示工作区名称与邀请到期时间。",
  "Retry failed webhook deliveries": "重试失败的 Webhook 投递",
  "Stop after five attempts and expose delivery history in the console.":
    "尝试五次后停止重试，并在控制台展示投递记录。",
  "Support deep links in notifications": "在通知中支持深度链接",
  "Open the relevant notebook when a mention is tapped.": "点击提及通知时，打开相关笔记本。",
  "Tighten spacing in the editor": "优化编辑器间距",
  "Align the insertion menu with the text baseline.": "将插入菜单与文本基线对齐。",
  "Improve attachment previews": "改进附件预览",
  "Show a lightweight thumbnail before the full image loads.": "在完整图像加载前显示轻量缩略图。",
  "Document export limits": "记录导出限制",
  "Include an example for a large workspace.": "提供大型工作区的示例。",
  "Add custom keyboard shortcuts": "添加自定义键盘快捷键",
  "Flag duplicates before saving a new binding.": "保存新快捷键前标记冲突项。",
  "Explore compact widgets": "探索紧凑小组件",
  "Prototype a two-row layout for pinned notes.": "为置顶笔记设计双行布局原型。",
  "Restore scroll position on return": "返回时恢复滚动位置",
  "Return to the last open section after editing a note.": "编辑笔记后返回上次打开的章节。",
  "Expose import progress": "显示导入进度",
  "Include processed and total counts for each import.": "每次导入均展示已处理数量和总数量。",
  "Refresh empty notebook copy": "更新空白笔记本文案",
  "Explain how to add a first page.": "说明如何添加第一页。",
} as const

export type LinearMessage = keyof typeof zh
const en = Object.fromEntries(Object.keys(zh).map((key) => [key, key])) as Record<LinearMessage, string>
export const linearMessages = { en, "zh-CN": zh } satisfies Record<Locale, Record<LinearMessage, string>>

export function linearText(locale: Locale, key: LinearMessage): string {
  return linearMessages[locale][key]
}
export function knownLinearText(locale: Locale, value: string): string {
  return Object.hasOwn(linearMessages[locale], value) ? linearText(locale, value as LinearMessage) : value
}
export function issueText(
  locale: Locale,
  issue: Pick<Issue, "title" | "description" | "seededTitle" | "seededDescription">,
  field: "title" | "description",
) {
  return (field === "title" ? issue.seededTitle : issue.seededDescription)
    ? knownLinearText(locale, issue[field])
    : issue[field]
}
export function historyTitle(locale: Locale, value: string) {
  if (locale === "en") return value
  const moved = /^You moved this from (.+) to (.+)$/.exec(value)
  if (moved)
    return `你将状态从${knownLinearText(locale, moved[1])}更改为${knownLinearText(locale, moved[2])}`
  const initial = /^(.+) moved this to (.+)$/.exec(value)
  if (initial) return `${initial[1]} 将状态更改为${knownLinearText(locale, initial[2])}`
  const priority = /^You changed priority from (.+) to (.+)$/.exec(value)
  if (priority)
    return `你将优先级从${knownLinearText(locale, priority[1])}更改为${knownLinearText(locale, priority[2])}`
  const assigned = /^You assigned this to (.+)$/.exec(value)
  if (assigned) return `你将此问题分配给 ${assigned[1]}`
  return knownLinearText(locale, value)
}
export function useLinearLocale() {
  const locale = useContext(LinearLocale)
  return {
    locale,
    t: (key: LinearMessage) => linearText(locale, key),
    text: (value: string) => knownLinearText(locale, value),
    field: (issue: Issue, field: "title" | "description") => issueText(locale, issue, field),
  }
}
