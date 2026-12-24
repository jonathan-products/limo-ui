import { traces, type Trace } from "./model"

type Locale = "en" | "zh-CN"
type Scenario = { name: string; answer: string; error?: string }

// The English source of truth stays in the recorded fixtures.
function describeTrace(trace: Trace): [string, Scenario] {
  const error = trace.spans.find((span) => span.error)?.error
  return [trace.id, { name: trace.name, answer: trace.spans[0].output, ...(error ? { error } : {}) }]
}

export const scenarios: Record<Locale, Record<string, Scenario>> = {
  en: Object.fromEntries(traces.map(describeTrace)),
  "zh-CN": {
    tr_8e4c: {
      name: "规划海岛接驳",
      answer: "S2 接驳车 14:55 抵达 4 号码头。渡轮班次尚未核实，暂时无法确认能否在 17:00 前到达海鸥岛。",
      error: "渡轮班次查询超时（5,000 毫秒），未能确认发船时间。",
    },
    tr_71bf: {
      name: "规划海岛接驳",
      answer:
        "可以。乘坐 14:30 的 S2 接驳车到 4 号码头，再换乘 15:20 的海燕号渡轮。预计 16:05 到达海鸥岛，还能留出 55 分钟。",
    },
    tr_6d93: {
      name: "查找安静的客房",
      answer: "Elm House 的庭院房背对广场，含附加费共 $132。",
    },
    tr_54af: {
      name: "比较列车票价",
      answer: "快车贵 $12，能节省 38 分钟。如果不赶时间，可以选普通列车。",
    },
    tr_1be7: {
      name: "查询步道通行情况",
      answer: "西侧步道全长 1.5 公里，设有坡道，可以推婴儿车到灯塔。北侧台阶已关闭。",
    },
    tr_c031: {
      name: "预订餐厅座位",
      answer: "没能订到 19:00 的座位。19:45 和 20:30 还有靠窗的四人桌，您想选哪个时段？",
      error: "19:00 的座位已被订走，本次预订未成功。",
    },
    tr_3ac9: {
      name: "规划雨天行程",
      answer: "中午先逛水族馆，14:00 前搭乘 B3 路公交车，赶上 14:30 的玻璃工坊导览。",
    },
    tr_08e5: {
      name: "查询机场接驳车",
      answer: "A1 接驳车 14:18 从南码头发车，预计 14:50 到达榆树机场。",
    },
    tr_b761: {
      name: "估算旅行预算",
      answer: "每人预计需要 $298，其中两晚住宿约 $190，三天餐费约 $108。",
    },
    tr_298a: {
      name: "查找行李寄存柜",
      answer: "C 入口的寄存柜每天 08:00 至 22:00 开放，寄存三小时共 $6。",
    },
  },
}

// Localize only agent-authored prose. Keep prompts and tool payloads byte-for-byte.
function chineseTrace(trace: Trace): Trace {
  const { name, answer, error } = scenarios["zh-CN"][trace.id]
  const source = Object.fromEntries(trace.spans.map((span) => [span.id, span]))
  const plan = `并行调用 ${source.lookup.name} 和 ${source.context.name}，再核对查询结果。`
  const finding = error ?? "两个数据源均已返回结果，可根据核实后的信息回复。"
  const input = [source.root.input, finding, source.dispatch.output].join("\n\n")
  const spans = trace.spans.map((span) => {
    switch (span.id) {
      case "root":
        return { ...span, name, output: answer }
      case "plan":
        return { ...span, name: "规划请求", output: plan }
      case "gather":
        return { ...span, name: "汇总信息", input: plan, output: finding }
      case "dispatch":
        return { ...span, name: "并行调用", input: plan }
      case "verify":
        return { ...span, name: "核对结果", output: finding }
      case "compose":
        return { ...span, name: "生成回复", input, output: answer }
      default:
        return span.error ? { ...span, error } : { ...span }
    }
  })
  return { ...trace, name, spans }
}

const translated = traces.map(chineseTrace)

export function localizedTraces(locale: Locale): Trace[] {
  return locale === "zh-CN" ? translated : traces
}
