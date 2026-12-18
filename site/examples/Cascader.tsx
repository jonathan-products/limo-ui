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

export default function Example() {
  return <Cascader label="Destination" options={destinations} placeholder="Choose a destination" />
}
