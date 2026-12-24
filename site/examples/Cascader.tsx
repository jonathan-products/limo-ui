import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Cascader, type CascaderOption } from "@limo-ui/react"

const destinations = [
  {
    value: "europe",
    label: "Europe",
    children: [
      {
        value: "germany",
        label: "Germany",
        children: [
          { value: "berlin", label: "Berlin", disabled: true },
          { value: "hamburg", label: "Hamburg" },
          { value: "munich", label: "Munich" },
        ],
      },
      {
        value: "france",
        label: "France",
        children: [
          { value: "lyon", label: "Lyon" },
          { value: "paris", label: "Paris" },
        ],
      },
    ],
  },
  {
    value: "americas",
    label: "Americas",
    children: [
      {
        value: "canada",
        label: "Canada",
        children: [
          { value: "montreal", label: "Montréal" },
          { value: "toronto", label: "Toronto" },
        ],
      },
    ],
  },
] satisfies readonly CascaderOption[]

const en = {
  label: "Destination",
  placeholder: "Choose a destination",
  cancel: "Cancel",
  empty: "No options available",
  back: "Back to",
  labels: {
    europe: "Europe",
    germany: "Germany",
    berlin: "Berlin",
    hamburg: "Hamburg",
    munich: "Munich",
    france: "France",
    lyon: "Lyon",
    paris: "Paris",
    americas: "Americas",
    canada: "Canada",
    montreal: "Montréal",
    toronto: "Toronto",
  },
}
const messages = {
  en,
  "zh-CN": {
    label: "目的地",
    placeholder: "选择目的地",
    cancel: "取消",
    empty: "无可用选项",
    back: "返回",
    labels: {
      europe: "欧洲",
      germany: "德国",
      berlin: "柏林",
      hamburg: "汉堡",
      munich: "慕尼黑",
      france: "法国",
      lyon: "里昂",
      paris: "巴黎",
      americas: "美洲",
      canada: "加拿大",
      montreal: "蒙特利尔",
      toronto: "多伦多",
    },
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const labels: Record<string, string> = copy.labels
  function localize(items: readonly CascaderOption[]): CascaderOption[] {
    return items.map((item) => ({
      ...item,
      label: labels[item.value] ?? item.label,
      children: item.children ? localize(item.children) : undefined,
    }))
  }
  return (
    <Cascader
      label={copy.label}
      options={localize(destinations)}
      placeholder={copy.placeholder}
      messages={{ cancel: copy.cancel, empty: copy.empty, back: (label) => copy.back + " " + label }}
    />
  )
}
